import { type ReactNode, useId, useState } from "react";
import type { PropertySchema } from "solution-validator";
import { rangeHint, readInteger, unitOf } from "../game/settings";

type ItemSchema = Extract<PropertySchema, { type: "array" }>["items"];
type ObjectSchema = Extract<ItemSchema, { type: "object" }>;
type FieldSchema = ObjectSchema["properties"][string];
type IntegerSchema = Extract<PropertySchema, { type: "integer" }>;

export interface ComponentOption {
  id: string;
  label: string;
  /** What it is, such as "S3 bucket", shown next to it in a checklist. */
  detail?: string | undefined;
}

/** A value a free-text property or a list of strings may take, such as a region. */
export interface ChoiceOption {
  value: string;
  /** Shown next to it in a checklist, such as "its own region". */
  detail?: string | undefined;
}

interface PropertyEditorProps {
  name: string;
  schema: PropertySchema;
  value: unknown;
  /** Components a reference may point to. */
  components: readonly ComponentOption[];
  /** Shown under a reference with nothing to choose, such as "Add a KMS key first." */
  emptyHint?: string | undefined;
  /** Shown under the pack's help, such as what else the setting needs. */
  note?: string | undefined;
  /**
   * The values the challenge offers for a free-text property (a select) or a list of strings (a
   * checklist), such as regions (design.md §28). Without them, neither can be edited.
   */
  choices?: readonly ChoiceOption[] | undefined;
  /** `undefined` removes the value, so the pack default applies. */
  onChange(value: unknown): void;
}

function defaultOf(schema: PropertySchema): unknown {
  return "default" in schema ? schema.default : undefined;
}

/**
 * An editor generated from a property's schema in the pack. Only the kinds of properties the
 * challenges expose are supported: enumerations, booleans, whole numbers (design.md §26),
 * references to one component, lists of references (a checklist, design.md §25), lists of
 * objects, and free text or lists of strings with values the challenge offers (§28).
 */
