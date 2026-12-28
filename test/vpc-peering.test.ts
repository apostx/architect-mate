import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { linkedNetworks, linkNetworks } from "../src/game/network";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "connect-two-vpcs");
if (!challenge) throw new Error("C27 is missing");
const c27 = challenge;
const walkthrough = c27.walkthrough;
if (!walkthrough) throw new Error("C27 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c27, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c27, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C27, Connect two VPCs", () => {
  it("says why a route one way only and the internet fail", () => {
    const noPath = [
      "No chain of working connections leads from the report server to the orders database (read on port postgresql).",
    ];
    expect(failures("A route one way only")).toEqual({ "read-orders": noPath });
    expect(failures("A peering connection without routes")).toEqual({ "read-orders": noPath });
    expect(failures("Through the internet instead")).toEqual({
      "private-database": [
        "Orders database is directly accessible from Internet (port postgresql).",
      ],
    });
  });

  it("offers the other VPC of a peering connection as a route destination", () => {
    const second = walkthrough.steps[1];
    if (!second) throw new Error("No step");
    const peering = second.solution.components.find((c) => c.id === "shop-reporting-peering");
    if (!peering) throw new Error("No peering");
    expect(linkNetworks(registry, peering)).toEqual(["reporting-vpc", "shop-vpc"]);
    expect(linkedNetworks(second.solution, registry, "reports-subnet")).toEqual([
      { network: "shop-vpc", links: ["shop-reporting-peering"] },
    ]);
    expect(linkedNetworks(second.solution, registry, "database-subnet")).toEqual([
      { network: "reporting-vpc", links: ["shop-reporting-peering"] },
    ]);
    // Without a peering connection, there is no other network to route to.
    const first = walkthrough.steps[0];
    if (!first) throw new Error("No step");
    expect(linkedNetworks(first.solution, registry, "reports-subnet")).toEqual([]);
  });

  it("names the peering connection and both routes in the walkthrough", () => {
    const [first, second] = walkthrough.steps;
    if (!first || !second) throw new Error("No steps");
    const changes = stepChanges(
      registry,
      { registry, challenge: c27, solution: second.solution },
      first.solution,
      second.solution,
    ).changes;
    expect(changes).toContain("On Shop–Reporting peering, VPCs: Reporting VPC; Shop VPC");
    expect(changes).toContain(
      "On Reports subnet route table, Routes: Destination Shop VPC, Gateway Shop–Reporting peering",
    );
    expect(changes).toContain(
      "On Database subnet route table, Routes: Destination Reporting VPC, Gateway Shop–Reporting peering",
    );
  });
});
