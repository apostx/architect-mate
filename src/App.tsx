import { useMemo, useState } from "react";
import { VERSION as VALIDATOR_VERSION } from "solution-validator";
import { loadChallenges, loadGlossary } from "./challenges/index";
import { ChallengeHome } from "./ui/ChallengeHome";
import { ChallengeScreen } from "./ui/ChallengeScreen";
import { createGameRegistry } from "./validation/registry";

const SOURCE_URL = "https://github.com/apostx/architect-mate";

/** The game: the challenge list or one challenge, with the versions and the source link below. */
export function App() {
  const registry = useMemo(() => createGameRegistry(), []);
  const challenges = useMemo(() => loadChallenges(registry), [registry]);
  const glossary = useMemo(() => loadGlossary(), []);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = challenges.find((challenge) => challenge.id === openId);

  return (
    <div className="page">
      {open ? (
        <ChallengeScreen
          key={open.id}
          challenge={open}
          registry={registry}
          glossary={glossary}
          onBack={() => setOpenId(null)}
        />
      ) : (
        <ChallengeHome challenges={challenges} registry={registry} onOpen={setOpenId} />
      )}
      <footer className="footer">
        <span>ArchitectMate {__APP_VERSION__}</span>
        <span>SolutionValidator {VALIDATOR_VERSION}</span>
        <span>Packs: {registry.packs.map((pack) => `${pack.id} ${pack.version}`).join(", ")}</span>
        <a href={SOURCE_URL}>Source code (AGPL-3.0)</a>
      </footer>
    </div>
  );
}
