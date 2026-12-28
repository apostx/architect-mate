import type { Solution } from "solution-validator";

/** How many steps Undo goes back (design.md §32). */
export const HISTORY_LIMIT = 100;

/**
 * The player's design and the steps around it, for Undo and Redo within the session
 * (design.md §32). Nothing of it is saved.
 */
export interface History {
  readonly past: readonly Solution[];
  readonly present: Solution;
  readonly future: readonly Solution[];
  /** The field the last step typed into: typing on in it stays in that step. */
  readonly typing?: string | undefined;
}

export function startHistory(solution: Solution): History {
  return { past: [], present: solution, future: [] };
}

/**
 * Records a change as a step. Typing in one field is one step: a change that only types on in
 * the field the last step typed into replaces that step's design instead of adding a step.
 */
export function record(history: History, next: Solution): History {
  if (next === history.present) return history;
  const typing = typedField(history.present, next);
  if (typing !== undefined && typing === history.typing) {
    return { ...history, present: next, future: [] };
  }
  return {
    past: [...history.past, history.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
    typing,
  };
}

export function canUndo(history: History): boolean {
  return history.past.length > 0;
}

export function canRedo(history: History): boolean {
  return history.future.length > 0;
}

export function undo(history: History): History {
  const previous = history.past.at(-1);
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redo(history: History): History {
  const [next, ...rest] = history.future;
  if (next === undefined) return history;
  return { past: [...history.past, history.present], present: next, future: rest };
}

type Difference = { readonly kind: "same" | "other" } | { readonly kind: "text"; path: string };

const SAME: Difference = { kind: "same" };
const OTHER: Difference = { kind: "other" };

function isText(value: unknown): boolean {
  return value === undefined || typeof value === "string" || typeof value === "number";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function combine(differences: readonly Difference[]): Difference {
  if (differences.some((difference) => difference.kind === "other")) return OTHER;
  const typed = differences.filter((difference) => difference.kind === "text");
  if (typed.length === 0) return SAME;
  return typed.length === 1 ? (typed[0] as Difference) : OTHER;
}

function difference(before: unknown, after: unknown, path: string): Difference {
  if (before === after) return SAME;
  if (isText(before) && isText(after)) return { kind: "text", path };
  if (Array.isArray(before) && Array.isArray(after)) {
    if (before.length !== after.length) return OTHER;
    return combine(before.map((item, index) => difference(item, after[index], `${path}/${index}`)));
  }
  if (isRecord(before) && isRecord(after)) {
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
    return combine(keys.map((key) => difference(before[key], after[key], `${path}/${key}`)));
  }
  return OTHER;
}

/**
 * The one text or number a change typed into, as a path such as `/components/2/label`, or
 * `undefined` when the change did anything else. Moves are not typing, even along one axis.
 */
export function typedField(before: Solution, after: Solution): string | undefined {
  const changed = difference(before, after, "");
  if (changed.kind !== "text" || changed.path.includes("/meta/")) return undefined;
  return changed.path;
}
