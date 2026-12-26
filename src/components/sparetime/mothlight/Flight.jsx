import { useCallback, useEffect, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import SoundSwitch from "@/components/sparetime/game/SoundSwitch";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useGameLoop } from "@/hooks/useGameLoop";
import { useGameSound } from "@/hooks/useGameSound";
import { airBed, cricketBed } from "@/lib/game-beds";
import { bumpSound, lampSound, mothAir, nightSound } from "@/lib/game-sounds";
import { drawRun, readPalette } from "@/lib/mothlight-draw";
import { VIEW_H, VIEW_W, press, release, step } from "@/lib/mothlight-engine";
import { ENDLESS, NIGHTS, findNight } from "@/lib/mothlight-nights";

const RESULT_DELAY = 800; // ms: long enough to see the ending, and to let go, before the panel
const REASONS = {
  missed: "The moth flew past the light.",
  ground: "The moth hit the ground.",
  porch: "The moth came in too low.",
  bat: "The moth met a bat.",
};
const lightsLine = (count) => `${count} ${count === 1 ? "light" : "lights"}`;

/** One flight. States: flying (which includes resting on a light), paused, ended, then shown. */
export default function Flight({ run, startPaused, best, onLight, onAgain, onNext, onNights }) {
  const { reduceMotion } = useSparetime();
  const canvasRef = useRef(null);
  const held = useRef(new Set()); // "key" and "pointer", while down
  const ended = useRef(false);
  const [state, setState] = useState(startPaused ? "paused" : "flying");
  const [score, setScore] = useState(run.score);
  const [bright, setBright] = useState(run.bright.length);
  const [started, setStarted] = useState(run.started);
  const [before] = useState(best.lights); // to beat in this flight
  const flying = state === "flying";
  const endless = run.night === ENDLESS;
  const night = findNight(run.night);
  const total = night?.lights.length;
  const rain = Boolean(night?.rain);

  const [sound, setSound] = useGameSound("mothlight");
  const air = useRef(null);
  useEffect(() => {
    if (!sound || !flying) return undefined;
    const beds = { wings: airBed({ pitch: 1300, flutter: 15 }), breeze: airBed({ pitch: 760 }), night: rain ? airBed({ pitch: 2600, sharp: 0.4 }) : cricketBed() };
    beds.night.set({ level: rain ? 0.02 : 0.022, smooth: 0.8 });
    air.current = beds;
    return () => {
      air.current = null;
      Object.values(beds).forEach((bed) => bed.stop());
    };
  }, [sound, flying, rain]);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawRun(ctx, run, readPalette(), reduceMotion);
  }, [run, reduceMotion]);
  useEffect(() => {
    draw();
    if (!startPaused) canvasRef.current?.focus({ preventScroll: true });
  }, [draw, startPaused]);

  const letGo = useCallback((kind) => {
    held.current.delete(kind);
    if (!held.current.size) release(run);
  }, [run]);
  const hold = useCallback((kind) => {
    if (!flying) return;
    held.current.add(kind);
    press(run);
    setStarted(true);
  }, [flying, run]);
  const pause = useCallback(() => {
    held.current.clear();
    release(run);
    setState((now) => (now === "flying" ? "paused" : now));
  }, [run]);
  const resume = () => {
    setState("flying");
    canvasRef.current?.focus({ preventScroll: true });
  };

  useGameLoop({
    running: flying,
    onStep: () => {
      if (ended.current) return;
      const reached = run.score;
      step(run);
      const { wings, breeze } = mothAir(run);
      air.current?.wings.set(wings);
      air.current?.breeze.set(breeze);
      if (sound && run.score !== reached) lampSound(run.score, run.bright.includes(reached));
      if (sound && run.phase === "complete") nightSound();
      if (sound && run.phase === "over" && run.reason !== "missed") bumpSound(true);
      if (run.score !== reached) {
        setScore(run.score);
        setBright(run.bright.length);
        onLight(run);
      }
      if (run.phase !== "over" && run.phase !== "complete") return;
      ended.current = true;
      setState("ended");
    },
    onDraw: draw,
    onAway: pause,
  });

  useEffect(() => {
    if (state !== "ended") return undefined;
    draw();
    const timer = setTimeout(() => setState("shown"), RESULT_DELAY);
    return () => clearTimeout(timer);
  }, [state, draw]);

  useEffect(() => {
    if (!flying && state !== "ended") return undefined;
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape" && flying) {
        event.preventDefault(); // pauses, instead of closing the window
        if (!event.repeat) pause();
      } else if (event.code === "Space" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!event.repeat) hold("key");
      }
    };
    const onKeyUp = (event) => {
      if (event.code !== "Space" && event.key !== "ArrowUp") return;
      event.preventDefault();
      letGo("key");
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [flying, state, pause, hold, letGo]);

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    hold("pointer");
  };
  const onPointerEnd = () => letGo("pointer");

  const again = { label: "Fly again", onClick: onAgain };
  const nights = { label: "All nights", onClick: onNights };
  const finished = run.phase === "complete";
  const last = run.night === NIGHTS.at(-1).id;

  return (
    <div className="mx-auto flex w-full flex-col gap-3" style={{ maxWidth: `min(100%, max(16rem, calc((100dvh - 18rem) * ${VIEW_W / VIEW_H})))` }}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-display text-[1.25rem] leading-tight tabular-nums">{endless ? lightsLine(score) : `Lights ${score} / ${total}`}</p>
          <p className="text-sm tabular-nums text-[var(--st-ink-soft)]">{bright} bright{endless ? ` · Best ${lightsLine(best.lights)}` : ""}</p>
        </div>
        <button type="button" disabled={!flying} onClick={pause} className="st-hand st-button">Pause</button>
      </div>
      <div className="relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)]" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
        <canvas
          ref={canvasRef}
          width={VIEW_W}
          height={VIEW_H}
          tabIndex={0}
          aria-label="Mothlight playfield. Hold, or hold Space, to climb. Let go to come down."
          onPointerDown={onPointerDown}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onContextMenu={(event) => event.preventDefault()}
          className="h-full w-full touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--st-focus)]"
          style={{ imageRendering: "pixelated", WebkitTouchCallout: "none" }}
        />
        {state === "paused" ? <GameOverlay title="Paused" actions={[{ label: "Resume", onClick: resume }, { label: "Start again", onClick: onAgain }, nights]} /> : null}
        {state === "shown" ? (
          <GameOverlay
            title={finished ? "Night finished" : score > before ? "New best" : "Flight over"}
            actions={finished && !last ? [{ label: "Next night", onClick: onNext }, again, nights] : [again, nights]}
          >
            <p className="text-[15px]">{finished ? "Every light reached." : REASONS[run.reason]}</p>
            <p className="text-[15px]">
              {endless ? `${lightsLine(score)}, ${bright} bright · Best ${lightsLine(best.lights)}` : `${score} of ${total} lights, ${bright} bright`}
            </p>
          </GameOverlay>
        ) : null}
      </div>
      <div className="flex min-h-[var(--st-touch)] items-center justify-between gap-3">
        <p className="text-sm text-[var(--st-ink-soft)]">
          {started ? night?.name ?? "Until morning" : "Hold to climb. Let go to come down onto the light."}
        </p>
        <SoundSwitch on={sound} onChange={setSound} className="shrink-0" />
      </div>
    </div>
  );
}
