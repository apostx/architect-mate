import type { Challenge } from "../challenges/challenge";
import type { Evaluation } from "../game/evaluate";
import { problemCovered } from "../game/walkthrough";

interface BriefProps {
  challenge: Challenge;
  /**
   * After the first evaluation: the walkthrough's problems with "Show how" (design.md §17).
   * `evaluation` is the latest one while it is up to date, for each problem's status.
   */
  problems?: { evaluation: Evaluation | undefined; onShowHow(step: number): void };
}

/** The challenge's scenario, requirements and roles, in a strip above the canvas. */
export function Brief({ challenge, problems }: BriefProps) {
  const roles = challenge.task.roles ?? [];
  const walkthrough = challenge.walkthrough;
  return (
    <section className="brief" aria-label="Challenge">
      <div className="brief-scenario">
        <h2 className="panel-heading">Scenario</h2>
        {challenge.scenario.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="brief-requirements">
        <h2 className="panel-heading">Requirements</h2>
        <ol>
          {challenge.task.requirements.map((requirement) => (
            <li key={requirement.id}>{requirement.description ?? requirement.id}</li>
          ))}
        </ol>
        {roles.map((role) => (
          <p key={role.id} className="brief-roles">
            Give the role <span className="role-badge">{role.label ?? role.id}</span> to a component
            in your design{role.description ? `: ${role.description.toLowerCase()}` : "."}
          </p>
        ))}
      </div>
      {problems && walkthrough && (
        <div className="brief-problems">
          <h2 className="panel-heading">
            Problems to cover
            {problems.evaluation?.status === "evaluated" ? " · after your last evaluation" : ""}
          </h2>
          <ol>
            {walkthrough.problems.map((problem) => {
              const covered = problemCovered(problem, problems.evaluation);
              return (
                <li key={problem.text}>
                  <span
                    className={
                      covered === undefined ? "mark-open" : covered ? "mark-pass" : "mark-fail"
                    }
                    aria-hidden="true"
                  >
                    {covered === undefined ? "○" : covered ? "✓" : "✗"}
                  </span>
                  <span className="brief-problem-text">
                    {covered !== undefined && (
                      <span className="visually-hidden">
                        {covered ? "Covered: " : "Not covered: "}
                      </span>
                    )}
                    {problem.text}
                  </span>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => problems.onShowHow(problem.step)}
                  >
                    Show how
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
