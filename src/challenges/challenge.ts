import {
  type AnalyzeOptions,
  type ComponentType,
  type Finding,
  parseTask,
  type Registry,
  type Task,
} from "solution-validator";
import { isPosition } from "./position";
import { parseWalkthrough, type Walkthrough } from "./walkthrough";

export { isPosition, type Position } from "./position";

/** The challenge format version this game reads. See docs/challenge-format.md. */
export const CHALLENGE_FORMAT_VERSION = 1;

/** A component type the player may add, and the properties the player may edit on it. */
export interface PaletteEntry {
  readonly type: string;
  readonly properties: readonly string[];
  /**
   * For a zone type with a failure domain (a subnet's availability zone): the values the editor
   * offers. New zones get one of them (design.md §21).
   */
  readonly failureDomains?: readonly string[];
  /**
   * For a property that refers to one component (such as a table's KMS key): the component
   * types the editor offers. Without it, every other component is offered (design.md §22).
   */
  readonly references?: Readonly<Record<string, readonly string[]>>;
  /**
   * For a type with a region (its `redundancy` trait binds one) or with backup copy regions (its
   * `backup` trait binds them): the regions the editor offers, for its region, its replica regions
   * and its copy regions. New components get the first as their region (design.md §28).
   */
  readonly regions?: readonly string[];
}

/**
 * A challenge: a SolutionValidator task, which the library validates unchanged, and the
 * game-only content next to it. The task holds the title, the provided components, the roles and
 * the requirements; the game does not repeat them.
 */
export interface Challenge {
  /** The task's id. */
  readonly id: string;
  /** The task's title, or its id. */
  readonly title: string;
  readonly difficulty: string;
  /** One or two sentences for the challenge list. */
  readonly summary: string;
  /** The scenario text, one paragraph per entry. */
  readonly scenario: readonly string[];
  /** The analysis options every evaluation of this challenge uses. */
  readonly analysis: AnalyzeOptions;
  readonly palette: readonly PaletteEntry[];
  readonly task: Task;
  /** The guided walkthrough, when the challenge has one (design.md §17). */
  readonly walkthrough?: Walkthrough;
}

export type ParseChallengeResult =
  | { readonly ok: true; readonly challenge: Challenge }
  | {
      readonly ok: false;
      /** What is wrong with the game-only content. */
      readonly errors: readonly string[];
      /** The library's findings on the task. */
      readonly taskFindings: readonly Finding[];
    };

const ANALYSIS_KEYS = new Set(["level", "assumptions"]);
const CHALLENGE_KEYS = new Set([
  "formatVersion",
  "difficulty",
  "summary",
  "scenario",
  "analysis",
  "palette",
  "task",
  "walkthrough",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function parseAnalysis(value: unknown, errors: string[]): AnalyzeOptions {
  if (!isRecord(value)) {
    errors.push("analysis must be an object.");
    return {};
  }
  for (const key of Object.keys(value)) {
    if (!ANALYSIS_KEYS.has(key)) errors.push(`analysis.${key} is not supported.`);
  }
  const options: { level?: "logical" | "detailed"; assumptions?: "strict" | "pack-defaults" } = {};
  if (value.level !== undefined) {
    if (value.level === "logical" || value.level === "detailed") options.level = value.level;
    else errors.push("analysis.level must be logical or detailed.");
  }
  if (value.assumptions !== undefined) {
    if (value.assumptions === "strict" || value.assumptions === "pack-defaults") {
      options.assumptions = value.assumptions;
    } else {
      errors.push("analysis.assumptions must be strict or pack-defaults.");
    }
  }
  return options;
}

function parsePalette(value: unknown, registry: Registry, errors: string[]): PaletteEntry[] {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push("palette must be a non-empty array.");
    return [];
  }
  const seen = new Set<string>();
  return value.flatMap((entry, index): PaletteEntry[] => {
    const path = `palette[${index}]`;
    if (!isRecord(entry) || !isNonEmptyString(entry.type) || !Array.isArray(entry.properties)) {
      errors.push(`${path} must have a type and a properties array.`);
      return [];
    }
    const type = registry.getType(entry.type);
    if (!type) {
      errors.push(`${path}.type ${entry.type} is not a known component type.`);
      return [];
    }
    if (seen.has(entry.type)) errors.push(`${path}.type ${entry.type} is listed twice.`);
    seen.add(entry.type);
    const properties = entry.properties.filter((name): name is string => {
      if (typeof name === "string" && name in type.properties) return true;
      errors.push(`${path}.properties: ${String(name)} is not a property of ${entry.type}.`);
      return false;
    });
    const references = parseReferences(entry.references, type, properties, registry, path, errors);
    const regions = parseRegions(entry.regions, type, path, errors);
    const base = {
      type: entry.type,
      properties,
      ...(references ? { references } : {}),
      ...(regions ? { regions } : {}),
    };
    if (entry.failureDomains === undefined) return [base];
    const domains = entry.failureDomains;
    if (typeof type.traits.zone?.failureDomain !== "object") {
      errors.push(`${path}.failureDomains: ${entry.type} has no failure domain.`);
      return [base];
    }
    if (
      !Array.isArray(domains) ||
      domains.length === 0 ||
      !domains.every(isNonEmptyString) ||
      new Set(domains).size !== domains.length
    ) {
      errors.push(`${path}.failureDomains must be a non-empty array of different strings.`);
      return [base];
    }
    return [{ ...base, failureDomains: [...domains] }];
  });
}

/**
 * A palette entry's `regions`: different region names, for a type whose pack binds a region or
 * the regions its backups are copied to.
 */
function parseRegions(
  value: unknown,
  type: ComponentType,
  path: string,
  errors: string[],
): string[] | undefined {
  if (value === undefined) return undefined;
  if (typeof type.traits.redundancy?.region !== "object" && !type.traits.backup?.copyRegions) {
    errors.push(`${path}.regions: ${type.id} has no region property.`);
    return undefined;
  }
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(isNonEmptyString) ||
    new Set(value).size !== value.length
  ) {
    errors.push(`${path}.regions must be a non-empty array of different strings.`);
    return undefined;
  }
  return [...value];
}

