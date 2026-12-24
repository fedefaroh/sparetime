// The two things Roundhouse asks of the device: sound, and a screen that stays on.
// Both are optional. Where the browser refuses either one, the timer still runs.

// Notes for each moment: [starts at, lasts, pitch], in seconds and hertz.
const SIGNALS = {
  round: [[0, 0.7, 880]],
  rest: [[0, 0.2, 440], [0.3, 0.2, 440]],
  done: [[0, 0.25, 880], [0.35, 0.25, 880], [0.7, 0.9, 880]],
};

let audio = null;

/** Call from a press: browsers allow sound only after one. */
export function readySound() {
  try {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {
    audio = null;
  }
}

export function playSignal(name) {
  if (!audio) return;
  for (const [at, length, pitch] of SIGNALS[name]) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const from = audio.currentTime + at;
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.0001, from);
    volume.gain.exponentialRampToValueAtTime(0.4, from + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, from + length);
    tone.connect(volume).connect(audio.destination);
    tone.start(from);
    tone.stop(from + length);
  }
}

let wanted = false;
let lock = null;
let bound = false;

async function askForScreen() {
  if (!wanted || lock || document.visibilityState !== "visible") return;
  try {
    const next = await navigator.wakeLock.request("screen");
    if (!wanted || lock) {
      next.release().catch(() => {});
      return;
    }
    lock = next;
    // The browser lets go whenever the page is hidden.
    next.addEventListener("release", () => { if (lock === next) lock = null; });
  } catch {
    // Not supported or refused.
  }
}

/** Holds the screen on, asking again each time the page comes back into view. */
export function keepAwake(on) {
  wanted = on;
  if (!on) {
    lock?.release().catch(() => {});
    lock = null;
    return;
  }
  if (typeof navigator === "undefined" || !navigator.wakeLock) return;
  if (!bound) {
    bound = true;
    document.addEventListener("visibilitychange", askForScreen);
  }
  askForScreen();
}
