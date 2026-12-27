import type { PropertySchema, Registry, Solution } from "solution-validator";
import type { WalkthroughProblem } from "../challenges/walkthrough";
import type { Evaluation } from "./evaluate";
import {
  componentLabel,
  connectionLabel,
  listOf,
  type MessageContext,
  withArticle,
} from "./messages";
import { unitOf, withoutUnit } from "./settings";

/** What a walkthrough step adds to the previous one, as text, and which ids are new. */
export interface StepChanges {
  readonly changes: readonly string[];
  /** Components and connections that the step adds. */
  readonly newIds: ReadonlySet<string>;
}

type FieldSchema = Extract<PropertySchema, { type: "array" }>["items"];

function describeScalar(
  context: MessageContext,
  schema: FieldSchema | PropertySchema | undefined,
  value: unknown,
): string {
  if (typeof value === "boolean") return value ? "on" : "off";
  // References, and fields such as a filter rule's peer that may name a component.
  if (typeof value === "string" && context.solution.components.some((c) => c.id === value)) {
    return componentLabel(context, value);
  }
  return String(value);
}

/** A property value in words: "Path /orders, Target Place order". */
function describeValue(
  context: MessageContext,
  schema: PropertySchema | undefined,
  value: unknown,
): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return "none";
    const items = schema?.type === "array" ? schema.items : undefined;
    return value
      .map((item) => {
        if (typeof item !== "object" || item === null) return describeScalar(context, items, item);
        const fields = items?.type === "object" ? items.properties : {};
        return Object.entries(item as Record<string, unknown>)
          .map(([name, field]) => {
            const fieldSchema = fields[name];
            return `${fieldSchema?.title ?? name} ${describeScalar(context, fieldSchema, field)}`;
          })
          .join(", ");
      })
      .join("; ");
  }
  return describeScalar(context, schema, value);
}

/**
 * The changes from `previous` to `next`, in words, from the solutions themselves: new
 * components and the zones they are placed in, settings that are new or changed, and new
 * connections, with the new components before the changes to the others. Without `previous`
 * (the first step), the task's provided components are not new.
 */
export function stepChanges(
  registry: Registry,
  context: MessageContext,
  previous: Solution | undefined,
  next: Solution,
): StepChanges {
  const changes: string[] = [];
  const newIds = new Set<string>();
  // The first step starts from the canvas the player starts with: the task's provided components.
  const start = previous?.components ?? context.challenge.task.provided ?? [];
  const before = new Map<
    string,
    {
      placement?: readonly string[];
      roles?: readonly string[];
      properties?: Record<string, unknown>;
    }
  >(start.map((component) => [component.id, component]));
  // New components come first, so that a setting never names a component before it is added
  // ("Customer accounts, a Cognito user pool" before "On Orders API, Authorizer: Customer accounts").
  const ordered = [
    ...next.components.filter((component) => !before.has(component.id)),
    ...next.components.filter((component) => before.has(component.id)),
  ];
  for (const component of ordered) {
    const type = registry.getType(component.type);
    const old = before.get(component.id);
    const label = componentLabel(context, component.id);
    const placement = (component.placement ?? []).map((zone) => componentLabel(context, zone));
    if (!old) {
      newIds.add(component.id);
      const where = placement.length > 0 ? `, in ${listOf(placement)}` : "";
      changes.push(`${label}, ${withArticle(type?.label ?? component.type)}${where}`);
    } else if (JSON.stringify(old.placement ?? []) !== JSON.stringify(component.placement ?? [])) {
      changes.push(
        placement.length > 0
          ? `${label} now runs in ${listOf(placement)}`
          : `${label} is in no zone`,
      );
    }
    for (const role of component.roles ?? []) {
      if (!old?.roles?.includes(role)) {
        const roleLabel = context.challenge.task.roles?.find((r) => r.id === role)?.label ?? role;
        changes.push(`${label} gets the role ${roleLabel}`);
      }
    }
    for (const [name, value] of Object.entries(component.properties ?? {})) {
      if (JSON.stringify(old?.properties?.[name]) === JSON.stringify(value)) continue;
      const schema = type?.properties[name];
      const title = schema?.title ?? name;
      // A number with a unit in its title reads "Backup retention: 7 days".
      const unit = typeof value === "number" ? unitOf(title) : undefined;
      changes.push(
        unit === undefined
          ? `On ${label}, ${title}: ${describeValue(context, schema, value)}`
          : `On ${label}, ${withoutUnit(title)}: ${value} ${unit}`,
      );
    }
  }
  const beforeIntents = new Set((previous?.intents ?? []).map((intent) => intent.id));
  for (const intent of next.intents ?? []) {
    if (beforeIntents.has(intent.id)) continue;
    newIds.add(intent.id);
    const purpose = [intent.action, intent.port].filter((part) => part !== undefined).join(", ");
    changes.push(
      `Connection ${connectionLabel(context, intent.id)}${purpose ? ` (${purpose})` : ""}`,
    );
  }
  return { changes, newIds };
}

/** Whether every requirement of a problem passes in an evaluation; undefined when not evaluated. */
export function problemCovered(
  problem: WalkthroughProblem,
  evaluation: Evaluation | undefined,
): boolean | undefined {
  if (evaluation?.status !== "evaluated") return undefined;
  return problem.requirements.every(
    (id) => evaluation.requirements.find((result) => result.requirement === id)?.verdict === "pass",
  );
}
