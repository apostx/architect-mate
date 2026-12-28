import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "never-lose-a-failed-order");
if (!challenge) throw new Error("C21 is missing");
const c21 = challenge;
const walkthrough = c21.walkthrough;
if (!walkthrough) throw new Error("C21 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c21, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c21, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C21, Never lose a failed order", () => {
  it("names the component that needs the dead-letter queue", () => {
    expect(failures("The dead-letter queue on the processing function")).toEqual({
      "keep-failed-orders": [
        "Order queue does not set dead-letter queue; the default, false, applies.",
        "Order queue has dead-letter queue off.",
      ],
    });
    expect(failures("The dead-letter queue on the accepting function")).toEqual({
      "keep-failed-receipts": [
        "Send receipt does not set dead-letter queue; the default, false, applies.",
        "Send receipt has dead-letter queue off.",
      ],
    });
  });

  it("names each setting in the walkthrough", () => {
    const [first, second, third] = walkthrough.steps;
    if (!first || !second || !third) throw new Error("No steps");
    const changes = (prev: Solution, next: Solution) =>
      stepChanges(registry, { registry, challenge: c21, solution: next }, prev, next).changes;
    expect(changes(first.solution, second.solution)).toEqual([
      "On Order queue, Dead-letter queue: on",
    ]);
    expect(changes(second.solution, third.solution)).toEqual([
      "On Send receipt, Dead-letter queue: on",
    ]);
  });
});
