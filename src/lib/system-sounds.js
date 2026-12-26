// Sparetime's own few sounds: four soft notes on arriving, and a quiet pair when a
// program opens or closes, and what the programs' small sounds are made of (the games' are in
// game-sounds.js). Off in Settings means silent. Sound never blocks anything:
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

export function note(pitch, { after = 0, length, level }) {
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
/** A letter in Hangman: a light tap when it's in the word, a low one when it isn't. */
export const letterSound = (right) => note(right ? 659.3 : 146.8, { length: right ? 0.14 : 0.2, level: right ? 0.022 : 0.05 });
/** The word is settled: up when it was found, down when it wasn't. */
export const wordSound = (found) => (found ? [392, 523.3, 659.3] : [293.7, 220]).forEach((pitch, index) => note(pitch, { after: index * 0.13, length: 0.6, level: 0.03 }));

/** A short rush of noise through a filter: what knocks, clicks and paper are made of. */
export function rustle({ after = 0, length, pitch, sharp, level, fade = 4 }) {
  const audio = wakeSound();
  if (!audio) return;
  const samples = Math.round(audio.sampleRate * length);
  const grain = audio.createBuffer(1, samples, audio.sampleRate);
  const data = grain.getChannelData(0);
  for (let i = 0; i < samples; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / samples) ** fade;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const volume = audio.createGain();
  source.buffer = grain;
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  filter.Q.value = sharp;
  volume.gain.value = level;
  source.connect(filter).connect(volume).connect(audio.destination);
  source.start(audio.currentTime + after);
}

/**
 * Something drawn across paper: noise that swells and fades, catching on the grain, while its
 * pitch moves from `pitch` to `to` (and `back` again). `soft` has no grain, like an eraser.
 */
export function stroke({ after = 0, length, pitch, to, back = false, level, soft = false }) {
  const audio = wakeSound();
  if (!audio) return;
  const samples = Math.round(audio.sampleRate * length);
  const grain = audio.createBuffer(1, samples, audio.sampleRate);
  const data = grain.getChannelData(0);
  const step = Math.round(audio.sampleRate / 260); // the pencil catches about 260 times a second
  let rough = 1;
  for (let i = 0; i < samples; i += 1) {
    if (!soft && i % step === 0) rough = 0.35 + Math.random() * 0.65;
    data[i] = (Math.random() * 2 - 1) * rough * Math.sin((Math.PI * i) / samples) ** 0.6;
  }
  const start = audio.currentTime + after;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const volume = audio.createGain();
  source.buffer = grain;
  filter.type = "bandpass";
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(pitch, start);
  filter.frequency.linearRampToValueAtTime(to, start + (back ? length / 2 : length));
  if (back) filter.frequency.linearRampToValueAtTime(pitch, start + length);
  volume.gain.value = level;
  source.connect(filter).connect(volume).connect(audio.destination);
  source.start(start);
}

/** A die knocking on wood, or on another die. `hard` is 0 to 1. */
export function knockSound(hard) {
  rustle({ length: 0.05, pitch: 900 + Math.random() * 700, sharp: 3, level: 0.06 + hard * 0.22 });
  note(170 + Math.random() * 50, { length: 0.06, level: 0.012 + hard * 0.03 });
}

/** A key on the calculator going down. */
export const keySound = () => rustle({ length: 0.022, pitch: 1500 + Math.random() * 250, sharp: 2, level: 0.07 });
/** The paper feeding by a line, or being torn off. */
export function paperSound(torn) {
  if (torn) rustle({ length: 0.26, pitch: 3200, sharp: 0.8, level: 0.05, fade: 1.2 });
  else [0, 0.045, 0.09].forEach((after) => rustle({ after, length: 0.03, pitch: 2100, sharp: 3, level: 0.06 }));
}

/** One small brass bell, struck twice, for the end of a day at the exchange. */
export function bellSound() {
  [880, 2217].forEach((pitch, over) => [0, 0.34].forEach((after) => note(pitch, { after, length: over ? 0.6 : 1.6, level: over ? 0.012 : 0.04 })));
}

/**
 * Clock ringing: three soft bells, a rest, and again, a little fuller each time, for up to a
 * minute. All of it is set out ahead, so a page in the background keeps time. Returns what
 * stops it.
 */
export function ringSound() {
  const audio = wakeSound();
  if (!audio) return () => {};
  const out = audio.createGain();
  out.connect(audio.destination);
  const tones = [];
  for (let round = 0; round < 20; round += 1) {
    const level = Math.min(0.16, 0.05 + round * 0.02);
    [659.3, 784, 523.3].forEach((pitch, index) => {
      [1, 2.76].forEach((partial, over) => {
        const start = audio.currentTime + 0.05 + round * 3 + index * 0.42;
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        tone.frequency.value = pitch * partial;
        volume.gain.setValueAtTime(0, start);
        volume.gain.linearRampToValueAtTime(over ? level / 6 : level, start + 0.01);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + (over ? 0.5 : 1.5));
        tone.connect(volume).connect(out);
        tone.start(start);
        tone.stop(start + 1.6);
        tones.push(tone);
      });
    });
  }
  return () => {
    out.gain.setTargetAtTime(0, audio.currentTime, 0.04);
    tones.forEach((tone) => tone.stop(audio.currentTime + 0.3));
  };
}
