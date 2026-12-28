import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { privateEndpointOf } from "../src/game/network";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find(
  (c) => c.id === "read-a-secret-without-the-internet",
);
if (!challenge) throw new Error("C26 is missing");
const c26 = challenge;
const walkthrough = c26.walkthrough;
if (!walkthrough) throw new Error("C26 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c26, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c26, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C26, Read a secret without the internet", () => {
  it("says why a NAT gateway and private DNS off fail", () => {
    expect(failures("A NAT gateway instead")).toEqual({
      "avoid-the-internet": [
        "Reachable, but through the internet at Check out → Payment key: Check out → Payment key.",
      ],
    });
    expect(failures("Private DNS off")).toEqual({
      "read-key": [
        "No chain of working connections leads from the checkout to the payment key (read).",
      ],
      "avoid-the-internet": [
        "No chain of working connections leads from the checkout to the payment key (read) without the internet.",
      ],
    });
  });

  it("reads what an interface endpoint reaches and its private DNS from the pack", () => {
    const [, second] = walkthrough.steps;
    const endpoint = second?.solution.components.find((c) => c.id === "secrets-endpoint");
    if (!endpoint) throw new Error("No endpoint");
    // Private DNS is not set: the pack's default, on, applies.
    expect(privateEndpointOf(registry, endpoint)).toEqual({
      services: ["payment-key"],
      privateDns: true,
    });
    const off = { ...endpoint, properties: { ...endpoint.properties, privateDns: false } };
    expect(privateEndpointOf(registry, off)?.privateDns).toBe(false);
    const fn = second?.solution.components.find((c) => c.id === "check-out");
    if (!fn) throw new Error("No function");
    expect(privateEndpointOf(registry, fn)).toBeUndefined();
  });

  it("names the endpoint and its security group in the walkthrough", () => {
    const [first, second] = walkthrough.steps;
    if (!first || !second) throw new Error("No steps");
    const changes = stepChanges(
      registry,
      { registry, challenge: c26, solution: second.solution },
      first.solution,
      second.solution,
    ).changes;
    expect(changes).toEqual([
      "Secrets Manager endpoint, an Interface VPC endpoint, in Private subnet",
      "On Secrets Manager endpoint, Services: Payment key",
      "Secrets Manager endpoint security group, a Security group",
      "On Secrets Manager endpoint security group, Attached to: Secrets Manager endpoint",
      "On Secrets Manager endpoint security group, Rules: Direction inbound, Peer Check out security group, Ports https",
    ]);
  });
});
