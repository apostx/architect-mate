import type { Registry } from "solution-validator";
import type { PaletteEntry } from "../challenges/challenge";
import { isDrawn, presentationOf } from "../game/network";
import { DRAG_FORMAT } from "./Canvas";
import { Icon, iconFor } from "./icons";

interface PaletteProps {
  registry: Registry;
  palette: readonly PaletteEntry[];
  /** Adds a component of the type next to the others. */
  onAdd(type: string): void;
}

/** How to use a network type, under its name. */
function hintFor(registry: Registry, type: string): string | undefined {
  const presentation = presentationOf(registry, type);
  if (presentation === "zone") return "A frame: drop things into it";
  if (presentation !== "gateway") return undefined;
  return registry.getType(type)?.traits.gateway?.connects
    ? "Drop it onto a network"
    : "Drop it into a zone";
}

/**
 * The component types the challenge offers. Drag one onto the canvas, or click to add it.
 * Routers and filters are not listed: they are added in the inspector of what they belong to.
 */
export function Palette({ registry, palette, onAdd }: PaletteProps) {
  return (
    <nav className="palette floating-panel" aria-label="Components">
      <span className="panel-heading">Add</span>
      {palette
        .filter((entry) => isDrawn(registry, entry.type))
        .map((entry) => {
          const type = registry.getType(entry.type);
          const hint = hintFor(registry, entry.type);
          return (
            <button
              key={entry.type}
              type="button"
              className="palette-item"
              draggable
              title={type?.description}
              onDragStart={(event) => {
                event.dataTransfer.setData(DRAG_FORMAT, entry.type);
                event.dataTransfer.effectAllowed = "copy";
              }}
              onClick={() => onAdd(entry.type)}
            >
              <span
                className={`palette-item-strip category-${type?.category ?? "unknown"}`}
                aria-hidden="true"
              />
              <span className={`palette-item-icon category-${type?.category ?? "unknown"}`}>
                <Icon name={iconFor(entry.type, type?.category)} size={18} />
              </span>
              <span className="palette-item-text">
                <span>{type?.label ?? entry.type}</span>
                {hint && <span className="palette-item-hint">{hint}</span>}
              </span>
            </button>
          );
        })}
    </nav>
  );
}
