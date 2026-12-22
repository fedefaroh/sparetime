import { useEffect, useReducer } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import CalculatorKeypad from "@/components/sparetime/calculator/CalculatorKeypad";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { INITIAL, displayText, keyToAction, pendingText, reduce } from "@/lib/calculator-engine";

/**
 * Calculator: a four-function handheld. State is local, so reopening starts at 0.
 * Keyboard: one keypress is one action, and Enter or Space on a focused button
 * is left to the button itself.
 */
export default function CalculatorProgram() {
  const closeProgram = useCloseProgram();
  const [state, dispatch] = useReducer(reduce, INITIAL);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      // A calculator shortcut belongs to the focused calculator, not the desktop
      // or a separate modal/browser control.
      if (!(event.target instanceof Element) || !event.target.closest("[data-sparetime-program-window]")) return;
      const action = keyToAction(event.key);
      if (!action) return;
      if (event.key === "Enter" && event.target instanceof Element && event.target.closest("button")) {
        return;
      }
      event.preventDefault();
      dispatch(action);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ProgramWindow title="Calculator" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[22rem] space-y-3">
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          aria-label="Display"
          className="border border-[var(--st-line)] bg-[var(--st-paper)] px-3 py-2 text-right"
        >
          <p className="h-4 truncate text-xs text-[var(--st-ink-soft)]">{pendingText(state)}</p>
          <p className="truncate font-display text-[1.75rem] leading-tight tabular-nums">
            {displayText(state)}
          </p>
        </div>
        <CalculatorKeypad pendingOp={state.typing ? null : state.op} onAction={dispatch} />
      </div>
    </ProgramWindow>
  );
}