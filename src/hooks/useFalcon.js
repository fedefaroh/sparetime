import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { GROUND, flap, lookAhead, newGame, step } from "@/lib/falcon-engine";
import { QUARTER, createSky } from "@/lib/falcon-sky";

const LAUNCH = 66; // steps from the glove to the air
const FALL = 62; // steps from hitting something to being back
const WAKING = 170; // steps it takes to get light, the first time

const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));

/**
 * A flight, from the glove and back to it. `phase` goes perch, launch, waiting (in the air, held still until the next flap), playing, then paused,
 * or fallen and back to the perch with `result` set. `w` and `h` are the picture's size in its own pixels, and `canvasRef` is where it goes. `onBest` hears about a flight longer than `best`.
 */
export function useFalcon({ w, h, canvasRef, still, best, onBest }) {
  const [phase, setPhase] = useState("perch");
  const [score, setScore] = useState(0);
  const [result, setResult] = useState(null); // { score, isBest } once you've flown
  const sky = useMemo(() => (w > 60 && h > 60 ? createSky(w, h) : null), [w, h]);
  const at = useRef(null); // everything that moves: nothing here waits for React
  at.current ??= { game: newGame(), time: 0, since: 0, hour: still ? 0 : -0.62, beat: 99, tilt: 0, waking: !still, phase: "perch", feathers: [] };

  const go = useCallback((next) => {
    Object.assign(at.current, { phase: next, since: 0 });
    setPhase(next);
  }, []);
  const light = useCallback(() => { at.current.waking = false; }, []);
  const start = () => {
    const now = at.current;
    now.game = newGame();
    if (sky) lookAhead(now.game, Math.random, sky.plan.view);
    Object.assign(now, { waking: false, tilt: -0.2, beat: 0, feathers: [] });
    if (now.hour < 0) now.hour = 0;
    setScore(0);
    go(still ? "waiting" : "launch");
  };
  const press = useCallback(() => {
    const now = at.current;
    if (now.phase !== "playing" && now.phase !== "waiting") return;
    flap(now.game);
    now.beat = 0;
    if (now.phase === "waiting") go("playing");
  }, [go]);
  const pause = useCallback(() => { if (["playing", "waiting", "launch"].includes(at.current.phase)) go("paused"); }, [go]);
  const carryOn = () => go("waiting");
  const back = () => go("perch");

  const onStep = () => {
    const now = at.current, { game } = now;
    now.time += 1;
    now.since += 1;
    now.beat += 1;
    if (now.phase === "perch" && now.waking) {
      now.hour = -0.62 + 0.62 * part(now.since, 10, WAKING);
      if (now.since >= WAKING + 30) now.waking = false;
    } else {
      // The day goes by as you fly. Set off again and it's morning again.
      const to = now.phase === "perch" || now.phase === "fallen" ? Math.max(0, now.hour) : game.score / QUARTER;
      now.hour += (to - now.hour) * (now.phase === "launch" ? 0.07 : 0.02);
    }
    if (now.phase === "launch" && now.since >= LAUNCH) go("waiting");
    if (now.phase === "waiting" && now.beat > 34) now.beat = 0;
    if (now.phase === "playing") {
      const hit = step(game, Math.random, sky?.plan.view);
      now.tilt += (Math.max(-0.5, Math.min(0.9, game.bird.velocity * 0.075)) - now.tilt) * 0.24;
      if (game.score !== now.shown) setScore(now.shown = game.score);
      if (hit) {
        const isBest = game.score > best;
        if (isBest) onBest(game.score);
        setResult({ score: game.score, isBest });
        const { s, birdX } = sky.plan;
        now.feathers = still ? [] : Array.from({ length: 7 }, (_, i) => ({ x: birdX, y: game.bird.y * s, a: i, vx: (Math.random() - 0.7) * 2.6 * s, vy: (Math.random() - 0.8) * 3 * s }));
        game.bird.velocity = -3;
        go("fallen");
      }
    } else if (now.phase === "fallen") {
      if (!still) {
        game.bird.velocity += 0.3;
        game.bird.y = Math.min(GROUND - 8, game.bird.y + game.bird.velocity);
        now.tilt += (0.9 - now.tilt) * 0.08;
        for (const one of now.feathers) { one.vy += (0.55 * sky.plan.s - one.vy) * 0.05; one.vx *= 0.96; one.x += one.vx + Math.sin(now.time * 0.12 + one.a) * 0.3; one.y += one.vy; one.a += 0.06; }
      }
      if (now.since >= FALL) go("perch");
    }
  };
  const onDraw = () => {
    const now = at.current, ctx = canvasRef.current?.getContext("2d");
    if (!sky || !ctx) return;
    const { time, since, beat, phase: is } = now;
    // Sat still there's not much to see move, so it's drawn a third as often.
    if (is === "perch" && !now.waking && now.drawn === sky && time % 3) return;
    if (is === "perch" && still && now.drawn === sky) return;
    now.drawn = sky;
    const wings = still ? (beat < 9 ? -0.6 : 0.45) : beat < 6 ? 1 - beat * 0.36 : beat < 18 ? -0.8 + (beat - 6) * 0.125 : 0.6 - 0.25 * part(beat, 18, 40);
    const blink = time % 260 < 9 || time % 610 < 9 ? 0.1 : 1, look = still ? 0 : Math.round(Math.sin(time * 0.011) + Math.sin(time * 0.0043 + 1));
    const shared = { game: now.game, hour: now.hour, best, time: still ? 0 : time, still };
    if (is === "perch") {
      const waking = now.waking ? since : 1e3;
      sky.paint("perch", { ...shared, eye: still ? 1 : Math.min(blink, part(waking, 118, 140)), shine: still ? 1 : part(waking, 60, 150), puff: still ? 0 : Math.sin(time * 0.045), turn: now.waking ? 0 : look * 0.7, dark: still ? 0 : waking < 1e3 ? 0.55 * (1 - part(waking, 0, 60)) : result ? 1 - part(since, 0, 16) : 0 });
    } else if (is === "launch") sky.paint("launch", { ...shared, out: since / LAUNCH, beat: Math.sin(since * 0.42 + 0.9), tilt: -0.25 + 0.25 * (since / LAUNCH) });
    else sky.paint("flight", { ...shared, best: best && !(result?.isBest && is === "fallen") ? best : 0, beat: is === "fallen" ? 0.2 : wings, tilt: is === "waiting" ? 0 : now.tilt, feathers: is === "fallen" ? now.feathers : [], dark: is === "fallen" && !still ? part(since, FALL - 16, FALL) : 0 });
    sky.picture.show(ctx);
  };
  useGameLoop({ running: Boolean(sky) && phase !== "paused", onStep, onDraw, onAway: pause });
  // Stopped, it's still drawn again if the window changes size.
  const latest = useRef(onDraw);
  useEffect(() => { latest.current = onDraw; });
  useEffect(() => { if (phase === "paused") latest.current(); }, [phase, sky]);

  return { phase, score, result, start, press, pause, carryOn, back, light };
}
