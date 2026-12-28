import type { Component, PropertySchema, Registry, Solution } from "solution-validator";
import type { PaletteEntry } from "../challenges/challenge";
import { isPosition, type Position } from "../challenges/position";
import { setProperty, takenIds, uniqueId, updateComponent } from "./solution";

/**
 * Network editing (design.md §20). Everything is read from the types' traits, so the editor has
 * no provider knowledge: zones are frames that components are placed in, gateways are small
 * cards, and routers and traffic filters are edited on what they are attached to. The result is
 * still a plain SolutionValidator solution; whether it works is decided by the library.
 */

/** How the editor shows components of a type. */
export type Presentation = "zone" | "gateway" | "router" | "filter" | "card";

export function presentationOf(registry: Registry, type: string): Presentation {
  const traits = registry.getType(type)?.traits;
  if (!traits) return "card";
  if (traits.zone) return "zone";
  if (traits.router) return "router";
  if (traits["traffic-filter"]) return "filter";
  if (traits.gateway) return "gateway";
  return "card";
}

/** Routers and filters have no place of their own on the canvas. */
export function isDrawn(registry: Registry, type: string): boolean {
  const presentation = presentationOf(registry, type);
  return presentation !== "router" && presentation !== "filter";
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Box extends Position, Size {}

/** The size of a new zone. */
export const ZONE_SIZE: Size = { width: 640, height: 420 };
const MIN_ZONE: Size = { width: 220, height: 160 };

export function isSize(value: unknown): value is Size {
  if (typeof value !== "object" || value === null) return false;
  const { width, height } = value as Record<string, unknown>;
  return typeof width === "number" && typeof height === "number" && width > 0 && height > 0;
}

/** A zone's size on the canvas, from the component's free-form `meta`. */
export function zoneSize(component: Component): Size {
  const size = component.meta?.size;
  return isSize(size) ? { width: size.width, height: size.height } : ZONE_SIZE;
}

/**
 * A card's width, when the player stretched it (design.md §21): `meta.size.width`. Its height
 * follows its content.
 */
export function cardWidth(component: Component): number | undefined {
  const size = component.meta?.size;
  return isSize(size) ? size.width : undefined;
}

/** The narrowest a card can be made. */
export const MIN_CARD_WIDTH = 180;

export function resizeZone(
  solution: Solution,
  id: string,
  size: Size,
  position?: Position,
  min: Size = MIN_ZONE,
): Solution {
  return updateComponent(solution, id, (component) => ({
    ...component,
    meta: {
      ...component.meta,
      size: {
        width: Math.round(Math.max(size.width, min.width)),
        height: Math.round(Math.max(size.height, min.height)),
      },
      ...(position && isPosition(position)
        ? { position: { x: Math.round(position.x), y: Math.round(position.y) } }
        : {}),
    },
  }));
}

/** Resizes a zone or stretches a card, each with its own smallest size. */
export function resizeComponent(
  solution: Solution,
  registry: Registry,
  id: string,
  size: Size,
  position?: Position,
): Solution {
  const component = solution.components.find((candidate) => candidate.id === id);
  if (!component) return solution;
  const presentation = presentationOf(registry, component.type);
  if (presentation === "zone") return resizeZone(solution, id, size, position);
  if (presentation !== "card") return solution;
  return resizeZone(solution, id, size, position, { width: MIN_CARD_WIDTH, height: 1 });
}

/** The ids in an array property that a trait parameter is bound to. */
function boundIds(component: Component, property: string | undefined): string[] {
  if (property === undefined) return [];
  const value = component.properties?.[property];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function zonesProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits.router?.zones?.property;
}

function routesProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits.router?.routes.property;
}

function targetsProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits["traffic-filter"]?.targets?.property;
}

function rulesProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits["traffic-filter"]?.rules?.property;
}

function connectsProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits.gateway?.connects?.property;
}

function isZone(registry: Registry, component: Component | undefined): component is Component {
  return component !== undefined && presentationOf(registry, component.type) === "zone";
}

/** The zones a component is placed in, innermost first (following each zone's own placement). */
export function zoneChain(solution: Solution, registry: Registry, id: string): string[] {
  const byId = new Map(solution.components.map((component) => [component.id, component]));
  const chain: string[] = [];
  let current = byId.get(id);
  while (current) {
    const parent = (current.placement ?? []).find((zone) => isZone(registry, byId.get(zone)));
    if (parent === undefined || parent === id || chain.includes(parent)) break;
    chain.push(parent);
    current = byId.get(parent);
  }
  return chain;
}

