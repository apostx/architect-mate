import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find(
  (c) => c.id === "route-order-events-with-eventbridge",
);
if (!challenge) throw new Error("C24 is missing");
const c24 = challenge;
const walkthrough = c24.walkthrough;
if (!walkthrough) throw new Error("C24 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c24, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c24, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C24, Route order events with EventBridge", () => {
  it("says why a missing rule and a direct write fail", () => {
    expect(failures("One rule for both services")).toEqual({
      "invoice-orders": [
        "No chain of working connections leads from Customers to the invoice store (write) through an EventBridge event bus, then a Lambda function.",
      ],
    });
    expect(failures("The accepting function also writes the table")).toEqual({
      "ship-orders": [
        "Works, but not through an EventBridge event bus, then a Lambda function: Customers → Orders API → Accept order → Orders table.",
      ],
    });
  });

  it("names each rule in the walkthrough", () => {
    const [, second, third] = walkthrough.steps;
    if (!second || !third) throw new Error("No steps");
    const changes = (prev: Solution, next: Solution) =>
      stepChanges(registry, { registry, challenge: c24, solution: next }, prev, next).changes;
    expect(changes(second.solution, third.solution)).toEqual([
      'On Order events, Rules: Target Ship order, Filter {"detail-type": ["OrderPlaced"]}; Target Invoice order, Filter {"detail-type": ["OrderPlaced"]}',
      "Connection Order events → Invoice order (invoke)",
    ]);
  });
});
