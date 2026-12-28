import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { IntentVerdict, Registry, Solution, Verdict } from "solution-validator";
import type { Challenge, Position } from "../challenges/challenge";
import type { GlossaryTerm } from "../challenges/glossary";
import { type Evaluation, evaluate } from "../game/evaluate";
import { canRedo, canUndo, record, redo, startHistory, undo } from "../game/history";
import { componentLabel, type MessageContext } from "../game/messages";
import {
  assignFailureDomain,
  defaultBoxes,
  fitZones,
  placeComponent,
  placeFromDrawing,
  resizeZone,
  type Size,
  zonesFor,
} from "../game/network";
import { startRegion } from "../game/region";
import { startSettings } from "../game/settings";
import {
  addComponent,
  addConnection,
  connectionOptions,
  initialSolution,
  lockedIds,
  portsFor,
  positionOf,
  removeComponent,
  removeConnection,
} from "../game/solution";
import { stepChanges } from "../game/walkthrough";
import { Brief } from "./Brief";
import { Canvas, type Selection } from "./Canvas";
import { Inspector } from "./Inspector";
import { Icon } from "./icons";
import { Palette } from "./Palette";
import { ResultsDrawer } from "./ResultsDrawer";
import { WalkthroughPanel } from "./WalkthroughPanel";

interface ChallengeScreenProps {
  challenge: Challenge;
  registry: Registry;
  glossary: readonly GlossaryTerm[];
  /** Goes back to the challenge list. */
  onBack(): void;
}

export function ChallengeScreen(props: ChallengeScreenProps) {
  return (
    <ReactFlowProvider>
      <ChallengeWorkspace {...props} />
    </ReactFlowProvider>
  );
}

/** What decides the verdicts: everything but the canvas positions in `meta`. */
function designKey(solution: Solution): string {
  return JSON.stringify({
    components: solution.components.map(({ meta: _meta, ...rest }) => rest),
    intents: solution.intents ?? [],
  });
}

interface EvaluationState {
  result: Evaluation;
  solution: Solution;
  key: string;
}

const NO_RESULTS: readonly IntentVerdict[] = [];

interface PendingConnection {
  from: string;
  to: string;
  actions: readonly string[];
  /** The action chosen, when the target accepts it on several ports and a port is asked next. */
  action?: string;
  ports?: readonly string[];
  /** Where the chooser opens, relative to the canvas. */
  point: Position;
}

/** Where the walkthrough is: a step (0-based) or, past the steps, the typical mistakes. */
interface WalkState {
  page: number;
  mistake: number;
  /** Whether the brief was open before the walkthrough, to restore it afterwards. */
  brief: boolean;
}

