import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { parseChallenge } from "../src/challenges/challenge";
import { CHALLENGE_FILES, loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const ID = "survive-a-region-outage";
const challenge = loadChallenges(registry).find((c) => c.id === ID);
if (!challenge) throw new Error("C16 is missing");
const c16 = challenge;
const walkthrough = c16.walkthrough;
if (!walkthrough) throw new Error("C16 has no walkthrough");
const file = (CHALLENGE_FILES as { task: { id: string } }[]).find((f) => f.task.id === ID);

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c16, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c16, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("references in list items", () => {
  it("limits the targets of a Route 53 record to APIs", () => {
    const entry = c16.palette.find((e) => e.type === "aws.route53-record");
    expect(entry?.references).toEqual({ targets: ["aws.api-gateway"] });
  });

  it("rejects references for a list without a field that refers to a component", () => {
    const parsed = parseChallenge(
      {
        ...file,
        palette: [
          {
            type: "aws.dynamodb",
            properties: ["region", "replicaRegions"],
            references: { replicaRegions: ["aws.dynamodb"] },
          },
        ],
      },
      registry,
    );
    expect(parsed.ok ? [] : parsed.errors).toContain(
      "palette[0].references.replicaRegions must name an editable property that refers to a component.",
    );
  });
});

describe("C16, Survive a region outage", () => {
  it("says why each typical mistake fails", () => {
    expect(failures("Failover without health checks")).toEqual({
      "survive-region": [
        "Shop address survives the loss of a region (global).",
        "If eu-west-1 fails, Shop address still sends traffic to Orders API, whose health it does not check.",
        "If us-east-1 fails, Shop address sends traffic to Orders API.",
      ],
    });
    expect(failures("The standby left in eu-west-1")).toEqual({
      "survive-region": [
        "Shop address survives the loss of a region (global).",
        "If eu-west-1 fails, Shop address has no target left.",
      ],
      // The wording of the library's message (solution-validator#135).
      "code-two-regions": [
        "Together, the selected components (Place order and Standby function) run in eu-west-1 only.",
        "Region of Place order and any copies of it: eu-west-1.",
        "Region of Standby function and any copies of it: eu-west-1.",
      ],
    });
    expect(failures("One function for both APIs")).toEqual({
      "code-two-regions": [
        "Together, the selected components (Place order) run in eu-west-1 only.",
        "Region of Place order and any copies of it: eu-west-1.",
      ],
    });
  });

  it("names the health checks and the failover routing in the walkthrough", () => {
    const [, , third, fourth] = walkthrough.steps;
    if (!third || !fourth) throw new Error("No steps");
    const context = { registry, challenge: c16, solution: fourth.solution };
    expect(stepChanges(registry, context, third.solution, fourth.solution).changes).toEqual([
      "On Shop address, Targets: Target Orders API, Health check on; Target Standby API, Health check on",
      "On Shop address, Failover routing: on",
    ]);
  });
});
