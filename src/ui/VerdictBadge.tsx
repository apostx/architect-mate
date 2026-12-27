import type { Verdict } from "solution-validator";

const TEXT = {
  requirement: { pass: "Pass", fail: "Fail", undecidable: "Undecidable" },
  connection: { pass: "Works", fail: "Fails", undecidable: "Undecidable" },
} as const;

/** A verdict as a labelled badge. `undecidable` keeps its own look; it is never a pass or fail. */
export function VerdictBadge({
  verdict,
  kind,
  small = false,
}: {
  verdict: Verdict;
  kind: "requirement" | "connection";
  /** The smaller badge of a component under its requirement. */
  small?: boolean;
}) {
  return (
    <span className={`verdict-badge verdict-${verdict}${small ? " small" : ""}`}>
      {TEXT[kind][verdict]}
    </span>
  );
}
