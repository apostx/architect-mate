import type { PropertySchema, Registry, Solution } from "solution-validator";
import type { PaletteEntry } from "../challenges/challenge";
import { setProperty } from "./solution";

/**
 * Settings of a component that the editor fills in or reads from the pack's schema
 * (design.md §26). The values themselves are judged by SolutionValidator.
 */

type IntegerSchema = Extract<PropertySchema, { type: "integer" }>;

/**
 * Starts the settings that the challenge lists for a new component and that have no default in
 * the pack: an on/off setting, such as an RDS database's TLS only, starts off, and a whole-number
 * setting with a minimum, such as a backup plan's retention, starts at its minimum. Unset, such a
 * setting is undecidable, and the box would show something the model does not say.
 */
export function startSettings(
  solution: Solution,
  registry: Registry,
  palette: readonly PaletteEntry[],
  id: string,
): Solution {
  const component = solution.components.find((candidate) => candidate.id === id);
  const type = component ? registry.getType(component.type) : undefined;
  const listed = palette.find((entry) => entry.type === component?.type)?.properties ?? [];
  if (!component || !type) return solution;
  let next = solution;
  for (const name of listed) {
    const schema = type.properties[name];
    if (!schema || schema.default !== undefined) continue;
    if (component.properties?.[name] !== undefined) continue;
    if (schema.type === "boolean") next = setProperty(next, id, name, false);
    else if (schema.type === "integer" && schema.minimum !== undefined) {
      next = setProperty(next, id, name, schema.minimum);
    }
  }
  return next;
}

/** The unit in a property's title, such as "days" in "Backup retention (days)". */
export function unitOf(title: string): string | undefined {
  return /\(([^()]+)\)\s*$/.exec(title)?.[1];
}

/** A property's title without its unit: "Backup retention" for "Backup retention (days)". */
export function withoutUnit(title: string): string {
  return title.replace(/\s*\([^()]+\)\s*$/, "");
}

/** The range and the default of a number setting, such as "From 0 to 35. The default is 1." */
export function rangeHint(schema: IntegerSchema): string | undefined {
  const { minimum, maximum } = schema;
  const range =
    minimum !== undefined && maximum !== undefined
      ? `From ${minimum} to ${maximum}.`
      : minimum !== undefined
        ? `At least ${minimum}.`
        : maximum !== undefined
          ? `At most ${maximum}.`
          : undefined;
  const fallback = schema.default === undefined ? undefined : `The default is ${schema.default}.`;
  const parts = [range, fallback].filter((part) => part !== undefined);
  return parts.length > 0 ? parts.join(" ") : undefined;
}

/**
 * Reads what the player typed into a number setting. An empty box removes the value, so the pack
 * default applies; without a default, it is not stored either. Anything that is not a whole number
 * within the schema's range is not stored.
 */
export function readInteger(
  text: string,
  schema: IntegerSchema,
): { readonly ok: true; readonly value: number | undefined } | { readonly ok: false } {
  const trimmed = text.trim();
  if (trimmed === "")
    return schema.default === undefined ? { ok: false } : { ok: true, value: undefined };
  if (!/^-?\d+$/.test(trimmed)) return { ok: false };
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value)) return { ok: false };
  if (schema.minimum !== undefined && value < schema.minimum) return { ok: false };
  if (schema.maximum !== undefined && value > schema.maximum) return { ok: false };
  return { ok: true, value };
}
