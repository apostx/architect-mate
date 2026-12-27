import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "fan-out-every-order");
if (!challenge?.walkthrough) throw new Error("C11 is missing");
const c11 = challenge;
const walkthrough = challenge.walkthrough;
const reference = walkthrough.steps.at(-1)?.solution;
if (!reference) throw new Error("C11 has no reference step");

/** The rendered evidence of one requirement. */
function texts(solution: typeof reference, requirement: string) {
  if (!solution) throw new Error("No solution");
  const evaluation = evaluate(c11, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
  const context = { registry, challenge: c11, solution };
  return evaluation.requirements
    .filter((result) => result.requirement === requirement)
    .flatMap((result) => result.evidence.map((e) => renderEvidence(context, e, result.chain)));
}

function mistake(title: string) {
  const found = walkthrough.mistakes.find((m) => m.title === title);
  if (!found) throw new Error(`No mistake "${title}"`);
  return found.solution;
}

describe("C11, fan out every order", () => {
  it("leaves SQS out, because one queue with two receivers would pass (solution-validator#99)", () => {
    expect(c11.palette.map((entry) => entry.type)).not.toContain("aws.sqs");
  });

  it("names the chain to the analytics bucket through the topic", () => {
    expect(texts(reference, "record-orders")).toEqual([
      "Works: Customers → Orders API → Accept order → Order topic → Record order → Analytics bucket.",
      "Every chain that reaches the target passes through a Lambda function, then the order topic, then a Lambda function.",
    ]);
  });

  it("names the ways around the topic when the accepting function calls both", () => {
    expect(texts(mistake("The accepting function calls both functions"), "store-orders")).toEqual([
      "Works, but not through a Lambda function, then the order topic, then a Lambda function: Customers → Orders API → Accept order → Fulfil order → Orders table.",
    ]);
  });
});
