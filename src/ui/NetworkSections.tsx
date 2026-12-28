import type { Component, Registry, Solution } from "solution-validator";
import type { Challenge } from "../challenges/challenge";
import { componentLabel, inSentence, type MessageContext } from "../game/messages";
import {
  addFilter,
  attachFilter,
  defaultFilterZone,
  detachFilter,
  effectiveRouter,
  failureDomainChoices,
  failureDomainOf,
  failureDomainProperty,
  filterAttachTo,
  filtersOf,
  filterTargets,
  gatewayZones,
  isNetworkLink,
  type LinkedNetwork,
  linkedNetworks,
  paletteTypeWith,
  presentationOf,
  type Route,
  type Rule,
  removeZoneRouter,
  routerOf,
  routesOf,
  ruleSchema,
  rulesOf,
  type ServedDestination,
  servedDestinations,
  setFailureDomain,
  setRules,
  setZoneRoutes,
  zoneChain,
} from "../game/network";
import { removeComponent, setLabel } from "../game/solution";
import { Icon } from "./icons";

/**
 * The network settings in the inspector (design.md §20): where a component is, the routes of a
 * zone, and the traffic filters (security groups) attached to a component or zone. Everything
 * is read from the types' traits; nothing here decides whether the network works.
 */

interface SectionProps {
  challenge: Challenge;
  registry: Registry;
  solution: Solution;
  locked: ReadonlySet<string>;
  component: Component;
  onChange(solution: Solution): void;
}

function context(props: SectionProps): MessageContext {
  return { registry: props.registry, challenge: props.challenge, solution: props.solution };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Whether the challenge deals with zones at all. */
export function usesZones(challenge: Challenge, registry: Registry, solution: Solution): boolean {
  return (
    paletteTypeWith(registry, challenge.palette, "zone") !== undefined ||
    solution.components.some((component) => presentationOf(registry, component.type) === "zone")
  );
}

/** Where a component, zone or gateway is, and how to change it: by dragging. */
export function PlacementSection(props: SectionProps) {
  const { registry, solution, component } = props;
  const label = (id: string) => componentLabel(context(props), id);
  const presentation = presentationOf(registry, component.type);
  const connects = registry.getType(component.type)?.traits.gateway?.connects !== undefined;
  if (connects) {
    const zones = gatewayZones(registry, component);
    return (
      <div className="field">
        <span className="field-label">Attached to</span>
        <p className="placement-line">
          <Icon name="frame" size={14} strokeWidth={2.2} />
          {zones.length > 0 ? zones.map(label).join(", ") : "Nothing yet"}
        </p>
        <p className="field-help">Drag it onto a network's frame to attach it there.</p>
      </div>
    );
  }
  const byId = new Map(solution.components.map((candidate) => [candidate.id, candidate]));
  const isZone = (id: string) => {
    const zone = byId.get(id);
    return zone !== undefined && presentationOf(registry, zone.type) === "zone";
  };
  /** A zone, the zones it is in, and its failure domain, such as "eu-west-1a". */
  const where = (zone: string) => {
    const chain = zoneChain(solution, registry, zone);
    const own = byId.get(zone);
    const domain = own ? failureDomainOf(registry, own) : undefined;
    return (
      <span className="placement-where">
        <span>
          <strong>{label(zone)}</strong>
          {chain.length > 0 && ` in ${chain.map(label).join(" in ")}`}
        </span>
        {domain !== undefined && <span className="placement-domain">{domain}</span>}
      </span>
    );
  };
  if (presentation === "zone") {
    const chain = zoneChain(solution, registry, component.id);
    return (
      <>
        <div className="field">
          <span className="field-label">Placement</span>
          <p className="placement-line">
            <Icon name="frame" size={14} strokeWidth={2.2} />
            {chain.length > 0 ? where(chain[0] as string) : "Not in a zone"}
          </p>
          <p className="field-help">Drag the frame by its title into another frame to nest it.</p>
        </div>
        <FailureDomainField {...props} />
      </>
    );
  }
  const zones = (component.placement ?? []).filter(isZone);
  return (
    <div className="field">
      <span className="field-label">{zones.length > 1 ? "Runs in" : "Placement"}</span>
      {zones.length === 0 ? (
        <p className="placement-line">
          <Icon name="frame" size={14} strokeWidth={2.2} />
          Not in a zone
        </p>
      ) : (
        <ul className="placement-list">
          {zones.map((zone) => (
            <li key={zone} className="placement-line">
              <Icon name="subnet" size={14} strokeWidth={2.2} />
              {where(zone)}
            </li>
          ))}
        </ul>
      )}
      <p className="field-help">
        Drag it into a frame to place it there. To run it in frames side by side, stretch it by its
        sides over them: it runs in each frame that holds a part of its middle line.
      </p>
    </div>
  );
}

/** A zone's failure domain (a subnet's availability zone), from the values the challenge offers. */
function FailureDomainField(props: SectionProps) {
  const { challenge, registry, solution, component, onChange } = props;
  const property = failureDomainProperty(registry, component.type);
  const choices = failureDomainChoices(registry, challenge.palette, component);
  if (property === undefined || choices.length === 0) return null;
  const schema = registry.getType(component.type)?.properties[property];
  const value = failureDomainOf(registry, component);
  return (
    <label className="field">
      <span className="field-label">{schema?.title ?? property}</span>
      <select
        value={value ?? ""}
        onChange={(event) =>
          onChange(setFailureDomain(solution, registry, component.id, event.target.value))
        }
      >
        {value === undefined && (
          <option value="" disabled>
            Not set
          </option>
        )}
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {choice}
          </option>
        ))}
      </select>
      <p className="field-help">
        What is placed in this frame runs in this {(schema?.title ?? property).toLowerCase()}.
      </p>
    </label>
  );
}

