/** A point on a connection's line, with the direction the line runs there, in degrees. */
export interface PointOnLine {
  readonly x: number;
  readonly y: number;
  /** 0 points right, 90 down (screen coordinates), from the source towards the target. */
  readonly angle: number;
}

const NUMBER = /-?\d+(?:\.\d+)?(?:e-?\d+)?/gi;

/**
 * Points at the fractions `at` (0 is the source, 1 the target) of a cubic Bézier path in the form
 * that React Flow's `getBezierPath` returns: `M sx,sy C c1x,c1y c2x,c2y tx,ty`. Returns no points
 * for another kind of path.
 */
export function pointsOnBezier(path: string, at: readonly number[]): PointOnLine[] {
  const numbers = (path.match(NUMBER) ?? []).map(Number);
  if (!/^\s*M/.test(path) || !path.includes("C") || numbers.length !== 8) return [];
  const [x0, y0, x1, y1, x2, y2, x3, y3] = numbers as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  return at.map((t) => {
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    const dx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2);
    const dy = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2);
    return {
      x: a * x0 + b * x1 + c * x2 + d * x3,
      y: a * y0 + b * y1 + c * y2 + d * y3,
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  });
}