/**
 * The zone whose default filter of `filterType` applies to a component without a filter of that
 * type of its own (a VPC's default security group): the innermost zone around it that declares
 * one (`zone.defaultFilter`).
 */
export function defaultFilterZone(
  solution: Solution,
  registry: Registry,
  id: string,
  filterType: string,
): Component | undefined {
  for (const zoneId of zoneChain(solution, registry, id)) {
    const zone = solution.components.find((candidate) => candidate.id === zoneId);
    if (zone && registry.getType(zone.type)?.traits.zone?.defaultFilter?.type === filterType) {
      return zone;
    }
  }
  return undefined;
}

/** The zones a gateway connects (attaches to), when its type says so. */
export function gatewayZones(registry: Registry, component: Component): string[] {
  return boundIds(component, connectsProperty(registry, component.type));
}

/**
 * The provider services a gateway reaches privately, from its type's `gateway.services` trait,
 * such as the buckets a gateway VPC endpoint serves; empty for other gateways.
 */
export function gatewayServices(registry: Registry, component: Component): string[] {
  return boundIds(component, registry.getType(component.type)?.traits.gateway?.services?.property);
}

/** What a private endpoint reaches, and whether their names resolve to it (design.md §30). */
export interface PrivateEndpoint {
  readonly services: readonly string[];
  /** Private DNS: on, off, or `undefined` when the model does not say. */
  readonly privateDns: boolean | undefined;
}

/**
 * The services a private endpoint reaches, from its type's `private-endpoint` trait, such as the
 * secrets of an interface VPC endpoint, and its private DNS, set or the pack's default.
 * `undefined` for other components. Whether a connection goes through it is SolutionValidator's
 * verdict.
 */
export function privateEndpointOf(
  registry: Registry,
  component: Component,
): PrivateEndpoint | undefined {
  const type = registry.getType(component.type);
  const trait = type?.traits["private-endpoint"];
  if (!type || !trait) return undefined;
  const value = component.properties?.[trait.services.property];
  const services =
    typeof value === "string" ? [value] : boundIds(component, trait.services.property);
  const resolves = trait.resolves ?? true;
  if (typeof resolves === "boolean") return { services, privateDns: resolves };
  const set = component.properties?.[resolves.property];
  const fallback = type.properties[resolves.property]?.default;
  const privateDns =
    typeof set === "boolean" ? set : typeof fallback === "boolean" ? fallback : undefined;
  return { services, privateDns };
}

/** A destination a zone's routes may name besides the internet: a service a gateway serves. */
export interface ServedDestination {
  readonly service: string;
  /** The gateways attached to the zone's network that serve it, in the solution's order. */
  readonly gateways: readonly string[];
}

/**
 * The services the routes of a zone may send traffic to (design.md §25): those served by a
 * gateway attached to the zone or to a zone it is in, such as the buckets of a VPC's gateway
 * endpoint. Whether such a route works is decided by SolutionValidator.
 */
export function servedDestinations(
  solution: Solution,
  registry: Registry,
  zone: string,
): ServedDestination[] {
  const network = new Set([zone, ...zoneChain(solution, registry, zone)]);
  const known = new Set(solution.components.map((component) => component.id));
  const served = new Map<string, string[]>();
  for (const gateway of solution.components) {
    if (!gatewayZones(registry, gateway).some((attached) => network.has(attached))) continue;
    for (const service of gatewayServices(registry, gateway)) {
      if (!known.has(service)) continue;
      const gateways = served.get(service) ?? [];
      if (!gateways.includes(gateway.id)) gateways.push(gateway.id);
      served.set(service, gateways);
    }
  }
  return [...served].map(([service, gateways]) => ({ service, gateways }));
}

/** The networks a network link connects, from its type's `network-link` trait (design.md §31). */
export function linkNetworks(registry: Registry, component: Component): string[] {
  const property = registry.getType(component.type)?.traits["network-link"]?.networks?.property;
  const value = property === undefined ? undefined : component.properties?.[property];
  return typeof value === "string" ? [value] : boundIds(component, property);
}

/** A destination a zone's routes may name: another network that a link connects to its own. */
export interface LinkedNetwork {
  readonly network: string;
  /** The links that connect it, in the solution's order. */
  readonly links: readonly string[];
}

/**
 * The networks the routes of a zone may send traffic to through a network link (design.md
 * §31): the other networks of each link that names the zone or a zone it is in, such as the
 * other VPC of a peering connection. Whether such a route works is decided by SolutionValidator.
 */
