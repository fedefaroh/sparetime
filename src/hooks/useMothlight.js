import { useCallback, useEffect, useRef, useState } from "react";
import { drawRun, readPalette } from "@/lib/mothlight-draw";
import { advance, createRun, press, release } from "@/lib/mothlight-engine";
import { peekMothlightRun, saveMothlightRun } from "@/lib/mothlight-session";

const view = (run) => ({ phase: run.phase, score: run.score, reason: run.reason, started: run.started });
const sameView = (a, b) => a.phase === b.phase && a.score === b.score && a.reason === b.reason && a.started === b.started;

/**
 * Runs one Mothlight game: the animation loop, the held input from pointer and
 * keyboard, pause, and the session copy that lets a reopened window resume.
 * Held input is cleared on release, cancel, blur, pause, hidden tab and close.
 */
export function useMothlight() {
  const [boot] = useState(() => {
    const saved = peekMothlightRun();
    const run = saved ? { ...saved } : createRun();
    const inFlight = run.phase === "flying" || run.phase === "perched";
    return { run, paused: Boolean(saved) && run.started && inFlight };
  });
  const runRef = useRef(boot.run);
  const [paused, setPaused] = useState(boot.paused);
  const [ui, setUi] = useState(() => view(boot.run));
  const pausedRef = useRef(boot.paused);
  pausedRef.current = paused;
  const canvasRef = useRef(null);
  const fieldRef = useRef(null);
  const inputs = useRef({ pointer: false, key: false, pointerId: null });

  const sync = useCallback(() => {
    const next = view(runRef.current);
    setUi((prev) => (sameView(prev, next) ? prev : next));
  }, []);

  const clearInput = useCallback(() => {
    inputs.current = { pointer: false, key: false, pointerId: null };
    release(runRef.current);
  }, []);

  const setInput = (kind, on) => {
    const state = inputs.current;
    const before = state.pointer || state.key;
    state[kind] = on;
    const after = state.pointer || state.key;
    if (pausedRef.current) return;
    if (!before && after) {
      press(runRef.current);
      sync();
    } else if (before && !after) {
      release(runRef.current);
    }
  };

  const pause = useCallback(() => {
    clearInput();
    setPaused(true);
  }, [clearInput]);

  const focusField = () => fieldRef.current?.focus({ preventScroll: true });
  const resume = () => {
    setPaused(false);
    focusField();
  };
  const restart = () => {
    clearInput();
    runRef.current = createRun();
    setPaused(false);
    sync();
    focusField();
  };

  // The loop: elapsed-time movement, drawn every frame, idle while paused.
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
      drawRun(ctx, run, palette);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [sync]);

  // Hidden tab pauses; losing window focus only lets go of the controls.
  useEffect(() => {
    const onVisibility = () => document.hidden && pause();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", clearInput);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", clearInput);
    };
  }, [pause, clearInput]);

  // Closing keeps the run for this page session and never leaves it climbing.
  useEffect(
    () => () => {
      clearInput();
      saveMothlightRun(runRef.current);
    },
    [clearInput],
  );

  const field = {
    onPointerDown: (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (inputs.current.pointerId !== null) return;
      inputs.current.pointerId = event.pointerId;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      setInput("pointer", true);
    },
    onPointerUp: (event) => endPointer(event),
    onPointerCancel: (event) => endPointer(event),
    onLostPointerCapture: (event) => endPointer(event),
    onKeyDown: (event) => {
      if (event.code !== "Space") return;
      event.preventDefault();
      if (!event.repeat) setInput("key", true);
    },
    onKeyUp: (event) => {
      if (event.code !== "Space") return;
      event.preventDefault();
      setInput("key", false);
    },
    onBlur: () => clearInput(),
    onContextMenu: (event) => event.preventDefault(),
  };

  function endPointer(event) {
    if (event.pointerId !== inputs.current.pointerId) return;
    inputs.current.pointerId = null;
    setInput("pointer", false);
  }

  return { canvasRef, fieldRef, field, ui, paused, pause, resume, restart };
}