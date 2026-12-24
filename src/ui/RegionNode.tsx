import type { Node, NodeProps } from "@xyflow/react";

export type RegionNodeData = { label: string; kind: string };

export type RegionNodeType = Node<RegionNodeData, "region">;

/** A tinted region behind the components of one provider, or of the internet (regions.ts). */
export function RegionNode({ data }: NodeProps<RegionNodeType>) {
  return (
    <div className={`region-node region-${data.kind}`}>
      <span className="region-node-title">{data.label}</span>
    </div>
  );
}
