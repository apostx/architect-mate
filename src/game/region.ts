import type { Component, Registry, Solution } from "solution-validator";
import type { PaletteEntry } from "../challenges/challenge";
import { setProperty } from "./solution";

/**
 * A component's region and the regions it keeps replicas in (design.md §28). The pack's
 * `redundancy` trait names the properties, so the game knows no provider; whether the component
 * survives the loss of a region is SolutionValidator's verdict.
 */

/** The property that holds a type's region, when its `redundancy` trait binds one. */
export function regionProperty(registry: Registry, type: string): string | undefined {
  const region = registry.getType(type)?.traits.redundancy?.region;
  return typeof region === "object" ? region.property : undefined;
}

/** The property that lists the regions a type keeps replicas in, such as a global table's. */
export function replicaRegionsProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits.redundancy?.replicaRegions?.property;
}

/** The region a component runs in, when it is set. */
export function regionOf(registry: Registry, component: Component): string | undefined {
  const property = regionProperty(registry, component.type);
  const value = property ? component.properties?.[property] : undefined;
  return typeof value === "string" ? value : undefined;
}

/** The property that lists the regions a type copies its backups to, such as a backup plan's. */
export function copyRegionsProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits.backup?.copyRegions?.property;
}

/** The regions a component keeps replicas in, in the order the player chose them. */
export function replicaRegionsOf(registry: Registry, component: Component): readonly string[] {
  const property = replicaRegionsProperty(registry, component.type);
  const value = property ? component.properties?.[property] : undefined;
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

/**
 * The values a property's editor offers, when the challenge lists regions for the type: its
 * region, its replica regions and the regions it copies backups to. `undefined` for every other
 * property.
 */
export function regionChoices(
  registry: Registry,
  entry: PaletteEntry | undefined,
  property: string,
): readonly string[] | undefined {
  if (!entry?.regions) return undefined;
  const bound = [
    regionProperty(registry, entry.type),
    replicaRegionsProperty(registry, entry.type),
    copyRegionsProperty(registry, entry.type),
  ];
  return bound.includes(property) ? entry.regions : undefined;
}

/**
 * Gives a component the player adds the first region the challenge lists for its type, as a new
 * subnet gets an availability zone, so that a design is never undecidable for want of a region.
 */
export function startRegion(
  solution: Solution,
  registry: Registry,
  palette: readonly PaletteEntry[],
  id: string,
): Solution {
  const component = solution.components.find((candidate) => candidate.id === id);
  if (!component) return solution;
  const first = palette.find((entry) => entry.type === component.type)?.regions?.[0];
  const property = regionProperty(registry, component.type);
  if (!first || !property || component.properties?.[property] !== undefined) return solution;
  return setProperty(solution, id, property, first);
}
