import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find(
  (c) => c.id === "store-contact-messages-without-code",
);
if (!challenge?.walkthrough) throw new Error("C12 is missing");
const c12 = challenge;
const walkthrough = challenge.walkthrough;
const reference = walkthrough.steps.at(-1)?.solution;
if (!reference) throw new Error("C12 has no reference step");

/** The rendered evidence of one requirement. */
function texts(solution: typeof reference, requirement: string) {
  if (!solution) throw new Error("No solution");
  const evaluation = evaluate(c12, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
  const context = { registry, challenge: c12, solution };
  return evaluation.requirements
    .filter((result) => result.requirement === requirement)
    .flatMap((result) => result.evidence.map((e) => renderEvidence(context, e, result.chain)));
}

function mistake(title: string) {
  const found = walkthrough.mistakes.find((m) => m.title === title);
  if (!found) throw new Error(`No mistake "${title}"`);
  return found.solution;
}

describe("C12, store contact messages without code", () => {
  it("offers a Lambda function, so that a design with code can be built and fails", () => {
    expect(c12.palette.map((entry) => entry.type)).toContain("aws.lambda");
  });

  it("names the chain from the visitors through the API's service integration", () => {
    expect(texts(reference, "save-messages")).toEqual([
      "Works: Visitors → Contact API → Messages table.",
    ]);
  });

  it("says that a function is one too many", () => {
    expect(texts(mistake("A function between the API and the table"), "no-functions")).toEqual([
      "1 component(s) match a Lambda function; at most 0 allowed: Save message.",
    ]);
  });

  it("says that a connection without a route does not work", () => {
    expect(texts(mistake("A connection without a route"), "save-messages")).toEqual([
      "No chain of working connections leads from Visitors to the message store (write) through an API Gateway.",
    ]);
  });
});