/** The routes of a zone: its own router's, or the ones it uses from the zone it is in. */
export function RoutesSection(props: SectionProps) {
  const { challenge, registry, solution, component, onChange } = props;
  const routerType =
    paletteTypeWith(registry, challenge.palette, "router") ??
    routerOf(solution, registry, component.id)?.type;
  if (!routerType) return null;
  const label = (id: string) => componentLabel(context(props), id);
  const own = routerOf(solution, registry, component.id);
  const effective = effectiveRouter(solution, registry, component.id);
  const routes = own ? routesOf(registry, own) : [];
  // A route goes through a gateway or a network link, such as a peering connection (§31).
  const gateways = solution.components.filter(
    (candidate) =>
      presentationOf(registry, candidate.type) === "gateway" ||
      isNetworkLink(registry, candidate.type),
  );
  const served = servedDestinations(solution, registry, component.id);
  const linked = linkedNetworks(solution, registry, component.id);
  // Network links are in the palette: say how to route to another network.
  const linkType = challenge.palette.find((entry) => isNetworkLink(registry, entry.type))?.type;
  const linkLabel = linkType === undefined ? undefined : registry.getType(linkType)?.label;
  // Gateways that serve buckets or tables are in the palette: say how to route to them.
  const offersServices = challenge.palette.some(
    (entry) => registry.getType(entry.type)?.traits.gateway?.services !== undefined,
  );
  const routerDefinition = registry.getType(routerType);
  const routesSchema =
    routerDefinition?.properties[routerDefinition.traits.router?.routes.property ?? ""];
  const update = (next: Route[]) =>
    onChange(setZoneRoutes(solution, registry, component.id, routerType, next));

  return (
    <fieldset className="field">
      <legend className="field-label">Routes</legend>
      {!own && (
        <p className="field-help">
          {effective
            ? `Uses the routes of ${label(effective.zone)}.`
            : "Local routes only: traffic stays inside the network."}
        </p>
      )}
      {own && routes.length === 0 && (
        <p className="field-help">Local routes only: traffic stays inside the network.</p>
      )}
      {routes.length > 0 && (
        <div className="rule-grid routes">
          <span className="rule-head">Destination</span>
          <span className="rule-head">Gateway</span>
          <span />
          {routes.map((route, index) => (
            <RouteRow
              // biome-ignore lint/suspicious/noArrayIndexKey: routes have no identity of their own
              key={index}
              route={route}
              solution={solution}
              gateways={gateways}
              served={served}
              linked={linked}
              label={label}
              onChange={(next) => update(routes.map((old, i) => (i === index ? next : old)))}
              onRemove={() => update(routes.filter((_, i) => i !== index))}
            />
          ))}
        </div>
      )}
      <div className="field-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={gateways.length === 0}
          onClick={() =>
            update([...routes, { destination: "internet", gateway: gateways[0]?.id ?? "" }])
          }
        >
          Add route
        </button>
        {own && effective && (
          <button
            type="button"
            className="link-button"
            onClick={() => onChange(removeZoneRouter(solution, registry, component.id))}
          >
            Remove route table
          </button>
        )}
      </div>
      {gateways.length === 0 ? (
        <p className="field-help">Add a gateway first: a route sends traffic through one.</p>
      ) : (
        (routesSchema?.description || offersServices || linkLabel) && (
          <p className="field-help">
            {[
              routesSchema?.description,
              offersServices &&
                "A bucket or table is a destination once an endpoint attached to the network serves it.",
              linkLabel &&
                `Another network is a destination once a ${linkLabel} connects it to this one.`,
            ]
              .filter(Boolean)
              .join(" ")}
          </p>
        )
      )}
    </fieldset>
  );
}

