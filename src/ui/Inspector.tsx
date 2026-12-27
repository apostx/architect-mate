import type { Component, IntentVerdict, Registry, Solution } from "solution-validator";
import type { Challenge } from "../challenges/challenge";
import { componentLabel, type MessageContext, renderEvidence, withArticle } from "../game/messages";
import { presentationOf } from "../game/network";
import { regionChoices, regionOf, replicaRegionsProperty } from "../game/region";
import {
  connectionOptions,
  flowsBack,
  portsFor,
  setConnectionAction,
  setConnectionPort,
  setLabel,
  setProperty,
  setRole,
} from "../game/solution";
import type { Selection } from "./Canvas";
import { Icon, TypeIcon } from "./icons";
import { FiltersSection, PlacementSection, RoutesSection, usesZones } from "./NetworkSections";
import { PropertyEditor } from "./PropertyEditor";
import { VerdictBadge } from "./VerdictBadge";

interface InspectorProps {
  challenge: Challenge;
  registry: Registry;
  solution: Solution;
  locked: ReadonlySet<string>;
  selection: NonNullable<Selection>;
  /** The connection's result from the latest evaluation, while it is up to date. */
  intentResult: IntentVerdict | undefined;
  onChange(solution: Solution): void;
  onRemove(selection: NonNullable<Selection>): void;
  onClose(): void;
}

/** The selected component's or connection's settings, in a panel over the canvas. */
export function Inspector(props: InspectorProps) {
  return (
    <section className="inspector floating-panel" aria-label="Selection">
      {props.selection.kind === "component" ? (
        <ComponentInspector {...props} id={props.selection.id} />
      ) : (
        <ConnectionInspector {...props} id={props.selection.id} />
      )}
    </section>
  );
}

function CloseButton({ onClose }: { onClose(): void }) {
  return (
    <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
      <Icon name="cross" size={16} strokeWidth={2} />
    </button>
  );
}

