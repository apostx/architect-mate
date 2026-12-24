import type { Registry, Solution } from "solution-validator";
import type { Position } from "../challenges/challenge";
import { isDrawn } from "../game/network";

/**
 * The regions drawn behind the components, after DomainMap's map (design.md §18): one for the
 * parties on the internet and one per provider pack, around the components that belong to it.
 * They are only a drawing. They are not network zones and nothing is validated by them; network
 * zones, such as a VPC, are components of their own, drawn inside the regions (design.md §20).
 */
export interface Region {
  /** `region:internet` or `region:<pack>`; component ids cannot contain a colon. */
  readonly id: string;
  /** `internet` or the pack id, for the colors. */
  readonly kind: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Room around the cards, and above them for the region's title. */
const PADDING = 28;
const TITLE = 44;
/** The size of a card that React Flow has not measured yet. */
const DEFAULT_SIZE: Size = { width: 208, height: 150 };

/** Which region a component of a type belongs to. */
export function regionKind(registry: Registry, type: string): string | undefined {
  const definition = registry.getType(type);
  if (!definition) return undefined;
  return definition.category === "external" ? "internet" : definition.pack;
}

export function regionLabel(kind: string): string {
  return kind === "internet" ? "Internet" : kind.toUpperCase();
}

/** The regions around the components, in a stable order: the internet first, then by pack. */
export function regionsOf(
  solution: Solution,
  registry: Registry,
  positionOf: (id: string) => Position,
  sizeOf: (id: string) => Size | undefined,
): Region[] {
  const boxes = new Map<string, { left: number; top: number; right: number; bottom: number }>();
  for (const component of solution.components) {
    const kind = regionKind(registry, component.type);
    // Routers and filters are shown on what they are attached to.
    if (!kind || !isDrawn(registry, component.type)) continue;
    const position = positionOf(component.id);
    const size = sizeOf(component.id) ?? DEFAULT_SIZE;
    const box = boxes.get(kind);
    const right = position.x + size.width;
    const bottom = position.y + size.height;
    boxes.set(
      kind,
      box
        ? {
            left: Math.min(box.left, position.x),
            top: Math.min(box.top, position.y),
            right: Math.max(box.right, right),
            bottom: Math.max(box.bottom, bottom),
          }
        : { left: position.x, top: position.y, right, bottom },
    );
  }
  return [...boxes.entries()]
    .sort(([a], [b]) => (a === "internet" ? -1 : b === "internet" ? 1 : a < b ? -1 : a > b ? 1 : 0))
    .map(([kind, box]) => ({
      id: `region:${kind}`,
      kind,
      label: regionLabel(kind),
      x: box.left - PADDING,
      y: box.top - PADDING - TITLE,
      width: box.right - box.left + 2 * PADDING,
      height: box.bottom - box.top + 2 * PADDING + TITLE,
    }));
}
