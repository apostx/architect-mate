import { Handle, type Node, type NodeProps, NodeResizeControl, Position } from "@xyflow/react";
import { MIN_CARD_WIDTH } from "../game/network";
import { Icon, iconFor } from "./icons";
import type { Chip } from "./ZoneNode";

export type ComponentNodeData = {
  label: string;
  type: string;
  typeLabel: string;
  category: string | undefined;
  /** The category's label in lower case, such as "data store". */
  categoryLabel: string | undefined;
  /** The provider tag in the corner, such as "AWS"; none for parties on the internet. */
  provider: string | undefined;
  /** Labels of the roles the player gave the component. */
  roles: readonly string[];
  locked: boolean;
  /** Added by the walkthrough step shown. */
  isNew: boolean;
  /** Traffic filters attached to it, such as security groups. */
  filters: readonly Chip[];
  /** Where it runs when it is placed in several zones, such as "2 subnets · eu-west-1a, eu-west-1b". */
  spread: string | undefined;
  /** The region it runs in, when it has one (design.md §28). */
  region: string | undefined;
  /** The regions it keeps replicas in, such as a global table's. */
  replicaRegions: readonly string[];
  /** It can be stretched over neighbouring frames. */
  resizable: boolean;
  /** The name of the key that encrypts it, when the player chose one (design.md §22). */
  encryptionKey: string | undefined;
  /** The name of the user pool its callers sign in with, when the player chose one (§23). */
  authorizer: string | undefined;
  /**
   * What uses it, for a key or a user pool: "Encrypts Orders table", "Signs in callers of
   * Orders API".
   */
  notes: readonly string[];
};

export type ComponentNodeType = Node<ComponentNodeData, "component">;

/**
 * A component as a map card, after DomainMap (design.md §18): a strip in its category's color,
 * its icon above its name, its type and category, a tag in the corner, and its roles.
 */
export function ComponentNode({ data, selected }: NodeProps<ComponentNodeType>) {
  const classes = ["component-node", `category-${data.category ?? "unknown"}`];
  if (selected) classes.push("selected");
  if (data.isNew) classes.push("is-new");
  return (
    <div className={classes.join(" ")}>
      {data.resizable &&
        selected &&
        (["left", "right"] as const).map((side) => (
          <NodeResizeControl
            key={side}
            position={side}
            resizeDirection="horizontal"
            minWidth={MIN_CARD_WIDTH}
            className="card-resize nodrag"
          >
            <span className="card-resize-grip" title="Stretch over neighbouring frames" />
          </NodeResizeControl>
        ))}
      <Handle type="target" position={Position.Left} />
      <span className="component-node-strip" aria-hidden="true" />
      {data.isNew && <span className="component-node-new">New</span>}
      {data.locked ? (
        <span className="component-node-tag" title="Provided by the challenge">
          <Icon name="lock" size={10} strokeWidth={2.6} />
          Provided
        </span>
      ) : (
        data.provider && (
          <span className="component-node-tag">
            <Icon name="cloud" size={11} strokeWidth={2.4} />
            {data.provider}
          </span>
        )
      )}
      <span className="component-node-icon">
        <Icon name={iconFor(data.type, data.category)} size={26} strokeWidth={1.8} />
      </span>
      <span className="component-node-label">{data.label}</span>
      <span className="component-node-type">
        {data.typeLabel}
        {data.categoryLabel && ` · ${data.categoryLabel}`}
      </span>
      {data.spread !== undefined && (
        <span className="spread-badge" title="Runs in each of these zones">
          <Icon name="stretch" size={11} strokeWidth={2.4} />
          {data.spread}
        </span>
      )}
      {data.region !== undefined && (
        <span className="region-badge" title={`Runs in ${data.region}`}>
          <Icon name="pin" size={11} strokeWidth={2.4} />
          {data.region}
        </span>
      )}
      {data.replicaRegions.map((region) => (
        <span key={region} className="region-badge replica" title={`Keeps a replica in ${region}`}>
          <Icon name="copy" size={11} strokeWidth={2.4} />
          Replica in {region}
        </span>
      ))}
      {data.encryptionKey !== undefined && (
        <span className="key-badge" title={`Encrypted with ${data.encryptionKey}`}>
          <Icon name="key" size={11} strokeWidth={2.4} />
          {data.encryptionKey}
        </span>
      )}
      {data.authorizer !== undefined && (
        <span className="key-badge" title={`Callers sign in with ${data.authorizer}`}>
          <Icon name="user" size={11} strokeWidth={2.4} />
          {data.authorizer}
        </span>
      )}
      {data.notes.map((note) => (
        <span key={note} className="component-node-note">
          {note}
        </span>
      ))}
      {data.roles.length > 0 && (
        <span className="component-node-roles">
          {data.roles.map((role) => (
            <span key={role} className="role-badge">
              {role}
            </span>
          ))}
        </span>
      )}
      {data.filters.length > 0 && (
        <span className="component-node-filters">
          {data.filters.map((filter) => (
            <span
              key={filter.id}
              className={`filter-badge${filter.isNew ? " is-new" : ""}`}
              title={filter.label}
            >
              <Icon name="shield" size={10} strokeWidth={2.4} />
              {filter.label}
            </span>
          ))}
        </span>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