function ComponentInspector({
  challenge,
  registry,
  solution,
  locked,
  id,
  onChange,
  onRemove,
  onClose,
}: InspectorProps & { id: string }) {
  const component = solution.components.find((candidate) => candidate.id === id);
  if (!component) return null;
  const type = registry.getType(component.type);
  const isLocked = locked.has(id);
  const entry = challenge.palette.find((candidate) => candidate.type === component.type);
  // Components this one connects to come first, so a new route or permission points at one.
  const targets = new Set(
    (solution.intents ?? []).filter((intent) => intent.from === id).map((intent) => intent.to),
  );
  const rank = (candidate: (typeof solution.components)[number]) =>
    targets.has(candidate.id)
      ? 0
      : registry.getType(candidate.type)?.category === "external"
        ? 2
        : 1;
  const ranked = solution.components
    .filter((candidate) => candidate.id !== id)
    .map((candidate, index) => ({ candidate, index }))
    .sort((a, b) => rank(a.candidate) - rank(b.candidate) || a.index - b.index)
    .map(({ candidate }) => candidate);
  const optionOf = (candidate: Component) => ({
    id: candidate.id,
    label: candidate.label ?? candidate.id,
    detail: registry.getType(candidate.type)?.label,
  });
  const others = ranked.map(optionOf);
  /** The components a property may refer to: the types the challenge names, or every other one. */
  const candidatesFor = (name: string) => {
    const types = entry?.references?.[name];
    return types
      ? ranked.filter((candidate) => types.includes(candidate.type)).map(optionOf)
      : others;
  };
  const emptyHintFor = (name: string) => {
    const types = entry?.references?.[name];
    if (!types) return undefined;
    const labels = types.map((type) => withArticle(registry.getType(type)?.label ?? type));
    return `Add ${labels.join(" or ")} from the palette first.`;
  };
  /** What a gateway's services need besides being chosen: a route to them (design.md §25). */
  const noteFor = (name: string) =>
    type?.traits.gateway?.services?.property === name
      ? "Each subnet that uses them through it needs a route to them: select the subnet and add a route whose destination is one of them."
      : undefined;
  /** Regions offered for its region and replica regions; its own region is marked (§28). */
  const choicesFor = (name: string) => {
    const offered = regionChoices(registry, entry, name);
    if (!offered) return undefined;
    const own =
      replicaRegionsProperty(registry, component.type) === name
        ? regionOf(registry, component)
        : undefined;
    return offered.map((value) => ({
      value,
      detail: value === own ? "its own region" : undefined,
    }));
  };
  const roles = challenge.task.roles ?? [];
  const presentation = presentationOf(registry, component.type);
  const section = { challenge, registry, solution, locked, component, onChange };
  const placed =
    presentation !== "card" ||
    (type?.category !== "external" && usesZones(challenge, registry, solution));

  return (
    <>
      <div className="inspector-header">
        <TypeIcon type={component.type} category={type?.category} />
        <div className="inspector-title">
          <span className="inspector-name">{component.label ?? component.id}</span>
          <span className="inspector-type">{type?.label ?? component.type}</span>
        </div>
        <CloseButton onClose={onClose} />
      </div>
      {type?.description && <p className="inspector-description">{type.description}</p>}

      {isLocked ? (
        <p className="inspector-note">
          <Icon name="lock" size={14} strokeWidth={2.2} /> Provided by the challenge. It cannot be
          changed or removed.
        </p>
      ) : (
        <>
          <label className="field">
            <span className="field-label">Name</span>
            <input
              type="text"
              value={component.label ?? ""}
              placeholder={component.id}
              onChange={(event) => onChange(setLabel(solution, id, event.target.value))}
            />
          </label>

          {placed && <PlacementSection {...section} />}

          {roles.length > 0 && presentation === "card" && (
            <fieldset className="field">
              <legend className="field-label">Role</legend>
              {roles.map((role) => (
                <label key={role.id} className="checkbox">
                  <input
                    type="checkbox"
                    checked={component.roles?.includes(role.id) ?? false}
                    onChange={(event) =>
                      onChange(setRole(solution, id, role.id, event.target.checked))
                    }
                  />
                  <span>
                    {role.label ?? role.id}
                    {role.description && (
                      <span className="field-help inline"> · {role.description}</span>
                    )}
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          {entry?.properties.map((name) => {
            const schema = type?.properties[name];
            if (!schema) return null;
            return (
              <PropertyEditor
                key={name}
                name={name}
                schema={schema}
                value={component.properties?.[name]}
                components={candidatesFor(name)}
                emptyHint={emptyHintFor(name)}
                note={noteFor(name)}
                choices={choicesFor(name)}
                onChange={(value) => onChange(setProperty(solution, id, name, value))}
              />
            );
          })}

          {presentation === "zone" && <RoutesSection {...section} />}
          {presentation === "zone" && <FiltersSection {...section} attachTo="zone" />}
          {presentation === "card" && <FiltersSection {...section} attachTo="component" />}

          <button
            type="button"
            className="link-button danger"
            onClick={() => onRemove({ kind: "component", id })}
          >
            Delete {presentation === "zone" ? "zone" : "component"}
          </button>
        </>
      )}
    </>
  );
}

function ConnectionInspector({
  challenge,
  registry,
  solution,
  id,
  intentResult,
  onChange,
  onRemove,
  onClose,
}: InspectorProps & { id: string }) {
  const intent = solution.intents?.find((candidate) => candidate.id === id);
  if (!intent) return null;
  const target = solution.components.find((component) => component.id === intent.to);
  const actions = target ? connectionOptions(registry, target.type).actions : [];
  const ports =
    target && intent.action ? portsFor(registry, target.type, intent.action) : ([] as string[]);
  const context: MessageContext = { registry, challenge, solution };
  const problems = (intentResult?.checks ?? []).filter((check) => check.verdict !== "pass");

  return (
    <>
      <div className="inspector-header">
        <div className="inspector-title">
          <span className="inspector-name">
            {componentLabel(context, intent.from)} → {componentLabel(context, intent.to)}
          </span>
          <span className="inspector-type">Connection</span>
        </div>
        <CloseButton onClose={onClose} />
      </div>
      <p className="inspector-description">
        What the source asks of the target. Drawing it does not make it work: the settings of both
        components decide that.
      </p>
      <label className="field">
        <span className="field-label">Action</span>
        <select
          value={intent.action ?? ""}
          onChange={(event) =>
            onChange(setConnectionAction(solution, registry, id, event.target.value))
          }
        >
          {intent.action === undefined && <option value="">Choose…</option>}
          {actions.map((action) => (
            <option key={action} value={action}>
              {registry.getAction(action)?.label ?? action}
            </option>
          ))}
        </select>
      </label>
      {intent.action !== undefined && flowsBack(registry, intent.action) && (
        <div className="flow-note">
          <Icon name="queue" size={16} />
          <div>
            <p className="flow-note-title">
              The data flows the other way: from {componentLabel(context, intent.to)} to{" "}
              {componentLabel(context, intent.from)}.
            </p>
            <p className="field-help">
              {componentLabel(context, intent.from)} opens the connection and receives from{" "}
              {componentLabel(context, intent.to)}, so the arrow points to{" "}
              {componentLabel(context, intent.to)}. The chevrons on the line show where the data
              goes.
            </p>
          </div>
        </div>
      )}
      {ports.length > 1 ? (
        <label className="field">
          <span className="field-label">Port</span>
          <select
            value={typeof intent.port === "string" ? intent.port : ""}
            onChange={(event) => onChange(setConnectionPort(solution, id, event.target.value))}
          >
            {(typeof intent.port !== "string" || !ports.includes(intent.port)) && (
              <option value={intent.port === undefined ? "" : String(intent.port)}>
                {intent.port === undefined ? "Choose…" : String(intent.port)}
              </option>
            )}
            {ports.map((port) => (
              <option key={port} value={port}>
                {registry.getPort(port)?.label ?? port}
              </option>
            ))}
          </select>
        </label>
      ) : (
        intent.port !== undefined && (
          <p className="field-help">
            Port:{" "}
            {typeof intent.port === "string"
              ? (registry.getPort(intent.port)?.label ?? intent.port)
              : intent.port}
          </p>
        )
      )}
      {intentResult && (
        <div className="inspector-result">
          <VerdictBadge verdict={intentResult.verdict} kind="connection" />
          {problems.map((check) => (
            <ul key={check.check} className="evidence-list">
              {check.evidence.map((evidence, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: evidence has no id
                <li key={index}>{renderEvidence(context, evidence)}</li>
              ))}
            </ul>
          ))}
        </div>
      )}
      <button
        type="button"
        className="link-button danger"
        onClick={() => onRemove({ kind: "connection", id })}
      >
        Delete connection
      </button>
    </>
  );
}