/**
 * Whether a property refers to one component, is a list of references to components, or is a
 * list of items with a field that refers to one (a Route 53 record's targets).
 */
function refersToComponents(schema: ComponentType["properties"][string] | undefined): boolean {
  if (schema?.type === "string") return schema["x-component-ref"] === true;
  if (schema?.type !== "array") return false;
  const items = schema.items;
  if (items.type === "string") return items["x-component-ref"] === true;
  return (
    items.type === "object" &&
    Object.values(items.properties).some(
      (field) => field.type === "string" && field["x-component-ref"] === true,
    )
  );
}

/** A palette entry's `references`: for editable references and lists of them, the types to offer. */
function parseReferences(
  value: unknown,
  type: ComponentType,
  properties: readonly string[],
  registry: Registry,
  path: string,
  errors: string[],
): Record<string, string[]> | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) {
    errors.push(`${path}.references must be an object.`);
    return undefined;
  }
  const references: Record<string, string[]> = {};
  for (const [name, types] of Object.entries(value)) {
    if (!properties.includes(name) || !refersToComponents(type.properties[name])) {
      errors.push(
        `${path}.references.${name} must name an editable property that refers to a component.`,
      );
      continue;
    }
    if (
      !Array.isArray(types) ||
      types.length === 0 ||
      !types.every((candidate) => isNonEmptyString(candidate) && registry.getType(candidate))
    ) {
      errors.push(`${path}.references.${name} must be a non-empty array of known types.`);
      continue;
    }
    references[name] = [...types];
  }
  return references;
}

/**
 * Validates a challenge file. The task goes through the library's `parseTask`; the game-only
 * content is checked here. `concepts`, the glossary's term ids, are checked against the
 * walkthrough's concepts when given. Never throws for invalid input.
 */
export function parseChallenge(
  input: unknown,
  registry: Registry,
  concepts?: ReadonlySet<string>,
): ParseChallengeResult {
  const errors: string[] = [];
  if (!isRecord(input)) {
    return { ok: false, errors: ["A challenge must be an object."], taskFindings: [] };
  }
  for (const key of Object.keys(input)) {
    if (!CHALLENGE_KEYS.has(key)) errors.push(`${key} is not a challenge field.`);
  }
  if (input.formatVersion !== CHALLENGE_FORMAT_VERSION) {
    errors.push(`formatVersion must be ${CHALLENGE_FORMAT_VERSION}.`);
  }
  if (!isNonEmptyString(input.difficulty)) errors.push("difficulty must be a non-empty string.");
  if (!isNonEmptyString(input.summary)) errors.push("summary must be a non-empty string.");
  const scenario = input.scenario;
  if (!Array.isArray(scenario) || scenario.length === 0 || !scenario.every(isNonEmptyString)) {
    errors.push("scenario must be a non-empty array of paragraphs.");
  }
  const analysis = parseAnalysis(input.analysis, errors);
  const palette = parsePalette(input.palette, registry, errors);

  const parsedTask = parseTask(input.task, registry);
  if (!parsedTask.ok) return { ok: false, errors, taskFindings: parsedTask.findings };
  const task = parsedTask.task;

  const packs = new Set(registry.resolvePacks(task.packs));
  for (const entry of palette) {
    const pack = registry.getType(entry.type)?.pack;
    if (pack !== undefined && !packs.has(pack)) {
      errors.push(`palette type ${entry.type} is from pack ${pack}, which the task does not use.`);
    }
  }
  for (const provided of task.provided ?? []) {
    if (!isPosition(provided.meta?.position)) {
      errors.push(`task.provided ${provided.id} needs meta.position with numeric x and y.`);
    }
  }

  const walkthrough =
    input.walkthrough === undefined
      ? undefined
      : parseWalkthrough(input.walkthrough, task, registry, concepts, errors);

  if (errors.length > 0) return { ok: false, errors, taskFindings: parsedTask.findings };
  return {
    ok: true,
    challenge: {
      id: task.id,
      title: task.title ?? task.id,
      difficulty: input.difficulty as string,
      summary: input.summary as string,
      scenario: scenario as string[],
      analysis,
      palette,
      task,
      ...(walkthrough ? { walkthrough } : {}),
    },
  };
}
