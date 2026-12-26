import type { Component, Intent, PropertySchema, Registry, Solution } from "solution-validator";
import { type Challenge, isPosition, type Position } from "../challenges/challenge";
import { withoutNetworkReferences } from "./network";

/**
 * Editing operations on the player's solution. The editor's state is a SolutionValidator
 * solution; canvas positions live in the components' free-form `meta`. These functions only edit
 * it: whether the result works is decided by the library when the player evaluates.
 */

/** The solution a challenge starts with: its provided components and nothing else. */
export function initialSolution(challenge: Challenge): Solution {
  return {
    schemaVersion: 1,
    packs: [...challenge.task.packs],
    components: (challenge.task.provided ?? []).map((provided) => ({
      id: provided.id,
      type: provided.type,
      ...(provided.label === undefined ? {} : { label: provided.label }),
      ...(provided.properties === undefined ? {} : { properties: { ...provided.properties } }),
      meta: { ...provided.meta },
    })),
    intents: [],
  };
}

/** Ids of the components the challenge provides and locks. */
export function lockedIds(challenge: Challenge): Set<string> {
  return new Set(
    (challenge.task.provided ?? [])
      .filter((provided) => provided.locked === true)
      .map((provided) => provided.id),
  );
}

export function positionOf(component: Component): Position {
  const position = component.meta?.position;
  return isPosition(position) ? { x: position.x, y: position.y } : { x: 0, y: 0 };
}

export function takenIds(solution: Solution): Set<string> {
  return new Set([
    ...solution.components.map((component) => component.id),
    ...(solution.intents ?? []).map((intent) => intent.id),
  ]);
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function uniqueId(taken: Set<string>, base: string): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const id = `${base}-${n}`;
    if (!taken.has(id)) return id;
  }
}

function rounded(position: Position): Position {
  return { x: Math.round(position.x), y: Math.round(position.y) };
}

/**
 * Adds a component of a type at a position. Its id and label come from the type's label
 * ("Lambda function 2", id `lambda-function-2`); the player can rename it.
 */
export function addComponent(
  solution: Solution,
  registry: Registry,
  type: string,
  position: Position,
): { solution: Solution; id: string } {
  const typeLabel = registry.getType(type)?.label ?? type;
  const taken = takenIds(solution);
  let n = solution.components.filter((component) => component.type === type).length + 1;
  while (taken.has(slug(`${typeLabel} ${n}`))) n++;
  const label = `${typeLabel} ${n}`;
  const id = uniqueId(taken, slug(label) || "component");
  const component: Component = { id, type, label, meta: { position: rounded(position) } };
  return { solution: { ...solution, components: [...solution.components, component] }, id };
}

export function updateComponent(
  solution: Solution,
  id: string,
  update: (component: Component) => Component,
): Solution {
  return {
    ...solution,
    components: solution.components.map((component) =>
      component.id === id ? update(component) : component,
    ),
  };
}

export function moveComponent(solution: Solution, id: string, position: Position): Solution {
  return updateComponent(solution, id, (component) => ({
    ...component,
    meta: { ...component.meta, position: rounded(position) },
  }));
}

/** Sets the display name; an empty name falls back to the id. */
export function setLabel(solution: Solution, id: string, label: string): Solution {
  return updateComponent(solution, id, (component) => {
    const { label: _old, ...rest } = component;
    return label.trim() === "" ? rest : { ...rest, label };
  });
}

/** Gives a role to a component, or takes it away. */
export function setRole(solution: Solution, id: string, role: string, on: boolean): Solution {
  return updateComponent(solution, id, (component) => {
    const current = component.roles ?? [];
    const roles = on
      ? [...current.filter((existing) => existing !== role), role]
      : current.filter((existing) => existing !== role);
    const { roles: _old, ...rest } = component;
    return roles.length > 0 ? { ...rest, roles } : rest;
  });
}

/** Sets a property, or removes it when `value` is undefined (the pack default applies then). */
export function setProperty(
  solution: Solution,
  id: string,
  name: string,
  value: unknown,
): Solution {
  return updateComponent(solution, id, (component) => {
    const properties = { ...component.properties };
    if (value === undefined) delete properties[name];
    else properties[name] = value;
    const { properties: _old, ...rest } = component;
    return Object.keys(properties).length > 0 ? { ...rest, properties } : rest;
  });
}

/** Removes references to `removed` from a property value, following its schema. */
function withoutReferences(schema: PropertySchema, value: unknown, removed: string): unknown {
  if (schema.type === "string" && schema["x-component-ref"]) {
    return value === removed ? undefined : value;
  }
  if (schema.type === "array" && Array.isArray(value)) {
    const items = schema.items;
    if (items.type === "string" && items["x-component-ref"]) {
      return value.filter((item) => item !== removed);
    }
    if (items.type === "object") {
      const refFields = Object.entries(items.properties)
        .filter(([, field]) => field.type === "string" && field["x-component-ref"] === true)
        .map(([name]) => name);
      return value.filter(
        (item) =>
          typeof item !== "object" ||
          item === null ||
          !refFields.some((field) => (item as Record<string, unknown>)[field] === removed),
      );
    }
  }
  return value;
}

/**
 * Removes a component, the connections to and from it, and the references to it in other
 * components' properties (for example a permission on a removed table). In a network it also
 * takes it out of placements, filter rules and routes, and removes the routers and filters that
 * were attached only to it (network.ts). Locked components stay.
 */
