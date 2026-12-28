import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { regionChoices } from "../src/game/region";
import { startSettings } from "../src/game/settings";
import { addComponent } from "../src/game/solution";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "one-backup-plan-for-every-store");
if (!challenge) throw new Error("C25 is missing");
const c25 = challenge;
const walkthrough = c25.walkthrough;
if (!walkthrough) throw new Error("C25 has no walkthrough");

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(title: string): Record<string, string[]> {
  const solution = walkthrough?.mistakes.find((m) => m.title === title)?.solution as Solution;
  if (!solution) throw new Error(title);
  const evaluation = evaluate(c25, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c25, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

describe("C25, One backup plan for every store", () => {
  it("says why a week of backups and point-in-time recovery fail", () => {
    expect(failures("Backups kept for a week")).toEqual({
      "backup-orders": [
        "Orders table does not set point-in-time recovery; the default, false, applies.",
        "Orders table keeps no backups of its own.",
        "Daily backups keeps backups of Orders table for 7 days, fewer than 35.",
      ],
      "backup-invoices": [
        "Invoices keeps no backups of its own.",
        "Daily backups keeps backups of Invoices for 7 days, fewer than 35.",
      ],
    });
    expect(failures("Point-in-time recovery instead of the plan")).toEqual({
      "backup-orders": [
        "Orders table does not set recovery period; the default, 35, applies.",
        "Orders table keeps no copy of its backups outside its regions.",
      ],
    });
  });

  it("offers the challenge's regions for the copies, and starts a new plan's retention", () => {
    const entry = c25.palette.find((e) => e.type === "aws.backup-plan");
    expect(regionChoices(registry, entry, "copyToRegions")).toEqual([
      "eu-west-1",
      "eu-central-1",
      "us-east-1",
    ]);
    expect(regionChoices(registry, entry, "resources")).toBeUndefined();
    const added = addComponent(
      { schemaVersion: 1, packs: ["core", "aws"], components: [] },
      registry,
      "aws.backup-plan",
      { x: 0, y: 0 },
    );
    const started = startSettings(added.solution, registry, c25.palette, added.id);
    // Unset, the retention would make every backup requirement undecidable.
    expect(started.components[0]?.properties).toEqual({ retentionDays: 1 });
  });

  it("names the plan's settings in the walkthrough", () => {
    const [first, second, third] = walkthrough.steps;
    if (!first || !second || !third) throw new Error("No steps");
    const changes = (prev: Solution, next: Solution) =>
      stepChanges(registry, { registry, challenge: c25, solution: next }, prev, next).changes;
    expect(changes(first.solution, second.solution)).toEqual([
      "Daily backups, an AWS Backup plan",
      "On Daily backups, Resources: Orders table",
      "On Daily backups, Retention: 35 days",
      "On Daily backups, Copy to regions: eu-central-1",
    ]);
    expect(changes(second.solution, third.solution)).toEqual([
      "On Daily backups, Resources: Orders table; Invoices",
    ]);
  });
});
