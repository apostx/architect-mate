import type { Node, NodeProps } from "@xyflow/react";
import { Icon, iconFor } from "./icons";

export type GatewayNodeData = {
  label: string;
  type: string;
  typeLabel: string;
  /** Where it is: "attached to Orders VPC", "in Public subnet" or "not attached". */
  where: string;
  /** What it reaches privately, for a gateway endpoint: "serves Reports bucket" (design.md §25). */
  serves?: string;
  isNew: boolean;
};

export type GatewayNodeType = Node<GatewayNodeData, "gateway">;

/**
 * A gateway, such as an internet or NAT gateway: a small card. It takes no connections; routes
 * send traffic through it.
 */
export function GatewayNode({ data, selected }: NodeProps<GatewayNodeType>) {
  const classes = ["gateway-node"];
  if (selected) classes.push("selected");
  if (data.isNew) classes.push("is-new");
  return (
    <div className={classes.join(" ")}>
      {data.isNew && <span className="component-node-new">New</span>}
      <span className="gateway-node-icon">
        <Icon name={iconFor(data.type, "network")} size={18} strokeWidth={2} />
      </span>
      <span className="gateway-node-text">
        <span className="gateway-node-label">{data.label}</span>
        <span className="gateway-node-where">{data.where}</span>
        {data.serves && <span className="gateway-node-where">{data.serves}</span>}
      </span>
    </div>
  );
}
