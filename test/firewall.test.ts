import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "shield-the-public-api");
if (!challenge) throw new Error("C20 is missing");
const c20 = challenge;
const walkthrough = c20.walkthrough;
if (!walkthrough) throw new Error("C20 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c20, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c20, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C20, Shield the public API", () => {
  it("names the setting and the control of each API", () => {
    expect(failures("Logs without a firewall")).toEqual({
      "filter-requests": [
        "Shop API does not set web ACL; the default, false, applies.",
        "Shop API has web application firewall off.",
      ],
    });
    expect(failures("A second API without protection")).toEqual({
      "filter-requests": [
        "Catalog API does not set web ACL; the default, false, applies.",
        "Catalog API has web application firewall off.",
        "Shop API has web application firewall on.",
      ],
      "log-requests": [
        "Catalog API does not set access logging; the default, false, applies.",
        "Catalog API has access logging off.",
        "Shop API has access logging on.",
      ],
    });
  });

  it("names each setting in the walkthrough", () => {
    const [first, second, third] = walkthrough.steps;
    if (!first || !second || !third) throw new Error("No steps");
    const changes = (prev: Solution, next: Solution) =>
      stepChanges(registry, { registry, challenge: c20, solution: next }, prev, next).changes;
    expect(changes(first.solution, second.solution)).toEqual(["On Shop API, Web ACL: on"]);
    expect(changes(second.solution, third.solution)).toEqual(["On Shop API, Access logging: on"]);
  });
});
