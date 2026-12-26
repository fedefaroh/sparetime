// Sparetime's own few sounds: four soft notes on arriving, and a quiet pair when a
// program opens or closes. Off in Settings means silent. Sound never blocks anything:
// any failure is ignored. No React.
const PANE_NOTES = [261.6, 329.6, 392, 523.3];
let on = true;
let ctx = null;

export const setSoundOn = (value) => {
  on = value === true;
};

/** Call from a press: browsers only allow sound after one. */
export function wakeSound() {
  if (!on) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function note(pitch, { after = 0, length, level }) {
  const audio = wakeSound();
  if (!audio) return;
  const start = audio.currentTime + after;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.frequency.value = pitch;
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(level, start + 0.012);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
  tone.connect(volume).connect(audio.destination);
  tone.start(start);
  tone.stop(start + length);
}

/** One of the four notes of the entrance, 0 to 3. `soft` is the shorter return. */
export const paneSound = (index, soft = false) => note(PANE_NOTES[index], { length: soft ? 0.7 : 1.5, level: 0.045 });

export function openSound() {
  note(392, { length: 0.16, level: 0.03 });
  note(523.3, { after: 0.05, length: 0.2, level: 0.03 });
}

export function closeSound() {
  note(523.3, { length: 0.12, level: 0.025 });
  note(392, { after: 0.05, length: 0.16, level: 0.025 });
}

/** A pin going into the board. */
export function pinSound() {
  note(196, { length: 0.07, level: 0.05 });
  note(784, { after: 0.03, length: 0.12, level: 0.018 });
}

export const arrivalSound = () => PANE_NOTES.forEach((pitch, index) => note(pitch, { after: index * 0.26, length: 1.5, level: 0.045 }));
