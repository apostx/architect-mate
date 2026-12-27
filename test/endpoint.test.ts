import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { parseChallenge } from "../src/challenges/challenge";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { gatewayServices, servedDestinations } from "../src/game/network";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "private-access-to-object-storage");
if (!challenge) throw new Error("C6 is missing");
const c6 = challenge;
const walkthrough = c6.walkthrough;
if (!walkthrough) throw new Error("C6 has no walkthrough");
const reference = walkthrough.steps[walkthrough.steps.length - 1]?.solution as Solution;

function texts(solution: Solution, requirement: string): string[] {
  const evaluation = evaluate(c6, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const result = evaluation.requirements.find((r) => r.requirement === requirement);
  if (!result) throw new Error(requirement);
  const context = { registry, challenge: c6, solution };
  return result.evidence.map((e) => renderEvidence(context, e, result.chain));
}

function mistake(title: string): Solution {
  const found = walkthrough?.mistakes.find((m) => m.title === title);
  if (!found) throw new Error(title);
  return found.solution;
}

function component(solution: Solution, id: string) {
  const found = solution.components.find((c) => c.id === id);
  if (!found) throw new Error(id);
  return found;
}

describe("C6, Private access to object storage", () => {
  it("offers only buckets as the endpoint's services", () => {
    const entry = c6.palette.find((e) => e.type === "aws.gateway-endpoint");
    expect(entry?.properties).toEqual(["services"]);
    expect(entry?.references).toEqual({ services: ["aws.s3"] });
  });

  it("reads what a gateway endpoint serves", () => {
    expect(gatewayServices(registry, component(reference, "s3-endpoint"))).toEqual(["reports"]);
    expect(gatewayServices(registry, component(reference, "build-reports"))).toEqual([]);
  });

  it("offers a served bucket as a destination to the subnets of the endpoint's VPC", () => {
    const destinations = [{ service: "reports", gateways: ["s3-endpoint"] }];
    expect(servedDestinations(reference, registry, "private-subnet")).toEqual(destinations);
    expect(servedDestinations(reference, registry, "reports-vpc")).toEqual(destinations);
  });

  it("offers nothing when the endpoint serves nothing or belongs to another network", () => {
    const empty: Solution = {
      ...reference,
      components: reference.components.map((c) =>
        c.id === "s3-endpoint" ? { ...c, properties: { vpc: ["reports-vpc"] } } : c,
      ),
    };
    expect(servedDestinations(empty, registry, "private-subnet")).toEqual([]);
    const elsewhere: Solution = {
      ...reference,
      components: [
        ...reference.components,
        { id: "other-vpc", type: "aws.vpc" },
        { id: "other-subnet", type: "aws.subnet", placement: ["other-vpc"] },
      ],
    };
    expect(servedDestinations(elsewhere, registry, "other-subnet")).toEqual([]);
  });

  it("explains why the typical mistakes fail", () => {
    expect(texts(reference, "avoid-the-internet")).toEqual([
      "Works: Build reports → Reports bucket.",
      "No connection of the chain goes through the internet: Build reports → Reports bucket.",
    ]);
    const throughInternet = [
      "Reachable, but through the internet at Build reports → Reports bucket: Build reports → Reports bucket.",
    ];
    expect(texts(mistake("A NAT gateway instead of an endpoint"), "avoid-the-internet")).toEqual(
      throughInternet,
    );
    expect(texts(mistake("The function is outside the VPC"), "avoid-the-internet")).toEqual(
      throughInternet,
    );
    expect(texts(mistake("An endpoint without a route"), "write-reports")).toEqual([
      "No chain of working connections leads from the report writer to the report store (write).",
    ]);
  });
});

describe("references on lists", () => {
  it("accepts references for a list of components and rejects them on a list of values", () => {
    const file = {
      formatVersion: 1,
      difficulty: "advanced",
      summary: "A test.",
      scenario: ["A test."],
      analysis: {},
      task: c6.task,
    };
    const errors = (entry: Record<string, unknown>) => {
      const result = parseChallenge({ ...file, palette: [entry] }, registry);
      return result.ok ? [] : result.errors;
    };
    expect(
      errors({
        type: "aws.gateway-endpoint",
        properties: ["services"],
        references: { services: ["aws.s3", "aws.dynamodb"] },
      }),
    ).toEqual([]);
    expect(
      errors({
        type: "aws.security-group",
        properties: ["rules"],
        references: { rules: ["aws.s3"] },
      }),
    ).toEqual([
      "palette[0].references.rules must name an editable property that refers to a component.",
    ]);
  });
});
