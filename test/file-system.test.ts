import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find(
  (c) => c.id === "share-files-between-servers-in-two-zones",
);
if (!challenge) throw new Error("C23 is missing");
const c23 = challenge;
const walkthrough = c23.walkthrough;
if (!walkthrough) throw new Error("C23 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c23, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c23, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C23, Share files between servers in two zones", () => {
  it("says why One Zone storage and the AWS key fail", () => {
    expect(failures("One Zone storage")).toEqual({
      "ha-files": [
        "Product images runs in a single failure domain.",
        "The provider runs Product images in one failure domain.",
      ],
    });
    expect(failures("A key AWS manages")).toEqual({
      "encrypt-files": [
        "Product images is encrypted with a provider-managed key, not a customer-managed one.",
      ],
    });
  });

  it("names the key and the backups in the walkthrough", () => {
    const [, second, third, fourth] = walkthrough.steps;
    if (!second || !third || !fourth) throw new Error("No steps");
    const changes = (prev: Solution, next: Solution) =>
      stepChanges(registry, { registry, challenge: c23, solution: next }, prev, next).changes;
    expect(changes(second.solution, third.solution)).toEqual([
      "Shop key, a KMS key",
      "On Product images, Encrypted: on",
      "On Product images, KMS key: Shop key",
    ]);
    expect(changes(third.solution, fourth.solution)).toEqual([
      "On Product images, Automatic backups: on",
    ]);
  });
});
