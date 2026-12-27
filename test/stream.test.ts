import { describe, expect, it } from "vitest";
import { loadChallenges } from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { renderEvidence } from "../src/game/messages";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenge = loadChallenges(registry).find((c) => c.id === "stream-events-to-a-data-lake");
if (!challenge?.walkthrough) throw new Error("C10 is missing");
const c10 = challenge;
const walkthrough = challenge.walkthrough;
const reference = walkthrough.steps.at(-1)?.solution;
if (!reference) throw new Error("C10 has no reference step");

/** The rendered evidence of one requirement. */
function texts(solution: typeof reference, requirement: string) {
  if (!solution) throw new Error("No solution");
  const evaluation = evaluate(c10, solution, registry);
  if (evaluation.status !== "evaluated") throw new Error("Not evaluated");
  const context = { registry, challenge: c10, solution };
  return evaluation.requirements
    .filter((result) => result.requirement === requirement)
    .flatMap((result) => result.evidence.map((e) => renderEvidence(context, e, result.chain)));
}

function mistake(title: string) {
  const found = walkthrough.mistakes.find((m) => m.title === title);
  if (!found) throw new Error(`No mistake "${title}"`);
  return found.solution;
}

describe("C10, stream events to a data lake", () => {
  it("lets the stream choose only a KMS key as its key", () => {
    const stream = c10.palette.find((entry) => entry.type === "aws.kinesis");
    expect(stream?.references).toEqual({ kmsKey: ["aws.kms-key"] });
  });

  it("names the chain from the visitors through the stream and Firehose", () => {
    expect(texts(reference, "deliver-events")).toEqual([
      "Works: Visitors → Events API → Collect events → Click stream → Deliver events → Data lake.",
      "Every chain that reaches the target passes through the event stream, then a Data Firehose stream.",
    ]);
  });

  it("names the way to the bucket that bypasses the stream", () => {
    expect(
      texts(mistake("The function also writes the events to the bucket"), "deliver-events"),
    ).toEqual([
      "Works, but not through the event stream, then a Data Firehose stream: Visitors → Events API → Collect events → Data lake.",
    ]);
  });

  it("says that the stream uses a key AWS manages", () => {
    expect(texts(mistake("A key that AWS manages"), "own-key")).toEqual([
      "Click stream is encrypted with a provider-managed key, not a customer-managed one.",
    ]);
  });
});
