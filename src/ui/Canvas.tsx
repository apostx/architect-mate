import {
  Background,
  type Connection,
  Controls,
  type EdgeChange,
  MarkerType,
  MiniMap,
  type NodeChange,
  ReactFlow,
  useReactFlow,
} from "@xyflow/react";
import { type DragEvent, type RefObject, useCallback, useMemo, useRef, useState } from "react";
import type { Component, Registry, Solution, Verdict } from "solution-validator";
import type { Challenge, Position } from "../challenges/challenge";
import { componentLabel, listOf, type MessageContext, roleLabel } from "../game/messages";
import {
  type Box,
  CARD_SIZE,
  cardWidth,
  effectiveRouter,
  failureDomainChoices,
  failureDomainOf,
  failureDomainProperty,
  filtersOf,
  fitZones,
  GATEWAY_SIZE,
  gatewayServices,
  gatewayZones,
  isDrawn,
  linkNetworks,
  membersOf,
  paletteTypeWith,
  presentationOf,
  privateEndpointOf,
  resizeComponent,
  routesOf,
  type Size,
  setFailureDomain,
  syncPlacement,
  zoneAtPoint,
  zoneChain,
  zoneForNew,
  zoneSize,
  zonesFor,
} from "../game/network";
import { authorizerOf, encryptedWith, keyOf, signsInFor } from "../game/references";
import { regionOf, replicaRegionsOf } from "../game/region";
import { flowsBack, moveComponent, positionOf } from "../game/solution";
import { ComponentNode, type ComponentNodeType } from "./ComponentNode";
import { ConnectionEdge, type ConnectionEdgeType } from "./ConnectionEdge";
import { GatewayNode, type GatewayNodeType } from "./GatewayNode";
import { usesZones } from "./NetworkSections";
import { RegionNode, type RegionNodeType } from "./RegionNode";
import { regionKind, regionLabel, regionsOf } from "./regions";
import { type Chip, ZoneNode, type ZoneNodeData, type ZoneNodeType } from "./ZoneNode";

export type Selection = { kind: "component" | "connection"; id: string } | null;

/** The drag-and-drop data type the palette uses for a component type id. */
export const DRAG_FORMAT = "application/x-architectmate-type";

const nodeTypes = {
  component: ComponentNode,
  region: RegionNode,
  zone: ZoneNode,
  gateway: GatewayNode,
};

type CanvasNode = ComponentNodeType | RegionNodeType | ZoneNodeType | GatewayNodeType;

/** Arrowheads in their connection's verdict color (styles.css tokens). */
const VERDICT_COLORS: Record<Verdict, string> = {
  pass: "var(--pass)",
  fail: "var(--fail)",
  undecidable: "var(--undecided)",
};

/** Minimap colors by category, the same as the cards' strips (styles.css). */
const MINIMAP_COLORS: Record<string, string> = {
  edge: "#0f7f81",
  compute: "#a8701a",
  "data-store": "#4a57cf",
  external: "#66758a",
  network: "#7a5cc7",
  security: "#b0413e",
  messaging: "#a3367a",
};
const edgeTypes = { connection: ConnectionEdge };

const NONE: ReadonlySet<string> = new Set();

interface CanvasProps {
  challenge: Challenge;
  registry: Registry;
  solution: Solution;
  locked: ReadonlySet<string>;
  selection: Selection;
  /** Connection verdicts of the latest evaluation, while it is up to date. */
  verdicts: ReadonlyMap<string, Verdict>;
  containerRef: RefObject<HTMLDivElement | null>;
  onSelect(selection: Selection): void;
  onChange(solution: Solution): void;
  /** A type dropped from the palette, with the zone it belongs in and a zone's size. */
  onAdd(type: string, position: Position, zone?: string, size?: Size): void;
  onRemove(selection: NonNullable<Selection>): void;
  /** The player drew a connection; the screen asks for its action where needed. */
  onConnect(from: string, to: string, point: { x: number; y: number }): void;
  /** A walkthrough step: nothing can be moved, connected, selected or deleted. */
  readOnly?: boolean;
  /** Components and connections marked as new (a walkthrough step's additions). */
  highlighted?: ReadonlySet<string>;
}

