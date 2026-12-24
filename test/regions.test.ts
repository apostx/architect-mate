import { describe, expect, it } from "vitest";
import { regionKind, regionsOf } from "../src/ui/regions";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();

describe("regions", () => {
  it("puts external parties on the internet and the rest in their provider's region", () => {
    expect(regionKind(registry, "core.internet")).toBe("internet");
    expect(regionKind(registry, "aws.lambda")).toBe("aws");
    expect(regionKind(registry, "unknown.type")).toBeUndefined();
  });

  it("surrounds the components of each region, internet first", () => {
    const solution = {
      schemaVersion: 1 as const,
      packs: ["core", "aws"],
      components: [
        { id: "fn", type: "aws.lambda" },
        { id: "users", type: "core.internet" },
        { id: "table", type: "aws.dynamodb" },
      ],
      intents: [],
    };
    const positions: Record<string, { x: number; y: number }> = {
      users: { x: 0, y: 100 },
      fn: { x: 300, y: 100 },
      table: { x: 300, y: 400 },
    };
    const regions = regionsOf(
      solution,
      registry,
      (id) => positions[id] ?? { x: 0, y: 0 },
      (id) => (id === "users" ? { width: 200, height: 120 } : undefined),
    );
    expect(regions).toEqual([
      {
        id: "region:internet",
        kind: "internet",
        label: "Internet",
        x: -28,
        y: 28,
        width: 256,
        height: 220,
      },
      { id: "region:aws", kind: "aws", label: "AWS", x: 272, y: 28, width: 264, height: 550 },
    ]);
  });
});
