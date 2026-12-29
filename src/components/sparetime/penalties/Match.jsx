import { useCallback, useEffect, useRef, useState } from "react";
import Controls from "@/components/sparetime/penalties/Controls";
import Dots from "@/components/sparetime/penalties/Dots";
import PowerBar from "@/components/sparetime/penalties/PowerBar";
import { useKickKeys } from "@/components/sparetime/penalties/useKickKeys";
import KickYard from "@/components/sparetime/sportsground/KickYard";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { EXTRA_TIME, LAST, findChapter } from "@/lib/penalties-chapters";
import { drawKick } from "@/lib/penalties-draw";
import { ballSound, kickMoment, kickSound } from "@/lib/game-sounds";
import { ballsLeft, cancelCharge, kick, setBend, startCharge, step, stepAim, windAt } from "@/lib/penalties-engine";

const some = (number, one, many) => `${number} ${number === 1 ? one : many}`;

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

  const aimWith = useKickKeys({ live, act, onPause: pause });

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

  const panel = ending ?? (paused ? { title: "Paused", lines: [], actions: [{ label: "Resume", onClick: resume }, { label: "Start again", onClick: onAgain }, places] } : null);

  return (
    <>
      <KickYard
        canvasRef={canvasRef}
        label={`${place.name}. Left and Right arrows aim. Hold Space or S to charge, and let go to kick.${run.spec.bend ? " B changes the bend." : ""}`}
        says={ui.label}
        onPointer={aimWith}
        title={extra ? "Extra time" : chapter.name}
        panel={panel}
        onPause={pause}
        onBack={over ? onPlaces : resume}
      >
        <p className="st-sport-about">{extra ? place.name : chapter.before}</p>
        <div className="st-sport-goals">
          <b>{goalsLine}</b>
          <Dots kicks={extra ? run.kicks.filter((goal) => !goal) : run.kicks} left={left} />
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
        {ui.wind ? <p><b>{ui.wind}</b></p> : null}
        <p className="st-sport-tip">{extra ? `Best: ${some(Math.max(before, ui.goals), "goal", "goals")}` : chapter.tip}</p>
      </KickYard>
      <p role="status" className="sr-only">{ui.label}</p>
    </>
  );
}
