import { readFileSync } from "node:fs";
import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import {
  addFilter,
  attachFilter,
  type Box,
  defaultFilterZone,
  detachFilter,
  effectiveRouter,
  filtersOf,
  fitZones,
  isDrawn,
  membersOf,
  presentationOf,
  removeZoneRouter,
  routerOf,
  routesOf,
  rulesOf,
  setRules,
  setZoneRoutes,
  syncPlacement,
  zoneChain,
  zoneForNew,
  zoneSize,
} from "../src/game/network";
import {
  addComponent,
  addConnection,
  initialSolution,
  lockedIds,
  portsFor,
  removeComponent,
  setConnectionAction,
  setRole,
} from "../src/game/solution";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "three-tier-web-app");
if (!challenge) throw new Error("No C3");
const locked = lockedIds(challenge);
const remove = (solution: Solution, id: string) => removeComponent(solution, registry, id, locked);

/** Frames of a small network: a VPC with a public and a private subnet. */
const BOXES: Record<string, Box> = {
  vpc: { x: 0, y: 0, width: 1000, height: 600 },
  public: { x: 40, y: 60, width: 300, height: 500 },
  private: { x: 400, y: 60, width: 560, height: 500 },
  igw: { x: -60, y: 400, width: 160, height: 56 },
  lb: { x: 80, y: 200, width: 208, height: 150 },
  app: { x: 440, y: 200, width: 208, height: 150 },
  outside: { x: 1200, y: 200, width: 208, height: 150 },
};

function network(): Solution {
  return {
    schemaVersion: 1,
    packs: ["core", "aws"],
    components: [
      { id: "visitors", type: "core.internet", label: "Visitors" },
      { id: "vpc", type: "aws.vpc", label: "VPC" },
      { id: "public", type: "aws.subnet", label: "Public" },
      { id: "private", type: "aws.subnet", label: "Private" },
      { id: "igw", type: "aws.internet-gateway", label: "IGW" },
      { id: "lb", type: "aws.alb", label: "LB" },
      { id: "app", type: "aws.autoscaling-group", label: "App" },
      { id: "outside", type: "aws.rds", label: "DB", placement: ["private"] },
    ],
    intents: [],
  };
}

const boxOf = (id: string) => BOXES[id];

describe("network presentation", () => {
  it("comes from the types' traits", () => {
    expect(presentationOf(registry, "aws.vpc")).toBe("zone");
    expect(presentationOf(registry, "aws.subnet")).toBe("zone");
    expect(presentationOf(registry, "aws.internet-gateway")).toBe("gateway");
    expect(presentationOf(registry, "aws.nat-gateway")).toBe("gateway");
    expect(presentationOf(registry, "aws.route-table")).toBe("router");
    expect(presentationOf(registry, "aws.security-group")).toBe("filter");
    expect(presentationOf(registry, "aws.network-acl")).toBe("filter");
    expect(presentationOf(registry, "aws.alb")).toBe("card");
    expect(isDrawn(registry, "aws.security-group")).toBe(false);
    expect(isDrawn(registry, "aws.subnet")).toBe(true);
  });
});

