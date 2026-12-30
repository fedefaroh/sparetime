import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGameLoop } from "@/hooks/useGameLoop";
import { fightSound } from "@/lib/game-sounds";
import { createComputer } from "@/lib/roundhouse-computer";
import { addMarks, createView, drawFight } from "@/lib/roundhouse-draw";
import { FIGHTERS, NO_INPUT, TICKS, createMatch, findFighter, step } from "@/lib/roundhouse-engine";
import { FIRST_KEYS, SECOND_KEYS, SOLO_KEYS } from "@/lib/roundhouse-keys";

/** The parts of a match the page shows around the ring. */
function readout(match) {
  return {
    phase: match.phase,
    round: match.round,
    seconds: Math.max(0, Math.ceil(match.clock / TICKS)),
    wins: match.wins.join(),
    winner: match.winner,
    roundWinner: match.roundWinner,
    health: match.fighters.map(({ id, health }) => Math.ceil((health / findFighter(id).health) * 100)).join(),
    charge: match.fighters.map(({ id, charge }) => Math.floor((charge / findFighter(id).special.wait) * 20) * 5).join(),
  };
}

/** Runs one match: keys, buttons, the computer, the loop and the drawing. */
export function useRoundhouse({ fighter, opponent, level, still, size, onOver }) {
  const canvasRef = useRef(null);
  const [match] = useState(() => createMatch(fighter, opponent));
  const [view] = useState(() => createView([fighter, opponent], FIGHTERS.map(({ id }) => id)));
  const [computer] = useState(() => (level ? createComputer(level) : null));
  const [ui, setUi] = useState(() => readout(match));
  const [paused, setPaused] = useState(false);
  const held = useRef([new Map(), new Map()]); // what holds each action down: a key or a finger
  const tapped = useRef([new Set(), new Set()]); // pressed since the last step, so the quickest tap still counts
  const over = ui.phase === "over";

  const release = useCallback(() => [...held.current, ...tapped.current].forEach((kept) => kept.clear()), []);
  const hold = useCallback((action, source, side = 0) => {
    held.current[side].set(source, action);
    tapped.current[side].add(action);
  }, []);
  const letGo = useCallback((source) => held.current.forEach((map) => map.delete(source)), []);
  const pause = useCallback(() => {
    release();
    setPaused(true);
  }, [release]);
  const resume = useCallback(() => setPaused(false), []);

  const inputFor = (side) => {
    const actions = [...held.current[side].values(), ...tapped.current[side]];
    tapped.current[side].clear();
    if (actions.length === 0) return NO_INPUT;
    const input = { ...NO_INPUT };
    for (const action of actions) input[action] = true;
    return input;
  };

  // The canvas has a pixel for each of the screen's, so the picture's own stay square however near the camera is.
  const paint = () => {
    const canvas = canvasRef.current;
    if (canvas) drawFight(canvas.getContext("2d"), match, view, still);
  };
  useLayoutEffect(() => {
    if (!size) return;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    Object.assign(canvasRef.current, { width: Math.round(size.width * sharp), height: Math.round(size.height * sharp) });
    paint();
  }, [size?.width, size?.height]); // eslint-disable-line react-hooks/exhaustive-deps -- only when there's more or less room

  useGameLoop({
    running: !paused && !over,
    onStep: () => {
      const events = step(match, [inputFor(0), computer ? computer(match, 1) : inputFor(1)]);
      addMarks(view, events);
      fightSound(events);
      const ended = events.find(({ type }) => type === "match");
      if (ended) onOver(ended.winner);
    },
    onDraw: () => {
      paint();
      const next = readout(match);
      setUi((current) => (Object.keys(next).some((key) => next[key] !== current[key]) ? next : current));
    },
    onAway: pause,
  });

  useEffect(() => {
    if (paused || over) return undefined;
    const sides = computer ? [SOLO_KEYS] : [FIRST_KEYS, SECOND_KEYS];
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape") {
        event.preventDefault(); // pauses, instead of closing the window
        if (!event.repeat) pause();
        return;
      }
      sides.forEach((keys, side) => {
        if (!Object.hasOwn(keys, event.code)) return;
        event.preventDefault();
        if (!event.repeat) hold(keys[event.code], event.code, side);
      });
    };
    const onKeyUp = (event) => letGo(event.code);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [paused, over, computer, pause, hold, letGo]);

  return { canvasRef, ui, paused, pause, resume, hold, letGo };
}
