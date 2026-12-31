import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import Drawn from "@/components/sparetime/lamplight/Drawn";
import { useGameLoop } from "@/hooks/useGameLoop";
import { airBed, cricketBed } from "@/lib/game-beds";
import { bumpSound, lampSound, mothAir, nightSound } from "@/lib/game-sounds";
import { drawBulb } from "@/lib/moth-porch";
import { createFlight } from "@/lib/mothlight-draw";
import { press, release, step } from "@/lib/mothlight-engine";
import { ENDLESS, NIGHTS, findNight } from "@/lib/mothlight-nights";

const RESULT_DELAY = 800; // ms: long enough to see the ending, and to let go, before the keys change
const SHOWN = 8; // how many lamps an endless night has along the row
const REASONS = {
  missed: "The moth flew past the lamp.",
  ground: "The moth came down in the grass.",
  porch: "The moth came in under the lamp.",
  bat: "The moth met a bat.",
};
const lightsLine = (count) => `${count} ${count === 1 ? "light" : "lights"}`;

/** One lamp of the row along the wood: ahead, next, reached or bright. */
function Bulb({ box, scale, state, style }) {
  const draw = useCallback((p) => drawBulb(p, box.w, box.h, state), [box.w, box.h, state]);
  return <Drawn w={box.w} h={box.h} scale={scale} draw={draw} style={style} />;
}