describe("placement from the drawing", () => {
  it("places cards in the innermost frame and zones in larger ones", () => {
    const placed = syncPlacement(network(), registry, boxOf, new Set(["visitors"]));
    const byId = new Map(placed.components.map((c) => [c.id, c]));
    expect(byId.get("public")?.placement).toEqual(["vpc"]);
    expect(byId.get("private")?.placement).toEqual(["vpc"]);
    expect(byId.get("lb")?.placement).toEqual(["public"]);
    expect(byId.get("app")?.placement).toEqual(["private"]);
    expect(byId.get("vpc")?.placement).toBeUndefined();
    // Moved out of every frame: no longer placed.
    expect(byId.get("outside")?.placement).toBeUndefined();
    expect(zoneChain(placed, registry, "app")).toEqual(["private", "vpc"]);
  });

  it("attaches a gateway to the network it is dropped on", () => {
    const placed = syncPlacement(network(), registry, boxOf, new Set());
    const igw = placed.components.find((c) => c.id === "igw");
    expect(igw?.properties?.attachedTo).toEqual(["vpc"]);
    expect(igw?.placement).toBeUndefined();
  });

  it("places a NAT gateway like a component, and keeps further placements", () => {
    const solution: Solution = {
      ...network(),
      components: [
        ...network().components,
        { id: "nat", type: "aws.nat-gateway", placement: ["vpc", "private"] },
      ],
    };
    const boxes = (id: string) =>
      id === "nat" ? { x: 100, y: 450, width: 160, height: 56 } : BOXES[id];
    const placed = syncPlacement(solution, registry, boxes, new Set());
    expect(placed.components.find((c) => c.id === "nat")?.placement).toEqual(["public", "private"]);
  });

  it("takes a component dragged out of every frame out of all its zones", () => {
    const solution: Solution = {
      ...network(),
      components: [
        ...network().components,
        { id: "nat", type: "aws.nat-gateway", placement: ["public", "private"] },
      ],
    };
    const boxes = (id: string) =>
      id === "nat" ? { x: 1200, y: 450, width: 160, height: 56 } : BOXES[id];
    const placed = syncPlacement(solution, registry, boxes, new Set());
    expect(placed.components.find((c) => c.id === "nat")?.placement).toBeUndefined();
  });

  it("does not place locked components or parties on the internet", () => {
    const boxes = (id: string) => (id === "visitors" ? BOXES.app : BOXES[id]);
    const placed = syncPlacement(network(), registry, boxes, new Set());
    expect(placed.components.find((c) => c.id === "visitors")?.placement).toBeUndefined();
  });

  it("knows what moves with a zone", () => {
    const placed = syncPlacement(network(), registry, boxOf, new Set());
    expect(membersOf(placed, registry, "vpc").sort()).toEqual([
      "app",
      "igw",
      "lb",
      "private",
      "public",
    ]);
    expect(membersOf(placed, registry, "public")).toEqual(["lb"]);
  });

  it("finds the zone for a new component dropped from the palette", () => {
    const placed = syncPlacement(network(), registry, boxOf, new Set());
    const inPublic = { x: 100, y: 120 };
    expect(zoneForNew(placed, registry, boxOf, "aws.alb", inPublic).zone).toBe("public");
    expect(zoneForNew(placed, registry, boxOf, "aws.internet-gateway", inPublic).zone).toBe("vpc");
    const subnet = zoneForNew(placed, registry, boxOf, "aws.subnet", { x: 380, y: 30 });
    expect(subnet.zone).toBe("vpc");
    expect(subnet.size).toBeDefined();
    expect(zoneForNew(placed, registry, boxOf, "aws.vpc", { x: 2000, y: 0 }).zone).toBeUndefined();
  });
});

describe("routes", () => {
  it("creates a zone's route table on its first route and edits it after", () => {
    let solution = syncPlacement(network(), registry, boxOf, new Set());
    expect(effectiveRouter(solution, registry, "public")).toBeUndefined();
    solution = setZoneRoutes(solution, registry, "public", "aws.route-table", [
      { destination: "internet", gateway: "igw" },
    ]);
    const router = routerOf(solution, registry, "public");
    expect(router?.type).toBe("aws.route-table");
    expect(router?.label).toBe("Public route table");
    expect(router?.properties?.associations).toEqual(["public"]);
    expect(routesOf(registry, router as NonNullable<typeof router>)).toEqual([
      { destination: "internet", gateway: "igw" },
    ]);
    solution = setZoneRoutes(solution, registry, "public", "aws.route-table", []);
    expect(solution.components.filter((c) => c.type === "aws.route-table")).toHaveLength(1);
    expect(routerOf(solution, registry, "public")?.properties?.routes).toEqual([]);
  });

  it("lets a subnet use the route table of its VPC until it has its own", () => {
    let solution = syncPlacement(network(), registry, boxOf, new Set());
    solution = setZoneRoutes(solution, registry, "vpc", "aws.route-table", []);
    expect(effectiveRouter(solution, registry, "private")?.zone).toBe("vpc");
    solution = setZoneRoutes(solution, registry, "private", "aws.route-table", []);
    expect(effectiveRouter(solution, registry, "private")?.zone).toBe("private");
    solution = removeZoneRouter(solution, registry, "private");
    expect(effectiveRouter(solution, registry, "private")?.zone).toBe("vpc");
  });

  it("drops the routes through a removed gateway", () => {
    let solution = syncPlacement(network(), registry, boxOf, new Set());
    solution = setZoneRoutes(solution, registry, "public", "aws.route-table", [
      { destination: "internet", gateway: "igw" },
    ]);
    solution = remove(solution, "igw");
    expect(routerOf(solution, registry, "public")?.properties?.routes).toEqual([]);
  });
});

