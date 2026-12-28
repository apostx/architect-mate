import {
  EVIDENCE_CODES,
  type Evidence,
  type EvidenceCode,
  type Registry,
  type RequirementResult,
  renderMessage,
  type Solution,
} from "solution-validator";
import type { Challenge } from "../challenges/challenge";
import { withoutUnit } from "./settings";

/**
 * Renders the library's evidence for the player. The text comes from the evidence code's
 * template and parameters (SolutionValidator lets consumers render messages from them). The game
 * only changes the wording: component, connection, type and role ids become their labels, and a
 * few templates say "connection" for the library's "intent" and "permission" for "grant". It never
 * adds a reason of its own.
 */

/** Player wording for codes whose library template uses the model's terms. */
const TEMPLATES: Partial<Record<EvidenceCode, string>> = {
  ACCEPTED: "{toType} accepts {purpose} from {fromType}.",
  PURPOSE_MISSING: "The connection states neither an action nor a port.",
  ACTION_REQUIRED: "{to} controls access per action, but the connection states no action.",
  GRANT_FOUND: "{from} has {access} permission on {to}, which allows {action}.",
  GRANT_MISSING: "{from} has no permission on {to} that allows {action}.",
  PROPERTY_ASSUMED: "{component} does not set {property}; the default, {value}, applies.",
  PATH_FOUND: "Works: {path}.",
  PATH_UNDECIDABLE: "A chain exists, {path}, but these connections are undecidable: {intents}.",
  PATH_MISSING: "No chain of working connections leads from {from} to {to}{purpose}.",
  PATH_BYPASSES_VIA: "Works, but not through {via}: {path}.",
  PATH_PRIVATE: "No connection of the chain goes through the internet: {path}.",
  PORT_IMPLIED: "The connection {intent} states no port, and {to} can only be reached on {port}.",
  PORT_NOT_STATED:
    "The connection {intent} states no port, and its target can be reached on more than one, so it is not known whether it uses {port}.",
  NOT_ACCESSIBLE: "Not directly accessible (combinations checked: {pairs}).",
};

/** Backup codes whose `source` is the component itself: its own backups. */
const OWN_BACKUP_TEMPLATES: Partial<Record<EvidenceCode, string>> = {
  BACKUP_SUFFICIENT: "{component} keeps backups as required.",
  BACKUP_OFF: "{component} keeps no backups of its own.",
  POINT_IN_TIME_MISSING: "{component} keeps backups without point-in-time recovery.",
  RETENTION_TOO_SHORT: "{component} keeps backups for {days} days, fewer than {required}.",
  RETENTION_NOT_MODELED: "How long {component} keeps backups is not modeled.",
  BACKUP_COPY_MISSING: "{component} keeps no copy of its backups outside its regions.",
  BACKUP_COPY_UNKNOWN: "Whether {component} keeps its backups outside its regions is not known.",
};

/** Parameters that name a component type. */
const TYPE_PARAMS = new Set(["type", "fromType", "toType"]);
/** Parameters that hold a selector description, such as "role order-store". */
const SELECTOR_PARAMS = new Set(["selector"]);
const SELECTOR_CODES = new Set<EvidenceCode>(["PATH_MISSING"]);
/** Codes whose `rule` parameter is the 0-based index of a filter rule. */
const RULE_CODES = new Set<EvidenceCode>([
  "FILTER_ALLOWS",
  "FILTER_DENIES",
  "FILTER_BASE_ALLOWS",
  "FILTER_BASE_DENIES",
]);

export interface MessageContext {
  readonly registry: Registry;
  readonly challenge: Challenge;
  readonly solution: Solution;
}

export function componentLabel(context: MessageContext, id: string): string {
  const component = context.solution.components.find((candidate) => candidate.id === id);
  return component?.label ?? id;
}

export function typeLabel(context: MessageContext, type: string): string {
  return context.registry.getType(type)?.label ?? type;
}

export function roleLabel(context: MessageContext, role: string): string {
  return context.challenge.task.roles?.find((candidate) => candidate.id === role)?.label ?? role;
}

/** "Orders API → Place order", for a connection. */
export function connectionLabel(context: MessageContext, id: string): string {
  const intent = context.solution.intents?.find((candidate) => candidate.id === id);
  if (!intent) return id;
  return `${componentLabel(context, intent.from)} → ${componentLabel(context, intent.to)}`;
}

