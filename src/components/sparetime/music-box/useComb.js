import { useCallback, useEffect, useRef, useState } from "react";
import { PACES, barSteps, passed, stepsOf, teethAt } from "@/lib/music-box";
import { pluckSound } from "@/lib/music-box-sounds";

const START = -0.5; // half a step before the first hole
const REST = 1100; // ms the last notes ring before the paper goes back
const AHEAD = 0.12; // seconds: notes are handed to the audio clock this early, so they land on time

/**
 * Moves the paper past the comb. `paperRef` is for paper that's scrolled by hand, and `onPlace` for paper that's drawn. The place is where the comb is on the strip, in steps, and a step's
 * holes sound exactly as they reach it. The crank, Play and a hand on the paper all share it.
 */
export function useComb({ strip, pace, joined, still, stepWidth, onPluck, onGo, onPlace }) {
  const paperRef = useRef(null);
  const crankRef = useRef(null);
  const place = useRef(START);
  const run = useRef(null); // while playing: { began, from, told, frame }
  const now = useRef(null);
  const rewind = useRef(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    now.current = { strip, joined, still, onPluck, onGo, onPlace, stepWidth, rate: PACES.find(([id]) => id === pace)[2] };
  });

  const show = useCallback((to) => {
    clearTimeout(rewind.current);
    if (to > place.current) now.current.onGo(to - place.current);
    place.current = to;
    const seen = now.current.still && run.current ? Math.max(START, Math.floor(to)) : to;
    if (paperRef.current) paperRef.current.scrollLeft = (seen - START) * now.current.stepWidth;
    now.current.onPlace?.(seen);
    crankRef.current?.((seen - START) / barSteps(now.current.strip));
  }, []);
  const pluck = useCallback((step, after = 0) => {
    for (const tooth of teethAt(now.current.strip, step)) {
      pluckSound(tooth, after);
      now.current.onPluck(tooth, after);
    }
  }, []);
  const stop = useCallback(() => {
    if (!run.current) return;
    cancelAnimationFrame(run.current.frame);
    run.current = null;
    setPlaying(false);
  }, []);

  const play = useCallback((from) => {
    stop();
    const end = () => stepsOf(now.current.strip) + START;
    const begin = from ?? (place.current >= end() - 0.01 ? START : place.current);
    run.current = { began: performance.now(), from: begin, told: begin, rate: now.current.rate };
    const frame = () => {
      const going = run.current;
      if (!going) return;
      const { joined: loops, rate } = now.current;
      const time = performance.now();
      let at = going.from + ((time - going.began) / 1000) * going.rate;
      if (rate !== going.rate) Object.assign(going, { from: at, began: time, rate });
      const size = stepsOf(now.current.strip);
      for (const step of passed(going.told, at + AHEAD * rate)) {
        if (step < size || loops) pluck(step % size, Math.max(0, (step - at) / rate));
        going.told = step;
      }
      if (at >= end()) {
        if (!loops) {
          stop();
          show(end());
          rewind.current = setTimeout(() => show(START), REST);
          return;
        }
        at -= size;
        going.from -= size;
        going.told -= size;
      }
      show(at);
      going.frame = requestAnimationFrame(frame);
    };
    setPlaying(true);
    frame();
  }, [pluck, show, stop]);

  /** Turns the crank on by some steps. It only goes one way. */
  const turn = useCallback((steps) => {
    if (steps <= 0) return;
    stop();
    const size = stepsOf(now.current.strip);
    if (place.current >= size + START - 0.01) show(START); // the end has gone through: round to the beginning
    let to = place.current + steps;
    for (const step of passed(place.current, to)) if (step < size || now.current.joined) pluck(step % size);
    if (to >= size + START) {
      if (now.current.joined) now.current.onGo(steps); // it goes round to the beginning, which isn't going back
      to = now.current.joined ? to - size : size + START;
    }
    show(to);
  }, [pluck, show, stop]);

  /** Somebody has pulled the paper along by hand, silently. */
  const pulled = useCallback(() => {
    if (run.current) return;
    const at = paperRef.current.scrollLeft / now.current.stepWidth + START;
    if (Math.abs(at - place.current) * now.current.stepWidth < 1.5) return;
    now.current.onGo(at - place.current);
    place.current = at;
    crankRef.current?.((at - START) / barSteps(now.current.strip));
  }, []);

  useEffect(() => {
    const hide = () => document.hidden && stop();
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      clearTimeout(rewind.current);
      stop();
    };
  }, [stop]);

  return { paperRef, crankRef, playing, play, stop, turn, pulled, back: () => { stop(); show(START); } };
}