export function removeComponent(
  solution: Solution,
  registry: Registry,
  id: string,
  locked: ReadonlySet<string>,
): Solution {
  if (locked.has(id)) return solution;
  const network = withoutNetworkReferences(solution, registry, id);
  let next = removeOne(network.solution, registry, id);
  for (const orphan of network.orphans) next = removeComponent(next, registry, orphan, locked);
  return next;
}

function removeOne(solution: Solution, registry: Registry, id: string): Solution {
  const components = solution.components
    .filter((component) => component.id !== id)
    .map((component) => {
      const schemas = registry.getType(component.type)?.properties ?? {};
      if (!component.properties) return component;
      let changed = false;
      const properties: Record<string, unknown> = {};
      for (const [name, value] of Object.entries(component.properties)) {
        const schema = schemas[name];
        const next = schema ? withoutReferences(schema, value, id) : value;
        if (next !== value) changed = true;
        if (next !== undefined) properties[name] = next;
      }
      return changed ? { ...component, properties } : component;
    });
  return {
    ...solution,
    components,
    intents: (solution.intents ?? []).filter((intent) => intent.from !== id && intent.to !== id),
  };
}

/** What a new connection can ask for: the actions the target's type accepts. */
export interface ConnectionOptions {
  /** Actions any `accepts` rule of the target's type names, in rule order. */
  readonly actions: readonly string[];
}

/**
 * The actions to offer for a connection to a target. They come from the target type's `accepts`
 * rules, from any source: the editor does not decide whether the connection works, so the
 * player can draw a wrong one and the library explains why it fails.
 */
export function connectionOptions(registry: Registry, targetType: string): ConnectionOptions {
  const rules = registry.getType(targetType)?.accepts ?? [];
  const actions: string[] = [];
  for (const rule of rules) {
    for (const action of rule.actions ?? []) if (!actions.includes(action)) actions.push(action);
  }
  return { actions };
}

/**
 * Whether a connection with this action carries its data from the target to the source, as a
 * function that receives from a queue does. The pack says so (`flow: "reverse"` on the action);
 * the game only draws it.
 */
export function flowsBack(registry: Registry, action: string): boolean {
  return registry.getAction(action)?.flow === "reverse";
}

/**
 * The ports a connection with this action may use: the ports of the `accepts` rules of the
 * target's type that name the action, in rule order. Rules without ports add none.
 */
export function portsFor(registry: Registry, targetType: string, action: string): string[] {
  const ports: string[] = [];
  for (const rule of registry.getType(targetType)?.accepts ?? []) {
    if (!rule.actions?.includes(action)) continue;
    for (const port of rule.ports ?? []) if (!ports.includes(port)) ports.push(port);
  }
  return ports;
}

/**
 * The port a connection with this action uses when there is only one (API Gateway: https). The
 * library implies such a port itself (solution-validator#43); the editor sets it so that the
 * connection's label shows it. With several, the player chooses: a connection without a port
 * would make a security group that limits ports undecidable.
 */
export function portFor(
  registry: Registry,
  targetType: string,
  action: string,
): string | undefined {
  const ports = portsFor(registry, targetType, action);
  return ports.length === 1 ? ports[0] : undefined;
}

/** Adds a connection with an action and a port (by default, the port the action implies). */
export function addConnection(
  solution: Solution,
  registry: Registry,
  from: string,
  to: string,
  action: string,
  chosenPort?: string,
): { solution: Solution; id: string } {
  const target = solution.components.find((component) => component.id === to);
  const port = chosenPort ?? (target ? portFor(registry, target.type, action) : undefined);
  const existing = (solution.intents ?? []).find(
    (intent) => intent.from === from && intent.to === to && intent.action === action,
  );
  if (existing) {
    // The same connection drawn again: it keeps its id and takes the port chosen now.
    if (existing.port === port || port === undefined) return { solution, id: existing.id };
    return { solution: setConnectionPort(solution, existing.id, port), id: existing.id };
  }
  const id = uniqueId(takenIds(solution), `${from}-to-${to}`);
  const intent: Intent = { id, from, to, action, ...(port === undefined ? {} : { port }) };
  return { solution: { ...solution, intents: [...(solution.intents ?? []), intent] }, id };
}

/**
 * Changes a connection's action. Its port stays when the action allows it; otherwise it becomes
 * the action's first port, so that a connection never lacks one where the target has several.
 */
export function setConnectionAction(
  solution: Solution,
  registry: Registry,
  id: string,
  action: string,
): Solution {
  return {
    ...solution,
    intents: (solution.intents ?? []).map((intent) => {
      if (intent.id !== id) return intent;
      const target = solution.components.find((component) => component.id === intent.to);
      const ports = target ? portsFor(registry, target.type, action) : [];
      const port =
        typeof intent.port === "string" && ports.includes(intent.port) ? intent.port : ports[0];
      const { port: _old, ...rest } = intent;
      return { ...rest, action, ...(port === undefined ? {} : { port }) };
    }),
  };
}

export function setConnectionPort(solution: Solution, id: string, port: string): Solution {
  return {
    ...solution,
    intents: (solution.intents ?? []).map((intent) =>
      intent.id === id ? { ...intent, port } : intent,
    ),
  };
}

export function removeConnection(solution: Solution, id: string): Solution {
  return { ...solution, intents: (solution.intents ?? []).filter((intent) => intent.id !== id) };
}