describe("security groups", () => {
  it("starts with the type's default rules, written out", () => {
    const added = addFilter(network(), registry, "aws.security-group", "app");
    const group = added.solution.components.find((c) => c.id === added.id);
    expect(added.id).toBe("app-security-group");
    expect(group?.label).toBe("App security group");
    expect(group?.properties).toEqual({
      attachedTo: ["app"],
      rules: [{ direction: "outbound", peer: "any" }],
    });
    expect(filtersOf(added.solution, registry, "app").map((f) => f.id)).toEqual([added.id]);
  });

  it("can be shared, and is removed when detached from the last component", () => {
    const lbGroup = addFilter(network(), registry, "aws.security-group", "lb");
    const appGroup = addFilter(lbGroup.solution, registry, "aws.security-group", "app");
    let solution = setRules(appGroup.solution, registry, appGroup.id, [
      { direction: "inbound", peer: lbGroup.id, ports: ["http"] },
    ]);
    solution = attachFilter(solution, registry, lbGroup.id, "outside");
    expect(filtersOf(solution, registry, "outside").map((f) => f.id)).toEqual([lbGroup.id]);
    solution = detachFilter(solution, registry, lbGroup.id, "lb", remove);
    expect(solution.components.some((c) => c.id === lbGroup.id)).toBe(true);
    solution = detachFilter(solution, registry, lbGroup.id, "outside", remove);
    expect(solution.components.some((c) => c.id === lbGroup.id)).toBe(false);
    // The rule that named the removed group goes with it.
    const group = solution.components.find((c) => c.id === appGroup.id);
    expect(rulesOf(registry, group as NonNullable<typeof group>)).toEqual([]);
  });

  it("goes with the only component it is attached to", () => {
    const added = addFilter(network(), registry, "aws.security-group", "app");
    const solution = remove(added.solution, "app");
    expect(solution.components.some((c) => c.id === added.id)).toBe(false);
  });

  it("leaves no placement in a removed zone", () => {
    const placed = syncPlacement(network(), registry, boxOf, new Set());
    const solution = remove(placed, "private");
    expect(solution.components.find((c) => c.id === "app")?.placement).toBeUndefined();
  });
});

describe("zone frames", () => {
  it("grow to hold what is dropped near their edge, innermost first, and never shrink", () => {
    const placed = syncPlacement(network(), registry, boxOf, new Set(["visitors"]));
    // The load balancer now pokes out of the bottom of the public subnet.
    const boxes: Record<string, Box> = { ...BOXES, lb: { ...BOXES.lb, y: 480 } as Box };
    const grown = fitZones(placed, registry, (id) => boxes[id]);
    const byId = new Map(grown.components.map((c) => [c.id, c]));
    const pub = byId.get("public");
    const vpc = byId.get("vpc");
    if (!pub || !vpc) throw new Error("missing zones");
    // 480 + 150 + 24 of padding, from the subnet's top at 60.
    expect(zoneSize(pub)).toEqual({ width: 300, height: 594 });
    // The VPC then holds the grown subnet: 60 + 594 + 24.
    expect(zoneSize(vpc)).toEqual({ width: 1000, height: 678 });
    // The private subnet already held what is in it.
    expect(byId.get("private")).toBe(placed.components.find((c) => c.id === "private"));
  });
});

describe("connection ports", () => {
  it("are offered from the target's accepts rules", () => {
    expect(portsFor(registry, "aws.alb", "invoke")).toEqual(["http", "https"]);
    expect(portsFor(registry, "aws.rds", "read")).toEqual(["postgresql", "mysql"]);
    expect(portsFor(registry, "aws.lambda", "invoke")).toEqual([]);
  });

  it("stay when the action changes and they still fit, and are never left out", () => {
    const added = addConnection(network(), registry, "visitors", "lb", "invoke", "https");
    expect(added.solution.intents?.[0]?.port).toBe("https");
    const read = setConnectionAction(added.solution, registry, added.id, "read");
    expect(read.intents?.[0]?.port).toBe("https");
    const db = addConnection(network(), registry, "app", "outside", "read", "postgresql");
    const write = setConnectionAction(db.solution, registry, db.id, "write");
    expect(write.intents?.[0]?.port).toBe("postgresql");
  });

  it("change on the same connection drawn again, instead of adding a second one", () => {
    const first = addConnection(network(), registry, "visitors", "lb", "invoke", "https");
    const again = addConnection(first.solution, registry, "visitors", "lb", "invoke", "http");
    expect(again.id).toBe(first.id);
    expect(again.solution.intents).toHaveLength(1);
    expect(again.solution.intents?.[0]?.port).toBe("http");
  });
});

