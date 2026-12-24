import { parseSolution, type Registry, type Solution, type Task } from "solution-validator";
import { isDrawn, isSize, presentationOf } from "../game/network";
import { isPosition } from "./position";

/**
 * A challenge's guided walkthrough (design.md §17): the problems a solution has to cover, the
 * reference solution built step by step, and typical mistakes. Every step and mistake is a
 * SolutionValidator solution; the game evaluates them with the library when they are shown, so
 * the walkthrough goes through the same checks as the player's design.
 */
export interface WalkthroughProblem {
  readonly text: string;
  /** The task's requirements that cover the problem. */
  readonly requirements: readonly string[];
  /** The step that deals with it, counted from 1. */
  readonly step: number;
}

export interface WalkthroughStep {
  readonly title: string;
  readonly explanation: readonly string[];
  /** Glossary term ids. */
  readonly concepts: readonly string[];
  /** The reference solution after this step. */
  readonly solution: Solution;
}

export interface WalkthroughMistake {
  readonly title: string;
  readonly explanation: string;
  readonly solution: Solution;
}

export interface Walkthrough {
  readonly problems: readonly WalkthroughProblem[];
  readonly steps: readonly WalkthroughStep[];
  readonly mistakes: readonly WalkthroughMistake[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function parseWalkthroughSolution(
  value: unknown,
  path: string,
  registry: Registry,
  errors: string[],
): Solution | undefined {
  const parsed = parseSolution(value, registry);
  if (!parsed.ok) {
    errors.push(
      `${path} is not a valid solution: ${parsed.findings.map((f) => f.message).join(" ")}`,
    );
    return undefined;
  }
  const solution = parsed.model.solution;
  for (const component of solution.components) {
    // Routers and filters are shown on what they are attached to, not on their own.
    if (!isDrawn(registry, component.type)) continue;
    if (!isPosition(component.meta?.position)) {
      errors.push(`${path}: component ${component.id} needs meta.position.`);
    }
    if (presentationOf(registry, component.type) === "zone" && !isSize(component.meta?.size)) {
      errors.push(
        `${path}: zone ${component.id} needs meta.size with a positive width and height.`,
      );
    }
  }
  return solution;
}

/** Validates a challenge's `walkthrough`. Problems go to `errors`; never throws. */
export function parseWalkthrough(
  value: unknown,
  task: Task,
  registry: Registry,
  concepts: ReadonlySet<string> | undefined,
  errors: string[],
): Walkthrough | undefined {
  if (!isRecord(value)) {
    errors.push("walkthrough must be an object.");
    return undefined;
  }
  const requirementIds = new Set(task.requirements.map((requirement) => requirement.id));
  const steps: WalkthroughStep[] = [];
  if (!Array.isArray(value.steps) || value.steps.length === 0) {
    errors.push("walkthrough.steps must be a non-empty array.");
  } else {
    value.steps.forEach((step, index) => {
      const path = `walkthrough.steps[${index}]`;
      if (!isRecord(step)) {
        errors.push(`${path} must be an object.`);
        return;
      }
      if (!isText(step.title)) errors.push(`${path}.title must be a non-empty string.`);
      const explanation = step.explanation;
      if (!Array.isArray(explanation) || explanation.length === 0 || !explanation.every(isText)) {
        errors.push(`${path}.explanation must be a non-empty array of paragraphs.`);
      }
      const stepConcepts = Array.isArray(step.concepts) ? step.concepts : [];
      if (!Array.isArray(step.concepts) || !stepConcepts.every(isText)) {
        errors.push(`${path}.concepts must be an array of glossary term ids.`);
      }
      for (const concept of stepConcepts) {
        if (concepts && typeof concept === "string" && !concepts.has(concept)) {
          errors.push(`${path}.concepts: ${concept} is not a glossary term.`);
        }
      }
      const solution = parseWalkthroughSolution(
        step.solution,
        `${path}.solution`,
        registry,
        errors,
      );
      if (solution && isText(step.title) && Array.isArray(explanation)) {
        steps.push({
          title: step.title,
          explanation: explanation as string[],
          concepts: stepConcepts as string[],
          solution,
        });
      }
    });
  }

  const problems: WalkthroughProblem[] = [];
  if (!Array.isArray(value.problems) || value.problems.length === 0) {
    errors.push("walkthrough.problems must be a non-empty array.");
  } else {
    value.problems.forEach((problem, index) => {
      const path = `walkthrough.problems[${index}]`;
      if (!isRecord(problem) || !isText(problem.text)) {
        errors.push(`${path} must have a text.`);
        return;
      }
      const requirements = Array.isArray(problem.requirements) ? problem.requirements : [];
      if (requirements.length === 0) errors.push(`${path}.requirements must not be empty.`);
      for (const id of requirements) {
        if (typeof id !== "string" || !requirementIds.has(id)) {
          errors.push(`${path}.requirements: ${String(id)} is not a requirement of the task.`);
        }
      }
      const step = problem.step;
      const count = Array.isArray(value.steps) ? value.steps.length : 0;
      if (typeof step !== "number" || !Number.isInteger(step) || step < 1 || step > count) {
        errors.push(`${path}.step must be a step number from 1 to ${count}.`);
      }
      problems.push({
        text: problem.text,
        requirements: requirements as string[],
        step: step as number,
      });
    });
  }

  const mistakes: WalkthroughMistake[] = [];
  if (value.mistakes !== undefined && !Array.isArray(value.mistakes)) {
    errors.push("walkthrough.mistakes must be an array.");
  }
  (Array.isArray(value.mistakes) ? value.mistakes : []).forEach((mistake, index) => {
    const path = `walkthrough.mistakes[${index}]`;
    if (!isRecord(mistake) || !isText(mistake.title) || !isText(mistake.explanation)) {
      errors.push(`${path} must have a title and an explanation.`);
      return;
    }
    const solution = parseWalkthroughSolution(
      mistake.solution,
      `${path}.solution`,
      registry,
      errors,
    );
    if (solution)
      mistakes.push({ title: mistake.title, explanation: mistake.explanation, solution });
  });

  for (const key of Object.keys(value)) {
    if (!["problems", "steps", "mistakes"].includes(key)) {
      errors.push(`walkthrough.${key} is not a walkthrough field.`);
    }
  }
  return { problems, steps, mistakes };
}
