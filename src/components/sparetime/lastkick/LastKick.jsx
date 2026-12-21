import Controls from "@/components/sparetime/lastkick/Controls";
import Field from "@/components/sparetime/lastkick/Field";
import Overlay from "@/components/sparetime/lastkick/Overlay";
import PowerBar from "@/components/sparetime/lastkick/PowerBar";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useLastKick } from "@/hooks/useLastKick";
import { SCENES } from "@/lib/lastkick-engine";

/** Last Kick: practice field, pickup court, one penalty. One aim-and-charge kick throughout. */
export default function LastKick() {
  const closeProgram = useCloseProgram();
  const game = useLastKick();
  const { ui, paused } = game;
  const scene = SCENES[ui.scene];
  const canAct = !paused && ui.phase === "aim";
  const left = scene.attempts - ui.used;

  return (
    <ProgramWindow title="Last Kick" onClose={closeProgram}>
      <div className="mx-auto flex w-full max-w-[44rem] flex-col items-center gap-3 window-wide:flex-row window-wide:items-start window-wide:justify-center">
        <div className="relative order-1 w-full max-w-[min(100%,calc((100dvh_-_20rem)*1.1))] window-wide:order-2 window-wide:max-w-[min(60%,calc((100dvh_-_6rem)*1.1))]">
          <Field game={game} />
          {ui.label && !paused ? (
            <p
              role="status"
              className="absolute left-1/2 top-[55%] -translate-x-1/2 border border-[var(--st-ink)] bg-[var(--st-surface)] px-3 py-1 font-display text-[1.25rem]"
            >
              {ui.label}
            </p>
          ) : null}
          <Overlay ui={ui} paused={paused} game={game} />
        </div>
        <div className="order-2 w-full space-y-2 window-wide:order-1 window-wide:w-48">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-[0.9375rem]">
              {ui.scene + 1}. {scene.name}
            </p>
            <p aria-live="polite" className="shrink-0 text-xs">
              {left} {left === 1 ? "shot" : "shots"} left
            </p>
          </div>
          <p className="text-sm">Aim left or right. Hold to charge. Release to kick.</p>
          <PowerBar power={ui.power} scene={ui.scene} />
          <Controls game={game} canAct={canAct} />
          <button
            type="button"
            onClick={game.pause}
            disabled={paused || ui.phase === "end" || ui.phase === "failed"}
            className="st-hand inline-flex min-h-[2.5rem] w-full items-center justify-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px disabled:opacity-40"
          >
            Pause
          </button>
        </div>
      </div>
    </ProgramWindow>
  );
}