export function linkedNetworks(
  solution: Solution,
  registry: Registry,
  zone: string,
): LinkedNetwork[] {
  const own = new Set([zone, ...zoneChain(solution, registry, zone)]);
  const byId = new Map(solution.components.map((component) => [component.id, component]));
  const linked = new Map<string, string[]>();
  for (const link of solution.components) {
    const networks = linkNetworks(registry, link).filter((id) => isZone(registry, byId.get(id)));
    if (!networks.some((network) => own.has(network))) continue;
    for (const network of networks) {
      if (own.has(network)) continue;
      const links = linked.get(network) ?? [];
      if (!links.includes(link.id)) links.push(link.id);
      linked.set(network, links);
    }
  }
  return [...linked].map(([network, links]) => ({ network, links }));
}

/** Whether a type is a network link, such as a VPC peering connection. */
export function isNetworkLink(registry: Registry, type: string): boolean {
  return registry.getType(type)?.traits["network-link"] !== undefined;
}

/**
 * What moves with a zone: the components placed in it (at any depth) and the gateways attached
 * to it or to a zone in it.
 */
export function membersOf(solution: Solution, registry: Registry, zone: string): string[] {
  const inside = (id: string) => zoneChain(solution, registry, id).includes(zone);
  const byId = new Map(solution.components.map((component) => [component.id, component]));
  return solution.components
    .filter((component) => {
      if (component.id === zone || !isDrawn(registry, component.type)) return false;
      if (presentationOf(registry, component.type) === "card") {
        // A card stretched over several zones moves only with a zone that holds all of them.
        const zones = (component.placement ?? []).filter((id) => isZone(registry, byId.get(id)));
        return zones.length > 0 && zones.every((id) => id === zone || inside(id));
      }
      if (inside(component.id)) return true;
      return gatewayZones(registry, component).some((id) => id === zone || inside(id));
    })
    .map((component) => component.id);
}

function contains(box: Box, point: Position): boolean {
  return (
    point.x >= box.x &&
    point.x <= box.x + box.width &&
    point.y >= box.y &&
    point.y <= box.y + box.height
  );
}

function area(box: Size): number {
  return box.width * box.height;
}

/** Zones whose frame contains a point, smallest first. A zone only goes into larger zones. */
function zonesAround(
  solution: Solution,
  registry: Registry,
  boxOf: (id: string) => Box | undefined,
  point: Position,
  self?: { id: string; area: number },
): string[] {
  return solution.components
    .filter((component) => isZone(registry, component) && component.id !== self?.id)
    .map((component) => ({ id: component.id, box: boxOf(component.id) }))
    .filter(
      (entry): entry is { id: string; box: Box } =>
        entry.box !== undefined &&
        contains(entry.box, point) &&
        (self === undefined || area(entry.box) > self.area),
    )
    .sort((a, b) => area(a.box) - area(b.box))
    .map((entry) => entry.id);
}

/** The innermost zone at a point, for the drop highlight. */
export function zoneAtPoint(
  solution: Solution,
  registry: Registry,
  boxOf: (id: string) => Box | undefined,
  point: Position,
): string | undefined {
  return zonesAround(solution, registry, boxOf, point)[0];
}

/**
 * Where a drawn component belongs, from its frame: the innermost zone around its center, or for
 * a gateway that attaches to zones, the outermost one (the network).
 */
export function zoneFor(
  solution: Solution,
  registry: Registry,
  boxOf: (id: string) => Box | undefined,
  id: string,
): string | undefined {
  const component = solution.components.find((candidate) => candidate.id === id);
  const box = boxOf(id);
  if (!component || !box) return undefined;
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const self = isZone(registry, component) ? { id, area: area(box) } : { id, area: Infinity };
  const around = zonesAround(
    solution,
    registry,
    boxOf,
    center,
    self.area === Infinity ? undefined : self,
  ).filter((zone) => zone !== id);
  const attaches = connectsProperty(registry, component.type) !== undefined;
  return attaches ? around.at(-1) : around[0];
}

/** How much of a card's middle line a zone must hold to place the card in it too. */
const SPAN_MIN = 48;

/**
 * Where a drawn component belongs, from its frame, with every zone a card is stretched over
 * (design.md §21): the innermost zones that hold a part of the card's horizontal middle line,
 * left to right. A zone counts when it holds the card's center, or at least `SPAN_MIN` pixels of
 * the line; a zone that holds another one found is left out. Zones and gateways belong in one
 * zone, as `zoneFor` decides.
 */
