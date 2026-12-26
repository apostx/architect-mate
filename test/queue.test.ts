import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { flowsBack } from "../src/game/solution";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "absorb-order-spikes-with-a-queue");
if (!challenge?.walkthrough) throw new Error("C9 is missing");
const c9 = challenge;
const walkthrough = challenge.walkthrough;
const reference = walkthrough.steps.at(-1)?.solution;
if (!reference) throw new Error("C9 has no reference step");

/** The rendered evidence of one requirement. */
function texts(solution: typeof reference, requirement: string) {
  if (!solution) throw new Error("No solution");
  const evaluation = evaluate(c9, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
  const context = { registry, challenge: c9, solution };
  return evaluation.requirements
    .filter((result) => result.requirement === requirement)
    .flatMap((result) => result.evidence.map((e) => renderEvidence(context, e, result.chain)));
}

function mistake(title: string) {
  const found = walkthrough.mistakes.find((m) => m.title === title);
  if (!found) throw new Error(`No mistake "${title}"`);
  return found.solution;
}

describe("C9, absorb order spikes with a queue", () => {
  it("offers a topic next to the queue", () => {
    expect(c9.palette.map((entry) => entry.type)).toEqual(
      expect.arrayContaining(["aws.sqs", "aws.sns"]),
    );
  });

  it("takes from the pack which actions carry their data back to the source", () => {
    expect(flowsBack(registry, "receive")).toBe(true);
    expect(flowsBack(registry, "send")).toBe(false);
    expect(flowsBack(registry, "write")).toBe(false);
    expect(flowsBack(registry, "unknown")).toBe(false);
  });

  it("names the chain in the direction the orders flow, through the receive", () => {
    expect(texts(reference, "store-orders")).toEqual([
      "Works: Customers → Orders API → Accept order → Order queue → Process orders → Orders table.",
      "Every chain that reaches the target passes through a Lambda function, then the order queue, then a Lambda function.",
    ]);
  });

  it("names the way to the table that bypasses the queue", () => {
    expect(
      texts(mistake("The accepting function also writes to the table"), "store-orders"),
    ).toEqual([
      "Works, but not through a Lambda function, then the order queue, then a Lambda function: Customers → Orders API → Accept order → Orders table.",
    ]);
  });

  it("finds no way to the table when the queue calls the function", () => {
    expect(texts(mistake("The queue calls the processing function"), "store-orders")).toEqual([
      "No chain of working connections leads from Customers to the order store (write) through a Lambda function, then the order queue, then a Lambda function.",
    ]);
  });
});
