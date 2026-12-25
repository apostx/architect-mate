import { describe, expect, it } from "vitest";
import { parseChallenge } from "../src/challenges/challenge";
import { parseGlossary } from "../src/challenges/glossary";
import {
  CHALLENGE_FILES,
  GLOSSARY_FILE,
  loadChallenges,
  loadGlossary,
} from "../src/challenges/index";
import { evaluate } from "../src/game/evaluate";
import { createGameRegistry } from "../src/validation/registry";

const registry = createGameRegistry();
const challenges = loadChallenges(registry);

describe("glossary", () => {
  it("is valid", () => {
    const parsed = parseGlossary(GLOSSARY_FILE);
    expect(parsed.ok ? [] : parsed.errors).toEqual([]);
  });

  it("rejects duplicate ids and missing definitions", () => {
    const parsed = parseGlossary({
      formatVersion: 1,
      terms: [
        { id: "cdn", term: "CDN", definition: "A network." },
        { id: "cdn", term: "CDN again", definition: "Twice." },
        { id: "empty", term: "Empty" },
      ],
    });
    expect(parsed.ok ? [] : parsed.errors).toEqual([
      "terms[1].id cdn is used twice.",
      "terms[2] needs a term and a definition.",
    ]);
  });
});

describe("walkthrough format", () => {
  it("rejects unknown concepts, requirements and steps", () => {
    const [file] = CHALLENGE_FILES as Record<string, unknown>[];
    const walkthrough = (file as { walkthrough: Record<string, unknown[]> }).walkthrough;
    const [step] = walkthrough.steps as Record<string, unknown>[];
    const parsed = parseChallenge(
      {
        ...file,
        walkthrough: {
          problems: [{ text: "A problem.", requirements: ["nope"], step: 9 }],
          steps: [{ ...step, concepts: ["unknown-term"] }],
        },
      },
      registry,
      new Set(loadGlossary().map((term) => term.id)),
    );
    expect(parsed.ok ? [] : parsed.errors).toEqual([
      "walkthrough.steps[0].concepts: unknown-term is not a glossary term.",
      "walkthrough.problems[0].requirements: nope is not a requirement of the task.",
      "walkthrough.problems[0].step must be a step number from 1 to 1.",
    ]);
  });
});

describe.each(challenges.map((challenge) => [challenge.id, challenge] as const))(
  "walkthrough of %s",
  (_id, challenge) => {
    const walkthrough = challenge.walkthrough;

    it("exists", () => {
      expect(walkthrough).toBeDefined();
    });
    if (!walkthrough) return;

    const results = walkthrough.steps.map((step) => evaluate(challenge, step.solution, registry));

    it("evaluates every step without undecidable results", () => {
      for (const result of results) {
        expect(result.status).toBe("evaluated");
        if (result.status !== "evaluated") continue;
        expect(result.requirements.filter((r) => r.verdict === "undecidable")).toEqual([]);
        expect(result.intents.filter((i) => i.verdict === "undecidable")).toEqual([]);
      }
    });

    it("meets more requirements with every step, and all of them at the end", () => {
      const met = results.map((result) =>
        result.status === "evaluated"
          ? result.requirements.filter((r) => r.verdict === "pass").length
          : 0,
      );
      for (let i = 1; i < met.length; i++) expect(met[i]).toBeGreaterThan(met[i - 1] ?? 0);
      const last = results.at(-1);
      expect(last?.status === "evaluated" && last.verdict).toBe("pass");
    });

    it("shows typical mistakes that fail", () => {
      for (const mistake of walkthrough.mistakes) {
        const result = evaluate(challenge, mistake.solution, registry);
        expect(result.status === "evaluated" && result.verdict).toBe("fail");
      }
    });

    it("covers every requirement with a problem, and each problem by its step", () => {
      const covered = new Set(walkthrough.problems.flatMap((problem) => problem.requirements));
      expect([...covered].sort()).toEqual(challenge.task.requirements.map((r) => r.id).sort());
      const final = results.at(-1);
      if (final?.status !== "evaluated") throw new Error("Not evaluated");
      for (const problem of walkthrough.problems) {
        expect(problem.step).toBeLessThanOrEqual(walkthrough.steps.length);
      }
    });
  },
);

describe("step changes", () => {
  it("lists what a step adds, with the player's words", async () => {
    const { stepChanges } = await import("../src/game/walkthrough");
    const challenge = challenges[0];
    const walkthrough = challenge?.walkthrough;
    if (!challenge || !walkthrough) throw new Error("No walkthrough");
    const [, second, third, fourth] = walkthrough.steps;
    if (!second || !third || !fourth) throw new Error("Missing steps");
    const context = { registry, challenge, solution: third.solution };
    const changes = stepChanges(registry, context, second.solution, third.solution);
    expect(changes.changes).toEqual([
      "On Orders API, Routes: Path /orders, Target Place order",
      "Place order, a Lambda function",
      "Connection Orders API → Place order (invoke)",
    ]);
    expect([...changes.newIds].sort()).toEqual(["orders-api-to-place-order", "place-order"]);
    const last = stepChanges(
      registry,
      { ...context, solution: fourth.solution },
      third.solution,
      fourth.solution,
    );
    expect(last.changes).toEqual([
      "On Place order, Permissions: Resource Orders table, Access write",
      "Connection Place order → Orders table (write)",
    ]);
  });

  it("speaks abbreviations as the name is said: a NAT gateway, an EC2 instance", async () => {
    const { withArticle } = await import("../src/game/messages");
    expect(withArticle("NAT gateway")).toBe("a NAT gateway");
    expect(withArticle("DAX cluster")).toBe("a DAX cluster");
    expect(withArticle("EC2 instance")).toBe("an EC2 instance");
    expect(withArticle("S3 bucket")).toBe("an S3 bucket");
    expect(withArticle("VPC")).toBe("a VPC");
    expect(withArticle("Internet gateway")).toBe("an Internet gateway");
    const { stepChanges } = await import("../src/game/walkthrough");
    const challenge = challenges.find((c) => c.id === "private-servers-download-updates");
    const [first, second] = challenge?.walkthrough?.steps ?? [];
    if (!challenge || !first || !second) throw new Error("No C5 walkthrough");
    const context = { registry, challenge, solution: second.solution };
    expect(stepChanges(registry, context, first.solution, second.solution).changes).toContain(
      "NAT gateway, a NAT gateway, in Public subnet",
    );
  });
});
