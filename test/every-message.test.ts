import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find(
  (c) => c.id === "every-order-reaches-every-service",
);
if (!challenge) throw new Error("C19 is missing");
const c19 = challenge;
const walkthrough = c19.walkthrough;
if (!walkthrough) throw new Error("C19 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c19, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c19, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C19, Every order reaches every service", () => {
  it("names the receivers that share a queue", () => {
    expect(failures("One queue for both services")).toEqual({
      "ship-orders": [
        "Order queue gives each message to one of Invoice order, Ship order, so Customers → Orders API → Accept order → Order topic → Order queue → Ship order → Orders table carries only some messages.",
      ],
      "invoice-orders": [
        "Order queue gives each message to one of Invoice order, Ship order, so Customers → Orders API → Accept order → Order topic → Order queue → Invoice order → Invoices carries only some messages.",
      ],
    });
  });

  it("says why the other typical mistakes fail", () => {
    expect(failures("The topic calls the invoicing directly")).toEqual({
      "invoice-orders": [
        "Works, but not through an SNS topic, then an SQS queue, then a Lambda function: Customers → Orders API → Accept order → Order topic → Invoice order → Invoices.",
      ],
    });
    expect(failures("Sending to each queue instead of publishing")).toEqual({
      "publish-orders": ["No component matches an SNS topic."],
      "ship-orders": [
        "Works, but not through an SNS topic, then an SQS queue, then a Lambda function: Customers → Orders API → Accept order → Warehouse queue → Ship order → Orders table.",
      ],
      "invoice-orders": [
        "Works, but not through an SNS topic, then an SQS queue, then a Lambda function: Customers → Orders API → Accept order → Invoicing queue → Invoice order → Invoices.",
      ],
    });
  });

  it("names the second subscription in the walkthrough", () => {
    const [, second, third] = walkthrough.steps;
    if (!second || !third) throw new Error("No steps");
    const context = { registry, challenge: c19, solution: third.solution };
    expect(stepChanges(registry, context, second.solution, third.solution).changes).toContain(
      "On Order topic, Subscriptions: Target Warehouse queue; Target Invoicing queue",
    );
  });
});
