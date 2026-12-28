import { describe, expect, it } from "vitest";
import { parseChallenge } from "../src/challenges/challenge";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { encryptedWith, keyOf, keyProperty } from "../src/game/references";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "protect-the-orders-data");
if (!challenge?.walkthrough) throw new Error("C7 is missing");
const c7 = challenge;
const walkthrough = challenge.walkthrough;
const reference = walkthrough.steps.at(-1)?.solution;
if (!reference) throw new Error("C7 has no reference step");

describe("C7, protect the orders data", () => {
  it("offers only KMS keys for the table's key (solution-validator#86)", () => {
    const table = c7.palette.find((entry) => entry.type === "aws.dynamodb");
    expect(table?.references).toEqual({ kmsKey: ["aws.kms-key"] });
  });

  it("checks a palette entry's references", () => {
    const file = {
      formatVersion: 1,
      difficulty: "intermediate",
      summary: "A test.",
      scenario: ["A test."],
      analysis: {},
      task: c7.task,
    };
    const errors = (entry: Record<string, unknown>) => {
      const result = parseChallenge({ ...file, palette: [entry] }, registry);
      return result.ok ? [] : result.errors;
    };
    expect(
      errors({
        type: "aws.dynamodb",
        properties: ["kmsKey"],
        references: { kmsKey: ["aws.kms-key"] },
      }),
    ).toEqual([]);
    expect(
      errors({
        type: "aws.dynamodb",
        properties: ["deletionProtection"],
        references: { deletionProtection: ["aws.kms-key"], kmsKey: ["aws.kms-key"] },
      }),
    ).toEqual([
      "palette[0].references.deletionProtection must name an editable property that refers to a component.",
      "palette[0].references.kmsKey must name an editable property that refers to a component.",
    ]);
    expect(
      errors({
        type: "aws.dynamodb",
        properties: ["kmsKey"],
        references: { kmsKey: ["aws.vault"] },
      }),
    ).toEqual(["palette[0].references.kmsKey must be a non-empty array of known types."]);
  });

  it("finds a store's key and what a key encrypts, from the pack's encryption trait", () => {
    expect(keyProperty(registry, "aws.dynamodb")).toBe("kmsKey");
    expect(keyProperty(registry, "aws.lambda")).toBeUndefined();
    const orders = reference.components.find((component) => component.id === "orders");
    if (!orders) throw new Error("No orders table");
    expect(keyOf(registry, orders)).toBe("orders-key");
    expect(encryptedWith(reference, registry, "orders-key").map((c) => c.id)).toEqual(["orders"]);
    expect(encryptedWith(reference, registry, "invoices")).toEqual([]);
  });

  it("does not list the provided components as new in the first step", () => {
    const first = walkthrough.steps[0]?.solution;
    if (!first) throw new Error("No first step");
    const context = { registry, challenge: c7, solution: first };
    const { changes, newIds } = stepChanges(registry, context, undefined, first);
    expect(changes).toEqual([
      "Orders table, a DynamoDB table",
      "Orders table gets the role Order store",
      "Invoices bucket, an S3 bucket",
      "Invoices bucket gets the role Invoice store",
    ]);
    expect(newIds.has("customers")).toBe(false);
  });

  it("names controls by their labels and a store's own backups once", () => {
    const evaluation = evaluate(c7, reference, registry);
    if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
    expect(evaluation.verdict).toBe("pass");
    const context = { registry, challenge: c7, solution: reference };
    const texts = evaluation.requirements.flatMap((result) =>
      result.evidence.map((e) => renderEvidence(context, e, result.chain)),
    );
    expect(texts).toEqual(
      expect.arrayContaining([
        "Orders table is encrypted at rest with the customer-managed key Orders key.",
        "Orders table keeps backups as required.",
        "Orders table has deletion protection on.",
        "Invoices bucket has versioning on.",
        "Invoices bucket has encryption in transit on.",
      ]),
    );
  });

  it("explains the mistakes with the library's evidence", () => {
    const texts = (title: string) => {
      const mistake = walkthrough.mistakes.find((m) => m.title === title);
      if (!mistake) throw new Error(`No mistake ${title}`);
      const evaluation = evaluate(c7, mistake.solution, registry);
      if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
      const context = { registry, challenge: c7, solution: mistake.solution };
      return [
        ...evaluation.requirements
          .filter((result) => result.verdict !== "pass")
          .flatMap((result) =>
            result.evidence.map((e) => renderEvidence(context, e, result.chain)),
          ),
        ...evaluation.intents
          .filter((intent) => intent.verdict !== "pass")
          .flatMap((intent) => intent.checks.filter((check) => check.verdict !== "pass"))
          .flatMap((check) => check.evidence.map((e) => renderEvidence(context, e))),
      ];
    };
    expect(texts("The function has no grant on the key")).toContain(
      "Place order has no grant on the key Orders key that allows write.",
    );
    expect(texts("Deletion protection, but no point-in-time recovery")).toEqual([
      "Orders table does not set point-in-time recovery; the default, false, applies.",
      "Orders table keeps no backups of its own.",
    ]);
  });
});