/** "A", "A and B", "A, B and C". */
export function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** Abbreviations that are spoken as words, not letter by letter: "a NAT gateway". */
const SPOKEN_AS_WORDS = new Set(["NAT", "DAX"]);

/** "a Lambda function", "an EC2 instance", "an S3 bucket": the article as the name is spoken. */
export function withArticle(name: string): string {
  const first = /^[A-Z0-9]{2,}/.exec(name)?.[0];
  const spelled = first !== undefined && !SPOKEN_AS_WORDS.has(first);
  const vowelSound = spelled ? /^[AEFHILMNORSX]/.test(name) : /^[aeiou]/i.test(name);
  return `${vowelSound ? "an" : "a"} ${name}`;
}

/** Renders a selector description of the library ("type aws.s3 and role order-store"). */
function describeSelector(context: MessageContext, text: string): string {
  const parts = text.split(" and ");
  const rendered = parts.map((part) => {
    const match = /^(id|type|category|trait|role) (\S+)$/.exec(part);
    if (!match) return undefined;
    const [, key, value] = match as unknown as [string, string, string];
    switch (key) {
      case "id":
        return componentLabel(context, value);
      case "type":
        return withArticle(typeLabel(context, value));
      case "category":
        return withArticle(context.registry.getCategory(value)?.label.toLowerCase() ?? value);
      case "role":
        return `the ${roleLabel(context, value).toLowerCase()}`;
      default:
        return `a component with ${value}`;
    }
  });
  return rendered.every((part) => part !== undefined) ? rendered.join(" that is ") : text;
}

/** The chain a `reachable` result is based on (solution-validator#45). */
export type Chain = NonNullable<RequirementResult["chain"]>;

/**
 * "Customers → Orders API → Place order", from a requirement's chain, in the direction the data
 * flows: a step that receives from a queue (`flow: "reverse"`) carries the data from its `to`.
 */
function describeChain(context: MessageContext, chain: Chain): string {
  const first = chain[0];
  if (!first) return "";
  const source = (step: Chain[number]) => (step.flow === "reverse" ? step.to : step.from);
  const target = (step: Chain[number]) => (step.flow === "reverse" ? step.from : step.to);
  return [source(first), ...chain.map(target)].map((id) => componentLabel(context, id)).join(" → ");
}

/** Renders the library's list of `via` selectors ("type aws.lambda, then type aws.dax"). */
function describeVia(context: MessageContext, text: string): string {
  return text
    .split(", then ")
    .map((part) => describeSelector(context, part))
    .join(", then ");
}

function describeValue(
  context: MessageContext,
  code: EvidenceCode,
  name: string,
  value: unknown,
  chain: Chain | undefined,
) {
  // The inspector numbers a filter's rules from 1.
  if (name === "rule" && typeof value === "number" && RULE_CODES.has(code)) return value + 1;
  if (typeof value !== "string") return value;
  if (code === "DEFAULT_FILTER_APPLIES" && name === "type") {
    return inSentence(typeLabel(context, value));
  }
  if (TYPE_PARAMS.has(name)) return typeLabel(context, value);
  if (name === "filter") return filterLabel(context, value);
  if (SELECTOR_PARAMS.has(name) || (SELECTOR_CODES.has(code) && (name === "from" || name === "to")))
    return describeSelector(context, value);
  // The path text names component and connection ids; the chain has them as data.
  if (name === "path") return chain ? describeChain(context, chain) : value;
  if (name === "via") return describeVia(context, value);
  if (name === "purpose") {
    const through = /^(.*) through (.+)$/.exec(value);
    return through ? `${through[1]} through ${describeVia(context, through[2] ?? "")}` : value;
  }
  if (name === "intents") {
    return value
      .split(", ")
      .map((id) => connectionLabel(context, id))
      .join(", ");
  }
  if (name === "components") return labelList(value, (id) => componentLabel(context, id));
  if (name === "role") return roleLabel(context, value);
  if (name === "property") return propertyTitle(context, value);
  if (name === "control") return inSentence(context.registry.getControl(value)?.label ?? value);
  if (context.solution.components.some((component) => component.id === value)) {
    return componentLabel(context, value);
  }
  if (context.solution.intents?.some((intent) => intent.id === value)) {
    return connectionLabel(context, value);
  }
  // Other lists of components, such as the receivers of a queue (MESSAGES_SPLIT).
  const isComponent = (id: string) =>
    context.solution.components.some((component) => component.id === id);
  const items = value.split(LIST_SEPARATOR).filter((_, index) => index % 2 === 0);
  if (items.length > 1 && items.every(isComponent)) {
    return labelList(value, (id) => componentLabel(context, id));
  }
  return value;
}

