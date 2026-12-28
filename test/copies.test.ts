import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { parseChallenge } from "../src/challenges/challenge";
import { CHALLENGE_FILES, loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { regionChoices, regionOf, replicaRegionsOf, startRegion } from "../src/game/region";
import { addComponent } from "../src/game/solution";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const ID = "keep-a-copy-of-the-orders-in-another-region";
const challenge = loadChallenges(registry).find((c) => c.id === ID);
if (!challenge) throw new Error("C15 is missing");
const c15 = challenge;
const walkthrough = c15.walkthrough;
if (!walkthrough) throw new Error("C15 has no walkthrough");
const file = (CHALLENGE_FILES as { task: { id: string } }[]).find((f) => f.task.id === ID);

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c15, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c15, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("regions in the palette", () => {
  const withTable = (entry: Record<string, unknown>) => ({
    ...file,
    palette: [{ type: "aws.dynamodb", properties: ["region", "replicaRegions"], ...entry }],
  });

  it("offers the challenge's regions for a region and its replica regions only", () => {
    const entry = c15.palette.find((e) => e.type === "aws.dynamodb");
    expect(entry?.regions).toEqual(["eu-west-1", "eu-central-1", "us-east-1"]);
    expect(regionChoices(registry, entry, "region")).toEqual(entry?.regions);
    expect(regionChoices(registry, entry, "replicaRegions")).toEqual(entry?.regions);
    expect(regionChoices(registry, entry, "pointInTimeRecovery")).toBeUndefined();
  });

  it("rejects regions for a type without a region, and repeated regions", () => {
    const parsed = parseChallenge(
      {
        ...file,
        palette: [
          { type: "aws.dynamodb", properties: [], regions: ["eu-west-1", "eu-west-1"] },
          { type: "aws.cloudfront", properties: [], regions: ["eu-west-1"] },
        ],
      },
      registry,
    );
    expect(parsed.ok ? [] : parsed.errors).toEqual([
      "palette[0].regions must be a non-empty array of different strings.",
      "palette[1].regions: aws.cloudfront has no region property.",
    ]);
    expect(parseChallenge(withTable({ regions: [] }), registry).ok).toBe(false);
  });

  it("gives a new table the first region, and keeps a region the player chose", () => {
    const added = addComponent(
      { schemaVersion: 1, packs: ["core", "aws"], components: [] },
      registry,
      "aws.dynamodb",
      { x: 0, y: 0 },
    );
    const next = startRegion(added.solution, registry, c15.palette, added.id);
    const table = next.components[0];
    if (!table) throw new Error("No table");
    expect(regionOf(registry, table)).toBe("eu-west-1");
    expect(replicaRegionsOf(registry, table)).toEqual([]);
    const moved = { ...next, components: [{ ...table, properties: { region: "us-east-1" } }] };
    expect(startRegion(moved, registry, c15.palette, added.id)).toBe(moved);
    // A type the challenge lists no regions for gets none.
    const fn = addComponent(added.solution, registry, "aws.lambda", { x: 0, y: 0 });
    const unchanged = startRegion(fn.solution, registry, c15.palette, fn.id);
    expect(unchanged.components.find((c) => c.id === fn.id)?.properties).toBeUndefined();
  });
});

describe("C15, Keep a copy of the orders in another region", () => {
  it("says why each typical mistake fails", () => {
    expect(failures("The replica in the table's own region")).toEqual({
      "orders-copy": [
        "Orders table and any copies of it are in one region.",
        "Orders table keeps copies in eu-west-1.",
        "Region of Orders table and any copies of it: eu-west-1.",
      ],
    });
    expect(failures("A second table instead of a replica")).toEqual({
      "orders-copy": [
        "Orders table and any copies of it are in one region.",
        "Region of Orders table and any copies of it: eu-west-1.",
      ],
    });
    expect(failures("The replica as the only backup")).toEqual({
      "orders-restore": [
        "Orders table does not set point-in-time recovery; the default, false, applies.",
        "Orders table keeps no backups of its own.",
      ],
    });
    expect(failures("Replication set on the copy")).toEqual({
      "invoices-copy": [
        "Invoices and any copies of it are in one region.",
        "Region of Invoices and any copies of it: eu-west-1.",
      ],
    });
  });

  it("names the replica regions in the walkthrough", () => {
    const [first, second] = walkthrough.steps;
    if (!first || !second) throw new Error("No steps");
    const context = { registry, challenge: c15, solution: second.solution };
    expect(stepChanges(registry, context, first.solution, second.solution).changes).toEqual([
      "On Orders table, Replica regions: eu-central-1",
    ]);
  });

  it("names the bucket that the invoices replicate to", () => {
    const [, second, third] = walkthrough.steps;
    if (!second || !third) throw new Error("No steps");
    const context = { registry, challenge: c15, solution: third.solution };
    expect(stepChanges(registry, context, second.solution, third.solution).changes).toEqual([
      "Invoices copy, an S3 bucket",
      "On Invoices copy, Region: eu-central-1",
      "On Invoices, Replicate to: Invoices copy",
    ]);
  });
});
