import { readFileSync } from "node:fs";
import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import type { PaletteEntry } from "../src/challenges/challenge";
import { parseChallenge } from "../src/challenges/challenge";
import { loadChallenges } from "../src/challenges/index";
import { evaluate, requirementEvidence } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import {
  assignFailureDomain,
  type Box,
  defaultBoxes,
  failureDomainChoices,
  failureDomainOf,
  fitZones,
  membersOf,
  placeFromDrawing,
  resizeComponent,
  setFailureDomain,
  syncPlacement,
  zonesFor,
} from "../src/game/network";
import { lockedIds, removeComponent } from "../src/game/solution";
import { stepChanges } from "../src/game/walkthrough";
import { createGameRegistry } from "../src/validation/registry";

/** Spreading a tier over availability zones (design.md §21). */

const registry = createGameRegistry();

/** A VPC with two subnets side by side and a gap between them. */
const BOXES: Record<string, Box> = {
  vpc: { x: 0, y: 0, width: 1000, height: 600 },
  "subnet-a": { x: 40, y: 60, width: 420, height: 500 },
  "subnet-b": { x: 520, y: 60, width: 440, height: 500 },
};

function network(): Solution {
  return {
    schemaVersion: 1,
    packs: ["core", "aws"],
    components: [
      { id: "vpc", type: "aws.vpc", label: "VPC" },
      {
        id: "subnet-a",
        type: "aws.subnet",
        label: "Subnet A",
        placement: ["vpc"],
        properties: { availabilityZone: "eu-west-1a" },
      },
      {
        id: "subnet-b",
        type: "aws.subnet",
        label: "Subnet B",
        placement: ["vpc"],
        properties: { availabilityZone: "eu-west-1b" },
      },
      { id: "app", type: "aws.autoscaling-group", label: "App" },
    ],
    intents: [],
  };
}

const withApp = (app: Box) => (id: string) => (id === "app" ? app : BOXES[id]);
const placement = (solution: Solution, id: string) =>
  solution.components.find((component) => component.id === id)?.placement;

describe("a card stretched over frames", () => {
  it("runs in each frame that holds a part of its middle line, left to right", () => {
    const boxOf = withApp({ x: 200, y: 200, width: 600, height: 150 });
    expect(zonesFor(network(), registry, boxOf, "app")).toEqual(["subnet-a", "subnet-b"]);
    const synced = syncPlacement(network(), registry, boxOf, new Set());
    expect(placement(synced, "app")).toEqual(["subnet-a", "subnet-b"]);
  });

  it("is not placed in a frame it only touches", () => {
    // 30 pixels of the card are over subnet B: less than a part that counts.
    const boxOf = withApp({ x: 282, y: 200, width: 268, height: 150 });
    expect(zonesFor(network(), registry, boxOf, "app")).toEqual(["subnet-a"]);
  });

  it("is in the network only when it is between the frames", () => {
    const boxOf = withApp({ x: 470, y: 200, width: 40, height: 150 });
    expect(zonesFor(network(), registry, boxOf, "app")).toEqual(["vpc"]);
  });

  it("leaves a frame when it is narrowed again", () => {
    const stretched = syncPlacement(
      network(),
      registry,
      withApp({ x: 200, y: 200, width: 600, height: 150 }),
      new Set(),
    );
    const narrowed = syncPlacement(
      stretched,
      registry,
      withApp({ x: 200, y: 200, width: 208, height: 150 }),
      new Set(),
    );
    expect(placement(narrowed, "app")).toEqual(["subnet-a"]);
  });

  it("keeps its width, never narrower than a card can be", () => {
    const wide = resizeComponent(network(), registry, "app", { width: 612.4, height: 150 });
    expect(wide.components.find((c) => c.id === "app")?.meta?.size).toEqual({
      width: 612,
      height: 150,
    });
    const narrow = resizeComponent(network(), registry, "app", { width: 40, height: 150 });
    expect(narrow.components.find((c) => c.id === "app")?.meta?.size).toEqual({
      width: 180,
      height: 150,
    });
  });

  it("is held by its frames together when they grow", () => {
    // The card reaches below both subnets and past subnet B's right edge.
    const app = { x: 200, y: 450, width: 800, height: 150 };
    const placed = placeFromDrawing(network(), registry, "app", ["subnet-a", "subnet-b"]);
    const grown = fitZones(placed, registry, withApp(app));
    const size = (id: string) => grown.components.find((c) => c.id === id)?.meta;
    // Both grow down to hold it; only the rightmost one grows to the right.
    expect(size("subnet-a")).toEqual({
      size: { width: 420, height: 564 },
      position: { x: 40, y: 60 },
    });
    expect(size("subnet-b")).toEqual({
      size: { width: 504, height: 564 },
      position: { x: 520, y: 60 },
    });
  });

  it("moves only with a frame that holds all of its frames", () => {
    const placed = placeFromDrawing(network(), registry, "app", ["subnet-a", "subnet-b"]);
    expect(membersOf(placed, registry, "subnet-a")).not.toContain("app");
    expect(membersOf(placed, registry, "subnet-b")).not.toContain("app");
    expect(membersOf(placed, registry, "vpc")).toContain("app");
    const single = placeFromDrawing(network(), registry, "app", ["subnet-a"]);
    expect(membersOf(single, registry, "subnet-a")).toContain("app");
  });

  it("keeps its other frames when one of them is deleted", () => {
    const placed = placeFromDrawing(network(), registry, "app", ["subnet-a", "subnet-b"]);
    const removed = removeComponent(placed, registry, "subnet-b", new Set());
    expect(placement(removed, "app")).toEqual(["subnet-a"]);
  });
});

