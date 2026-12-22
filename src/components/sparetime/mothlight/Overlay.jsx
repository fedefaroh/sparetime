import { useEffect, useRef } from "react";
import { LIGHTS } from "@/lib/mothlight-engine";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-ink)] px-5 text-sm text-[var(--st-surface)] active:opacity-75";

const REASONS = {
  missed: "The moth flew past the light.",
  ground: "The moth hit the ground.",
  porch: "The moth hit the porch.",
};

/** Paused, run over, or route complete. A sibling of the playfield, so its buttons never fly the moth. */
export default function Overlay({ ui, paused, onResume, onRestart }) {
  const buttonRef = useRef(null);
  const freshRef = useRef(new Set()); // keys pressed after this overlay appeared
  const kind = ui.phase === "over" ? "over" : ui.phase === "complete" ? "complete" : paused ? "paused" : null;
  useEffect(() => {
    freshRef.current = new Set();
    if (kind) buttonRef.current?.focus({ preventScroll: true });
  }, [kind]);
  if (!kind) return null;

  // A key already held when the overlay appeared (Space from flying) must not
  // press the button on repeat or release. A new press still works.
  const keys = {
    onKeyDown: (event) => {
      if (event.repeat) event.preventDefault();
      else freshRef.current.add(event.key);
    },
    onKeyUp: (event) => {
      if (!freshRef.current.has(event.key)) event.preventDefault();
      freshRef.current.delete(event.key);
    },
  };

  const total = LIGHTS.length;
  return (
    <div
      role="alertdialog"
      aria-label={kind === "paused" ? "Paused" : "Run finished"}
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 border border-[var(--st-border-strong)] bg-[var(--st-surface)]/90 p-4 text-center"
    >
      {kind === "paused" ? (
        <>
          <p className="font-display text-[1.25rem]">Paused</p>
          <button ref={buttonRef} type="button" onClick={onResume} className={BTN} {...keys}>
            Resume
          </button>
        </>
      ) : null}
      {kind === "over" ? (
        <>
          <p className="font-display text-[1.25rem]">
            Lights reached: {ui.score} of {total}
          </p>
          <p className="text-sm">{REASONS[ui.reason]}</p>
          <button ref={buttonRef} type="button" onClick={onRestart} className={BTN} {...keys}>
            Try again
          </button>
        </>
      ) : null}
      {kind === "complete" ? (
        <>
          <p className="font-display text-[1.25rem]">Route complete</p>
          <p className="text-sm">
            Lights reached: {total} of {total}
          </p>
          <button ref={buttonRef} type="button" onClick={onRestart} className={BTN} {...keys}>
            Replay from the start
          </button>
        </>
      ) : null}
    </div>
  );
}