import type { Component, Registry, Solution } from "solution-validator";

/**
 * The property that names a component's customer-managed encryption key, from its type's
 * `encryption` trait in the pack; `undefined` for types without one.
 */
export function keyProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits.encryption?.key?.property;
}

/** The id of the key that encrypts a component, if the player chose one. */
export function keyOf(registry: Registry, component: Component): string | undefined {
  const property = keyProperty(registry, component.type);
  const value = property ? component.properties?.[property] : undefined;
  return typeof value === "string" ? value : undefined;
}

/** The components that name `keyId` as their encryption key, in the solution's order. */
export function encryptedWith(
  solution: Solution,
  registry: Registry,
  keyId: string,
): readonly Component[] {
  return solution.components.filter((component) => keyOf(registry, component) === keyId);
}
