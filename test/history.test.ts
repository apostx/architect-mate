import type { Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import {
  canRedo,
  canUndo,
  HISTORY_LIMIT,
  record,
  redo,
  startHistory,
  typedField,
  undo,
} from "../src/game/history";

const base: Solution = {
  schemaVersion: 1,
  packs: ["core", "aws"],
  components: [
    {
      id: "orders",
      type: "aws.lambda",
      label: "Orders",
      meta: { position: { x: 0, y: 0 } },
    },
  ],
  intents: [],
};

function withComponent(solution: Solution, change: Record<string, unknown>): Solution {
  const [first, ...rest] = solution.components;
  return { ...solution, components: [{ ...first, ...change } as never, ...rest] };
}

describe("undo and redo (design.md §32)", () => {
  it("goes back and forward through the steps", () => {
    const moved = withComponent(base, { meta: { position: { x: 100, y: 40 } } });
    const roled = withComponent(moved, { roles: ["handler"] });
    let history = record(record(startHistory(base), moved), roled);
    expect(canUndo(history)).toBe(true);
    expect(canRedo(history)).toBe(false);

    history = undo(history);
    expect(history.present).toBe(moved);
    history = undo(history);
    expect(history.present).toBe(base);
    expect(canUndo(history)).toBe(false);
    expect(undo(history)).toBe(history);

    history = redo(history);
    expect(history.present).toBe(moved);
    expect(canRedo(history)).toBe(true);
  });

  it("drops the steps ahead after a new change", () => {
    const moved = withComponent(base, { meta: { position: { x: 100, y: 0 } } });
    const roled = withComponent(base, { roles: ["handler"] });
    const history = record(undo(record(startHistory(base), moved)), roled);
    expect(history.present).toBe(roled);
    expect(canRedo(history)).toBe(false);
    expect(undo(history).present).toBe(base);
  });

  it("keeps typing in one field as one step", () => {
    let history = startHistory(base);
    for (const label of ["O", "Or", "Ord", "Order"]) {
      history = record(history, withComponent(history.present, { label }));
    }
    expect(history.past).toHaveLength(1);
    expect(undo(history).present).toBe(base);

    // Another field starts a step of its own, and so does a change after an undo.
    history = record(history, withComponent(history.present, { properties: { timeout: 30 } }));
    expect(history.past).toHaveLength(2);
    const again = record(undo(history), withComponent(history.present, { label: "Orders API" }));
    expect(again.past).toHaveLength(2);
  });

  it("never merges moves, even along one axis", () => {
    const right = withComponent(base, { meta: { position: { x: 100, y: 0 } } });
    const further = withComponent(base, { meta: { position: { x: 200, y: 0 } } });
    expect(typedField(base, right)).toBeUndefined();
    const history = record(record(startHistory(base), right), further);
    expect(history.past).toHaveLength(2);
  });

  it("does not take a toggle or a new connection for typing", () => {
    expect(typedField(base, withComponent(base, { label: "Order handler" }))).toBe(
      "/components/0/label",
    );
    expect(
      typedField(base, withComponent(base, { properties: { tracing: true } })),
    ).toBeUndefined();
    expect(
      typedField(base, {
        ...base,
        intents: [{ id: "a-to-b", from: "a", to: "b", action: "invoke" }],
      }),
    ).toBeUndefined();
  });

  it("keeps at most the last steps", () => {
    let history = startHistory(base);
    for (let index = 1; index <= HISTORY_LIMIT + 5; index++) {
      history = record(
        history,
        withComponent(base, { meta: { position: { x: index, y: index } } }),
      );
    }
    expect(history.past).toHaveLength(HISTORY_LIMIT);
  });
});
