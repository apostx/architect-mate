import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "keep-sessions-in-a-shared-cache");
if (!challenge) throw new Error("C22 is missing");
const c22 = challenge;
const walkthrough = c22.walkthrough;
if (!walkthrough) throw new Error("C22 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c22, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c22, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C22, Keep sessions in a shared cache", () => {
  it("says why a cache in one zone is not redundant", () => {
    expect(failures("The cache in one zone")).toEqual({
      "ha-sessions": [
        "Session cache runs in a single failure domain.",
        "Session cache does not set Multi-AZ; the default, false, applies.",
        "Session cache runs one instance, in one of the zones it is placed in.",
        "Session cache runs in: eu-west-1a.",
      ],
    });
  });

  it("names the cache's rule and its zones in the walkthrough", () => {
    const [one, second, third, fourth] = walkthrough.steps;
    if (!one || !second || !third || !fourth) throw new Error("No steps");
    const changes = (prev: Solution, next: Solution) =>
      stepChanges(registry, { registry, challenge: c22, solution: next }, prev, next).changes;
    expect(changes(one.solution, second.solution)).toContain(
      "On Session cache security group, Rules: Direction inbound, Peer Shop containers security group, Ports redis",
    );
    expect(changes(second.solution, third.solution)).toEqual([
      "Session cache now runs in Private subnet A and Private subnet B",
      "On Session cache, Multi-AZ: on",
    ]);
    expect(changes(third.solution, fourth.solution)).toEqual([
      "On Session cache, Encryption in transit: on",
    ]);
  });
});
