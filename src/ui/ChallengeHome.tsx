import type { Registry } from "solution-validator";
import type { Challenge } from "../challenges/challenge";

interface ChallengeHomeProps {
  challenges: readonly Challenge[];
  registry: Registry;
  onOpen(id: string): void;
}

/** The start screen: one card per challenge, in play order (design.md §19). */
export function ChallengeHome({ challenges, registry, onOpen }: ChallengeHomeProps) {
  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">ArchitectMate</span>
        <span className="topbar-tagline">
          A visual system design and solution architecture practice game
        </span>
      </header>
      <main className="home">
        <div className="home-intro">
          <h1>Challenges</h1>
          <p>
            Read the scenario, design a solution on AWS, and evaluate it. SolutionValidator checks
            every requirement by how the design behaves, not by how it looks.
          </p>
        </div>
        <ul className="challenge-cards">
          {challenges.map((challenge, index) => {
            const count = challenge.task.requirements.length;
            return (
              <li key={challenge.id} className="challenge-card">
                <div className="challenge-card-meta">
                  <span className="challenge-card-number">Challenge {index + 1}</span>
                  <span className="tag">{challenge.difficulty}</span>
                </div>
                <h2>{challenge.title}</h2>
                <p className="challenge-card-summary">{challenge.summary}</p>
                <div className="challenge-card-palette">
                  <span className="panel-heading">Components you can use</span>
                  <ul className="type-chips">
                    {challenge.palette.map((entry) => {
                      const type = registry.getType(entry.type);
                      return (
                        <li
                          key={entry.type}
                          className={`type-chip category-${type?.category ?? "unknown"}`}
                        >
                          {type?.label ?? entry.type}
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="challenge-card-footer">
                  <span className="challenge-card-count">
                    {count} {count === 1 ? "requirement" : "requirements"}
                  </span>
                  <button
                    type="button"
                    className="primary-button"
                    aria-label={`Start challenge: ${challenge.title}`}
                    onClick={() => onOpen(challenge.id)}
                  >
                    Start challenge
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
