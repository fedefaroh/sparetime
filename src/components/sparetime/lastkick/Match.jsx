import { useCallback, useEffect, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import Controls from "@/components/sparetime/lastkick/Controls";
import PowerBar from "@/components/sparetime/lastkick/PowerBar";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { EXTRA_TIME, LAST, findChapter } from "@/lib/lastkick-chapters";
import { CANVAS, drawKick } from "@/lib/lastkick-draw";
import { ballSound, kickMoment, kickSound } from "@/lib/game-sounds";
import { VIEW_W, aimAt, ballsLeft, cancelCharge, kick, setBend, startCharge, step, stepAim, windAt } from "@/lib/lastkick-engine";

const some = (number, one, many) => `${number} ${number === 1 ? one : many}`;
const BENDS = [0, -1, 1];
const KICKS = ["Space", "KeyS"]; // S is what shoots in every sport at the Sports Ground

function windWords(run) {
  if (!run.spec.wind) return null;
  const wind = windAt(run.spec, run.clock);
  const size = Math.abs(wind);
  if (size < 2) return "Wind: still";
  return `Wind: ${size < 7 ? "light" : "strong"}, blowing ${wind < 0 ? "left" : "right"}`;
}

const look = (run) => ({
  phase: run.phase,
  goals: run.goals,
  used: run.kicks.length,
  bend: run.bend,
  charging: run.charging,
  power: Math.round(run.charge * 100),
  wind: windWords(run),
  label: run.phase === "result" ? run.shot.label : null,
});
const same = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);

/** A filled dot for each goal, a crossed one for each miss, and an empty one for each ball left. */
function Tally({ kicks, left }) {
  const dot = "inline-flex h-4 w-4 items-center justify-center rounded-full border border-[var(--st-ink)] text-[13px] leading-none";
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-1">
      {kicks.map((goal, index) => <span key={index} className={`${dot} ${goal ? "bg-[var(--st-ink)]" : ""}`}>{goal ? "" : "×"}</span>)}
      {Array.from({ length: left }, (_, index) => <span key={`left-${index}`} className={`${dot} opacity-40`} />)}
    </span>
  );
}