export function zonesFor(
  solution: Solution,
  registry: Registry,
  boxOf: (id: string) => Box | undefined,
  id: string,
): string[] {
  const component = solution.components.find((candidate) => candidate.id === id);
  const box = boxOf(id);
  if (!component || !box) return [];
  if (presentationOf(registry, component.type) !== "card") {
    const zone = zoneFor(solution, registry, boxOf, id);
    return zone === undefined ? [] : [zone];
  }
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const right = box.x + box.width;
  const found = solution.components
    .filter((candidate) => isZone(registry, candidate) && candidate.id !== id)
    .flatMap((candidate) => {
      const zone = boxOf(candidate.id);
      if (!zone || center.y < zone.y || center.y > zone.y + zone.height) return [];
      const held = Math.min(right, zone.x + zone.width) - Math.max(box.x, zone.x);
      return contains(zone, center) || held >= SPAN_MIN ? [{ id: candidate.id, box: zone }] : [];
    });
  const holdsAnother = (outer: Box) =>
    found.some(
      (inner) =>
        inner.box !== outer &&
        area(inner.box) < area(outer) &&
        contains(outer, {
          x: inner.box.x + inner.box.width / 2,
          y: inner.box.y + inner.box.height / 2,
        }),
    );
  return found
    .filter((entry) => !holdsAnother(entry.box))
    .sort((a, b) => a.box.x - b.box.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((entry) => entry.id);
}

/** `current` with `first` in front, or without its first entry when `first` is undefined. */
function withFirst(current: readonly string[], first: string | undefined): string[] {
  const rest = current.slice(1).filter((id) => id !== first);
  return first === undefined ? rest : [first, ...rest];
}

function same(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

/**
 * Puts a component in a zone, or takes it out of every zone when `zone` is undefined: its first
 * placement, or for a gateway that attaches to zones, its first attachment. Further entries,
 * such as a second subnet, are kept.
 */
export function placeComponent(
  solution: Solution,
  registry: Registry,
  id: string,
  zone: string | undefined,
): Solution {
  const component = solution.components.find((candidate) => candidate.id === id);
  if (!component) return solution;
  const connects = connectsProperty(registry, component.type);
  if (connects !== undefined) {
    const current = boundIds(component, connects);
    const attached = withFirst(current, zone);
    if (same(current, attached)) return solution;
    return setProperty(solution, id, connects, attached.length > 0 ? attached : undefined);
  }
  const current = component.placement ?? [];
  const placement = withFirst(current, zone);
  if (same(current, placement)) return solution;
  return updateComponent(solution, id, (old) => {
    const { placement: _old, ...rest } = old;
    return placement.length > 0 ? { ...rest, placement } : rest;
  });
}

/** Takes a component out of every zone (for a gateway, detaches it from every network). */
function unplace(solution: Solution, registry: Registry, id: string): Solution {
  const component = solution.components.find((candidate) => candidate.id === id);
  if (!component) return solution;
  const connects = connectsProperty(registry, component.type);
  if (connects !== undefined) {
    return boundIds(component, connects).length > 0
      ? setProperty(solution, id, connects, undefined)
      : solution;
  }
  if (component.placement === undefined) return solution;
  return updateComponent(solution, id, (old) => {
    const { placement: _old, ...rest } = old;
    return rest;
  });
}

/**
 * Makes the model follow the drawing: every drawn component that is not locked is placed in
 * the zone its frame is in (a gateway that attaches to zones is attached to the network it is
 * in). Parties on the internet are never placed.
 */
export function syncPlacement(
  solution: Solution,
  registry: Registry,
  boxOf: (id: string) => Box | undefined,
  locked: ReadonlySet<string>,
): Solution {
  let next = solution;
  for (const component of solution.components) {
    if (locked.has(component.id) || !isDrawn(registry, component.type)) continue;
    if (registry.getType(component.type)?.category === "external") continue;
    next = placeFromDrawing(
      next,
      registry,
      component.id,
      zonesFor(solution, registry, boxOf, component.id),
    );
  }
  return next;
}

/**
 * Places a drawn component in the zones `zonesFor` found. A card's placement becomes exactly
 * those zones; a zone or a gateway keeps any further entries. Outside every frame, a component
 * is in no zone at all, not only out of its first one.
 */
export function placeFromDrawing(
  solution: Solution,
  registry: Registry,
  id: string,
  zones: readonly string[],
): Solution {
  const component = solution.components.find((candidate) => candidate.id === id);
  if (!component) return solution;
  if (zones.length === 0) return unplace(solution, registry, id);
  if (presentationOf(registry, component.type) !== "card") {
    return placeComponent(solution, registry, id, zones[0]);
  }
  if (same(component.placement ?? [], zones)) return solution;
  return updateComponent(solution, id, (old) => ({ ...old, placement: [...zones] }));
}

// Failure domains (design.md §21)

/** The property a zone type names its failure domain with, such as a subnet's availability zone. */
export function failureDomainProperty(registry: Registry, type: string): string | undefined {
  const domain = registry.getType(type)?.traits.zone?.failureDomain;
  // A fixed failure domain (a string) is the type's own and cannot be chosen.
  return typeof domain === "object" ? domain.property : undefined;
}

/** A zone's failure domain, when it is set. */
export function failureDomainOf(registry: Registry, component: Component): string | undefined {
  const property = failureDomainProperty(registry, component.type);
  const value = property === undefined ? undefined : component.properties?.[property];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** The failure domains the challenge offers for a zone type, and a zone's own value. */
export function failureDomainChoices(
  registry: Registry,
  palette: readonly PaletteEntry[],
  component: Component,
): string[] {
  if (failureDomainProperty(registry, component.type) === undefined) return [];
  const offered = palette.find((entry) => entry.type === component.type)?.failureDomains ?? [];
  const own = failureDomainOf(registry, component);
  return own === undefined || offered.includes(own) ? [...offered] : [...offered, own];
}

export function setFailureDomain(
  solution: Solution,
  registry: Registry,
  id: string,
  value: string,
): Solution {
  const component = solution.components.find((candidate) => candidate.id === id);
  const property = component ? failureDomainProperty(registry, component.type) : undefined;
  return property ? setProperty(solution, id, property, value) : solution;
}

/**
 * Gives a new zone the failure domain the challenge offers that the fewest zones of its type in
 * the same network use, the first one on a tie: new subnets take the next zone (a, b, c, then a
 * again). So that a design is never undecidable only because a new zone has no failure domain.
 */
export function assignFailureDomain(
  solution: Solution,
  registry: Registry,
  palette: readonly PaletteEntry[],
  id: string,
): Solution {
  const component = solution.components.find((candidate) => candidate.id === id);
  if (!component || failureDomainOf(registry, component) !== undefined) return solution;
  const offered = palette.find((entry) => entry.type === component.type)?.failureDomains ?? [];
  if (offered.length === 0) return solution;
  const network = (zoneId: string) => zoneChain(solution, registry, zoneId).at(-1);
  const counts = new Map(offered.map((domain) => [domain, 0]));
  for (const other of solution.components) {
    if (other.id === id || other.type !== component.type) continue;
    if (network(other.id) !== network(id)) continue;
    const domain = failureDomainOf(registry, other);
    if (domain !== undefined && counts.has(domain))
      counts.set(domain, (counts.get(domain) ?? 0) + 1);
  }
  const fewest = Math.min(...counts.values());
  const choice = offered.find((domain) => counts.get(domain) === fewest) ?? offered[0];
  return choice === undefined ? solution : setFailureDomain(solution, registry, id, choice);
}

/** The size of a new zone dropped inside another zone. */
export const NESTED_ZONE_SIZE: Size = { width: 280, height: 300 };

/** Where a new component of a type dropped at a point belongs, as `zoneFor` decides. */
export function zoneForNew(
  solution: Solution,
  registry: Registry,
  boxOf: (id: string) => Box | undefined,
  type: string,
  point: Position,
): { zone: string | undefined; size: Size | undefined } {
  const presentation = presentationOf(registry, type);
  if (registry.getType(type)?.category === "external") return { zone: undefined, size: undefined };
  if (presentation === "zone") {
    const around = zonesAround(solution, registry, boxOf, point, {
      id: "",
      area: area(NESTED_ZONE_SIZE),
    });
    return around[0]
      ? { zone: around[0], size: NESTED_ZONE_SIZE }
      : { zone: undefined, size: undefined };
  }
  const around = zonesAround(solution, registry, boxOf, point);
  const attaches = connectsProperty(registry, type) !== undefined;
  return { zone: attaches ? around.at(-1) : around[0], size: undefined };
}

/** Room inside a zone's frame around what is in it, and for its title. */
const ZONE_PADDING = 24;
const ZONE_TITLE = 52;

/**
 * Grows zones so that their frames hold what is placed in them, innermost first, so that the
 * drawing keeps showing the placement after something is dropped near an edge. Zones never
 * shrink. Gateways attached to a zone may sit on its edge and are left out.
 */
export function fitZones(
  solution: Solution,
  registry: Registry,
  boxOf: (id: string) => Box | undefined,
): Solution {
  const boxes = new Map<string, Box>();
  const current = (id: string) => boxes.get(id) ?? boxOf(id);
  const zones = solution.components
    .filter((component) => isZone(registry, component))
    .map((component) => ({ component, depth: zoneChain(solution, registry, component.id).length }))
    .sort((a, b) => b.depth - a.depth);
  let next = solution;
  for (const { component } of zones) {
    const box = current(component.id);
    if (!box) continue;
    // A card stretched over several zones is held by them together: each holds it from top to
    // bottom, and only the leftmost and the rightmost hold its sides.
    const inside = solution.components
      .filter(
        (member) =>
          isDrawn(registry, member.type) &&
          connectsProperty(registry, member.type) === undefined &&
          (presentationOf(registry, member.type) === "card"
            ? (member.placement ?? []).includes(component.id)
            : member.placement?.[0] === component.id),
      )
      .flatMap((member) => {
        const memberBox = current(member.id);
        if (!memberBox) return [];
        const zones = (member.placement ?? [])
          .map((id) => ({ id, box: current(id) }))
          .filter((entry): entry is { id: string; box: Box } => entry.box !== undefined);
        if (presentationOf(registry, member.type) !== "card" || zones.length < 2) {
          return [{ box: memberBox, left: true, right: true }];
        }
        const xs = zones.map((entry) => entry.box.x);
        return [
          {
            box: memberBox,
            left: box.x === Math.min(...xs),
            right: box.x === Math.max(...xs),
          },
        ];
      });
    if (inside.length === 0) continue;
    const left = Math.min(
      box.x,
      ...inside.filter((m) => m.left).map((m) => m.box.x - ZONE_PADDING),
    );
    const top = Math.min(box.y, ...inside.map((m) => m.box.y - ZONE_TITLE));
    const right = Math.max(
      box.x + box.width,
      ...inside.filter((m) => m.right).map((m) => m.box.x + m.box.width + ZONE_PADDING),
    );
    const bottom = Math.max(
      box.y + box.height,
      ...inside.map((m) => m.box.y + m.box.height + ZONE_PADDING),
    );
    const grown = { x: left, y: top, width: right - left, height: bottom - top };
    if (
      grown.x === box.x &&
      grown.y === box.y &&
      grown.width === box.width &&
      grown.height === box.height
    ) {
      continue;
    }
    boxes.set(component.id, grown);
    next = resizeZone(next, component.id, grown, { x: grown.x, y: grown.y });
  }
  return next;
}

/** Frames from the solution alone, with the usual sizes of cards and gateways. */
export function defaultBoxes(
  solution: Solution,
  registry: Registry,
): (id: string) => Box | undefined {
  const byId = new Map(solution.components.map((component) => [component.id, component]));
  return (id) => {
    const component = byId.get(id);
    if (!component || !isDrawn(registry, component.type)) return undefined;
    const position = component.meta?.position;
    const at = isPosition(position) ? position : { x: 0, y: 0 };
    const presentation = presentationOf(registry, component.type);
    const size =
      presentation === "zone"
        ? zoneSize(component)
        : presentation === "gateway"
          ? GATEWAY_SIZE
          : { ...CARD_SIZE, width: cardWidth(component) ?? CARD_SIZE.width };
    return { x: at.x, y: at.y, ...size };
  };
}

/** Sizes of cards and gateways before React Flow has measured them. */
export const CARD_SIZE: Size = { width: 208, height: 150 };
export const GATEWAY_SIZE: Size = { width: 180, height: 56 };

// Routers

/** The first type of the palette with a trait, which the inspector offers to create. */
export function paletteTypeWith(
  registry: Registry,
  palette: readonly PaletteEntry[],
  presentation: Presentation,
  attachTo?: "component" | "zone",
): string | undefined {
  return palette.find((entry) => {
    if (presentationOf(registry, entry.type) !== presentation) return false;
    if (attachTo === undefined) return true;
    const targets = registry.getType(entry.type)?.traits["traffic-filter"]?.attachTo ?? [];
    return targets.includes(attachTo);
  })?.type;
}

/** The router that serves a zone itself. */
export function routerOf(
  solution: Solution,
  registry: Registry,
  zone: string,
): Component | undefined {
  return solution.components.find(
    (component) =>
      presentationOf(registry, component.type) === "router" &&
      boundIds(component, zonesProperty(registry, component.type)).includes(zone),
  );
}

/** The router a zone uses: its own, or the one of the nearest zone it is placed in. */
export function effectiveRouter(
  solution: Solution,
  registry: Registry,
  zone: string,
): { router: Component; zone: string } | undefined {
  for (const candidate of [zone, ...zoneChain(solution, registry, zone)]) {
    const router = routerOf(solution, registry, candidate);
    if (router) return { router, zone: candidate };
  }
  return undefined;
}

export interface Route {
  readonly destination: string;
  readonly gateway: string;
}

export function routesOf(registry: Registry, router: Component): Route[] {
  const value = router.properties?.[routesProperty(registry, router.type) ?? ""];
  if (!Array.isArray(value)) return [];
  return value.filter(
    (route): route is Route =>
      typeof route === "object" &&
      route !== null &&
      typeof (route as Record<string, unknown>).destination === "string" &&
      typeof (route as Record<string, unknown>).gateway === "string",
  );
}

function componentLabelOf(solution: Solution, id: string): string {
  return solution.components.find((component) => component.id === id)?.label ?? id;
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** A new attachment component (a router or a filter) for a component or zone. */
function addAttachment(
  solution: Solution,
  registry: Registry,
  type: string,
  owner: string,
  properties: Record<string, unknown>,
): { solution: Solution; id: string } {
  const typeLabel = registry.getType(type)?.label ?? type;
  const label = `${componentLabelOf(solution, owner)} ${typeLabel.toLowerCase()}`;
  const id = uniqueId(takenIds(solution), slug(`${owner} ${typeLabel}`) || "attachment");
  const component: Component = { id, type, label, properties };
  return { solution: { ...solution, components: [...solution.components, component] }, id };
}

/**
 * Sets the routes of a zone's own router, creating a router of `type` for the zone when it has
 * none yet.
 */
export function setZoneRoutes(
  solution: Solution,
  registry: Registry,
  zone: string,
  type: string,
  routes: readonly Route[],
): Solution {
  const own = routerOf(solution, registry, zone);
  if (own) {
    const property = routesProperty(registry, own.type);
    return property ? setProperty(solution, own.id, property, [...routes]) : solution;
  }
  const zones = zonesProperty(registry, type);
  const property = routesProperty(registry, type);
  if (!zones || !property) return solution;
  return addAttachment(solution, registry, type, zone, { [zones]: [zone], [property]: [...routes] })
    .solution;
}

/** Takes a zone's own router away: the zone then uses the router of the zone it is in. */
export function removeZoneRouter(solution: Solution, registry: Registry, zone: string): Solution {
  const own = routerOf(solution, registry, zone);
  if (!own) return solution;
  const property = zonesProperty(registry, own.type) as string;
  const zones = boundIds(own, property).filter((id) => id !== zone);
  if (zones.length > 0) return setProperty(solution, own.id, property, zones);
  return { ...solution, components: solution.components.filter((c) => c.id !== own.id) };
}

// Traffic filters

/** The filters attached to a component or zone. */
export function filtersOf(solution: Solution, registry: Registry, target: string): Component[] {
  return solution.components.filter(
    (component) =>
      presentationOf(registry, component.type) === "filter" &&
      boundIds(component, targetsProperty(registry, component.type)).includes(target),
  );
}

/** What a filter is attached to. */
export function filterTargets(registry: Registry, filter: Component): string[] {
  return boundIds(filter, targetsProperty(registry, filter.type));
}

/** The kinds of targets a filter type attaches to. */
export function filterAttachTo(registry: Registry, type: string): readonly string[] {
  return registry.getType(type)?.traits["traffic-filter"]?.attachTo ?? [];
}

export interface Rule {
  readonly [field: string]: unknown;
}

export function rulesOf(registry: Registry, filter: Component): Rule[] {
  const property = rulesProperty(registry, filter.type);
  const value = property ? filter.properties?.[property] : undefined;
  if (Array.isArray(value)) {
    return value.filter((rule): rule is Rule => typeof rule === "object" && rule !== null);
  }
  const schema = property ? registry.getType(filter.type)?.properties[property] : undefined;
  return defaultRules(schema);
}

/** The pack's default rules, which a filter without rules has (under `pack-defaults`). */
function defaultRules(schema: PropertySchema | undefined): Rule[] {
  const value = schema && "default" in schema ? schema.default : undefined;
  return Array.isArray(value) ? value.map((rule) => ({ ...(rule as Rule) })) : [];
}

/** The schema of one rule of a filter type. */
export function ruleSchema(
  registry: Registry,
  type: string,
): Extract<PropertySchema, { type: "array" }>["items"] | undefined {
  const property = rulesProperty(registry, type);
  const schema = property ? registry.getType(type)?.properties[property] : undefined;
  return schema?.type === "array" ? schema.items : undefined;
}

/**
 * Adds a filter of `type` to a component or zone. It starts with its type's default rules,
 * written out so that the player sees them.
 */
export function addFilter(
  solution: Solution,
  registry: Registry,
  type: string,
  target: string,
): { solution: Solution; id: string } {
  const targets = targetsProperty(registry, type);
  const rules = rulesProperty(registry, type);
  if (!targets) return { solution, id: "" };
  const properties: Record<string, unknown> = { [targets]: [target] };
  if (rules) properties[rules] = defaultRules(registry.getType(type)?.properties[rules]);
  return addAttachment(solution, registry, type, target, properties);
}

/** Attaches an existing filter to another component or zone too. */
export function attachFilter(
  solution: Solution,
  registry: Registry,
  filter: string,
  target: string,
): Solution {
  const component = solution.components.find((candidate) => candidate.id === filter);
  const property = component ? targetsProperty(registry, component.type) : undefined;
  if (!component || !property) return solution;
  const current = boundIds(component, property);
  if (current.includes(target)) return solution;
  return setProperty(solution, filter, property, [...current, target]);
}

/**
 * Detaches a filter from a component or zone. A filter attached to nothing else is removed, with
 * the rules of other filters that name it.
 */
export function detachFilter(
  solution: Solution,
  registry: Registry,
  filter: string,
  target: string,
  remove: (solution: Solution, id: string) => Solution,
): Solution {
  const component = solution.components.find((candidate) => candidate.id === filter);
  const property = component ? targetsProperty(registry, component.type) : undefined;
  if (!component || !property) return solution;
  const rest = boundIds(component, property).filter((id) => id !== target);
  return rest.length > 0 ? setProperty(solution, filter, property, rest) : remove(solution, filter);
}

export function setRules(
  solution: Solution,
  registry: Registry,
  filter: string,
  rules: readonly Rule[],
): Solution {
  const component = solution.components.find((candidate) => candidate.id === filter);
  const property = component ? rulesProperty(registry, component.type) : undefined;
  return property ? setProperty(solution, filter, property, [...rules]) : solution;
}

/**
 * What removing a component leaves behind in the network: placements in it, filter rules and
 * routes that name it, and routers and filters attached to nothing once it is gone.
 * `withoutRefs` removes the plain references (`x-component-ref` properties) first.
 */
export function withoutNetworkReferences(
  solution: Solution,
  registry: Registry,
  removed: string,
): { solution: Solution; orphans: string[] } {
  const orphans: string[] = [];
  const components = solution.components.map((component) => {
    let next = component;
    if (next.placement?.includes(removed)) {
      const placement = next.placement.filter((id) => id !== removed);
      const { placement: _old, ...rest } = next;
      next = placement.length > 0 ? { ...rest, placement } : rest;
    }
    const rules = rulesProperty(registry, next.type);
    const ruleList = rules ? next.properties?.[rules] : undefined;
    if (rules && Array.isArray(ruleList)) {
      const kept = ruleList.filter((rule) => (rule as Rule)?.peer !== removed);
      if (kept.length !== ruleList.length) {
        next = { ...next, properties: { ...next.properties, [rules]: kept } };
      }
    }
    const routes = routesProperty(registry, next.type);
    const routeList = routes ? next.properties?.[routes] : undefined;
    if (routes && Array.isArray(routeList)) {
      const kept = routeList.filter((route) => (route as Route)?.destination !== removed);
      if (kept.length !== routeList.length) {
        next = { ...next, properties: { ...next.properties, [routes]: kept } };
      }
    }
    const attachment = zonesProperty(registry, next.type) ?? targetsProperty(registry, next.type);
    if (attachment && boundIds(component, attachment).includes(removed)) {
      if (boundIds(component, attachment).every((id) => id === removed)) orphans.push(next.id);
    }
    return next;
  });
  return { solution: { ...solution, components }, orphans };
}
