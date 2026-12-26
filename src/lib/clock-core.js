// What Clock keeps, and what is due. Nothing here counts: a timer keeps the moment it ends, an
// alarm the time of day it was set for, the stopwatch the moment it started, so all of them are
// right after a refresh, a closed window or a sleeping computer. No React, no browser.
import { findPlace } from "./clock-places.js";

export const CLOCK_KEY = "sparetime.clock";
export const MOST = { places: 24, alarms: 20, timers: 12, laps: 99 };
export const LONGEST_NAME = 40;
/** Later than this and it is told quietly instead of ringing. */
export const GRACE_MS = 2 * 60_000;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const EMPTY = {
  places: [],
  alarms: [], // { id, time: "07:30", name, days: [1, 2], on, since, again, ringing, missed }
  timers: [], // { id, name, durationMs, status: running | paused | done, endAt, remainingMs, ringing }
  stopwatch: { status: "idle", startedAt: null, accumulatedMs: 0, laps: [] }, // laps: totals in ms
  hour24: false,
  sound: true,
};

const moment = (value) => (Number.isFinite(value) && value > 0 ? value : null);
const length = (value) => (Number.isFinite(value) && value >= 0 ? value : 0);
export const cleanLabel = (text) => (typeof text === "string" ? text.replace(/\s+/g, " ").trimStart().slice(0, LONGEST_NAME) : "");
const isTime = (text) => /^([01]\d|2[0-3]):[0-5]\d$/.test(text);
const list = (value, most, clean) => {
  const seen = new Set();
  return (Array.isArray(value) ? value : []).map(clean).filter((one) => one && !seen.has(one.id ?? one) && seen.add(one.id ?? one)).slice(0, most);
};

/** Saved text → a clock. Anything in it that makes no sense is left out. */
export function parseClock(raw) {
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (!data || typeof data !== "object") return EMPTY;
  const watch = data.stopwatch ?? {};
  const startedAt = moment(watch.startedAt);
  const status = watch.status === "running" && startedAt ? "running" : watch.status === "paused" ? "paused" : "idle";
  return {
    places: list(data.places, MOST.places, (key) => (findPlace(key) ? key : null)),
    alarms: list(data.alarms, MOST.alarms, (alarm) =>
      typeof alarm?.id === "string" && isTime(alarm.time)
        ? {
            id: alarm.id,
            time: alarm.time,
            name: cleanLabel(alarm.name),
            days: [0, 1, 2, 3, 4, 5, 6].filter((day) => Array.isArray(alarm.days) && alarm.days.includes(day)),
            on: alarm.on === true && moment(alarm.since) !== null,
            since: moment(alarm.since),
            again: moment(alarm.again),
            ringing: moment(alarm.ringing),
            missed: moment(alarm.missed),
          }
        : null,
    ),
    timers: list(data.timers, MOST.timers, (timer) => {
      if (typeof timer?.id !== "string" || !(timer.durationMs > 0) || !["running", "paused", "done"].includes(timer.status)) return null;
      const endAt = moment(timer.endAt);
      if (timer.status !== "paused" && !endAt) return null;
      return { id: timer.id, name: cleanLabel(timer.name), durationMs: timer.durationMs, status: timer.status, endAt, remainingMs: length(timer.remainingMs), ringing: timer.ringing === true };
    }),
    stopwatch: status === "idle" ? EMPTY.stopwatch : { status, startedAt: status === "running" ? startedAt : null, accumulatedMs: length(watch.accumulatedMs), laps: (Array.isArray(watch.laps) ? watch.laps : []).filter((lap) => lap >= 0 && Number.isFinite(lap)).slice(0, MOST.laps) },
    hour24: data.hour24 === true,
    sound: data.sound !== false,
  };
}
export const clockSaveText = ({ places, alarms, timers, stopwatch, hour24, sound }) => JSON.stringify({ version: 1, places, alarms, timers, stopwatch, hour24, sound });

