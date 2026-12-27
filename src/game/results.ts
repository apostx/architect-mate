import type { RequirementItem, RequirementResult } from "solution-validator";

/**
 * The components to show one by one under a requirement (design.md §27): SolutionValidator's
 * per-component results, when two or more components match. With one, or none, the requirement's
 * own evidence says everything.
 */
export function componentResults(
  result: RequirementResult,
): readonly RequirementItem[] | undefined {
  return result.items && result.items.length > 1 ? result.items : undefined;
}

/** "1 of 2 components meet it.", naming the undecidable ones apart; they neither meet it nor fail. */
export function componentSummary(items: readonly RequirementItem[]): string {
  const met = items.filter((item) => item.verdict === "pass").length;
  const undecidable = items.filter((item) => item.verdict === "undecidable").length;
  const summary = `${met} of ${items.length} components meet it`;
  if (undecidable === 0) return `${summary}.`;
  return `${summary}; ${undecidable} ${undecidable === 1 ? "is" : "are"} undecidable.`;
}