describe("building C3 in the editor", () => {
  it("passes when built with the editing operations", () => {
    let solution = initialSolution(challenge);
    const add = (type: string) => {
      const added = addComponent(solution, registry, type, { x: 0, y: 0 });
      solution = added.solution;
      return added.id;
    };
    const vpc = add("aws.vpc");
    const pub = add("aws.subnet");
    const priv = add("aws.subnet");
    const igw = add("aws.internet-gateway");
    const lb = add("aws.alb");
    const app = add("aws.autoscaling-group");
    const db = add("aws.rds");
    const frames: Record<string, Box> = {
      [vpc]: { x: 300, y: 0, width: 1000, height: 600 },
      [pub]: { x: 340, y: 60, width: 300, height: 500 },
      [priv]: { x: 700, y: 60, width: 560, height: 500 },
      [igw]: { x: 240, y: 400, width: 160, height: 56 },
      [lb]: { x: 380, y: 200, width: 208, height: 150 },
      [app]: { x: 740, y: 200, width: 208, height: 150 },
      [db]: { x: 980, y: 200, width: 208, height: 150 },
      visitors: { x: 0, y: 200, width: 208, height: 150 },
    };
    solution = syncPlacement(solution, registry, (id) => frames[id], locked);
    solution = setRole(solution, app, "app-tier", true);
    solution = setRole(solution, db, "database", true);
    solution = setZoneRoutes(solution, registry, pub, "aws.route-table", [
      { destination: "internet", gateway: igw },
    ]);
    solution = {
      ...solution,
      components: solution.components.map((c) =>
        c.id === lb ? { ...c, properties: { targets: [{ path: "/*", target: app }] } } : c,
      ),
    };
    const lbGroup = addFilter(solution, registry, "aws.security-group", lb);
    solution = setRules(lbGroup.solution, registry, lbGroup.id, [
      { direction: "inbound", peer: "internet", ports: ["https"] },
      { direction: "outbound", peer: "any" },
    ]);
    const appGroup = addFilter(solution, registry, "aws.security-group", app);
    solution = setRules(appGroup.solution, registry, appGroup.id, [
      { direction: "inbound", peer: lbGroup.id, ports: ["http"] },
      { direction: "outbound", peer: "any" },
    ]);
    // Without its own group, the database would get the VPC's default one, which lets in only
    // its own members.
    const dbGroup = addFilter(solution, registry, "aws.security-group", db);
    solution = setRules(dbGroup.solution, registry, dbGroup.id, [
      { direction: "inbound", peer: appGroup.id, ports: ["postgresql"] },
      { direction: "outbound", peer: "any" },
    ]);
    solution = addConnection(solution, registry, "visitors", lb, "invoke", "https").solution;
    solution = addConnection(solution, registry, lb, app, "invoke", "http").solution;
    solution = addConnection(solution, registry, app, db, "read", "postgresql").solution;

    const result = evaluate(challenge, solution, registry);
    expect(result.status).toBe("evaluated");
    if (result.status !== "evaluated") return;
    expect(result.requirements.map((r) => [r.requirement, r.verdict])).toEqual([
      ["https-lb", "pass"],
      ["use-app", "pass"],
      ["private-app", "pass"],
      ["private-db", "pass"],
    ]);
    expect(result.intents.every((intent) => intent.verdict === "pass")).toBe(true);

    // Taking the route away breaks the way in, and the library says so.
    const broken = removeZoneRouter(solution, registry, pub);
    const failed = evaluate(challenge, broken, registry);
    expect(failed.status === "evaluated" && failed.verdict).toBe("fail");
  });
});

describe("network evidence", () => {
  it("names the VPC's default security group when a component has none", () => {
    const url = new URL(
      "./fixtures/challenges/three-tier-web-app/fail-without-security-groups.solution.json",
      import.meta.url,
    );
    const solution = JSON.parse(readFileSync(url, "utf8")) as Solution;
    const evaluation = evaluate(challenge, solution, registry);
    if (evaluation.status !== "evaluated") throw new Error("not evaluated");
    const intent = evaluation.intents.find((i) => i.intent === "visitors-to-orders-lb");
    expect(intent?.verdict).toBe("fail");
    const texts = intent?.checks.flatMap((check) =>
      check.evidence.map((evidence) => renderEvidence({ registry, challenge, solution }, evidence)),
    );
    expect(texts).toContain(
      "Orders LB has no security group of its own, so the default one of Orders VPC applies.",
    );
    expect(texts).toContain(
      "No rule of the default security group of Orders VPC matches inbound traffic with Visitors; its default denies it.",
    );
    expect(defaultFilterZone(solution, registry, "orders-lb", "aws.security-group")?.id).toBe(
      "orders-vpc",
    );
  });

  it("numbers filter rules from 1, as the inspector does", () => {
    const url = new URL(
      "./fixtures/challenges/three-tier-web-app/pass-reference.solution.json",
      import.meta.url,
    );
    const solution = JSON.parse(readFileSync(url, "utf8")) as Solution;
    const evaluation = evaluate(challenge, solution, registry);
    if (evaluation.status !== "evaluated") throw new Error("not evaluated");
    const intent = evaluation.intents.find((i) => i.intent === "orders-lb-to-app-servers");
    const texts = intent?.checks.flatMap((check) =>
      check.evidence.map((evidence) => renderEvidence({ registry, challenge, solution }, evidence)),
    );
    expect(texts).toContain(
      "App servers security group allows inbound traffic with Orders LB (rule 1).",
    );
    expect(texts).toContain(
      "Orders LB security group allows outbound traffic with App servers (rule 2).",
    );
  });
});