// ---- Alarms ----
/** The first time this alarm's time of day comes round after `after`, here. */
export function nextRing({ time, days }, after) {
  const [hour, minute] = time.split(":").map(Number);
  const from = new Date(after);
  for (let ahead = 0; ahead <= 8; ahead += 1) {
    const at = new Date(from.getFullYear(), from.getMonth(), from.getDate() + ahead, hour, minute);
    if (at.getTime() > after && (!days.length || days.includes(at.getDay()))) return at.getTime();
  }
  return null;
}
/** When an alarm will ring next, counting "10 more minutes"; null when it won't. */
export function alarmDue(alarm) {
  const own = alarm.on ? nextRing(alarm, alarm.since) : null;
  return own && alarm.again ? Math.min(own, alarm.again) : (alarm.again ?? own);
}
/** "Once", "Every day", "Weekdays", "Weekends", "Mondays", "Mon, Wed and Fri" */
export function daysText(days) {
  if (!days.length) return "Once";
  if (days.length === 7) return "Every day";
  if (days.join() === "1,2,3,4,5") return "Weekdays";
  if (days.join() === "0,6") return "Weekends";
  if (days.length === 1) return `${DAY_NAMES[days[0]]}s`;
  const short = days.map((day) => DAY_NAMES[day].slice(0, 3));
  return `${short.slice(0, -1).join(", ")} and ${short.at(-1)}`;
}

// ---- Timers and the stopwatch ----
export const timerLeft = (timer, now) => (timer.status === "running" ? Math.max(0, timer.endAt - now) : timer.status === "paused" ? timer.remainingMs : 0);
export const stopwatchNow = ({ status, startedAt, accumulatedMs }, now) => accumulatedMs + (status === "running" ? Math.max(0, now - startedAt) : 0);

// ---- What is due ----
/** The next moment anything is due, or null. */
export function nextDue({ alarms, timers }) {
  const all = [...alarms.map(alarmDue), ...timers.map((timer) => (timer.status === "running" ? timer.endAt : null))].filter((at) => at !== null);
  return all.length ? Math.min(...all) : null;
}
/**
 * Everything that has come due by `now`: { clock, rang }. What is late (the page was closed or
 * the computer asleep) is marked as having gone by, and doesn't ring. The same clock comes back
 * when nothing was due.
 */
export function settle(clock, now) {
  let changed = false;
  let rang = false;
  const alarms = clock.alarms.map((alarm) => {
    const due = alarmDue(alarm);
    if (due === null || due > now) return alarm;
    changed = true;
    const late = now - due > GRACE_MS;
    rang ||= !late;
    const once = !alarm.days.length;
    return { ...alarm, on: alarm.on && !once, since: now, again: null, ringing: late ? null : due, missed: late && once ? due : null };
  });
  const timers = clock.timers.map((timer) => {
    if (timer.status !== "running" || timer.endAt > now) return timer;
    changed = true;
    const ringing = now - timer.endAt <= GRACE_MS;
    rang ||= ringing;
    return { ...timer, status: "done", remainingMs: 0, ringing };
  });
  return changed ? { clock: { ...clock, alarms, timers }, rang } : { clock, rang };
}
/** On opening Sparetime: something still ringing from long ago has simply gone by. */
export function quieten(clock, now) {
  const old = (at) => now - at > 10 * 60_000;
  if (!clock.alarms.some(({ ringing }) => ringing && old(ringing)) && !clock.timers.some(({ ringing, endAt }) => ringing && old(endAt))) return clock;
  return {
    ...clock,
    alarms: clock.alarms.map((alarm) => (alarm.ringing && old(alarm.ringing) ? { ...alarm, ringing: null } : alarm)),
    timers: clock.timers.map((timer) => (timer.ringing && old(timer.endAt) ? { ...timer, ringing: false } : timer)),
  };
}
