import Overlay from "@/components/sparetime/mothlight/Overlay";
import Playfield from "@/components/sparetime/mothlight/Playfield";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useMothlight } from "@/hooks/useMothlight";
import { LIGHTS } from "@/lib/mothlight-engine";

/** Mothlight: guide a moth along six porch lights. */
export default function MothlightGame() {
  const closeProgram = useCloseProgram();
  const game = useMothlight();
  const { ui, paused } = game;
  const canPause = ui.started && !paused && (ui.phase === "flying" || ui.phase === "perched");

  return (
    <ProgramWindow title="Mothlight" onClose={closeProgram}>
      <div className="mx-auto flex w-full max-w-[72rem] flex-col items-center gap-3 window-wide:flex-row window-wide:items-start window-wide:justify-center">
        <div className="order-2 w-full space-y-2 text-center window-wide:order-1 window-wide:w-40 window-wide:text-left">
          <p aria-live="polite" className="font-display text-[1.25rem]">
            Lights {ui.score} / {LIGHTS.length}
          </p>
          <p className="text-sm">Hold to climb. Release to land.</p>
          <button
            type="button"
            disabled={!canPause}
            onClick={game.pause}
            className="st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75 disabled:opacity-40"
          >
            Pause
          </button>
        </div>
        <div
          className="relative order-1 w-full window-wide:order-2"
          style={{ maxWidth: "min(100%, calc((100dvh - 11rem) * 1.1))" }}
        >
          <Playfield canvasRef={game.canvasRef} fieldRef={game.fieldRef} field={game.field} />
          <Overlay ui={ui} paused={paused} onResume={game.resume} onRestart={game.restart} />
        </div>
      </div>
    </ProgramWindow>
  );
}