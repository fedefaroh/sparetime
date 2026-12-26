// The one clock for the whole page, saved with every change (clock-core.js holds the rules).
// Several tabs share it: a change in one shows in the others, and only one of them rings.
import { useSyncExternalStore } from "react";
import { CLOCK_KEY, EMPTY, MOST, cleanLabel, clockSaveText, parseClock, quieten, settle, stopwatchNow, timerLeft } from "./clock-core.js";

const INITIAL = { ...EMPTY, ready: false, saved: true, sounding: false }; // sounding: this tab makes the sound
let state = INITIAL;
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useClockStore = () => useSyncExternalStore(subscribe, () => state, () => INITIAL);

let dirty = false; // this page holds something it could not save
const isRinging = ({ alarms, timers }) => alarms.some(({ ringing }) => ringing) || timers.some(({ ringing }) => ringing);
function change(patch) {
  const next = { ...state, ...patch };
  try {
    window.localStorage.setItem(CLOCK_KEY, clockSaveText(next));
    dirty = false;
  } catch {
    dirty = true;
  }
  set({ ...patch, saved: !dirty, sounding: next.sounding && isRinging(next) });
}

let bound = false;
export function loadClock(now = Date.now()) {
  if (state.ready) return;
  let raw = null;
  try {
    raw = window.localStorage.getItem(CLOCK_KEY);
  } catch {
    dirty = true;
  }
  set({ ...(raw === null ? EMPTY : quieten(parseClock(raw), now)), ready: true, saved: !dirty });
  if (bound) return;
  bound = true;
  window.addEventListener("storage", (event) => {
    if (!state.ready || dirty || (event.key !== CLOCK_KEY && event.key !== null)) return;
    const theirs = event.newValue === null ? EMPTY : parseClock(event.newValue);
    set({ ...theirs, sounding: state.sounding && isRinging(theirs) });
  });
}
/** Drops this page's copy after the saved one was deleted or restored. The next read starts from what is saved. */
export function forgetClock() {
  dirty = false;
  set(INITIAL);
  if (bound) loadClock();
}

/** Marks what has come due. Whichever tab gets there first makes the sound. */
export async function tickClock() {
  const work = () => {
    if (!state.ready) return;
    if (!dirty) {
      // Another tab may have dealt with it a moment ago.
      try {
        const raw = window.localStorage.getItem(CLOCK_KEY);
        if (raw !== null && raw !== clockSaveText(state)) set(parseClock(raw));
      } catch {
        // Go on with what is here.
      }
    }
    const { clock, rang } = settle(state, Date.now());
    if (clock === state) return;
    change({ alarms: clock.alarms, timers: clock.timers, sounding: state.sounding || rang });
  };
  if (navigator.locks) await navigator.locks.request("sparetime-clock", work).catch(work);
  else work();
}

const newId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const swap = (items, id, patch) => items.map((item) => (item.id === id ? { ...item, ...patch(item) } : item));
const setTimer = (id, patch) => change({ timers: swap(state.timers, id, patch) });
const setAlarm = (id, patch) => change({ alarms: swap(state.alarms, id, patch) });

// ---- Places ----
export const addPlace = (key) => !state.places.includes(key) && state.places.length < MOST.places && change({ places: [...state.places, key] });
export const removePlace = (key) => change({ places: state.places.filter((one) => one !== key) });

// ---- Timers ----
export function startTimer(durationMs, name = "") {
  if (state.timers.length >= MOST.timers) return false;
  change({ timers: [...state.timers, { id: newId(), name: cleanLabel(name).trim(), durationMs, status: "running", endAt: Date.now() + durationMs, remainingMs: durationMs, ringing: false }] });
  return true;
}
export const pauseTimer = (id) => setTimer(id, (timer) => (timer.status === "running" ? { status: "paused", remainingMs: timerLeft(timer, Date.now()), endAt: null } : {}));
export const resumeTimer = (id) => setTimer(id, (timer) => (timer.status === "paused" ? { status: "running", endAt: Date.now() + timer.remainingMs } : {}));
export const restartTimer = (id) => setTimer(id, ({ durationMs }) => ({ status: "running", endAt: Date.now() + durationMs, remainingMs: durationMs, ringing: false }));
export const addMinute = (id) =>
  setTimer(id, (timer) => {
    const left = timerLeft(timer, Date.now()) + 60_000;
    return timer.status === "paused" ? { remainingMs: left } : { status: "running", endAt: Date.now() + left, remainingMs: left, ringing: false };
  });
export const removeTimer = (id) => change({ timers: state.timers.filter((timer) => timer.id !== id) });

// ---- Alarms ----
export function saveAlarm(id, { time, name, days }) {
  const alarm = { time, name: cleanLabel(name).trim(), days, on: true, since: Date.now(), again: null, ringing: null, missed: null };
  if (id) return setAlarm(id, () => alarm);
  return state.alarms.length < MOST.alarms && change({ alarms: [...state.alarms, { id: newId(), ...alarm }] });
}
export const switchAlarm = (id, on) => setAlarm(id, () => ({ on, since: Date.now(), again: null, missed: null }));
export const removeAlarm = (id) => change({ alarms: state.alarms.filter((alarm) => alarm.id !== id) });

// ---- Ringing ----
export const stopRinging = (kind, id) => (kind === "alarm" ? setAlarm(id, () => ({ ringing: null })) : setTimer(id, () => ({ ringing: false })));
export const ringAgain = (id) => setAlarm(id, () => ({ ringing: null, again: Date.now() + 10 * 60_000 }));

// ---- Stopwatch ----
const setWatch = (patch) => change({ stopwatch: { ...state.stopwatch, ...patch } });
export const startStopwatch = () => state.stopwatch.status !== "running" && setWatch({ status: "running", startedAt: Date.now() });
export const pauseStopwatch = () => state.stopwatch.status === "running" && setWatch({ status: "paused", startedAt: null, accumulatedMs: stopwatchNow(state.stopwatch, Date.now()) });
export const resetStopwatch = () => change({ stopwatch: EMPTY.stopwatch });
export const addLap = () => state.stopwatch.status === "running" && state.stopwatch.laps.length < MOST.laps && setWatch({ laps: [...state.stopwatch.laps, stopwatchNow(state.stopwatch, Date.now())] });

// ---- How it is shown and heard ----
export const setHour24 = (hour24) => change({ hour24 });
export const setClockSound = (sound) => change({ sound });
