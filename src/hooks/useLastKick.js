import { useCallback, useEffect, useRef, useState } from "react";
import { drawKick, readPalette } from "@/lib/lastkick-draw";
import { advance, cancelCharge, cloneRun, createRun, release, retryScene, startCharge, stepAim } from "@/lib/lastkick-engine";
import { peekKickRun, saveKickRun } from "@/lib/lastkick-session";

const view = (run) => ({
  phase: run.phase,
  scene: run.scene,
  used: run.used,
  aim: run.aim,
  power: Math.round(run.charge * 100),
  charging: run.charging,
  label: run.label,
  scored: run.scored,
});
const same = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);

/**
 * Runs Last Kick: the loop, aim and charge input, pause, and the session copy
 * that lets a reopened window resume. A charge is cleared (never kicked) on
 * cancel, blur, pause, a hidden tab and close.
 */
export function useLastKick() {
  const [boot] = useState(() => {
    const saved = peekKickRun();
    const run = saved ? cloneRun(saved) : createRun();
    const live = run.phase === "aim" || run.phase === "flight" || run.phase === "result";
    return { run, paused: Boolean(saved) && live && (run.scene > 0 || run.used > 0 || run.phase !== "aim") };
  });
  const runRef = useRef(boot.run);
  const [paused, setPaused] = useState(boot.paused);
  const [ui, setUi] = useState(() => view(boot.run));
  const pausedRef = useRef(boot.paused);
  pausedRef.current = paused;
  const canvasRef = useRef(null);
  const fieldRef = useRef(null);

  const sync = useCallback(() => {
    const next = view(runRef.current);
    setUi((prev) => (same(prev, next) ? prev : next));
  }, []);

  const cancel = useCallback(() => {
    if (!runRef.current.charging) return;
    cancelCharge(runRef.current);
    sync();
  }, [sync]);

  const pause = useCallback(() => {
    cancelCharge(runRef.current);
    setPaused(true);
    sync();
  }, [sync]);

  const act = (fn) => {
    if (pausedRef.current) return;
    fn(runRef.current);
    sync();
  };
  const focusField = () => fieldRef.current?.focus({ preventScroll: true });

  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    const palette = readPalette();
    let raf;
    let last = null;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const run = runRef.current;
      if (!pausedRef.current && !document.hidden) {
        if (last !== null) advance(run, (now - last) / 1000);
        last = now;
        sync();
      } else {
        last = null;
      }
      drawKick(ctx, run, palette);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [sync]);

  useEffect(() => {
    const onVisibility = () => document.hidden && pause();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", cancel);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", cancel);
    };
  }, [pause, cancel]);

  // Closing keeps the run for this page session, with any charge cleared.
  useEffect(
    () => () => {
      cancelCharge(runRef.current);
      saveKickRun(runRef.current);
    },
    [],
  );

  return {
    canvasRef,
    fieldRef,
    ui,
    paused,
    pause,
    cancel,
    aim: (direction) => act((run) => stepAim(run, direction)),
    charge: (source) => act((run) => startCharge(run, source)),
    kick: (source) => act((run) => release(run, source)),
    resume: () => {
      setPaused(false);
      focusField();
    },
    retry: () => {
      retryScene(runRef.current);
      sync();
      focusField();
    },
    restart: () => {
      runRef.current = createRun();
      setPaused(false);
      sync();
      focusField();
    },
  };
}