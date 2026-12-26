import type { Component, Registry, Solution } from "solution-validator";

/**
 * Properties that refer to one other component and that the canvas repeats on the cards
 * (design.md §22, §23). The pack's traits name them, so the game knows no provider.
 */

/**
 * The property that names a component's customer-managed encryption key, from its type's
 * `encryption` trait in the pack; `undefined` for types without one.
 */
export function keyProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits.encryption?.key?.property;
}

/**
 * The property that names the authenticator a component's callers must sign in with (a user
 * pool), from its type's `endpoint.authentication` trait; `undefined` for types without one.
 */
export function authorizerProperty(registry: Registry, type: string): string | undefined {
  return registry.getType(type)?.traits.endpoint?.authentication?.property;
}

function referenceOf(component: Component, property: string | undefined): string | undefined {
  const value = property ? component.properties?.[property] : undefined;
  return typeof value === "string" ? value : undefined;
}

/** The id of the key that encrypts a component, if the player chose one. */
export function keyOf(registry: Registry, component: Component): string | undefined {
  return referenceOf(component, keyProperty(registry, component.type));
}

/** The id of the authenticator that signs in a component's callers, if the player chose one. */
export function authorizerOf(registry: Registry, component: Component): string | undefined {
  return referenceOf(component, authorizerProperty(registry, component.type));
}

/** The components that name `keyId` as their encryption key, in the solution's order. */
export function encryptedWith(
  solution: Solution,
  registry: Registry,
  keyId: string,
): readonly Component[] {
  return solution.components.filter((component) => keyOf(registry, component) === keyId);
}

/** The components whose callers sign in with `authenticatorId`, in the solution's order. */
export function signsInFor(
  solution: Solution,
  registry: Registry,
  authenticatorId: string,
): readonly Component[] {
  return solution.components.filter(
    (component) => authorizerOf(registry, component) === authenticatorId,
  );
}
