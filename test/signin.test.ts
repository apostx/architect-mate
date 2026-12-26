import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { authorizerOf, authorizerProperty, signsInFor } from "../src/game/references";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find(
  (c) => c.id === "only-signed-in-customers-see-their-orders",
);
if (!challenge?.walkthrough) throw new Error("C8 is missing");
const c8 = challenge;
const walkthrough = challenge.walkthrough;
const reference = walkthrough.steps.at(-1)?.solution;
if (!reference) throw new Error("C8 has no reference step");

/** The rendered evidence of the requirements that do not pass, or of all with `all`. */
function texts(solution: typeof reference, all = false) {
  if (!solution) throw new Error("No solution");
  const evaluation = evaluate(c8, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
  const context = { registry, challenge: c8, solution };
  return evaluation.requirements
    .filter((result) => all || result.verdict !== "pass")
    .flatMap((result) => result.evidence.map((e) => renderEvidence(context, e, result.chain)));
}

describe("C8, only signed-in customers see their orders", () => {
  it("offers only Cognito user pools as the API's authorizer", () => {
    const api = c8.palette.find((entry) => entry.type === "aws.api-gateway");
    expect(api?.references).toEqual({ authorizer: ["aws.cognito-user-pool"] });
  });

  it("finds the authorizer from the pack's endpoint trait", () => {
    expect(authorizerProperty(registry, "aws.api-gateway")).toBe("authorizer");
    expect(authorizerProperty(registry, "aws.dynamodb")).toBeUndefined();
    const api = reference.components.find((c) => c.id === "orders-api");
    if (!api) throw new Error("No API");
    expect(authorizerOf(registry, api)).toBe("customer-accounts");
    expect(signsInFor(reference, registry, "customer-accounts").map((c) => c.id)).toEqual([
      "orders-api",
    ]);
    expect(signsInFor(reference, registry, "orders")).toEqual([]);
  });

  it("says where callers sign in and that requests are logged", () => {
    expect(texts(reference, true)).toEqual(
      expect.arrayContaining([
        "Reachable after authentication at Orders API: Customers → Orders API → Read orders → Orders table.",
        "Orders API has access logging on.",
      ]),
    );
  });

  it("names the way in without a sign-in", () => {
    const mistake = walkthrough.mistakes.find(
      (m) => m.title === "A second API lets callers in without signing in",
    );
    if (!mistake) throw new Error("No mistake");
    expect(texts(mistake.solution)).toEqual([
      "Reachable without authentication: Customers → Mobile API → Read orders → Orders table.",
    ]);
  });
});