function RouteRow({
  route,
  solution,
  gateways,
  served,
  linked,
  label,
  onChange,
  onRemove,
}: {
  route: Route;
  solution: Solution;
  gateways: readonly Component[];
  served: readonly ServedDestination[];
  linked: readonly LinkedNetwork[];
  label(id: string): string;
  onChange(route: Route): void;
  onRemove(): void;
}) {
  const known =
    route.destination === "internet" ||
    served.some((s) => s.service === route.destination) ||
    linked.some((l) => l.network === route.destination);
  const knownGateway = gateways.some((gateway) => gateway.id === route.gateway);
  /**
   * A new destination; a service gets a gateway that serves it and a network a link that
   * connects it, unless the route has one.
   */
  const choose = (destination: string) => {
    const serving =
      served.find((candidate) => candidate.service === destination)?.gateways ??
      linked.find((candidate) => candidate.network === destination)?.links;
    const gateway =
      serving && !serving.includes(route.gateway) ? (serving[0] ?? route.gateway) : route.gateway;
    onChange({ ...route, destination, gateway });
  };
  return (
    <>
      <select
        aria-label="Destination"
        value={route.destination}
        onChange={(event) => choose(event.target.value)}
      >
        <option value="internet">Internet</option>
        {served.length > 0 && (
          <optgroup label="Served by an endpoint">
            {served.map(({ service }) => (
              <option key={service} value={service}>
                {label(service)}
              </option>
            ))}
          </optgroup>
        )}
        {linked.length > 0 && (
          <optgroup label="Linked networks">
            {linked.map(({ network }) => (
              <option key={network} value={network}>
                {label(network)}
              </option>
            ))}
          </optgroup>
        )}
        {!known && (
          <option value={route.destination}>
            {solution.components.some((c) => c.id === route.destination)
              ? label(route.destination)
              : route.destination}
          </option>
        )}
      </select>
      <select
        aria-label="Gateway"
        value={route.gateway}
        onChange={(event) => onChange({ ...route, gateway: event.target.value })}
      >
        {!knownGateway && <option value={route.gateway}>{route.gateway || "Choose…"}</option>}
        {gateways.map((gateway) => (
          <option key={gateway.id} value={gateway.id}>
            {gateway.label ?? gateway.id}
          </option>
        ))}
      </select>
      <RemoveButton label="Remove route" onClick={onRemove} />
    </>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick(): void }) {
  return (
    <button type="button" className="icon-button small" aria-label={label} onClick={onClick}>
      <Icon name="cross" size={14} strokeWidth={2.2} />
    </button>
  );
}

