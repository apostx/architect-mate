/** A position on the canvas, kept in a component's `meta.position`. */
export interface Position {
  readonly x: number;
  readonly y: number;
}

export function isPosition(value: unknown): value is Position {
  return (
    typeof value === "object" &&
    value !== null &&
    Number.isFinite((value as Record<string, unknown>).x) &&
    Number.isFinite((value as Record<string, unknown>).y)
  );
}
