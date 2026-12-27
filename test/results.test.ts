import { readFileSync } from "node:fs";
import type { RequirementItem, Solution } from "solution-validator";
import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { componentLabel, renderEvidence } from "../src/game/messages";
import { componentResults, componentSummary } from "../src/game/results";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "containers-in-two-zones");
if (!challenge) throw new Error("C14 is missing");
const c14 = challenge;

const fixture = (name: string): Solution =>
  JSON.parse(
    readFileSync(
      new URL(
        `./fixtures/challenges/containers-in-two-zones/${name}.solution.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  );

function requirement(solution: Solution, id: string) {
  const evaluation = evaluate(c14, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error(evaluation.status);
  const result = evaluation.requirements.find((r) => r.requirement === id);
  if (!result) throw new Error(id);
  return result;
}

describe("results per component", () => {
  it("lists each matching component with its own verdict and evidence", () => {
    const solution = fixture("fail-second-service-in-one-zone");
    const result = requirement(solution, "ha-app");
    const items = componentResults(result);
    if (!items) throw new Error("No components listed");
    const context = { registry, challenge: c14, solution };
    expect(componentSummary(items)).toBe("1 of 2 components meet it.");
    expect(
      items.map((item) => [
        componentLabel(context, item.component),
        item.verdict,
        item.evidence.map((evidence) => renderEvidence(context, evidence)),
      ]),
    ).toEqual([
      [
        "Search containers",
        "fail",
        [
          "Search containers runs in a single failure domain.",
          "Search containers runs in: eu-west-1a.",
        ],
      ],
      [
        "Shop containers",
        "pass",
        ["Shop containers survives the loss of a failure domain (redundant)."],
      ],
    ]);
  });

  it("keeps the requirement as it is when one component matches", () => {
    const result = requirement(fixture("pass-reference"), "ha-app");
    expect(result.items).toHaveLength(1);
    expect(componentResults(result)).toBeUndefined();
  });

  it("keeps the requirement as it is for checks of the whole design", () => {
    expect(
      componentResults(requirement(fixture("fail-second-service-in-one-zone"), "use-app")),
    ).toBeUndefined();
  });

  it("names undecidable components apart from those that fail", () => {
    const item = (component: string, verdict: RequirementItem["verdict"]): RequirementItem => ({
      component,
      verdict,
      evidence: [],
    });
    expect(componentSummary([item("a", "pass"), item("b", "undecidable"), item("c", "fail")])).toBe(
      "1 of 3 components meet it; 1 is undecidable.",
    );
    expect(componentSummary([item("a", "undecidable"), item("b", "undecidable")])).toBe(
      "0 of 2 components meet it; 2 are undecidable.",
    );
  });
});