function ChallengeWorkspace({ challenge, registry, glossary, onBack }: ChallengeScreenProps) {
  const flow = useReactFlow();
  const canvasRef = useRef<HTMLDivElement>(null);
  const locked = useMemo(() => lockedIds(challenge), [challenge]);
  // The design and its steps, for Undo and Redo within the session (design.md §32).
  const [history, setHistory] = useState(() => startHistory(initialSolution(challenge)));
  const solution = history.present;
  const setSolution = useCallback(
    (next: Solution | ((current: Solution) => Solution)) =>
      setHistory((current) =>
        record(current, typeof next === "function" ? next(current.present) : next),
      ),
    [],
  );
  const [selection, setSelection] = useState<Selection>(null);
  const [evaluation, setEvaluation] = useState<EvaluationState | null>(null);
  const [briefOpen, setBriefOpen] = useState(true);
  const [resultsExpanded, setResultsExpanded] = useState(true);
  const [pending, setPending] = useState<PendingConnection | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [walk, setWalk] = useState<WalkState | null>(null);
  const startKey = useMemo(() => designKey(initialSolution(challenge)), [challenge]);

  const context: MessageContext = { registry, challenge, solution };
  const outdated = evaluation !== null && evaluation.key !== designKey(solution);
  const walkthrough = challenge.walkthrough;

  // The walkthrough's page: the solution on the canvas, its evaluation and what it adds.
  const walkView = useMemo(() => {
    if (!walk || !walkthrough) return null;
    const step = walkthrough.steps[walk.page];
    const shown = step?.solution ?? walkthrough.mistakes[walk.mistake]?.solution;
    if (!shown) return null;
    const previous = step ? walkthrough.steps[walk.page - 1]?.solution : undefined;
    const { changes, newIds } = step
      ? stepChanges(registry, { registry, challenge, solution: shown }, previous, shown)
      : { changes: [], newIds: new Set<string>() };
    const result = evaluate(challenge, shown, registry);
    const shownVerdicts = new Map<string, Verdict>(
      result.status === "evaluated"
        ? result.intents.map((intent) => [intent.intent, intent.verdict])
        : [],
    );
    return { solution: shown, evaluation: result, changes, newIds, verdicts: shownVerdicts };
  }, [walk, walkthrough, registry, challenge]);
  const intentResults =
    evaluation && !outdated && evaluation.result.status === "evaluated"
      ? evaluation.result.intents
      : NO_RESULTS;
  const verdicts = useMemo(
    () => new Map<string, Verdict>(intentResults.map((result) => [result.intent, result.verdict])),
    [intentResults],
  );

  // The results take room from the canvas: show the whole design next to them.
  useEffect(() => {
    if (!evaluation) return;
    const frame = requestAnimationFrame(() => {
      void flow.fitView({ padding: 0.2, maxZoom: 1, duration: 250 });
    });
    return () => cancelAnimationFrame(frame);
  }, [evaluation, flow]);

  // Each walkthrough page shows its whole solution.
  useEffect(() => {
    if (!walkView) return;
    const frame = requestAnimationFrame(() => {
      void flow.fitView({ padding: 0.2, maxZoom: 1, duration: 250 });
    });
    return () => cancelAnimationFrame(frame);
  }, [walkView, flow]);

  /** Opens the walkthrough at a step, counted from 1. The panel needs the room of the brief. */
  function openWalkthrough(step: number) {
    setSelection(null);
    setPending(null);
    setNotice(null);
    setWalk((current) => ({
      page: Math.max(0, step - 1),
      mistake: 0,
      brief: current?.brief ?? briefOpen,
    }));
    setBriefOpen(false);
  }

  /** Back to the player's own design, with the brief as it was. */
  function closeWalkthrough() {
    if (walk) setBriefOpen(walk.brief);
    setWalk(null);
  }

  useEffect(() => {
    if (!pending && !notice && !leaving) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPending(null);
        setNotice(null);
        setLeaving(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending, notice, leaving]);

  function undoStep() {
    setPending(null);
    setHistory(undo);
  }

  function redoStep() {
    setPending(null);
    setHistory(redo);
  }

  // Ctrl+Z, and Ctrl+Shift+Z or Ctrl+Y (⌘ on a Mac), outside text fields, which keep their own
  // undo. The walkthrough shows a reference: the player's design does not change there.
  useEffect(() => {
    if (walk) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || isTextField(event.target)) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undoStep();
      } else if ((key === "z" && event.shiftKey) || (key === "y" && !event.shiftKey)) {
        event.preventDefault();
        redoStep();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /** The design is not saved, so leaving after a change asks first (design.md §19). */
  function back() {
    if (designKey(solution) === startKey) onBack();
    else setLeaving(true);
  }

  function add(type: string, position: Position, zone?: string, size?: Size) {
    const added = addComponent(solution, registry, type, position);
    let next = added.solution;
    if (size) next = resizeZone(next, added.id, size);
    if (zone) next = placeComponent(next, registry, added.id, zone);
    // Placement follows the frame the component is drawn in, as on every later move.
    const placed = zonesFor(next, registry, defaultBoxes(next, registry), added.id);
    if (placed[0] !== zone || placed.length > 1) {
      next = placeFromDrawing(next, registry, added.id, placed);
    }
    // A new subnet gets an availability zone, so that the design stays decidable (design.md §21).
    next = assignFailureDomain(next, registry, challenge.palette, added.id);
    // So does an on/off setting without a pack default, such as TLS only (design.md §26).
    next = startSettings(next, registry, challenge.palette, added.id);
    // And a component with a region gets the challenge's first region (design.md §28).
    next = startRegion(next, registry, challenge.palette, added.id);
    next = fitZones(next, registry, defaultBoxes(next, registry));
    setSolution(next);
    setSelection({ kind: "component", id: added.id });
  }

  /** Adds a component to the right of the others, and pans to it when it is out of view. */
  function addNext(type: string) {
    const positions = solution.components.map(positionOf);
    const last = positions.at(-1) ?? { x: 0, y: 0 };
    const right = Math.max(...positions.map((position) => position.x), last.x);
    const position = { x: right + 360, y: last.y };
    add(type, position);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const topLeft = flow.screenToFlowPosition({ x: rect.left, y: rect.top });
    const bottomRight = flow.screenToFlowPosition({ x: rect.right, y: rect.bottom });
    const visible =
      position.x >= topLeft.x &&
      position.x + 200 <= bottomRight.x &&
      position.y >= topLeft.y &&
      position.y + 80 <= bottomRight.y;
    if (!visible) {
      void flow.setCenter(position.x + 90, position.y + 30, {
        zoom: flow.getZoom(),
        duration: 250,
      });
    }
  }

  function remove(target: NonNullable<Selection>) {
    if (target.kind === "component") {
      if (locked.has(target.id)) return;
      setSolution((current) => removeComponent(current, registry, target.id, locked));
    } else {
      setSolution((current) => removeConnection(current, target.id));
    }
    setSelection((current) => (current?.id === target.id ? null : current));
  }

  function connect(from: string, to: string, point: Position) {
    setNotice(null);
    const target = solution.components.find((component) => component.id === to);
    if (!target) return;
    const { actions } = connectionOptions(registry, target.type);
    if (actions.length === 0) {
      setNotice(`${componentLabel(context, to)} does not accept requests from other components.`);
      return;
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    const asked: PendingConnection = {
      from,
      to,
      actions,
      point: { x: point.x - (rect?.left ?? 0), y: point.y - (rect?.top ?? 0) },
    };
    if (actions.length === 1) chooseAction(asked, actions[0] as string);
    else setPending(asked);
  }

  /** After the action, the port, when the target accepts the action on more than one. */
  function chooseAction(asked: PendingConnection, action: string) {
    const target = solution.components.find((component) => component.id === asked.to);
    const ports = target ? portsFor(registry, target.type, action) : [];
    if (ports.length > 1) setPending({ ...asked, action, ports });
    else finishConnection(asked.from, asked.to, action, ports[0]);
  }

  function finishConnection(from: string, to: string, action: string, port?: string) {
    const added = addConnection(solution, registry, from, to, action, port);
    setSolution(added.solution);
    setSelection({ kind: "connection", id: added.id });
    setPending(null);
  }

  function runEvaluation() {
    setEvaluation({
      result: evaluate(challenge, solution, registry),
      solution,
      key: designKey(solution),
    });
    setResultsExpanded(true);
  }

  const selected =
    selection &&
    (selection.kind === "component"
      ? solution.components.some((component) => component.id === selection.id)
      : solution.intents?.some((intent) => intent.id === selection.id))
      ? selection
      : null;

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="secondary-button back-button" onClick={back}>
          <Icon name="chevronLeft" size={16} strokeWidth={2.2} />
          Challenges
        </button>
        <span className="brand">ArchitectMate</span>
        <span className="topbar-divider" aria-hidden="true" />
        <h1 className="challenge-title">{challenge.title}</h1>
        <span className="tag">{challenge.difficulty}</span>
        <span className="topbar-spacer" />
        <span className="history-buttons">
          <button
            type="button"
            className="secondary-button icon-only"
            aria-label="Undo"
            title={`Undo (${SHORTCUTS.undo})`}
            aria-keyshortcuts={SHORTCUTS.undoKeys}
            disabled={walk !== null || !canUndo(history)}
            onClick={undoStep}
          >
            <Icon name="undo" size={18} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="secondary-button icon-only"
            aria-label="Redo"
            title={`Redo (${SHORTCUTS.redo})`}
            aria-keyshortcuts={SHORTCUTS.redoKeys}
            disabled={walk !== null || !canRedo(history)}
            onClick={redoStep}
          >
            <Icon name="redo" size={18} strokeWidth={2} />
          </button>
        </span>
        <span className="topbar-divider" aria-hidden="true" />
        <button
          type="button"
          className="secondary-button"
          aria-expanded={briefOpen}
          onClick={() => setBriefOpen((open) => !open)}
        >
          {briefOpen ? "Hide brief" : "Show brief"}
        </button>
        {walkthrough && (
          <button
            type="button"
            className={`secondary-button${walk ? " pressed" : ""}`}
            aria-pressed={walk !== null}
            disabled={!evaluation}
            title={evaluation ? undefined : "Evaluate your design once to open the walkthrough."}
            onClick={() => (walk ? closeWalkthrough() : openWalkthrough(1))}
          >
            <Icon name="flag" size={18} strokeWidth={2} />
            Walkthrough
          </button>
        )}
        <button
          type="button"
          className="primary-button"
          disabled={walk !== null}
          onClick={runEvaluation}
        >
          <Icon name="check" size={18} strokeWidth={2.2} />
          Evaluate solution
        </button>
      </header>

      {walk && (
        <div className="walkthrough-banner" role="status">
          <span>
            You are looking at a reference solution, built step by step. Your own design is kept.
          </span>
          <button type="button" className="secondary-button" onClick={closeWalkthrough}>
            Back to my design
          </button>
        </div>
      )}

      {briefOpen && (
        <Brief
          challenge={challenge}
          {...(evaluation && walkthrough
            ? {
                problems: {
                  evaluation: outdated ? undefined : evaluation.result,
                  onShowHow: openWalkthrough,
                },
              }
            : {})}
        />
      )}

      <main className={`workspace${walkView ? " walking" : ""}`}>
        {walkView && walk && walkthrough ? (
          <>
            <Canvas
              challenge={challenge}
              registry={registry}
              solution={walkView.solution}
              locked={locked}
              selection={null}
              verdicts={walkView.verdicts}
              containerRef={canvasRef}
              onSelect={() => {}}
              onChange={() => {}}
              onAdd={() => {}}
              onRemove={() => {}}
              onConnect={() => {}}
              readOnly
              highlighted={walkView.newIds}
            />
            <WalkthroughPanel
              challenge={challenge}
              registry={registry}
              walkthrough={walkthrough}
              glossary={glossary}
              page={walk.page}
              mistake={walk.mistake}
              solution={walkView.solution}
              evaluation={walkView.evaluation}
              changes={walkView.changes}
              onPage={(page) =>
                setWalk((current) => (current ? { ...current, page, mistake: 0 } : current))
              }
              onMistake={(mistake) =>
                setWalk((current) => (current ? { ...current, mistake } : current))
              }
            />
          </>
        ) : (
          <>
            <Canvas
              challenge={challenge}
              registry={registry}
              solution={solution}
              locked={locked}
              selection={selected}
              verdicts={verdicts}
              containerRef={canvasRef}
              onSelect={setSelection}
              onChange={setSolution}
              onAdd={add}
              onRemove={remove}
              onConnect={connect}
            />
            <Palette registry={registry} palette={challenge.palette} onAdd={addNext} />
            {selected && (
              <Inspector
                key={`${selected.kind}:${selected.id}`}
                challenge={challenge}
                registry={registry}
                solution={solution}
                locked={locked}
                selection={selected}
                intentResult={intentResults.find((result) => result.intent === selected.id)}
                onChange={setSolution}
                onRemove={remove}
                onClose={() => setSelection(null)}
              />
            )}
            {pending && (
              <div
                className="action-chooser floating-panel"
                role="dialog"
                aria-label={
                  pending.action ? "Choose the connection's port" : "Choose the connection's action"
                }
                style={{ left: pending.point.x, top: pending.point.y }}
              >
                {pending.action && pending.ports ? (
                  <p>
                    Which port does {componentLabel(context, pending.from)} use to{" "}
                    {(registry.getAction(pending.action)?.label ?? pending.action).toLowerCase()}{" "}
                    {componentLabel(context, pending.to)}?
                  </p>
                ) : (
                  <p>
                    What does {componentLabel(context, pending.from)} do with{" "}
                    {componentLabel(context, pending.to)}?
                  </p>
                )}
                <div className="action-chooser-buttons">
                  {pending.action && pending.ports
                    ? pending.ports.map((port) => (
                        <button
                          key={port}
                          type="button"
                          className="secondary-button"
                          onClick={() =>
                            finishConnection(
                              pending.from,
                              pending.to,
                              pending.action as string,
                              port,
                            )
                          }
                        >
                          {registry.getPort(port)?.label ?? port}
                        </button>
                      ))
                    : pending.actions.map((action) => (
                        <button
                          key={action}
                          type="button"
                          className="secondary-button"
                          onClick={() => chooseAction(pending, action)}
                        >
                          {registry.getAction(action)?.label ?? action}
                        </button>
                      ))}
                  <button type="button" className="link-button" onClick={() => setPending(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {notice && (
              <div className="notice floating-panel" role="status">
                {notice}
                <button type="button" className="link-button" onClick={() => setNotice(null)}>
                  Dismiss
                </button>
              </div>
            )}
            {solution.components.length === (challenge.task.provided ?? []).length && (
              <p className="canvas-hint">
                Drag components from the left onto the canvas, then connect them from a component's
                right edge.
              </p>
            )}
          </>
        )}
      </main>

      {leaving && (
        <div className="dialog-backdrop">
          <div
            className="dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="leave-title"
            aria-describedby="leave-text"
          >
            <h2 id="leave-title">Leave this challenge?</h2>
            <p id="leave-text">Your design is not saved. Coming back starts the challenge over.</p>
            <div className="dialog-buttons">
              <button type="button" className="secondary-button" onClick={onBack}>
                Leave challenge
              </button>
              <button
                type="button"
                className="primary-button"
                // biome-ignore lint/a11y/noAutofocus: the dialog's safe choice takes the focus
                autoFocus
                onClick={() => setLeaving(false)}
              >
                Stay
              </button>
            </div>
          </div>
        </div>
      )}

      {evaluation && !walk && (
        <ResultsDrawer
          evaluation={evaluation.result}
          context={{ registry, challenge, solution: evaluation.solution }}
          outdated={outdated}
          expanded={resultsExpanded}
          onToggle={() => setResultsExpanded((open) => !open)}
          onSelectConnection={(id) => {
            if (solution.intents?.some((intent) => intent.id === id)) {
              setSelection({ kind: "connection", id });
            }
          }}
          onSelectComponent={(id) => {
            if (solution.components.some((component) => component.id === id)) {
              setSelection({ kind: "component", id });
            }
          }}
        />
      )}
    </div>
  );
}

const MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

/** The shortcuts of Undo and Redo, as the platform writes them (design.md §32). */
const SHORTCUTS = MAC
  ? { undo: "⌘Z", redo: "⇧⌘Z", undoKeys: "Meta+Z", redoKeys: "Meta+Shift+Z" }
  : {
      undo: "Ctrl+Z",
      redo: "Ctrl+Shift+Z",
      undoKeys: "Control+Z",
      redoKeys: "Control+Shift+Z Control+Y",
    };

const TEXT_INPUTS = new Set(["text", "number", "search", "email", "url", "tel", "password"]);

/** Whether a key goes to a field that edits text, which has its own undo. */
function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && TEXT_INPUTS.has(target.type);
}