/**
 * The diagram. Nodes are controlled: positions come from the solution's `meta.position`; while a
 * node is dragged its position is kept locally and written back when the drag ends. Adapted from
 * the SolutionValidator demo's canvas.
 */
export function Canvas({
  challenge,
  registry,
  solution,
  locked,
  selection,
  verdicts,
  containerRef,
  onSelect,
  onChange,
  onAdd,
  onRemove,
  onConnect,
  readOnly = false,
  highlighted,
}: CanvasProps) {
  const flow = useReactFlow();
  const [dragging, setDragging] = useState<Record<string, Position>>({});
  const [resizing, setResizing] = useState<Record<string, Size>>({});
  const [measured, setMeasured] = useState<Record<string, Size>>({});
  const [dropTargets, setDropTargets] = useState<ReadonlySet<string>>(NONE);
  const draggingRef = useRef(dragging);
  draggingRef.current = dragging;
  const resizingRef = useRef(resizing);
  resizingRef.current = resizing;
  const pointer = useRef({ x: 0, y: 0 });
  // Cards can be stretched over frames only where there are frames.
  const zonesInUse = usesZones(challenge, registry, solution);

  /** Where a drawn component is on the canvas, in a solution, with the sizes given. */
  const boxIn = useCallback(
    (current: Solution, overrides: Record<string, Position>, sizes: Record<string, Size>) => {
      const byId = new Map(current.components.map((component) => [component.id, component]));
      return (id: string): Box | undefined => {
        const component = byId.get(id);
        if (!component || !isDrawn(registry, component.type)) return undefined;
        const position = overrides[id] ?? positionOf(component);
        const presentation = presentationOf(registry, component.type);
        if (presentation === "zone") return { ...position, ...(sizes[id] ?? zoneSize(component)) };
        const fallback = presentation === "gateway" ? GATEWAY_SIZE : CARD_SIZE;
        const height = measured[id]?.height ?? fallback.height;
        // A stretched card's width is its own; while it is being stretched, the new one counts.
        const width =
          sizes[id]?.width ??
          (presentation === "card" ? cardWidth(component) : undefined) ??
          measured[id]?.width ??
          fallback.width;
        return { ...position, width, height };
      };
    },
    [registry, measured],
  );

  const nodes = useMemo<CanvasNode[]>(() => {
    const context: MessageContext = { registry, challenge, solution };
    const boxOf = boxIn(solution, dragging, resizing);
    const label = (id: string) => componentLabel(context, id);
    const chips = (target: string): Chip[] =>
      filtersOf(solution, registry, target).map((filter) => ({
        id: filter.id,
        label: filter.label ?? filter.id,
        isNew: highlighted?.has(filter.id) ?? false,
      }));
    const showRoutes =
      paletteTypeWith(registry, challenge.palette, "router") !== undefined ||
      solution.components.some((c) => presentationOf(registry, c.type) === "router");
    const routesText = (zone: string): string | undefined => {
      if (!showRoutes) return undefined;
      const effective = effectiveRouter(solution, registry, zone);
      if (!effective) return "Local routes only";
      if (effective.zone !== zone) return `Routes of ${label(effective.zone)}`;
      const routes = routesOf(registry, effective.router);
      if (routes.length === 0) return "Local routes only";
      return routes
        .map((route) => {
          const known = solution.components.some((c) => c.id === route.destination);
          return `${known ? label(route.destination) : route.destination} → ${label(route.gateway)}`;
        })
        .join(", ");
    };
    const isNew = (id: string) => highlighted?.has(id) ?? false;
    const selected = (id: string) => selection?.kind === "component" && selection.id === id;
    const byId = new Map(solution.components.map((component) => [component.id, component]));
    /** A zone's availability zone, which the player chooses in its header (design.md §21). */
    const domainOf = (component: Component): ZoneNodeData["failureDomain"] => {
      const property = failureDomainProperty(registry, component.type);
      if (property === undefined) return undefined;
      const choices = failureDomainChoices(registry, challenge.palette, component);
      const value = failureDomainOf(registry, component);
      if (choices.length === 0 && value === undefined) return undefined;
      return {
        label: registry.getType(component.type)?.properties[property]?.title ?? property,
        value,
        choices,
        onChange: (next) => onChange(setFailureDomain(solution, registry, component.id, next)),
      };
    };
    /** Where a card stretched over several zones runs, such as "2 subnets · eu-west-1a, eu-west-1b". */
    const spreadOf = (component: Component): string | undefined => {
      const zones = (component.placement ?? [])
        .map((id) => byId.get(id))
        .filter(
          (zone): zone is Component =>
            zone !== undefined && presentationOf(registry, zone.type) === "zone",
        );
      if (zones.length < 2) return undefined;
      const types = new Set(zones.map((zone) => zone.type));
      const typeLabel =
        types.size === 1 ? registry.getType(zones[0]?.type ?? "")?.label : undefined;
      const count = `${zones.length} ${typeLabel ? `${typeLabel.toLowerCase()}s` : "zones"}`;
      const domains = zones.map((zone) => failureDomainOf(registry, zone));
      if (domains.some((domain) => domain === undefined)) return count;
      return `${count} · ${[...new Set(domains)].join(", ")}`;
    };

    /**
     * The key that encrypts a card and the user pool that signs in its callers, for a key or a
     * user pool what uses it, for an interface endpoint what it reaches, and for a network link
     * the networks it connects (design.md §22, §23, §30, §31).
     */
    const referencesOf = (component: Component) => {
      const key = keyOf(registry, component);
      const authorizer = authorizerOf(registry, component);
      const labels = (others: readonly Component[]) => others.map((other) => label(other.id));
      const encrypted = labels(encryptedWith(solution, registry, component.id));
      const signedIn = labels(signsInFor(solution, registry, component.id));
      const endpoint = privateEndpointOf(registry, component);
      const reached = endpoint ? endpoint.services.map((id) => label(id)) : [];
      const connected = linkNetworks(registry, component).map((id) => label(id));
      return {
        encryptionKey: key === undefined ? undefined : label(key),
        authorizer: authorizer === undefined ? undefined : label(authorizer),
        notes: [
          ...(encrypted.length > 0 ? [`Encrypts ${listOf(encrypted)}`] : []),
          ...(signedIn.length > 0 ? [`Signs in callers of ${listOf(signedIn)}`] : []),
          // An interface endpoint: what it reaches and its private DNS (design.md §30).
          ...(reached.length > 0 ? [`Reaches ${listOf(reached)}`] : []),
          ...(endpoint?.privateDns === undefined
            ? []
            : [`Private DNS ${endpoint.privateDns ? "on" : "off"}`]),
          // A network link: the networks it connects (design.md §31).
          ...(connected.length > 0 ? [`Connects ${listOf(connected)}`] : []),
        ],
      };
    };

    const zones: ZoneNodeType[] = [];
    const gateways: GatewayNodeType[] = [];
    const cards: ComponentNodeType[] = [];
    for (const component of solution.components) {
      const type = registry.getType(component.type);
      const presentation = presentationOf(registry, component.type);
      const box = boxOf(component.id);
      if (!box) continue;
      const position = { x: box.x, y: box.y };
      if (presentation === "zone") {
        const depth = zoneChain(solution, registry, component.id).length;
        zones.push({
          id: component.id,
          type: "zone",
          position,
          width: box.width,
          height: box.height,
          // A zone's size is its own; React Flow needs it as measured before it can be dragged.
          measured: { width: box.width, height: box.height },
          zIndex: -50 + depth,
          dragHandle: ".zone-node-header",
          style: { pointerEvents: "none" },
          connectable: false,
          selected: selected(component.id),
          deletable: !readOnly && !locked.has(component.id),
          data: {
            label: component.label ?? component.id,
            typeLabel: type?.label ?? component.type,
            depth,
            routes: routesText(component.id),
            filters: chips(component.id),
            failureDomain: domainOf(component),
            dropTarget: dropTargets.has(component.id),
            isNew: isNew(component.id),
            readOnly,
          },
        });
      } else if (presentation === "gateway") {
        const attached = gatewayZones(registry, component);
        const connects = type?.traits.gateway?.connects !== undefined;
        const zone = connects ? attached[0] : zoneChain(solution, registry, component.id)[0];
        const services = gatewayServices(registry, component).filter((service) =>
          solution.components.some((candidate) => candidate.id === service),
        );
        gateways.push({
          id: component.id,
          type: "gateway",
          position,
          ...(measured[component.id] ? { measured: measured[component.id] } : {}),
          zIndex: 1,
          connectable: false,
          selected: selected(component.id),
          deletable: !readOnly && !locked.has(component.id),
          data: {
            label: component.label ?? component.id,
            type: component.type,
            typeLabel: type?.label ?? component.type,
            where: zone
              ? `${connects ? "attached to" : "in"} ${label(zone)}`
              : connects
                ? "not attached"
                : "not in a zone",
            ...(services.length > 0 ? { serves: `serves ${listOf(services.map(label))}` } : {}),
            isNew: isNew(component.id),
          },
        });
      } else {
        const kind = regionKind(registry, component.type);
        const placeable = type?.category !== "external" && !locked.has(component.id);
        cards.push({
          id: component.id,
          type: "component",
          position,
          // Cards have a width of their own, so that they can be stretched over frames.
          width: box.width,
          ...(measured[component.id]
            ? {
                measured: {
                  width: box.width,
                  height: measured[component.id]?.height ?? box.height,
                },
              }
            : {}),
          zIndex: 1,
          selected: selected(component.id),
          deletable: !readOnly && !locked.has(component.id),
          data: {
            label: component.label ?? component.id,
            type: component.type,
            typeLabel: type?.label ?? component.type,
            category: type?.category,
            categoryLabel: type
              ? registry.getCategory(type.category)?.label.toLowerCase()
              : undefined,
            provider: kind && kind !== "internet" ? regionLabel(kind) : undefined,
            roles: (component.roles ?? []).map((role) => roleLabel(context, role)),
            locked: locked.has(component.id),
            isNew: isNew(component.id),
            filters: chips(component.id),
            spread: spreadOf(component),
            region: regionOf(registry, component),
            replicaRegions: replicaRegionsOf(registry, component),
            resizable: !readOnly && placeable && zonesInUse,
            ...referencesOf(component),
          },
        });
      }
    }
    zones.sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
    // Regions follow the components while they are dragged.
    const regions = regionsOf(
      solution,
      registry,
      (id) => {
        const box = boxOf(id);
        return box ? { x: box.x, y: box.y } : { x: 0, y: 0 };
      },
      (id) => {
        const box = boxOf(id);
        return box ? { width: box.width, height: box.height } : undefined;
      },
    ).map(
      (region): RegionNodeType => ({
        id: region.id,
        type: "region",
        position: { x: region.x, y: region.y },
        width: region.width,
        height: region.height,
        // Known sizes, so that React Flow does not measure the frames again on every render.
        measured: { width: region.width, height: region.height },
        // Below the zones and the connections, which React Flow draws under the nodes.
        zIndex: -100,
        draggable: false,
        selectable: false,
        connectable: false,
        deletable: false,
        focusable: false,
        style: { pointerEvents: "none" },
        data: { label: region.label, kind: region.kind },
      }),
    );
    return [...regions, ...zones, ...gateways, ...cards];
  }, [
    solution,
    registry,
    challenge,
    dragging,
    resizing,
    measured,
    selection,
    locked,
    readOnly,
    highlighted,
    dropTargets,
    boxIn,
    onChange,
    zonesInUse,
  ]);

  const edges = useMemo<ConnectionEdgeType[]>(
    () =>
      (solution.intents ?? []).map((intent) => {
        const verdict = verdicts.get(intent.id);
        return {
          id: intent.id,
          type: "connection",
          source: intent.from,
          target: intent.to,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 18,
            height: 18,
            color: verdict ? VERDICT_COLORS[verdict] : "var(--edge)",
          },
          className: [
            verdict ? `verdict-${verdict}` : "",
            highlighted?.has(intent.id) ? "is-new" : "",
          ]
            .filter(Boolean)
            .join(" "),
          selected: selection?.kind === "connection" && selection.id === intent.id,
          data: {
            purpose: [intent.action, intent.port].filter((part) => part !== undefined).join(" · "),
            verdict,
            reverse: intent.action !== undefined && flowsBack(registry, intent.action),
          },
        };
      }),
    [solution.intents, verdicts, selection, highlighted, registry],
  );

  const byId = useMemo(
    () => new Map(solution.components.map((component) => [component.id, component])),
    [solution.components],
  );

  function isZone(component: Component | undefined): boolean {
    return component !== undefined && presentationOf(registry, component.type) === "zone";
  }

  /** The zones the dragged or stretched component would be placed in, for the drop highlight. */
  function zonesUnder(
    id: string,
    overrides: Record<string, Position>,
    sizes: Record<string, Size>,
  ): ReadonlySet<string> {
    const boxOf = boxIn(solution, overrides, sizes);
    const box = boxOf(id);
    if (!box) return NONE;
    const component = byId.get(id);
    if (registry.getType(component?.type ?? "")?.category === "external") return NONE;
    const excluded = new Set([id, ...(isZone(component) ? membersOf(solution, registry, id) : [])]);
    excluded.delete(id);
    const rest = {
      ...solution,
      components: solution.components.filter((c) => !excluded.has(c.id)),
    };
    // The same rule as on release: a zone only goes into larger ones, a gateway onto a network,
    // and a card into every frame it is stretched over.
    return new Set(zonesFor(rest, registry, boxOf, id));
  }

  function onNodesChange(changes: NodeChange<CanvasNode>[]) {
    let next = solution;
    const overrides = { ...draggingRef.current };
    const sizes = { ...resizingRef.current };
    let settled = false;
    let dragged: string | undefined;
    let stretched: string | undefined;
    for (const change of changes) {
      // Regions are drawn from the components; their own changes carry nothing to keep.
      if (change.type !== "add" && change.id.startsWith("region:")) continue;
      if (change.type === "position") {
        const component = byId.get(change.id);
        if (change.position && component) {
          overrides[change.id] = change.position;
          // Moving a zone moves what is in it.
          if (change.dragging && isZone(component)) {
            const origin = positionOf(component);
            const dx = change.position.x - origin.x;
            const dy = change.position.y - origin.y;
            for (const member of membersOf(solution, registry, change.id)) {
              const inner = byId.get(member);
              if (!inner) continue;
              const base = positionOf(inner);
              overrides[member] = { x: base.x + dx, y: base.y + dy };
            }
          }
          if (change.dragging) dragged = change.id;
        }
        if (change.dragging === false) {
          const moved = [
            change.id,
            ...(isZone(component) ? membersOf(solution, registry, change.id) : []),
          ];
          for (const id of moved) {
            const position = overrides[id];
            if (position) next = moveComponent(next, id, position);
            delete overrides[id];
          }
          settled = true;
        }
      } else if (change.type === "dimensions" && change.dimensions) {
        const { width, height } = change.dimensions;
        if (change.resizing !== undefined) {
          sizes[change.id] = { width, height };
          if (change.resizing) stretched = change.id;
          if (change.resizing === false) {
            next = resizeComponent(
              next,
              registry,
              change.id,
              { width, height },
              overrides[change.id],
            );
            delete sizes[change.id];
            delete overrides[change.id];
            settled = true;
          }
        } else {
          // React Flow needs every node measured before it can be dragged.
          setMeasured((current) =>
            current[change.id]?.width === width && current[change.id]?.height === height
              ? current
              : { ...current, [change.id]: { width, height } },
          );
        }
      } else if (change.type === "remove") {
        onRemove({ kind: "component", id: change.id });
      }
    }
    // Several calls can come before the next render; the refs carry the latest state to them.
    if (changes.some((change) => change.type === "position" || change.type === "dimensions")) {
      draggingRef.current = overrides;
      resizingRef.current = sizes;
      setDragging(overrides);
      setResizing(sizes);
    }
    if (dragged) setDropTargets(zonesUnder(dragged, overrides, sizes));
    else if (stretched && presentationOf(registry, byId.get(stretched)?.type ?? "") === "card") {
      setDropTargets(zonesUnder(stretched, overrides, sizes));
    } else if (settled) setDropTargets(NONE);
    // The drawing decides where things are: a card dropped in a subnet is placed in it.
    if (settled) {
      next = syncPlacement(next, registry, boxIn(next, overrides, sizes), locked);
      next = fitZones(next, registry, boxIn(next, overrides, sizes));
      // Grown frames may now hold other components: placement follows the final drawing.
      next = syncPlacement(next, registry, boxIn(next, overrides, sizes), locked);
    }
    if (next !== solution) onChange(next);
  }

  function onEdgesChange(changes: EdgeChange<ConnectionEdgeType>[]) {
    for (const change of changes) {
      if (change.type === "remove") onRemove({ kind: "connection", id: change.id });
    }
  }

  function handleConnect(connection: Connection) {
    if (connection.source === connection.target) return;
    onConnect(connection.source, connection.target, pointer.current);
  }

  function onDrop(event: DragEvent) {
    setDropTargets(NONE);
    const type = event.dataTransfer.getData(DRAG_FORMAT);
    if (!type || readOnly) return;
    event.preventDefault();
    const point = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    const boxOf = boxIn(solution, draggingRef.current, resizingRef.current);
    const { zone, size } = zoneForNew(solution, registry, boxOf, type, point);
    const isZoneType = presentationOf(registry, type) === "zone";
    const offset = isZoneType ? { x: 40, y: 20 } : { x: 80, y: 30 };
    onAdd(type, { x: point.x - offset.x, y: point.y - offset.y }, zone, size);
  }

  /** While a type is dragged from the palette, the zone it would go into. */
  function onDragOver(event: DragEvent) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    const point = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    const boxOf = boxIn(solution, draggingRef.current, resizingRef.current);
    const zone = zoneAtPoint(solution, registry, boxOf, point);
    const current = [...dropTargets];
    if (current.length !== (zone ? 1 : 0) || (zone && current[0] !== zone)) {
      setDropTargets(zone ? new Set([zone]) : NONE);
    }
  }

  return (
    <div
      className="canvas"
      ref={containerRef}
      onPointerMove={(event) => {
        pointer.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        pointer.current = { x: event.clientX, y: event.clientY };
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={handleConnect}
        onNodeClick={(_event, node) => {
          if (!readOnly && node.type !== "region") onSelect({ kind: "component", id: node.id });
        }}
        onEdgeClick={(_event, edge) => {
          if (!readOnly) onSelect({ kind: "connection", id: edge.id });
        }}
        onPaneClick={() => onSelect(null)}
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
        elementsSelectable={!readOnly}
        onDragOver={onDragOver}
        onDragLeave={() => setDropTargets(NONE)}
        onDrop={onDrop}
        elevateEdgesOnSelect={false}
        elevateNodesOnSelect={false}
        deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
        fitView
        fitViewOptions={{ padding: 0.4, maxZoom: 1 }}
        // Low enough that a whole network design fits on a phone.
        minZoom={0.15}
        maxZoom={1.75}
      >
        <Background gap={20} />
        <Controls showInteractive={false} position="bottom-left" />
        {!readOnly && (
          <MiniMap
            className="minimap"
            position="bottom-right"
            pannable
            zoomable
            ariaLabel="Overview of the design"
            nodeColor={(node) =>
              node.type === "region" || node.type === "zone"
                ? "transparent"
                : node.type === "gateway"
                  ? "#7a5cc7"
                  : (MINIMAP_COLORS[(node.data as { category?: string }).category ?? ""] ??
                    "#66758a")
            }
            nodeStrokeColor={(node) =>
              node.type === "region" ? "#b7bdf1" : node.type === "zone" ? "#8f7ad8" : "transparent"
            }
            nodeBorderRadius={4}
          />
        )}
      </ReactFlow>
    </div>
  );
}
