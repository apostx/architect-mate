import type { PropertySchema, Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { rangeHint, readInteger, startSettings, unitOf, withoutUnit } from "../src/game/settings";
import { addComponent } from "../src/game/solution";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find(
  (c) => c.id === "a-database-that-survives-a-zone-failure",
);
if (!challenge) throw new Error("C13 is missing");
const c13 = challenge;
const walkthrough = c13.walkthrough;
if (!walkthrough) throw new Error("C13 has no walkthrough");

type IntegerSchema = Extract<PropertySchema, { type: "integer" }>;
const retention = registry.getType("aws.rds")?.properties.backupRetentionDays as IntegerSchema;

/** The evidence of every requirement that does not pass, in the player's words. */
function failures(solution: Solution): Record<string, string[]> {
  const evaluation = evaluate(c13, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const context = { registry, challenge: c13, solution };
  return Object.fromEntries(
    evaluation.requirements
      .filter((result) => result.verdict !== "pass")
      .map((result) => [
        result.requirement,
        result.evidence.map((evidence) => renderEvidence(context, evidence, result.chain)),
      ]),
  );
}

function mistake(title: string): Solution {
  const found = walkthrough?.mistakes.find((m) => m.title === title);
  if (!found) throw new Error(title);
  return found.solution;
}

describe("C13, A database that survives a zone failure", () => {
  it("lists the database's settings, the backup retention included", () => {
    const entry = c13.palette.find((e) => e.type === "aws.rds");
    expect(entry?.properties).toEqual([
      "multiAz",
      "storageEncrypted",
      "requireTls",
      "deletionProtection",
      "backupRetentionDays",
    ]);
    expect(retention).toMatchObject({ type: "integer", minimum: 0, maximum: 35, default: 1 });
  });

  it("starts a new database with TLS only off, so that it is decided", () => {
    const start: Solution = {
      schemaVersion: 1,
      packs: ["core", "aws"],
      components: [],
      intents: [],
    };
    const added = addComponent(start, registry, "aws.rds", { x: 0, y: 0 });
    const next = startSettings(added.solution, registry, c13.palette, added.id);
    // Only the listed setting without a pack default: Multi-AZ and the others keep theirs.
    expect(next.components[0]?.properties).toEqual({ requireTls: false });
    // A setting the player has chosen stays.
    const chosen = startSettings(
      {
        ...next,
        components: [{ ...added.solution.components[0], properties: { requireTls: true } }],
      } as Solution,
      registry,
      c13.palette,
      added.id,
    );
    expect(chosen.components[0]?.properties).toEqual({ requireTls: true });
    // Types the challenge does not list settings for are left alone.
    const servers = addComponent(start, registry, "aws.autoscaling-group", { x: 0, y: 0 });
    expect(startSettings(servers.solution, registry, c13.palette, servers.id)).toBe(
      servers.solution,
    );
  });

  it("reads the unit, the range and the default of a number setting", () => {
    expect(unitOf("Backup retention (days)")).toBe("days");
    expect(unitOf("Multi-AZ")).toBeUndefined();
    expect(withoutUnit("Backup retention (days)")).toBe("Backup retention");
    expect(withoutUnit("Multi-AZ")).toBe("Multi-AZ");
    expect(rangeHint(retention)).toBe("From 0 to 35. The default is 1.");
    expect(rangeHint({ type: "integer", minimum: 1 })).toBe("At least 1.");
    expect(rangeHint({ type: "integer" })).toBeUndefined();
  });

  it("stores only whole numbers within the range", () => {
    expect(readInteger("7", retention)).toEqual({ ok: true, value: 7 });
    expect(readInteger(" 0 ", retention)).toEqual({ ok: true, value: 0 });
    expect(readInteger("35", retention)).toEqual({ ok: true, value: 35 });
    expect(readInteger("", retention)).toEqual({ ok: true, value: undefined });
    // Without a pack default, an empty box would leave the setting undecidable.
    expect(readInteger("", { type: "integer", minimum: 1 })).toEqual({ ok: false });
    for (const text of ["36", "-1", "7.5", "1e1", "seven"]) {
      expect(readInteger(text, retention)).toEqual({ ok: false });
    }
  });

  it("names the settings of each step, the retention with its unit", () => {
    const changes = walkthrough.steps.map((step, index) => {
      const previous = walkthrough.steps[index - 1]?.solution;
      const context = { registry, challenge: c13, solution: step.solution };
      return stepChanges(registry, context, previous, step.solution).changes;
    });
    expect(changes[0]).toContain("On Orders database, TLS only: on");
    expect(changes[1]).toEqual([
      "On Orders database, Storage encrypted: on",
      "On Orders database, Deletion protection: on",
    ]);
    expect(changes[2]).toEqual(["On Orders database, Backup retention: 7 days"]);
  });

  it("explains why each typical mistake fails", () => {
    const single = [
      "Orders database runs in a single failure domain.",
      "Orders database runs in: eu-west-1a.",
    ];
    expect(failures(mistake("Multi-AZ in one subnet"))).toEqual({ "ha-db": single });
    expect(failures(mistake("Both subnets in the same availability zone"))).toEqual({
      "ha-db": single,
    });
    expect(failures(mistake("Backups for one day, the default"))).toEqual({
      "week-of-backups": [
        "Orders database does not set backup retention; the default, 1, applies.",
        "Orders database keeps backups for 1 day, fewer than 7.",
      ],
    });
  });
});
