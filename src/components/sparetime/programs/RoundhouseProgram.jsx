import { useEffect } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import Stepper from "@/components/sparetime/roundhouse/Stepper";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { clockText, loadRoundhouse, pause, reset, resume, setSound, start, totalSeconds, useRoundhouse } from "@/lib/roundhouse-store";

const PHASES = { round: "Round", rest: "Rest", done: "Finished" };
const MAIN = { idle: ["Start", start], running: ["Pause", pause], paused: ["Resume", resume], done: ["Done", reset] };

/** Roundhouse: timed rounds with rest between them. It keeps going while other programs are open. */
export default function RoundhouseProgram() {
  const { status, now, settings, saved } = useRoundhouse();
  const closeProgram = useCloseProgram();

  useEffect(() => {
    loadRoundhouse();
  }, []);

  const { rounds, work, rest, sound } = settings;
  const [mainLabel, mainAction] = MAIN[status];

  return (
    <ProgramWindow title="Roundhouse" onClose={closeProgram} desktopWidth="32rem">
      <div className="mx-auto w-full max-w-[28rem] space-y-5">
        {status === "idle" ? (
          <>
            <div>
              <Stepper setting="rounds" label="Rounds" value={rounds} text={rounds} />
              <Stepper setting="work" label="Round length" value={work} text={clockText(work)} />
              <Stepper setting="rest" label="Rest between rounds" value={rest} text={clockText(rest)} />
            </div>
            <p className="text-center text-[15px] text-[var(--st-ink-soft)]">{clockText(totalSeconds(settings))} in all</p>
          </>
        ) : (
          <div className={`rounded-[var(--st-radius)] border px-3 py-8 text-center ${now.phase === "round" ? "border-[var(--st-primary)] bg-[var(--st-primary)] text-[var(--st-on-primary)]" : "border-[var(--st-border-strong)]"}`}>
            <p role="status" className="font-display text-[1.4rem] leading-tight">{PHASES[now.phase]}{status === "paused" ? ", paused" : ""}</p>
            <p role="timer" className="font-display text-[5rem] leading-tight tabular-nums">{clockText(now.seconds)}</p>
            <p className="text-[15px]">
              {now.phase === "done" ? `${rounds} ${rounds === 1 ? "round" : "rounds"} complete` : now.phase === "rest" ? `Round ${now.round + 1} of ${rounds} is next` : `Round ${now.round} of ${rounds}`}
            </p>
          </div>
        )}

        <div className="flex gap-2">
          <button type="button" onClick={mainAction} className="st-hand st-button st-button-primary flex-1">{mainLabel}</button>
          {status === "running" || status === "paused" ? <button type="button" onClick={reset} className="st-hand st-button flex-1">Reset</button> : null}
        </div>

        <button type="button" role="switch" aria-checked={sound} onClick={() => setSound(!sound)} className="st-hand flex min-h-[var(--st-touch)] w-full items-center justify-between gap-3 border-t border-[var(--st-line)] pt-3 text-left text-[15px]">
          <span>Sound when rounds and rests change</span>
          <span className="font-semibold">{sound ? "On" : "Off"}</span>
        </button>
        {saved ? null : <p role="alert" className="text-sm">These settings could not be saved on this device. They stay only while Sparetime is open.</p>}
      </div>
    </ProgramWindow>
  );
}
