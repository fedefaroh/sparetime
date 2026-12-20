// The site's one playback coordinator.
//
// Radio is a single audio element for the whole site. Anything else that makes
// sound (Video today, Signal Room next) takes a hold with acquirePlayback(key)
// when it actually starts and gives it back with releasePlayback(key). The
// coordinator pauses Radio while any hold exists and resumes it afterwards only
// if the hold interrupted it and the visitor has not changed Radio since.
//
// Signal Room integration point: call acquirePlayback(SOURCES.signalRoom) when
// its transmission starts and releasePlayback(SOURCES.signalRoom) when it ends.
import { useSyncExternalStore } from "react";
import { RADIO_TRACKS } from "@/lib/radio-tracks";

export const SOURCES = { video: "video", signalRoom: "signal-room" };
export const RESUME_DELAY = 350; // ms: absorbs pause/play toggles so Radio never blips
export const SWITCH_GRACE = 8000; // ms: leaving a clip for another keeps Radio quiet

let audio = null;
let trackId = RADIO_TRACKS[0].id;
let used = false;
let error = null;
let notice = null;
let resumeOnRelease = false; // Radio was playing when something else took over
const holds = new Set();
let timer = null;
let due = 0;

const trackById = (id) => RADIO_TRACKS.find((t) => t.id === id);
const isPlaying = () => Boolean(audio) && !audio.paused;

function build() {
  const playing = isPlaying() && !error;
  return {
    trackId,
    track: trackById(trackId),
    used,
    playing,
    loading: playing && audio.readyState < 3,
    error,
    notice,
    interrupted: resumeOnRelease,
  };
}

const INITIAL = build();
let snapshot = INITIAL;
const listeners = new Set();

function notify() {
  snapshot = build();
  listeners.forEach((listener) => listener());
}

function getAudio() {
  if (audio) return audio;
  audio = new Audio();
  audio.preload = "none";
  audio.loop = true;
  for (const name of ["play", "pause", "playing", "waiting"]) audio.addEventListener(name, notify);
  audio.addEventListener("error", () => {
    if (!audio.getAttribute("src")) return;
    error = `${trackById(trackId).title} could not be loaded.`;
    resumeOnRelease = false;
    notify();
  });
  return audio;
}

function loadTrack(force) {
  const a = getAudio();
  if (force || a.dataset.track !== trackId) {
    a.src = trackById(trackId).src;
    a.dataset.track = trackId;
    a.load();
  }
}

function startRadio(automatic) {
  const result = getAudio().play();
  result?.catch((err) => {
    if (err?.name === "AbortError") return; // superseded by a newer action
    if (err?.name === "NotAllowedError" && automatic) {
      notice = "Radio could not resume on its own. Press Play.";
    } else {
      error = `${trackById(trackId).title} could not be played.`;
    }
    notify();
  });
}

function cancelResume() {
  clearTimeout(timer);
  timer = null;
}

// The earliest requested time wins, so closing Video is never held up by a
// longer grace set when the visitor left a single clip.
function scheduleResume(delay) {
  const at = Date.now() + delay;
  if (timer && due <= at) return;
  clearTimeout(timer);
  due = at;
  timer = setTimeout(() => {
    timer = null;
    if (holds.size > 0 || !resumeOnRelease || error) return;
    resumeOnRelease = false;
    startRadio(true);
    notify();
  }, delay);
}

// ---- Radio, called by the Radio window and the desktop control ----

export function selectTrack(id) {
  if (!trackById(id)) return;
  used = true;
  notice = null;
  cancelResume();
  resumeOnRelease = false;
  const wasPlaying = isPlaying();
  const changed = id !== trackId;
  trackId = id;
  if (changed || error) {
    error = null;
    loadTrack(true);
  }
  if (wasPlaying && holds.size === 0) startRadio(false); // idle: only cue
  notify();
}

export function playRadio() {
  if (holds.size > 0) return;
  used = true;
  notice = null;
  cancelResume();
  resumeOnRelease = false;
  if (error) {
    error = null;
    loadTrack(true);
  } else {
    loadTrack(false);
  }
  startRadio(false);
  notify();
}

export function pauseRadio() {
  notice = null;
  cancelResume();
  resumeOnRelease = false; // the visitor's choice: nothing may restart it
  audio?.pause();
  notify();
}

export function toggleRadio() {
  if (isPlaying()) pauseRadio();
  else playRadio();
}

// ---- Other sound sources ----

export function acquirePlayback(key) {
  cancelResume();
  if (!resumeOnRelease) resumeOnRelease = isPlaying();
  holds.add(key);
  if (isPlaying()) audio.pause(); // position stays where it stopped
  notify();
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