export function PropertyEditor({
  name,
  schema,
  value,
  components,
  emptyHint,
  note,
  choices,
  onChange,
}: PropertyEditorProps) {
  const title = schema.title ?? name;
  const effective = value ?? defaultOf(schema);
  const help = schema.description ? <p className="field-help">{schema.description}</p> : null;
  const noteText = note ? <p className="field-help">{note}</p> : null;

  if (schema.type === "string" && schema.enum) {
    return (
      <label className="field">
        <span className="field-label">{title}</span>
        <select
          value={typeof effective === "string" ? effective : ""}
          onChange={(event) => onChange(event.target.value)}
        >
          {schema.enum.map((option) => (
            <option key={option} value={option}>
              {option}
              {option === defaultOf(schema) ? " (default)" : ""}
            </option>
          ))}
        </select>
        {help}
      </label>
    );
  }

  if (schema.type === "string" && !schema["x-component-ref"] && choices) {
    const current = typeof value === "string" ? value : "";
    const known = choices.some((choice) => choice.value === current);
    return (
      <label className="field">
        <span className="field-label">{title}</span>
        <select
          value={current}
          onChange={(event) => onChange(event.target.value === "" ? undefined : event.target.value)}
        >
          {current === "" && <option value="">Not set</option>}
          {!known && current !== "" && <option value={current}>{current}</option>}
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.value}
            </option>
          ))}
        </select>
        {help}
        {noteText}
      </label>
    );
  }

  if (
    schema.type === "array" &&
    schema.items.type === "string" &&
    !schema.items["x-component-ref"] &&
    choices
  ) {
    const chosen = Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
    // A chosen value the challenge does not offer stays listed, so that it can be unchecked.
    const options = [
      ...choices,
      ...chosen
        .filter((item) => !choices.some((choice) => choice.value === item))
        .map((item) => ({ value: item, detail: undefined })),
    ];
    const toggle = (item: string, checked: boolean) => {
      const next = checked ? [...chosen, item] : chosen.filter((other) => other !== item);
      onChange(next.length > 0 ? next : undefined);
    };
    return (
      <fieldset className="field">
        <legend className="field-label">{title}</legend>
        {options.map((option) => (
          <label key={option.value} className="checkbox">
            <input
              type="checkbox"
              checked={chosen.includes(option.value)}
              onChange={(event) => toggle(option.value, event.target.checked)}
            />
            <span>
              {option.value}
              {option.detail && <span className="field-help inline"> · {option.detail}</span>}
            </span>
          </label>
        ))}
        {help}
        {noteText}
      </fieldset>
    );
  }

  if (schema.type === "string" && schema["x-component-ref"]) {
    // Unset is a meaningful choice (for a KMS key: a key the provider manages), so it is offered.
    const current = typeof value === "string" ? value : "";
    const known = current === "" || components.some((component) => component.id === current);
    return (
      <label className="field">
        <span className="field-label">{title}</span>
        <select
          value={current}
          onChange={(event) => onChange(event.target.value === "" ? undefined : event.target.value)}
        >
          <option value="">None (default)</option>
          {!known && <option value={current}>{current}</option>}
          {components.map((component) => (
            <option key={component.id} value={component.id}>
              {component.label}
            </option>
          ))}
        </select>
        {components.length === 0 && emptyHint && <p className="field-help">{emptyHint}</p>}
        {help}
      </label>
    );
  }

  if (schema.type === "boolean") {
    return (
      <div className="field">
        <label className="checkbox">
          <input
            type="checkbox"
            checked={effective === true}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span className="field-label">{title}</span>
        </label>
        {help}
      </div>
    );
  }

  if (schema.type === "integer") {
    return (
      <IntegerField
        title={title}
        schema={schema}
        value={value}
        help={help}
        note={noteText}
        onChange={onChange}
      />
    );
  }

  if (
    schema.type === "array" &&
    schema.items.type === "string" &&
    schema.items["x-component-ref"]
  ) {
    const chosen = Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
    // A chosen component the challenge does not offer stays listed, so that it can be unchecked.
    const options = [
      ...components,
      ...chosen
        .filter((id) => !components.some((component) => component.id === id))
        .map((id) => ({ id, label: id, detail: undefined })),
    ];
    const full = schema.maxItems !== undefined && chosen.length >= schema.maxItems;
    const toggle = (id: string, checked: boolean) => {
      const next = checked ? [...chosen, id] : chosen.filter((item) => item !== id);
      onChange(next.length > 0 ? next : undefined);
    };
    return (
      <fieldset className="field">
        <legend className="field-label">{title}</legend>
        {options.map((option) => {
          const checked = chosen.includes(option.id);
          return (
            <label key={option.id} className="checkbox">
              <input
                type="checkbox"
                checked={checked}
                disabled={!checked && full}
                onChange={(event) => toggle(option.id, event.target.checked)}
              />
              <span>
                {option.label}
                {option.detail && <span className="field-help inline"> · {option.detail}</span>}
              </span>
            </label>
          );
        })}
        {options.length === 0 && emptyHint && <p className="field-help">{emptyHint}</p>}
        {help}
        {noteText}
      </fieldset>
    );
  }

  if (schema.type === "array" && schema.items.type === "object") {
    const items = Array.isArray(value) ? value : [];
    const itemSchema = schema.items;
    const noun = title.replace(/s$/, "").toLowerCase();
    const canAdd = !hasReference(itemSchema) || components.length > 0;
    const cannotAdd = emptyHint ?? "Add another component first.";
    return (
      <fieldset className="field">
        <legend className="field-label">{title}</legend>
        {help}
        {items.length === 0 && <p className="field-empty">None yet.</p>}
        {items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: list items have no identity of their own
          <div className="list-item" key={index}>
            {Object.entries(itemSchema.properties).map(([field, fieldSchema]) => (
              <ItemField
                key={field}
                name={field}
                schema={fieldSchema}
                optional={!itemSchema.required?.includes(field)}
                value={(item as Record<string, unknown>)?.[field]}
                components={components}
                onChange={(next) =>
                  onChange(
                    items.map((current, i) =>
                      i === index ? withField(current, field, next) : current,
                    ),
                  )
                }
              />
            ))}
            <button
              type="button"
              className="link-button danger"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className="secondary-button"
          disabled={!canAdd}
          onClick={() => onChange([...items, newItem(itemSchema, components)])}
        >
          Add {noun}
        </button>
        {!canAdd && <p className="field-help">{cannotAdd}</p>}
      </fieldset>
    );
  }

  return <p className="field-help">{title}: this kind of setting cannot be edited yet.</p>;
}

/**
 * A number box with the unit from the title and the range and the default under it
 * (design.md §26). Only a whole number within the range is stored; while the box holds anything
 * else it is marked invalid, and leaving it shows the stored value again. An empty box, or "Use
 * the default", removes the value, so the pack default applies.
 */