/** The traffic filters of one kind attached to a component or zone, with their rules. */
export function FiltersSection(props: SectionProps & { attachTo: "component" | "zone" }) {
  const { challenge, registry, solution, locked, component, attachTo, onChange } = props;
  const attached = filtersOf(solution, registry, component.id).filter((filter) =>
    filterAttachTo(registry, filter.type).includes(attachTo),
  );
  const filterType =
    paletteTypeWith(registry, challenge.palette, "filter", attachTo) ?? attached[0]?.type;
  if (!filterType) return null;
  const type = registry.getType(filterType);
  const typeLabel = type?.label ?? filterType;
  const defaultZone =
    attachTo === "component"
      ? defaultFilterZone(solution, registry, component.id, filterType)
      : undefined;
  const others = solution.components.filter(
    (candidate) =>
      candidate.type === filterType && !attached.some((filter) => filter.id === candidate.id),
  );
  const remove = (current: Solution, id: string) => removeComponent(current, registry, id, locked);

  return (
    <fieldset className="field">
      <legend className="field-label">{typeLabel}s</legend>
      {attached.length === 0 && (
        <p className="field-help">
          {defaultZone
            ? `None attached, so the default ${inSentence(typeLabel)} of ${componentLabel(context(props), defaultZone.id)} applies. `
            : "None attached. "}
          {type?.description ? `${type.description} ` : ""}
        </p>
      )}
      {attached.map((filter) => {
        const shared = filterTargets(registry, filter).filter((id) => id !== component.id);
        return (
          <div key={filter.id} className="filter-card">
            <div className="filter-card-header">
              <Icon name="shield" size={14} strokeWidth={2.2} />
              <input
                type="text"
                aria-label={`${typeLabel} name`}
                value={filter.label ?? ""}
                placeholder={filter.id}
                onChange={(event) => onChange(setLabel(solution, filter.id, event.target.value))}
              />
              <button
                type="button"
                className="link-button danger"
                onClick={() =>
                  onChange(detachFilter(solution, registry, filter.id, component.id, remove))
                }
              >
                {shared.length > 0 ? "Detach" : "Remove"}
              </button>
            </div>
            {shared.length > 0 && (
              <p className="field-help">
                Also attached to {shared.map((id) => componentLabel(context(props), id)).join(", ")}
                .
              </p>
            )}
            <RulesEditor {...props} filter={filter} />
          </div>
        );
      })}
      <div className="field-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => onChange(addFilter(solution, registry, filterType, component.id).solution)}
        >
          Add {typeLabel.toLowerCase()}
        </button>
        {others.length > 0 && (
          <select
            aria-label={`Attach an existing ${typeLabel.toLowerCase()}`}
            value=""
            onChange={(event) =>
              onChange(attachFilter(solution, registry, event.target.value, component.id))
            }
          >
            <option value="">Attach existing…</option>
            {others.map((filter) => (
              <option key={filter.id} value={filter.id}>
                {filter.label ?? filter.id}
              </option>
            ))}
          </select>
        )}
      </div>
    </fieldset>
  );
}

const ALL_PORTS = "";