describe("availability zones of subnets", () => {
  const palette: PaletteEntry[] = [
    { type: "aws.vpc", properties: [] },
    {
      type: "aws.subnet",
      properties: [],
      failureDomains: ["eu-west-1a", "eu-west-1b", "eu-west-1c"],
    },
  ];

  function bare(): Solution {
    return {
      ...network(),
      components: network().components.map((component) =>
        component.type === "aws.subnet" ? { ...component, properties: {} } : component,
      ),
    };
  }

  it("take the next zone for each new subnet of a network", () => {
    let solution = assignFailureDomain(bare(), registry, palette, "subnet-a");
    solution = assignFailureDomain(solution, registry, palette, "subnet-b");
    solution = {
      ...solution,
      components: [
        ...solution.components,
        { id: "subnet-c", type: "aws.subnet", placement: ["vpc"] },
      ],
    };
    solution = assignFailureDomain(solution, registry, palette, "subnet-c");
    const domain = (id: string) => {
      const component = solution.components.find((c) => c.id === id);
      return component ? failureDomainOf(registry, component) : undefined;
    };
    expect([domain("subnet-a"), domain("subnet-b"), domain("subnet-c")]).toEqual([
      "eu-west-1a",
      "eu-west-1b",
      "eu-west-1c",
    ]);
  });

  it("are left alone when one is set, when the challenge offers none, or on other types", () => {
    const set = network();
    expect(assignFailureDomain(set, registry, palette, "subnet-a")).toBe(set);
    expect(assignFailureDomain(bare(), registry, [], "subnet-a")).toEqual(bare());
    expect(assignFailureDomain(set, registry, palette, "vpc")).toBe(set);
  });

  it("can be chosen from what the challenge offers, and keep a value it does not", () => {
    const subnet = network().components.find((c) => c.id === "subnet-a");
    if (!subnet) throw new Error("No subnet");
    expect(failureDomainChoices(registry, palette, subnet)).toEqual([
      "eu-west-1a",
      "eu-west-1b",
      "eu-west-1c",
    ]);
    const moved = setFailureDomain(network(), registry, "subnet-a", "us-east-1a");
    const changed = moved.components.find((c) => c.id === "subnet-a");
    if (!changed) throw new Error("No subnet");
    expect(failureDomainOf(registry, changed)).toBe("us-east-1a");
    expect(failureDomainChoices(registry, palette, changed)).toContain("us-east-1a");
  });

  it("are offered only on zone types with a failure domain", () => {
    const challenge = loadChallenges(registry).find((c) => c.id === "three-tier-web-app");
    if (!challenge) throw new Error("No C3");
    const file = {
      formatVersion: 1,
      difficulty: "intermediate",
      summary: "A test.",
      scenario: ["A test."],
      analysis: {},
      task: challenge.task,
    };
    const withPalette = (entry: Record<string, unknown>) =>
      parseChallenge({ ...file, palette: [entry] }, registry);
    expect(
      withPalette({ type: "aws.subnet", properties: [], failureDomains: ["eu-west-1a"] }).ok,
    ).toBe(true);
    const errors = (entry: Record<string, unknown>) => {
      const result = withPalette(entry);
      return result.ok ? [] : result.errors;
    };
    expect(errors({ type: "aws.vpc", properties: [], failureDomains: ["eu-west-1a"] })).toEqual([
      "palette[0].failureDomains: aws.vpc has no failure domain.",
    ]);
    expect(errors({ type: "aws.subnet", properties: [], failureDomains: ["a", "a"] })).toEqual([
      "palette[0].failureDomains must be a non-empty array of different strings.",
    ]);
  });
});