function IntegerField({
  title,
  schema,
  value,
  help,
  note,
  onChange,
}: {
  title: string;
  schema: IntegerSchema;
  value: unknown;
  help: ReactNode;
  note: ReactNode;
  onChange(value: unknown): void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<{ text: string; ok: boolean } | null>(null);
  const stored = typeof value === "number" ? String(value) : "";
  const unit = unitOf(title);
  const hint = rangeHint(schema);
  const invalid = draft !== null && !draft.ok;
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {title}
      </label>
      <div className="number-row">
        <input
          id={id}
          type="number"
          className="number-input"
          inputMode="numeric"
          step={1}
          min={schema.minimum}
          max={schema.maximum}
          placeholder={schema.default === undefined ? undefined : String(schema.default)}
          value={draft?.text ?? stored}
          aria-invalid={invalid || undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(event) => {
            const input = event.target;
            // A number box reports "" for text that is not a number yet, such as "1e".
            if (input.validity.badInput) {
              setDraft({ text: "", ok: false });
              return;
            }
            const read = readInteger(input.value, schema);
            setDraft({ text: input.value, ok: read.ok });
            if (read.ok) onChange(read.value);
          }}
          onBlur={() => setDraft(null)}
        />
        {unit && <span className="number-unit">{unit}</span>}
        {value !== undefined && schema.default !== undefined && (
          <button
            type="button"
            className="link-button number-default"
            onClick={() => {
              setDraft(null);
              onChange(undefined);
            }}
          >
            Use the default
          </button>
        )}
      </div>
      {hint && (
        <p className={invalid ? "field-help invalid" : "field-help"} id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {help}
      {note}
    </div>
  );
}

/** The item with the field set, or without it when the value is undefined. */
function withField(item: unknown, field: string, value: unknown): Record<string, unknown> {
  const { [field]: _, ...rest } = (item ?? {}) as Record<string, unknown>;
  return value === undefined ? rest : { ...rest, [field]: value };
}

function hasReference(schema: ObjectSchema): boolean {
  return Object.values(schema.properties).some(
    (field) => field.type === "string" && field["x-component-ref"] === true,
  );
}

/**
 * A new list item with its fields filled, so that the solution stays valid. Optional free text,
 * such as the filter of an event rule, starts empty.
 */
function newItem(
  schema: ObjectSchema,
  components: readonly ComponentOption[],
): Record<string, unknown> {
  const item: Record<string, unknown> = {};
  for (const [field, fieldSchema] of Object.entries(schema.properties)) {
    if (fieldSchema.type !== "string") continue;
    if (fieldSchema["x-component-ref"]) item[field] = components[0]?.id;
    else if (fieldSchema.enum) item[field] = fieldSchema.enum[0];
    else if (schema.required?.includes(field) ?? true) item[field] = "/";
  }
  return item;
}

function ItemField({
  name,
  schema,
  optional,
  value,
  components,
  onChange,
}: {
  name: string;
  schema: FieldSchema;
  /** The item may leave the field out: clearing its text removes it. */
  optional: boolean;
  value: unknown;
  components: readonly ComponentOption[];
  onChange(value: unknown): void;
}) {
  const title = schema.title ?? name;
  if (schema.type === "boolean") {
    // An on/off field of a list item, such as a Route 53 target's health check. Off removes it,
    // so an item without the field means off, as the pack documents.
    return (
      <label className="checkbox">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked ? true : undefined)}
        />
        <span className="field-label">{title}</span>
      </label>
    );
  }
  if (schema.type !== "string") return null;
  const current = typeof value === "string" ? value : "";
  if (schema["x-component-ref"]) {
    const known = components.some((component) => component.id === current);
    return (
      <label className="field compact">
        <span className="field-label">{title}</span>
        <select value={current} onChange={(event) => onChange(event.target.value)}>
          {!known && <option value={current}>{current || "Choose…"}</option>}
          {components.map((component) => (
            <option key={component.id} value={component.id}>
              {component.label}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (schema.enum) {
    return (
      <label className="field compact">
        <span className="field-label">{title}</span>
        <select value={current} onChange={(event) => onChange(event.target.value)}>
          {schema.enum.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <label className="field compact">
      <span className="field-label">{title}</span>
      <input
        type="text"
        value={current}
        onChange={(event) =>
          onChange(optional && event.target.value === "" ? undefined : event.target.value)
        }
      />
    </label>
  );
}