/** Separators of the library's lists of ids: "a, b" or "a, b and c". Ids contain no spaces. */
const LIST_SEPARATOR = /(, | and )/;

/** A list of ids with each id replaced by its label, keeping the list's separators. */
function labelList(value: string, label: (id: string) => string): string {
  return value
    .split(LIST_SEPARATOR)
    .map((part, index) => (index % 2 === 0 ? label(part) : part))
    .join("");
}

/**
 * A property's title from any type of the challenge's palette, for use inside a sentence: its
 * first letter in lower case, unless it starts with an abbreviation ("KMS key", "Multi-AZ").
 */
function propertyTitle(context: MessageContext, name: string): string {
  for (const entry of context.challenge.palette) {
    const schema = context.registry.getType(entry.type)?.properties[name];
    if (!schema?.title) continue;
    // A number's unit belongs to its value: "does not set backup retention", not "… (days)".
    const numeric = schema.type === "integer" || schema.type === "number";
    return inSentence(numeric ? withoutUnit(schema.title) : schema.title);
  }
  return name;
}

/** A title or label for use inside a sentence: lower case, except abbreviations ("KMS key"). */
export function inSentence(title: string): string {
  return title
    .split(" ")
    .map((word) => (/^[A-Z][a-z]*(-[a-z]+)*$/.test(word) ? word.toLowerCase() : word))
    .join(" ");
}

/**
 * A filter in evidence. A zone stands for its default filter (solution-validator 0.24.0: the
 * evidence after DEFAULT_FILTER_APPLIES names the zone as the filter), so it reads as "the
 * default security group of Orders VPC".
 */
function filterLabel(context: MessageContext, id: string): string {
  const component = context.solution.components.find((candidate) => candidate.id === id);
  const defaultFilter = component
    ? context.registry.getType(component.type)?.traits.zone?.defaultFilter
    : undefined;
  if (!defaultFilter) return componentLabel(context, id);
  return `the default ${inSentence(typeLabel(context, defaultFilter.type))} of ${componentLabel(context, id)}`;
}

/**
 * Renders one piece of evidence. Pass a `reachable` requirement's `chain` with its evidence, so
 * that the path is shown with the player's names.
 */
/** The game's template for a piece of evidence, where its wording differs from the library's. */
function templateFor(evidence: Evidence): string | undefined {
  if (evidence.code === "USES_MAX") {
    // Without matching components the library lists "none".
    return evidence.params.count !== 0
      ? "{count} component(s) match {selector}; at most {max} allowed: {components}."
      : "{count} component(s) match {selector}; at most {max} allowed.";
  }
  if (evidence.code === "PROPERTY_ASSUMED" && evidence.params.value === "[]") {
    // The library writes the value as JSON; an empty list reads better as "none".
    return "{component} does not set {property}; by default it has none.";
  }
  if (
    evidence.params.source !== undefined &&
    evidence.params.source === evidence.params.component
  ) {
    // The component's own backups: "Orders table keeps no backups of Orders table" says it twice.
    if (evidence.code === "RETENTION_TOO_SHORT" && evidence.params.days === 1) {
      return "{component} keeps backups for 1 day, fewer than {required}.";
    }
    const own = OWN_BACKUP_TEMPLATES[evidence.code];
    if (own) return own;
  }
  return TEMPLATES[evidence.code];
}

export function renderEvidence(context: MessageContext, evidence: Evidence, chain?: Chain): string {
  const template = templateFor(evidence) ?? EVIDENCE_CODES[evidence.code]?.template;
  if (!template) return evidence.message;
  const params = Object.fromEntries(
    Object.entries(evidence.params).map(([name, value]) => [
      name,
      describeValue(context, evidence.code, name, value, chain),
    ]),
  );
  const message = renderMessage(template, params as Evidence["params"]);
  // A sentence can start with a parameter that reads in lower case ("the default security group").
  return message.charAt(0).toUpperCase() + message.slice(1);
}
