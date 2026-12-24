/** A term of the shared glossary that walkthrough steps link to (design.md §17). */
export interface GlossaryTerm {
  readonly id: string;
  readonly term: string;
  readonly definition: string;
  /**
   * `false` when the game does not check what the term describes (for example a consistency
   * model): the walkthrough then says so, so that it never claims more than the library checks.
   */
  readonly checked: boolean;
}

export type ParseGlossaryResult =
  | { readonly ok: true; readonly terms: readonly GlossaryTerm[] }
  | { readonly ok: false; readonly errors: readonly string[] };

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/** Validates the glossary file. Never throws. */
export function parseGlossary(input: unknown): ParseGlossaryResult {
  const errors: string[] = [];
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, errors: ["The glossary must be an object."] };
  }
  const record = input as Record<string, unknown>;
  if (record.formatVersion !== 1) errors.push("formatVersion must be 1.");
  if (!Array.isArray(record.terms)) {
    return { ok: false, errors: [...errors, "terms must be an array."] };
  }
  const seen = new Set<string>();
  const terms: GlossaryTerm[] = [];
  record.terms.forEach((entry, index) => {
    const path = `terms[${index}]`;
    if (typeof entry !== "object" || entry === null) {
      errors.push(`${path} must be an object.`);
      return;
    }
    const term = entry as Record<string, unknown>;
    if (!isText(term.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(term.id)) {
      errors.push(`${path}.id must be lowercase kebab case.`);
      return;
    }
    if (seen.has(term.id)) errors.push(`${path}.id ${term.id} is used twice.`);
    seen.add(term.id);
    if (!isText(term.term) || !isText(term.definition)) {
      errors.push(`${path} needs a term and a definition.`);
      return;
    }
    if (term.checked !== undefined && typeof term.checked !== "boolean") {
      errors.push(`${path}.checked must be a boolean.`);
    }
    terms.push({
      id: term.id,
      term: term.term,
      definition: term.definition,
      checked: term.checked !== false,
    });
  });
  return errors.length > 0 ? { ok: false, errors } : { ok: true, terms };
}
