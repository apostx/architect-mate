import { describe, expect, it } from "vitest";
import { pointsOnBezier } from "../src/ui/edgeGeometry";

describe("points on a connection's line", () => {
  it("follows React Flow's cubic Bézier path, with the direction of the line", () => {
    const [start, middle, end] = pointsOnBezier("M0,0 C50,0 50,100 100,100", [0, 0.5, 1]);
    expect(start).toEqual({ x: 0, y: 0, angle: 0 });
    expect(middle?.x).toBeCloseTo(50);
    expect(middle?.y).toBeCloseTo(50);
    expect(middle?.angle).toBeCloseTo(63.43, 1);
    expect(end).toEqual({ x: 100, y: 100, angle: 0 });
  });

  it("reads negative and decimal coordinates", () => {
    const [point] = pointsOnBezier("M-10.5,20 C-10.5,20 -30.5,20 -30.5,20", [0.5]);
    expect(point?.x).toBeCloseTo(-20.5);
    expect(point?.y).toBeCloseTo(20);
    expect(point?.angle).toBeCloseTo(180);
  });

  it("returns no points for another kind of path", () => {
    expect(pointsOnBezier("M0,0 L10,10", [0.5])).toEqual([]);
  });
});
