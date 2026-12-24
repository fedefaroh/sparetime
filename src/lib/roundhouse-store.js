// Roundhouse: a round timer. Like the Clock's timer it lives in this module, so it
// keeps going when its window closes, and it works from timestamps, so a slow or
// sleeping page never loses time. A full refresh stops it; the settings are saved.
import { useSyncExternalStore } from "react";
import { keepAwake, playSignal, readySound } from "./roundhouse-device.js";
import { readStoredString, writeStoredString } from "./storage.js";

export const ROUNDHOUSE_KEY = "sparetime.roundhouse";

/** What can be set, in rounds or seconds. */
export const LIMITS = {
  rounds: { min: 1, max: 20, step: 1, start: 3 },
  work: { min: 15, max: 600, step: 15, start: 180 },
  rest: { min: 0, max: 300, step: 15, start: 60 },
};

/** Saved settings; anything missing or damaged falls back on its own. */
export function parseSettings(raw) {
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    // Use the starting settings.
  }
  const settings = { sound: data?.sound !== false };
  for (const [key, { min, max, step, start }] of Object.entries(LIMITS)) {
    const value = data?.[key];
    settings[key] = Number.isInteger(value) && value >= min && value <= max && value % step === 0 ? value : start;
  }
  return settings;
}

/** Seconds from the first bell to the last. There is no rest after the final round. */
export const totalSeconds = ({ rounds, work, rest }) => rounds * work + (rounds - 1) * rest;

/** Where a session stands after `ms`: { phase: "round" | "rest" | "done", round, seconds left }. */
export function sessionAt(settings, ms) {
  const { rounds, work, rest } = settings;
  if (ms >= totalSeconds(settings) * 1000) return { phase: "done", round: rounds, seconds: 0 };
  const cycle = (work + rest) * 1000;
  const index = Math.floor(ms / cycle);
  const into = ms - index * cycle;
  const resting = into >= work * 1000;
  return { phase: resting ? "rest" : "round", round: index + 1, seconds: Math.ceil(((resting ? cycle : work * 1000) - into) / 1000) };
}

/** Seconds as m:ss. */
export const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const IDLE = { status: "idle", now: null }; // idle | running | paused | done
let state = { ...IDLE, settings: parseSettings(null), saved: true };
let loaded = false;
let startedAt = 0; // when running: the moment the session would have begun without pauses
let elapsed = 0; // when paused: how much of the session has passed
let ticker = null;
const listeners = new Set();

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const roundhouseState = () => state;
export function useRoundhouse() {
  return useSyncExternalStore(subscribe, roundhouseState, roundhouseState);
}

export function loadRoundhouse() {
  if (loaded) return;
  loaded = true;
  set({ settings: parseSettings(readStoredString(ROUNDHOUSE_KEY)) });
}

function saveSettings(settings) {
  set({ settings, saved: writeStoredString(ROUNDHOUSE_KEY, JSON.stringify(settings)) });
}

/** One step up or down. The rounds and times stay fixed once a session has begun. */
export function adjust(key, direction) {
  const { min, max, step } = LIMITS[key];
  const value = Math.min(max, Math.max(min, state.settings[key] + direction * step));
  if (state.status === "idle" && value !== state.settings[key]) saveSettings({ ...state.settings, [key]: value });
}

export function setSound(sound) {
  if (sound) readySound();
  saveSettings({ ...state.settings, sound });
}

function stopTicking() {
  clearInterval(ticker);
  ticker = null;
  keepAwake(false);
}

const signal = (phase) => state.settings.sound && playSignal(phase);

// Shows the current moment, and sounds once when a round, a rest or the end begins.
function tick() {
  const before = state.now;
  const now = sessionAt(state.settings, Date.now() - startedAt);
  const changed = now.phase !== before.phase || now.round !== before.round;
  if (!changed && now.seconds === before.seconds) return;
  if (now.phase === "done") stopTicking();
  set({ now, status: now.phase === "done" ? "done" : "running" });
  if (changed) signal(now.phase);
}

function run() {
  startedAt = Date.now() - elapsed;
  ticker = setInterval(tick, 100);
  keepAwake(true);
}

export function start() {
  if (state.status !== "idle") return;
  readySound();
  elapsed = 0;
  run();
  set({ status: "running", now: sessionAt(state.settings, 0) });
  signal("round");
}

export function pause() {
  if (state.status === "running") tick(); // the end may have just passed
  if (state.status !== "running") return;
  elapsed = Date.now() - startedAt;
  stopTicking();
  set({ status: "paused" });
}

export function resume() {
  if (state.status !== "paused") return;
  readySound();
  run();
  set({ status: "running" });
}

export function reset() {
  stopTicking();
  elapsed = 0;
  set(IDLE);
}
