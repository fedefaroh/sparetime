// The site's one playback coordinator.
//
// Radio plays for the whole site and outlives its window. Anything else that makes sound
// (Video, Signal Room) takes a hold with acquirePlayback(key) when it actually starts and
// gives it back with releasePlayback(key). The coordinator pauses Radio while any hold
// exists and resumes it afterwards only if the hold interrupted it and the visitor has not
// changed Radio since.
import { useSyncExternalStore } from "react";
import { SLEEP_FADE, createRadioPlayer } from "@/lib/radio-player";
import { RADIO_KEY, START, findStation, parseRadio, radioText } from "@/lib/radio-stations";
import { readStoredString, writeStoredString } from "@/lib/storage";

export const SOURCES = { video: "video", signalRoom: "signal-room" };
export const RESUME_DELAY = 350; // ms: absorbs pause/play toggles so Radio never blips
export const SWITCH_GRACE = 8000; // ms: leaving a clip for another keeps Radio quiet

let player = null;
let { station, volume } = START;
let remembered = false; // whether this browser's station and volume have been read
let used = false;
let playing = false;
let error = null;
let notice = null;
let moment = null; // the small thing just heard, in words
let sleepAt = null; // when the sleep timer ends, in ms
let sleepMinutes = null; // as it was chosen
let resumeOnRelease = false; // Radio was playing when something else took over
const holds = new Set();
let resumeTimer = null;
let due = 0;
let sleepTimers = [];

const build = () => ({ stationId: station, station: findStation(station), volume, used, playing, error, notice, moment, sleepAt, sleepMinutes, interrupted: resumeOnRelease });

const INITIAL = build();
let snapshot = INITIAL;
const listeners = new Set();

function notify() {
  snapshot = build();
  listeners.forEach((listener) => listener());
}

/** Reads the remembered station and volume, once, in the browser. */
export function recallRadio() {
  if (remembered) return;
  remembered = true;
  ({ station, volume } = parseRadio(readStoredString(RADIO_KEY)));
  notify();
}
const remember = () => writeStoredString(RADIO_KEY, radioText({ station, volume }));

function stopped(why) {
  playing = false;
  notice = why;
  player?.pause();
  notify();
}

function getPlayer() {
  player ??= createRadioPlayer({
    onMoment(line) {
      moment = line;
      notify();
    },
    onInterrupted: () => stopped("This device paused Radio. Press Play to go on."),
  });
  player.setVolume(volume);
  return player;
}

function startRadio(automatic) {
  playing = true;
  error = null;
  const wanted = station;
  let started = null;
  try {
    started = getPlayer().play(wanted);
  } catch {
    started = Promise.reject(new Error("no sound"));
  }
  started.then((running) => {
    if (running || !playing || wanted !== station) return;
    stopped(automatic ? "Radio could not resume on its own. Press Play." : "This browser didn’t start the sound. Press Play again.");
  }, () => {
    if (!playing || wanted !== station) return;
    playing = false;
    error = "Radio can’t play in this browser.";
    notify();
  });
}

function cancelResume() {
  clearTimeout(resumeTimer);
  resumeTimer = null;
}

// The earliest requested time wins, so closing Video is never held up by a
// longer grace set when the visitor left a single clip.
function scheduleResume(delay) {
  const at = Date.now() + delay;
  if (resumeTimer && due <= at) return;
  clearTimeout(resumeTimer);
  due = at;
  resumeTimer = setTimeout(() => {
    resumeTimer = null;
    if (holds.size > 0 || !resumeOnRelease) return;
    resumeOnRelease = false;
    startRadio(true);
    notify();
  }, delay);
}

// ---- Radio, called by the Radio window and the desktop control ----

/** Tunes to a station. It starts only if Radio was already playing. */
export function selectStation(id) {
  recallRadio();
  if (!findStation(id)) return;
  const changed = id !== station;
  station = id;
  used = true;
  notice = null;
  if (changed) remember();
  if (playing && changed) startRadio(false);
  notify();
}

export function playRadio() {
  recallRadio();
  if (holds.size > 0) return;
  used = true;
  notice = null;
  cancelResume();
  resumeOnRelease = false;
  startRadio(false);
  notify();
}

export function pauseRadio() {
  cancelResume();
  resumeOnRelease = false; // the visitor's choice: nothing may restart it
  clearSleep();
  stopped(null);
}

export function toggleRadio() {
  if (playing) pauseRadio();
  else playRadio();
}

/** The dial is being turned: `on` while it is between stations. */
export const tuneBetween = (on) => player?.between(on);

export function setRadioVolume(next) {
  volume = Math.min(1, Math.max(0, next));
  player?.setVolume(volume);
  remember();
  notify();
}

/** How loud Radio is right now, for its picture. */
export const radioLevel = () => player?.level() ?? 0;

function clearSleep() {
  sleepTimers.forEach(clearTimeout);
  sleepTimers = [];
  if (sleepAt !== null) player?.fade(false);
  sleepAt = null;
  sleepMinutes = null;
}

/** Fades Radio out and stops it after `minutes`; null calls it off. */
export function setSleep(minutes) {
  clearSleep();
  if (minutes) {
    const wait = minutes * 60_000;
    sleepAt = Date.now() + wait;
    sleepMinutes = minutes;
    sleepTimers = [setTimeout(() => player?.fade(true), wait - SLEEP_FADE * 1000), setTimeout(pauseRadio, wait)];
  }
  notify();
}

// ---- Other sound sources ----

export function acquirePlayback(key) {
  cancelResume();
  if (!resumeOnRelease) resumeOnRelease = playing;
  holds.add(key);
  if (playing) stopped(null);
  else notify();
}

export function releasePlayback(key, delay = RESUME_DELAY) {
  holds.delete(key);
  if (holds.size === 0 && resumeOnRelease) scheduleResume(delay);
  notify();
}

export function useRadio() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => INITIAL,
  );
}