/** A filter's rules: one row per rule, from the rule schema of its type. */
function RulesEditor(props: SectionProps & { filter: Component }) {
  const { registry, solution, filter, onChange } = props;
  const schema = ruleSchema(registry, filter.type);
  if (schema?.type !== "object") return null;
  const fields = schema.properties;
  const rules = rulesOf(registry, filter);
  const update = (next: Rule[]) => onChange(setRules(solution, registry, filter.id, next));
  const label = (id: string) => componentLabel(context(props), id);

  // Peers: keywords, then filters, zones and components, as the rule format allows.
  const peerGroups: { label: string; options: { id: string; label: string }[] }[] = [
    {
      label: "Anywhere",
      options: [
        { id: "any", label: "Anything" },
        { id: "internet", label: "The internet" },
      ],
    },
    { label: "Security groups and filters", options: [] },
    { label: "Zones", options: [] },
    { label: "Components", options: [] },
  ];
  for (const candidate of solution.components) {
    const presentation = presentationOf(registry, candidate.type);
    const option = { id: candidate.id, label: candidate.label ?? candidate.id };
    if (presentation === "filter") peerGroups[1]?.options.push(option);
    else if (presentation === "zone") peerGroups[2]?.options.push(option);
    else if (presentation === "card") peerGroups[3]?.options.push(option);
  }

  const newRule = (): Rule => {
    const rule: Record<string, unknown> = {};
    for (const [name, field] of Object.entries(fields)) {
      if (field.type === "string" && field.enum) rule[name] = field.enum[0];
    }
    rule.peer = "any";
    return rule;
  };

  /** The select of one field of a rule: the vocabulary's peer and ports, or an enumeration. */
  function control(rule: Rule, name: string, set: (name: string, value: unknown) => void) {
    const field = fields[name];
    if (!field) return null;
    if (name === "peer") {
      const peer = typeof rule.peer === "string" ? rule.peer : "";
      const known = peerGroups.some((group) => group.options.some((option) => option.id === peer));
      return (
        <select
          className="rule-peer"
          aria-label="Peer"
          value={peer}
          onChange={(event) => set("peer", event.target.value)}
        >
          {!known && <option value={peer}>{label(peer) || "Choose…"}</option>}
          {peerGroups
            .filter((group) => group.options.length > 0)
            .map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            ))}
        </select>
      );
    }
    if (name === "ports") {
      const ports = Array.isArray(rule.ports) ? (rule.ports as unknown[]) : undefined;
      const value = ports ? ports.map(String).join(",") : ALL_PORTS;
      const single = registry.ports.some((port) => port.id === value);
      return (
        <select
          aria-label="Ports"
          value={value}
          onChange={(event) =>
            set(
              "ports",
              event.target.value === ALL_PORTS ? undefined : event.target.value.split(","),
            )
          }
        >
          <option value={ALL_PORTS}>All ports</option>
          {value !== ALL_PORTS && !single && <option value={value}>{value}</option>}
          {registry.ports.map((port) => (
            <option key={port.id} value={port.id}>
              {port.label}
            </option>
          ))}
        </select>
      );
    }
    if (field.type === "string" && field.enum) {
      return (
        <select
          aria-label={field.title ?? capitalize(name)}
          value={typeof rule[name] === "string" ? (rule[name] as string) : ""}
          onChange={(event) => set(name, event.target.value)}
        >
          {field.enum.map((option) => (
            <option key={option} value={option}>
              {capitalize(option)}
            </option>
          ))}
        </select>
      );
    }
    return null;
  }

  return (
    <div className="rules">
      {rules.length === 0 ? (
        <p className="field-help">No rules: its default applies to all traffic.</p>
      ) : (
        <ul className="rule-list">
          {rules.map((rule, index) => {
            const set = (name: string, value: unknown) =>
              update(
                rules.map((old, i) => {
                  if (i !== index) return old;
                  const next: Record<string, unknown> = { ...old };
                  if (value === undefined) delete next[name];
                  else next[name] = value;
                  return next;
                }),
              );
            // A rule reads as a sentence: "Inbound from Orders LB on HTTP".
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: rules have no identity of their own
              <li key={index} className="rule-row">
                <span className="rule-line">
                  <span className="rule-number" title={`Rule ${index + 1}`}>
                    {index + 1}
                  </span>
                  {control(rule, "direction", set)}
                  <span className="rule-word">{rule.direction === "outbound" ? "to" : "from"}</span>
                  {control(rule, "peer", set)}
                  <RemoveButton
                    label="Remove rule"
                    onClick={() => update(rules.filter((_, i) => i !== index))}
                  />
                </span>
                <span className="rule-line indented">
                  <span className="rule-word">on</span>
                  {control(rule, "ports", set)}
                  {control(rule, "effect", set)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className="link-button" onClick={() => update([...rules, newRule()])}>
        <Icon name="plus" size={14} strokeWidth={2.2} /> Add rule
      </button>
    </div>
  );
}
