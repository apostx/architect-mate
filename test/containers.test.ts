import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "containers-in-two-zones");
if (!challenge) throw new Error("C14 is missing");
const c14 = challenge;
const walkthrough = c14.walkthrough;
if (!walkthrough) throw new Error("C14 has no walkthrough");

function evaluated(title: string) {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c14, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  return { evaluation, context: { registry, challenge: c14, solution } };
}

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const { evaluation, context } = evaluated(title);
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C14, Containers in two zones", () => {
  it("offers the service's endpoint, but not its number of tasks", () => {
    // SolutionValidator does not count a group's size towards redundancy (validator-issues.md).
    const entry = c14.palette.find((e) => e.type === "aws.ecs-service");
    expect(entry?.properties).toEqual(["endpoint"]);
  });

  it("explains why each typical mistake fails", () => {
    expect(failures("The service runs in one subnet")).toEqual({
      "ha-app": [
        "Shop containers runs in a single failure domain.",
        "Shop containers runs in: eu-west-1a.",
      ],
    });
    expect(failures("Containers with public addresses in the public subnets")).toEqual({
      "private-app": ["Shop containers is directly accessible from Visitors (port https)."],
    });
    expect(failures("The service has no security group")).toEqual({
      "use-app": [
        "No chain of working connections leads from Visitors to the web application through an Application Load Balancer.",
      ],
    });
  });

  it("says that a service without a security group gets the VPC's default one", () => {
    const { evaluation, context } = evaluated("The service has no security group");
    const connection = evaluation.intents.find((i) => i.intent === "shop-lb-to-shop-containers");
    expect(connection?.verdict).toBe("fail");
    const texts = (connection?.checks ?? []).flatMap((check) =>
      check.evidence.map((evidence) => renderEvidence(context, evidence)),
    );
    expect(texts).toContain(
      "Shop containers has no security group of its own, so the default one of Shop VPC applies.",
    );
    expect(texts).toContain(
      "No rule of the default security group of Shop VPC matches inbound traffic with Shop LB; its default denies it.",
    );
  });
});
