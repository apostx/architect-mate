import { type Node, type NodeProps, NodeResizer } from "@xyflow/react";
import { Icon } from "./icons";

export interface Chip {
  readonly id: string;
  readonly label: string;
  /** Added by the walkthrough step shown. */
  readonly isNew: boolean;
}

export type ZoneNodeData = {
  label: string;
  typeLabel: string;
  /** How deep the zone is nested: 0 for a network such as a VPC. */
  depth: number;
  /** What the zone's routes say, such as "internet → Internet gateway"; none without routers. */
  routes: string | undefined;
  /** Filters attached to the zone, such as network ACLs. */
  filters: readonly Chip[];
  /** The zone's failure domain (availability zone) and the values the player may choose. */
  failureDomain:
    | {
        readonly label: string;
        readonly value: string | undefined;
        readonly choices: readonly string[];
        onChange(value: string): void;
      }
    | undefined;
  /** A card dragged over the canvas would be placed here. */
  dropTarget: boolean;
  isNew: boolean;
  readOnly: boolean;
};

export type ZoneNodeType = Node<ZoneNodeData, "zone">;

/**
 * A zone, such as a VPC or a subnet, drawn as a frame (design.md §20). Components whose center
 * is inside the frame are placed in the zone. Only the header takes the pointer, so the canvas
 * can be panned inside the frame; the header moves the zone with everything in it.
 */
export function ZoneNode({ data, selected }: NodeProps<ZoneNodeType>) {
  const classes = ["zone-node", `zone-depth-${Math.min(data.depth, 2)}`];
  if (selected) classes.push("selected");
  if (data.dropTarget) classes.push("drop-target");
  if (data.isNew) classes.push("is-new");
  return (
    <div className={classes.join(" ")}>
      <NodeResizer isVisible={selected && !data.readOnly} minWidth={220} minHeight={160} />
      <div className="zone-node-header">
        <span className="zone-node-title">
          <span className="zone-node-type">{data.typeLabel}</span>
          <span className="zone-node-label">{data.label}</span>
        </span>
        {data.isNew && <span className="component-node-new zone-new">New</span>}
        {data.failureDomain && (
          <FailureDomainChip {...data.failureDomain} readOnly={data.readOnly} />
        )}
        {data.routes !== undefined && (
          <span className="zone-chip" title="Routes">
            <Icon name="route" size={12} strokeWidth={2.2} />
            {data.routes}
          </span>
        )}
        {data.filters.map((filter) => (
          <span key={filter.id} className={`zone-chip filter-chip${filter.isNew ? " is-new" : ""}`}>
            <Icon name="shield" size={12} strokeWidth={2.2} />
            {filter.label}
          </span>
        ))}
      </div>
      {data.dropTarget && <span className="zone-drop-hint">Drop to place it in {data.label}</span>}
    </div>
  );
}

/** The availability zone in the frame's header, a select while the design can be edited. */
function FailureDomainChip({
  label,
  value,
  choices,
  onChange,
  readOnly,
}: NonNullable<ZoneNodeData["failureDomain"]> & { readOnly: boolean }) {
  if (readOnly || choices.length === 0) {
    return value === undefined ? null : (
      <span className="zone-chip domain-chip" title={label}>
        <Icon name="domain" size={12} strokeWidth={2.2} />
        {value}
      </span>
    );
  }
  return (
    <label className="zone-chip domain-chip domain-select nodrag" title={label}>
      <Icon name="domain" size={12} strokeWidth={2.2} />
      <select
        aria-label={label}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
      >
        {value === undefined && (
          <option value="" disabled>
            {label}: not set
          </option>
        )}
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {choice}
          </option>
        ))}
      </select>
    </label>
  );
}
