// Timer and stopwatch state. It lives in this module, not in a component, so a
// running timer survives closing the window, switching views or opening another
// program for as long as the page is open. A full refresh resets it.
//
// Elapsed time is never counted by an interval: the timer keeps its target end
// timestamp (and the paused remainder separately), the stopwatch keeps its start
// timestamp plus accumulated time. Screens just ask "what is it now?".
import { useSyncExternalStore } from "react";

const INITIAL = {
  inputs: { h: "0", m: "5", s: "0" },
  timer: { status: "idle", durationMs: 0, endAt: null, remainingMs: 0 }, // idle|running|paused|done
  stopwatch: { status: "idle", startedAt: null, accumulatedMs: 0 }, // idle|running|paused
};

let state = INITIAL;
const listeners = new Set();

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useClockStore() {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}

// ---- timer ---------------------------------------------------------------

export function setTimerInput(field, value) {
  set({ inputs: { ...state.inputs, [field]: value.replace(/\D/g, "").slice(0, 2) } });
}

// Duration from the three fields, or a message saying what is wrong.
export function readDuration(inputs) {
  const { h, m, s } = inputs;
  if (h === "" || m === "" || s === "") {
    return { error: "Fill in hours, minutes and seconds (use 0 for none)." };
  }
  const [hh, mm, ss] = [Number(h), Number(m), Number(s)];
  if (hh > 23 || mm > 59 || ss > 59) {
    return { error: "Hours go up to 23. Minutes and seconds go up to 59." };
  }
  const ms = (hh * 3600 + mm * 60 + ss) * 1000;
  if (ms === 0) return { error: "Set a time above zero to start." };
  return { ms };
}

// Returns an error message, or null once the timer is running.
export function startTimer() {
  if (state.timer.status !== "idle") return null;
  const parsed = readDuration(state.inputs);
  if (parsed.error) return parsed.error;
  set({ timer: { status: "running", durationMs: parsed.ms, endAt: Date.now() + parsed.ms, remainingMs: parsed.ms } });
  return null;
}

export function pauseTimer() {
  const { timer } = state;
  if (timer.status !== "running") return;
  const remainingMs = Math.max(0, timer.endAt - Date.now());
  set({ timer: { ...timer, status: remainingMs === 0 ? "done" : "paused", endAt: null, remainingMs } });
}

export function resumeTimer() {
  const { timer } = state;
  if (timer.status !== "paused") return;
  set({ timer: { ...timer, status: "running", endAt: Date.now() + timer.remainingMs } });
}

export function resetTimer() {
  set({ timer: INITIAL.timer });
}

// Marks a finished running timer as done (display values never wait for this).
export function syncTimer(now) {
  const { timer } = state;
  if (timer.status === "running" && now >= timer.endAt) {
    set({ timer: { ...timer, status: "done", endAt: null, remainingMs: 0 } });
  }
}

// What the screen shows for the timer at `now`, never below zero.
export function timerNow(timer, now) {
  if (timer.status === "running") {
    const remainingMs = Math.max(0, timer.endAt - now);
    return { status: remainingMs === 0 ? "done" : "running", remainingMs };
  }
  return { status: timer.status, remainingMs: timer.status === "done" ? 0 : timer.remainingMs };
}

// ---- stopwatch -----------------------------------------------------------

export function startStopwatch() {
  const { stopwatch } = state;
  if (stopwatch.status === "running") return;
  set({ stopwatch: { ...stopwatch, status: "running", startedAt: Date.now() } });
}

export function pauseStopwatch() {
  const { stopwatch } = state;
  if (stopwatch.status !== "running") return;
  set({
    stopwatch: {
      status: "paused",
      startedAt: null,
      accumulatedMs: stopwatch.accumulatedMs + (Date.now() - stopwatch.startedAt),
    },
  });
}

export function resetStopwatch() {
  set({ stopwatch: INITIAL.stopwatch });
}

export function stopwatchNow(stopwatch, now) {
  return stopwatch.accumulatedMs + (stopwatch.status === "running" ? Math.max(0, now - stopwatch.startedAt) : 0);
}