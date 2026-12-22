import { useEffect, useRef } from "react";
import { SCENES } from "@/lib/lastkick-engine";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-ink)] px-5 text-sm text-[var(--st-surface)] active:opacity-75";

/** Pause, out of shots, and the end of the run. A sibling of the pitch. */
export default function Overlay({ ui, paused, game }) {
  const buttonRef = useRef(null);
  const kind = ui.phase === "end" ? "end" : ui.phase === "failed" ? "failed" : paused ? "paused" : null;
  useEffect(() => {
    if (kind) buttonRef.current?.focus({ preventScroll: true });
  }, [kind]);
  if (!kind) return null;
  const scene = SCENES[ui.scene];

  return (
    <div
      role="alertdialog"
      aria-label={kind === "paused" ? "Paused" : kind === "failed" ? "Out of shots" : "Run finished"}
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 border border-[var(--st-border-strong)] bg-[var(--st-surface)]/90 p-4 text-center"
    >
      {kind === "paused" ? (
        <>
          <p className="font-display text-[1.25rem]">Paused</p>
          <button ref={buttonRef} type="button" onClick={game.resume} className={BTN}>
            Resume
          </button>
        </>
      ) : null}
      {kind === "failed" ? (
        <>
          <p className="font-display text-[1.25rem]">Out of shots</p>
          <p className="text-sm">No goal on the {scene.name.toLowerCase()}.</p>
          <button ref={buttonRef} type="button" onClick={game.retry} className={BTN}>
            Retry this scene
          </button>
        </>
      ) : null}
      {kind === "end" ? (
        <>
          <p className="font-display text-[1.25rem]">{ui.scored ? "Goal. That's the game." : "No goal. That was the last kick."}</p>
          <p className="text-sm">{ui.label}</p>
          <button ref={buttonRef} type="button" onClick={game.restart} className={BTN}>
            Replay from the start
          </button>
        </>
      ) : null}
    </div>
  );
}