/** One visit to a place, or a run of extra time. */
export default function Match({ run, startPaused, best, onResult, onAgain, onNext, onPlaces }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null);
  const settled = useRef(run.phase);
  const [ui, setUi] = useState(() => look(run));
  const [paused, setPaused] = useState(startPaused);
  const [before] = useState(best); // the best to beat, as this run began
  const extra = run.id === EXTRA_TIME;
  const chapter = findChapter(run.id);
  const place = findChapter(run.spec.id);
  const over = ui.phase === "over" || ui.phase === "complete";
  const live = !paused && !over;
  const canAct = live && ui.phase === "aim";

  const sync = useCallback(() => {
    const next = look(run);
    setUi((now) => (same(now, next) ? now : next));
  }, [run]);
  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawKick(ctx, run, reduceMotion);
  }, [run, reduceMotion]);
  useEffect(() => {
    draw();
    if (!startPaused) canvasRef.current?.focus({ preventScroll: true });
  }, [draw, startPaused]);

  const act = useCallback((change) => {
    if (!live) return;
    change(run);
    sync();
  }, [live, run, sync]);
  const cancel = useCallback(() => {
    cancelCharge(run);
    sync();
  }, [run, sync]);
  const pause = useCallback(() => {
    cancel();
    setPaused(true);
  }, [cancel]);
  const resume = () => {
    setPaused(false);
    canvasRef.current?.focus({ preventScroll: true });
  };

  useGameLoop({
    running: live,
    onStep: () => {
      step(run);
      if (run.phase !== settled.current) {
        settled.current = run.phase;
        if (run.phase === "flight") kickSound();
        else if (run.phase === "result") ballSound(kickMoment(run.shot, run.spec.id));
        if (run.phase === "result" || run.phase === "complete") onResult(run);
      }
      sync();
    },
    onDraw: draw,
    onAway: pause,
  });
  useEffect(draw, [draw, over]);

  useEffect(() => {
    if (!live) return undefined;
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape" || event.code === "KeyP") {
        event.preventDefault(); // pauses, instead of closing the window
        if (!event.repeat) pause();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        act((now) => stepAim(now, event.key === "ArrowLeft" ? -1 : 1));
      } else if (KICKS.includes(event.code)) {
        event.preventDefault();
        if (!event.repeat) act(startCharge);
      } else if (event.code === "KeyB" && !event.repeat) {
        act((now) => setBend(now, BENDS[(BENDS.indexOf(now.bend) + 1) % 3]));
      }
    };
    const onKeyUp = (event) => {
      if (!KICKS.includes(event.code)) return;
      event.preventDefault();
      act(kick);
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [live, act, pause]);

  const aimWith = (event) => {
    if (event.type === "pointermove" && !event.buttons) return;
    const box = event.currentTarget.getBoundingClientRect();
    act((now) => aimAt(now, ((event.clientX - box.left) / box.width) * VIEW_W));
  };

  const again = { label: "Play again", onClick: onAgain };
  const places = { label: "All places", onClick: onPlaces };
  const left = ballsLeft(run);
  const goalsLine = extra ? some(ui.goals, "goal", "goals") : `Goals ${ui.goals} / ${run.spec.need}`;
  const result = () => {
    if (extra) return { title: ui.goals > before ? "New best" : "Extra time is over", lines: [`${some(ui.goals, "goal", "goals")} · Best ${Math.max(before, ui.goals)}`], actions: [again, places] };
    if (ui.phase === "over") return { title: "Out of balls", lines: [`${ui.goals} of ${run.spec.need} goals. It'll still be here tomorrow.`], actions: [again, places] };
    if (run.id === LAST) return { title: ui.goals ? "Goal" : "No goal", lines: [ui.goals ? chapter.after : chapter.missed, ui.goals ? "That was the last kick." : `${run.shot.label}. That was the last kick.`], actions: [{ ...again, label: "Take it again" }, places] };
    return { title: chapter.after, lines: [`Finished in ${some(ui.used, "ball", "balls")}.`], actions: [{ label: "Go on", onClick: onNext }, again, places] };
  };
  const ending = over ? result() : null;

  return (
    <div className="mx-auto flex w-full max-w-[76rem] flex-col items-center gap-3 window-wide:flex-row window-wide:items-start window-wide:justify-center">
      <div className="st-kick-stage relative order-1 w-full max-w-[min(100%,calc((100dvh_-_26rem)*1.1))] overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] window-wide:order-2" style={{ aspectRatio: `${CANVAS.width} / ${CANVAS.height}` }}>
        <canvas
          ref={canvasRef}
          width={CANVAS.width}
          height={CANVAS.height}
          tabIndex={0}
          aria-label={`${place.name}. Left and Right arrows aim. Hold Space or S to charge, and let go to kick.${run.spec.bend ? " B changes the bend." : ""}`}
          onPointerDown={aimWith}
          onPointerMove={aimWith}
          className="h-full w-full cursor-crosshair touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--st-focus)]"
          style={{ imageRendering: "pixelated" }}
        />
        <p role="status" className={ui.label ? "pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 whitespace-nowrap rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 py-1 font-display text-[1.25rem]" : "sr-only"}>
          {ui.label}
        </p>
        {paused ? <GameOverlay title="Paused" actions={[{ label: "Resume", onClick: resume }, { label: "Start again", onClick: onAgain }, places]} /> : null}
        {ending ? (
          <GameOverlay title={ending.title} actions={ending.actions}>
            {ending.lines.map((text) => <p key={text} className="text-[15px]">{text}</p>)}
          </GameOverlay>
        ) : null}
      </div>
      <div className="order-2 flex w-full max-w-[34rem] shrink-0 flex-col gap-3 window-wide:order-1 window-wide:w-60">
        <div className="space-y-1">
          <h3 className="font-display text-[1.25rem] leading-tight">{extra ? "Extra time" : chapter.name}</h3>
          <p className="text-[15px]">{extra ? place.name : chapter.before}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-[15px] font-semibold tabular-nums">{goalsLine}</p>
          <Tally kicks={extra ? run.kicks.filter((goal) => !goal) : run.kicks} left={left} />
          <span className="sr-only">{extra ? `${some(left, "miss", "misses")} left` : `${some(left, "ball", "balls")} left`}</span>
        </div>
        <PowerBar power={ui.power} lo={run.spec.lo} hi={run.spec.hi} />
        <Controls
          canAct={canAct}
          charging={ui.charging}
          bends={Boolean(run.spec.bend)}
          bend={ui.bend}
          onAim={(direction) => act((now) => stepAim(now, direction))}
          onBend={(bend) => act((now) => setBend(now, bend))}
          onCharge={() => act(startCharge)}
          onKick={() => act(kick)}
          onCancel={cancel}
        />
        {ui.wind ? <p className="text-sm font-semibold">{ui.wind}</p> : null}
        <p className="text-sm text-[var(--st-ink-soft)]">{extra ? `Best: ${some(Math.max(before, ui.goals), "goal", "goals")}` : chapter.tip}</p>
        <button type="button" onClick={pause} disabled={!live} className="st-hand st-button">Pause</button>
      </div>
    </div>
  );
}
