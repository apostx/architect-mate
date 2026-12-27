import type { PropertySchema, Registry, Solution } from "solution-validator";
import type { PaletteEntry } from "../challenges/challenge";
import { setProperty } from "./solution";

/**
 * Settings of a component that the editor fills in or reads from the pack's schema
 * (design.md §26). The values themselves are judged by SolutionValidator.
 */

type IntegerSchema = Extract<PropertySchema, { type: "integer" }>;

/**
 * Turns off every on/off setting that the challenge lists for a new component and that has no
 * default in the pack, such as an RDS database's TLS only. Unset, such a setting is undecidable,
 * and an unchecked box would show something the model does not say.
 */
export function startSettingsOff(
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
    if (schema?.type !== "boolean" || schema.default !== undefined) continue;
    if (component.properties?.[name] !== undefined) continue;
    next = setProperty(next, id, name, false);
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
 * default applies; anything that is not a whole number within the schema's range is not stored.
 */
export function readInteger(
  text: string,
  schema: IntegerSchema,
): { readonly ok: true; readonly value: number | undefined } | { readonly ok: false } {
  const trimmed = text.trim();
  if (trimmed === "") return { ok: true, value: undefined };
  if (!/^-?\d+$/.test(trimmed)) return { ok: false };
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value)) return { ok: false };
  if (schema.minimum !== undefined && value < schema.minimum) return { ok: false };
  if (schema.maximum !== undefined && value > schema.maximum) return { ok: false };
  return { ok: true, value };
}
