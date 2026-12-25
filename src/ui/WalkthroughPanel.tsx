import { useEffect, useRef, useState } from "react";
import type { Registry, Solution } from "solution-validator";
import type { Challenge } from "../challenges/challenge";
import type { GlossaryTerm } from "../challenges/glossary";
import type { Walkthrough } from "../challenges/walkthrough";
import { type Evaluation, requirementEvidence } from "../game/evaluate";
import { type MessageContext, renderEvidence } from "../game/messages";
import { problemCovered } from "../game/walkthrough";
import { Icon } from "./icons";

interface WalkthroughPanelProps {
  challenge: Challenge;
  registry: Registry;
  walkthrough: Walkthrough;
  glossary: readonly GlossaryTerm[];
  /** 0 to the number of steps − 1 for a step; the number of steps for the typical mistakes. */
  page: number;
  mistake: number;
  /** The solution shown on the canvas, its evaluation and what the step changed. */
  solution: Solution;
  evaluation: Evaluation;
  changes: readonly string[];
  onPage(page: number): void;
  onMistake(index: number): void;
}

const MARKS = { pass: "✓", fail: "✗", undecidable: "?" } as const;

/** The guided walkthrough beside the canvas (design.md §17, layout A). */
export function WalkthroughPanel(props: WalkthroughPanelProps) {
  const { walkthrough, page } = props;
  const [problemsOpen, setProblemsOpen] = useState(false);
  const panelRef = useRef<HTMLElement>(null);

  // A new page starts at its top, wherever the previous one was scrolled to.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on purpose when the page changes
  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [page]);
  const onMistakes = page >= walkthrough.steps.length;
  const covered = walkthrough.problems.filter((problem) =>
    problemCovered(problem, props.evaluation),
  ).length;

  return (
    <aside ref={panelRef} className="walkthrough" aria-label="Walkthrough">
      <button
        type="button"
        className="walkthrough-problems-toggle"
        aria-expanded={problemsOpen}
        onClick={() => setProblemsOpen((open) => !open)}
      >
        <span>
          <strong>Problems to cover</strong>
          {!onMistakes && ` · ${covered} of ${walkthrough.problems.length} covered`}
        </span>
        <Icon name={problemsOpen ? "chevronUp" : "chevronDown"} size={16} strokeWidth={2.2} />
      </button>
      {problemsOpen && (
        <ol className="walkthrough-problems">
          {walkthrough.problems.map((problem) => {
            const done = !onMistakes && problemCovered(problem, props.evaluation);
            return (
              <li key={problem.text}>
                <span className={done ? "mark-pass" : "mark-open"} aria-hidden="true">
                  {done ? "✓" : "○"}
                </span>
                <span>{problem.text}</span>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => props.onPage(problem.step - 1)}
                >
                  Step {problem.step}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {onMistakes ? <MistakesPage {...props} /> : <StepPage key={page} {...props} />}
    </aside>
  );
}

function StepPage({
  challenge,
  registry,
  walkthrough,
  glossary,
  page,
  solution,
  evaluation,
  changes,
  onPage,
}: WalkthroughPanelProps) {
  const step = walkthrough.steps[page];
  const [openConcept, setOpenConcept] = useState<string | null>(null);
  if (!step) return null;
  const total = walkthrough.steps.length;
  const term = glossary.find((candidate) => candidate.id === openConcept);
  const results = evaluation.status === "evaluated" ? evaluation.requirements : [];
  const met = results.filter((result) => result.verdict === "pass").length;
  const requirements = challenge.task.requirements;
  const context: MessageContext = { registry, challenge, solution };

  return (
    <>
      <div className="walkthrough-step">
        <div className="walkthrough-step-head">
          <span className="panel-heading">
            Step {page + 1} of {total}
          </span>
          <span className="walkthrough-progress" aria-hidden="true">
            {walkthrough.steps.map((candidate, index) => (
              <span
                key={candidate.title}
                className={index < page ? "done" : index === page ? "current" : ""}
              />
            ))}
          </span>
        </div>
        <h2>{step.title}</h2>
        {step.explanation.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      {changes.length > 0 && (
        <section className="walkthrough-section">
          <h3 className="panel-heading">New in this step</h3>
          <ul>
            {changes.map((change) => (
              <li key={change}>{change}</li>
            ))}
          </ul>
        </section>
      )}

      {step.concepts.length > 0 && (
        <section className="walkthrough-section">
          <h3 className="panel-heading">Concepts</h3>
          <div className="concept-chips">
            {step.concepts.map((id) => {
              const concept = glossary.find((candidate) => candidate.id === id);
              return (
                <button
                  key={id}
                  type="button"
                  className={`concept-chip${openConcept === id ? " open" : ""}`}
                  aria-expanded={openConcept === id}
                  onClick={() => setOpenConcept((current) => (current === id ? null : id))}
                >
                  {concept?.term ?? id}
                </button>
              );
            })}
          </div>
          {term && (
            <div className="concept-definition">
              <strong>{term.term}</strong>
              <span>{term.definition}</span>
              {!term.checked && (
                <span className="field-help">
                  Not checked by the game: SolutionValidator does not model this.
                </span>
              )}
            </div>
          )}
        </section>
      )}

      <section className="walkthrough-section">
        <h3 className="panel-heading">
          Checked by SolutionValidator · {met} of {results.length}
        </h3>
        <ul className="walkthrough-checks">
          {results.map((result) => {
            const requirement = requirements.find((r) => r.id === result.requirement);
            return (
              <li key={result.requirement} className={`check-${result.verdict}`}>
                <span aria-hidden="true">{MARKS[result.verdict]}</span>
                <span>
                  <span className="visually-hidden">{result.verdict}: </span>
                  {requirement?.description ?? result.requirement}
                  {result.verdict !== "pass" && (
                    <span className="walkthrough-evidence">
                      {(evaluation.status === "evaluated"
                        ? requirementEvidence(evaluation.analysis, result)
                        : result.evidence
                      )
                        .map((evidence) => renderEvidence(context, evidence, result.chain))
                        .join(" ")}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="walkthrough-nav">
        <button
          type="button"
          className="secondary-button"
          disabled={page === 0}
          onClick={() => onPage(page - 1)}
        >
          ← Step {page}
        </button>
        {page + 1 < total ? (
          <button type="button" className="primary-button" onClick={() => onPage(page + 1)}>
            Step {page + 2} →
          </button>
        ) : (
          walkthrough.mistakes.length > 0 && (
            <button type="button" className="primary-button" onClick={() => onPage(total)}>
              Typical mistakes →
            </button>
          )
        )}
      </div>
    </>
  );
}

function MistakesPage({
  challenge,
  registry,
  walkthrough,
  mistake,
  solution,
  evaluation,
  onPage,
  onMistake,
}: WalkthroughPanelProps) {
  const total = walkthrough.steps.length;
  const current = walkthrough.mistakes[mistake];
  const context: MessageContext = { registry, challenge, solution };
  const failing =
    evaluation.status === "evaluated"
      ? evaluation.requirements.filter((result) => result.verdict !== "pass")
      : [];
  return (
    <>
      <div className="walkthrough-step">
        <span className="panel-heading">After the steps</span>
        <h2>Typical mistakes</h2>
        <p>
          Each one is on the canvas when you choose it, with what SolutionValidator says about it.
        </p>
      </div>
      <ul className="mistake-list">
        {walkthrough.mistakes.map((candidate, index) => (
          <li key={candidate.title}>
            <button
              type="button"
              className={`mistake-button${index === mistake ? " current" : ""}`}
              aria-pressed={index === mistake}
              onClick={() => onMistake(index)}
            >
              {candidate.title}
            </button>
          </li>
        ))}
      </ul>
      {current && (
        <section className="walkthrough-section">
          <p>{current.explanation}</p>
          <h3 className="panel-heading">What SolutionValidator says</h3>
          <ul className="walkthrough-checks">
            {failing.map((result) => {
              const requirement = challenge.task.requirements.find(
                (r) => r.id === result.requirement,
              );
              return (
                <li key={result.requirement} className={`check-${result.verdict}`}>
                  <span aria-hidden="true">{MARKS[result.verdict]}</span>
                  <span>
                    <span className="visually-hidden">{result.verdict}: </span>
                    {requirement?.description ?? result.requirement}
                    <span className="walkthrough-evidence">
                      {(evaluation.status === "evaluated"
                        ? requirementEvidence(evaluation.analysis, result)
                        : result.evidence
                      )
                        .map((evidence) => renderEvidence(context, evidence, result.chain))
                        .join(" ")}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <div className="walkthrough-nav">
        <button type="button" className="secondary-button" onClick={() => onPage(total - 1)}>
          ← Step {total}
        </button>
      </div>
    </>
  );
}
