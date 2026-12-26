import {
  BaseEdge,
  type Edge,
  EdgeLabelRenderer,
  type EdgeProps,
  getBezierPath,
} from "@xyflow/react";
import type { Verdict } from "solution-validator";
import { pointsOnBezier } from "./edgeGeometry";
import { Icon } from "./icons";

export type ConnectionEdgeData = {
  /** "invoke · https" */
  purpose: string;
  /** The connection's verdict from the latest evaluation, while it is up to date. */
  verdict?: Verdict | undefined;
  /**
   * The data flows from the target to the source, as when a function receives from a queue: the
   * pack marks the action with `flow: "reverse"`. Chevrons on the line point back to the source.
   */
  reverse?: boolean | undefined;
};

export type ConnectionEdgeType = Edge<ConnectionEdgeData, "connection">;

const MARKS = { pass: "check", fail: "cross", undecidable: "question" } as const;

/** Where the chevrons of a reverse connection sit on its line, clear of the label in the middle. */
const FLOW_MARKS = [0.34, 0.66];

/** A connection arrow with its action and, after an evaluation, whether it works. */
export function ConnectionEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  selected,
  data,
}: EdgeProps<ConnectionEdgeType>) {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });
  const verdict = data?.verdict;
  const classes = ["connection-label"];
  if (verdict) classes.push(`verdict-${verdict}`);
  if (selected) classes.push("selected");
  return (
    <>
      <BaseEdge id={id} path={path} {...(markerEnd ? { markerEnd } : {})} />
      {/* A dot where the line starts, so a line from under a card does not seem to start there. */}
      <circle className="connection-start" cx={sourceX} cy={sourceY} r={3.5} />
      {data?.reverse &&
        pointsOnBezier(path, FLOW_MARKS).map((point) => (
          <path
            key={`${point.x},${point.y}`}
            className="connection-flow"
            d="M -5 -4 L 1 0 L -5 4"
            transform={`translate(${point.x} ${point.y}) rotate(${point.angle + 180})`}
          />
        ))}
      <EdgeLabelRenderer>
        <div
          className={classes.join(" ")}
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
        >
          {verdict && <Icon name={MARKS[verdict]} size={11} strokeWidth={3} />}
          {data?.purpose}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