/** One flight. States: flying (which includes resting on a lamp), paused, ended, then shown. */
export default function Flight({ plan, place, run, startPaused, best, still, onLight, onAgain, onNext, onPorch }) {
  const { scene, scale, row } = plan;
  const canvasRef = useRef(null), mainRef = useRef(null);
  const held = useRef(new Set()); // "key" and "pointer", while down
  const ended = useRef(false);
  const [state, setState] = useState(startPaused ? "paused" : "flying");
  const [score, setScore] = useState(run.score);
  const [bright, setBright] = useState(run.bright);
  const [started, setStarted] = useState(run.started);
  const [before] = useState(best.lights); // to beat in this flight
  const flying = state === "flying", going = flying || state === "ended";
  const endless = run.night === ENDLESS, night = findNight(run.night), total = night?.lights.length, rain = Boolean(night?.rain);

  const air = useRef(null);
  useEffect(() => {
    if (!flying) return undefined;
    const beds = { wings: airBed({ pitch: 1300, flutter: 15 }), breeze: airBed({ pitch: 760 }), night: rain ? airBed({ pitch: 2600, sharp: 0.4 }) : cricketBed() };
    beds.night.set({ level: rain ? 0.02 : 0.022, smooth: 0.8 });
    air.current = beds;
    return () => {
      air.current = null;
      Object.values(beds).forEach((bed) => bed.stop());
    };
  }, [flying, rain]);

  const picture = useMemo(() => createFlight(scene, run.night), [scene, run.night]);
  const image = useRef(null);
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    image.current ??= context.createImageData(scene.w, scene.h);
    picture.paint(new Uint32Array(image.current.data.buffer), run, still);
    context.putImageData(image.current, 0, 0);
  }, [picture, run, scene, still]);
  useLayoutEffect(() => {
    image.current = null;
    Object.assign(canvasRef.current, { width: scene.w, height: scene.h });
    draw();
  }, [draw, scene]);
  // Whatever can be done next has the focus: climbing, or the first of the keys when it isn't flying.
  useEffect(() => { mainRef.current?.focus({ preventScroll: true }); }, [going]);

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

  useGameLoop({
    running: flying,
    onStep: () => {
      if (ended.current) return;
      const reached = run.score;
      step(run);
      const { wings, breeze } = mothAir(run);
      air.current?.wings.set(wings);
      air.current?.breeze.set(breeze);
      if (run.score !== reached) lampSound(run.score, run.bright.includes(reached));
      if (run.phase === "complete") nightSound();
      if (run.phase === "over" && run.reason !== "missed") bumpSound();
      if (run.score !== reached) {
        setScore(run.score);
        setBright([...run.bright]);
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
    const climbs = (event) => event.code === "Space" || event.key === "ArrowUp";
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape" && flying) {
        event.preventDefault(); // pauses, instead of leaving
        if (!event.repeat) pause();
      } else if (climbs(event) && (going || event.repeat)) { // still down from the flight: it doesn't press what came up
        event.preventDefault();
        if (!event.repeat) hold("key");
      }
    };
    const onKeyUp = (event) => {
      if (!climbs(event) || (!going && !held.current.has("key"))) return;
      event.preventDefault();
      letGo("key");
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [flying, going, pause, hold, letGo]);

  const finished = run.phase === "complete", last = run.night === NIGHTS.at(-1).id;
  const climbing = {
    onPointerDown: (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      if (state === "paused") { setState("flying"); return; }
      event.currentTarget.setPointerCapture?.(event.pointerId);
      hold("pointer");
    },
    onPointerUp: () => letGo("pointer"),
    onPointerCancel: () => letGo("pointer"),
    onLostPointerCapture: () => letGo("pointer"),
    onContextMenu: (event) => event.preventDefault(),
  };
  const keys = state === "paused"
    ? [{ id: "resume", label: "Carry on", go: () => setState("flying") }, { id: "again", label: "Start again", go: onAgain }]
    : finished && !last ? [{ id: "next", label: "Next night", go: onNext }, { id: "again", label: "Fly again", go: onAgain }]
    : [{ id: "again", label: "Fly again", go: onAgain }, { id: "porch", label: "The porch", go: onPorch }];
  const title = state === "paused" ? "Paused" : state !== "shown" ? night?.name ?? "Until morning" : finished ? "Night finished" : score > before ? "New best" : "Flight over";
  const count = endless ? lightsLine(score) : `${score} of ${total} lights`, tally = `${count}, ${bright.length} bright.`;
  const from = endless ? Math.max(0, score - SHOWN + 2) : 0, many = endless ? SHOWN : total, each = Math.floor(row.w / many), box = { w: each - 1, h: row.h };

  return (
    <div className="st-moth-flight">
      <canvas ref={canvasRef} aria-hidden="true" {...climbing} style={{ ...place(scene), imageRendering: "pixelated" }} />
      <div className="st-moth-says" style={place(plan.says)}>
        <p><Cut>{title}</Cut></p>
        <p role="status">
          {state === "shown" ? `${finished ? "Every light reached." : REASONS[run.reason]} ${endless ? `${tally} Best ${best.lights}.` : tally}`
            : !started ? "Hold to climb. Let go to come down onto the lamp."
            : endless && state !== "paused" ? `${tally} Best ${best.lights}.` : tally}
        </p>
      </div>
      <div aria-hidden="true" className="st-moth-row" style={place(row)}>
        {Array.from({ length: many }, (_, i) => i + from).map((i) => <Bulb key={i} box={box} scale={scale} state={i < score ? (bright.includes(i) ? "bright" : "lit") : i === score && !finished ? "next" : "ahead"} />)}
      </div>
      {going ? (
        <>
          <div className="st-bench-keys st-moth-climb" data-fill style={place(plan.hold)}><button key="climb" ref={mainRef} type="button" data-ready="" aria-label="Hold to climb. Let go to come down." {...climbing} className="st-hand st-button">Hold to climb</button></div>
          <div className="st-bench-keys" data-fill style={place(plan.pause)}><button key="pause" type="button" aria-disabled={!flying || undefined} onClick={pause} className="st-hand st-button">Pause</button></div>
        </>
      ) : keys.map(({ id, label, go }, i) => <div key={id} className="st-bench-keys" data-fill style={place(i ? plan.pause : plan.hold)}><button ref={i ? undefined : mainRef} type="button" data-ready={i ? undefined : ""} onClick={go} className="st-hand st-button">{label}</button></div>)}
    </div>
  );
}
