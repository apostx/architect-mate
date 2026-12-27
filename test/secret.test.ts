import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "keep-the-payment-key-in-a-secret");
if (!challenge) throw new Error("C18 is missing");
const c18 = challenge;
const walkthrough = c18.walkthrough;
if (!walkthrough) throw new Error("C18 has no walkthrough");

function mistake(title: string) {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c18, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  return { solution, evaluation, context: { registry, challenge: c18, solution } };
}

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const { evaluation, context } = mistake(title);
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C18, Keep the payment key in a secret", () => {
  it("says why each typical mistake fails", () => {
    expect(failures("No permission on the KMS key")).toEqual({
      "read-key": [
        "No chain of working connections leads from Customers to the payment key (read) through a Lambda function.",
      ],
    });
    expect(failures("Rotating the KMS key instead")).toEqual({
      "rotate-key": [
        "Payment key does not set automatic rotation; the default, false, applies.",
        "Payment key has rotation off.",
      ],
    });
    expect(failures("A key the secret does not use")).toEqual({
      "own-key": [
        "Payment key is encrypted with a provider-managed key, not a customer-managed one.",
      ],
    });
  });

  it("says on the connection that the function may not use the KMS key", () => {
    const { evaluation, context } = mistake("No permission on the KMS key");
    const read = evaluation.intents.find((intent) => intent.intent === "check-out-to-payment-key");
    expect(read?.verdict).toBe("fail");
    const failed = read?.checks.filter((check) => check.verdict === "fail") ?? [];
    expect(
      failed.flatMap((check) =>
        check.evidence.map((evidence) => renderEvidence(context, evidence)),
      ),
    ).toEqual([
      "Check out has read permission on Payment key, which allows read.",
      "Check out has no grant on the key Shop key that allows read.",
    ]);
  });

  it("names the key and the grants in the walkthrough", () => {
    const [first, second] = walkthrough.steps;
    if (!first || !second) throw new Error("No steps");
    const context = { registry, challenge: c18, solution: second.solution };
    expect(stepChanges(registry, context, first.solution, second.solution).changes).toEqual([
      "Shop key, a KMS key",
      "On Check out, Permissions: Resource Payment key, Access read; Resource Shop key, Access decrypt",
      "On Payment key, KMS key: Shop key",
    ]);
  });
});