describe("C4, highly available web tier", () => {
  const challenge = loadChallenges(registry).find((c) => c.id === "highly-available-web-tier");
  if (!challenge) throw new Error("No C4");
  const fixture = (name: string): Solution =>
    JSON.parse(
      readFileSync(
        new URL(
          `./fixtures/challenges/highly-available-web-tier/${name}.solution.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    );

  it("says why a requirement is not redundant, from the library's availability facts", () => {
    const solution = fixture("fail-db-not-multi-az");
    const evaluation = evaluate(challenge, solution, registry);
    if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
    const result = evaluation.requirements.find((r) => r.requirement === "ha-db");
    if (!result) throw new Error("No ha-db");
    const context = { registry, challenge, solution };
    expect(
      requirementEvidence(evaluation.analysis, result).map((e) => renderEvidence(context, e)),
    ).toEqual([
      "Orders DB runs in a single failure domain.",
      "Orders DB does not set Multi-AZ; the default, false, applies.",
      "Orders DB runs one instance, in one of the zones it is placed in.",
      "Orders DB runs in: eu-west-1a.",
    ]);
  });

  it("says in the walkthrough where each tier runs", () => {
    const [first, second] = challenge.walkthrough?.steps ?? [];
    if (!first || !second) throw new Error("No steps");
    const context = { registry, challenge, solution: first.solution };
    const { changes } = stepChanges(registry, context, undefined, first.solution);
    expect(changes).toContain(
      "App servers, an Auto Scaling group, in Private subnet A and Private subnet B",
    );
    expect(changes).toContain("Private subnet B, a Subnet, in Orders VPC");
    const moved = {
      ...second.solution,
      components: second.solution.components.map((c) =>
        c.id === "app-servers" ? { ...c, placement: ["private-subnet-a"] } : c,
      ),
    };
    expect(stepChanges(registry, context, second.solution, moved).changes).toEqual([
      "App servers now runs in Private subnet A",
    ]);
  });

  it("cannot tell where a card outside every subnet runs, and the design fails anyway", () => {
    const solution = fixture("pass-reference");
    const outside = {
      ...solution,
      components: solution.components.map((component) => {
        if (component.id !== "orders-lb") return component;
        const { placement: _placement, ...rest } = component;
        return rest;
      }),
    };
    const evaluation = evaluate(challenge, outside, registry);
    if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
    const verdicts = Object.fromEntries(
      evaluation.requirements.map((r) => [r.requirement, r.verdict]),
    );
    expect(verdicts["ha-lb"]).toBe("undecidable");
    expect(verdicts["use-app"]).toBe("fail");
    expect(evaluation.verdict).toBe("fail");
  });
});

describe("walkthrough drawings", () => {
  it.each(
    loadChallenges(registry).flatMap((challenge) => [
      ...(challenge.walkthrough?.steps ?? []).map(
        (step, index) => [`${challenge.id} step ${index + 1}`, challenge, step.solution] as const,
      ),
      ...(challenge.walkthrough?.mistakes ?? []).map(
        (mistake) => [`${challenge.id}: ${mistake.title}`, challenge, mistake.solution] as const,
      ),
    ]),
  )("%s places every card where it is drawn", (_name, challenge, solution) => {
    const synced = syncPlacement(
      solution,
      registry,
      defaultBoxes(solution, registry),
      lockedIds(challenge),
    );
    expect(synced.components.map((c) => [c.id, c.placement])).toEqual(
      solution.components.map((c) => [c.id, c.placement]),
    );
  });
});
