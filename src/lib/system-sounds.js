// The small sounds of Sparetime and its programs, made live from simple waves and noise. Each
// belongs to a kind that can be chosen in Settings (sound-settings.js), and the games' own are
// in game-sounds.js. Sound never blocks anything: any failure is ignored. No React.
import { ALL_SOUNDS, VOLUMES } from "./sound-settings.js";

const PANE_NOTES = [261.6, 329.6, 392, 523.3];
const UNDER_RADIO = 0.4; // how far a game drops while Radio plays
let chosen = { on: true, ...ALL_SOUNDS };
let radioOn = false;
let ctx = null;
const outs = new Map(); // a volume for each kind

const gainOf = (kind) => VOLUMES[chosen.volume].gain * (kind === "games" && radioOn ? UNDER_RADIO : 1);
const level = () => outs.forEach((out, kind) => out.gain.setTargetAtTime(gainOf(kind), ctx.currentTime, 0.1));

/** What may be heard, and how loud: { on, system, games, apps, alarms, volume }. */
export function setSounds(next) {
  chosen = { ...chosen, ...next };
  level();
}
/** Radio says when it starts and stops, so a game can stay under it. */
export function setRadioOn(on) {
  if (on === radioOn) return;
  radioOn = on;
  level();
}
export const isHeard = (kind) => chosen.on && chosen[kind];

/** Call from a press: browsers only allow sound after one. Null when this kind is off. */
export function wakeSound(kind) {
  if (!chosen.on || (kind && !chosen[kind])) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

/** Where a kind's sounds go out, at the volume chosen. */
export function outFor(audio, kind) {
  if (!outs.has(kind)) {
    const out = audio.createGain();
    out.gain.value = gainOf(kind);
    out.connect(audio.destination);
    outs.set(kind, out);
  }
  return outs.get(kind);
}

/** What sounds are made of, for one kind: a soft note, a rush of noise, and a stroke. */
export function soundTools(kind) {
  function note(pitch, { after = 0, length, level: loud }) {
    const audio = wakeSound(kind);
    if (!audio) return;
    const start = audio.currentTime + after;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(loud, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
    tone.connect(volume).connect(outFor(audio, kind));
    tone.start(start);
    tone.stop(start + length);
  }

  /** A short rush of noise through a filter: what knocks, clicks and paper are made of. */
  function rustle({ after = 0, length, pitch, sharp, level: loud, fade = 4 }) {
    const audio = wakeSound(kind);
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
    volume.gain.value = loud;
    source.connect(filter).connect(volume).connect(outFor(audio, kind));
    source.start(audio.currentTime + after);
  }

  /**
   * Something drawn across paper: noise that swells and fades, catching on the grain, while its
   * pitch moves from `pitch` to `to` (and `back` again). `soft` has no grain, like an eraser.
   */
  function stroke({ after = 0, length, pitch, to, back = false, level: loud, soft = false }) {
    const audio = wakeSound(kind);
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
    volume.gain.value = loud;
    source.connect(filter).connect(volume).connect(outFor(audio, kind));
    source.start(start);
  }

  return { note, rustle, stroke };
}

const { note, rustle } = soundTools("system");
const app = soundTools("apps");

/** The key on the front of the computer going down into its slot: wood on wood, then the switch under it. */
export function comeInSound() {
  rustle({ length: 0.05, pitch: 420, sharp: 1.6, level: 0.16 });
  rustle({ after: 0.035, length: 0.018, pitch: 1900, sharp: 2.4, level: 0.07 });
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
  app.note(196, { length: 0.07, level: 0.05 });
  app.note(784, { after: 0.03, length: 0.12, level: 0.018 });
}

export const arrivalSound = () => PANE_NOTES.forEach((pitch, index) => note(pitch, { after: index * 0.26, length: 1.5, level: 0.045 }));
/** A key on the calculator going down. */
export const keySound = () => app.rustle({ length: 0.022, pitch: 1500 + Math.random() * 250, sharp: 2, level: 0.07 });
/** The paper feeding by a line, or being torn off. */
export function paperSound(torn) {
  if (torn) app.rustle({ length: 0.26, pitch: 3200, sharp: 0.8, level: 0.05, fade: 1.2 });
  else [0, 0.045, 0.09].forEach((after) => app.rustle({ after, length: 0.03, pitch: 2100, sharp: 3, level: 0.06 }));
}

/**
 * Clock ringing: three soft bells, a rest, and again, a little fuller each time, for up to a
 * minute. All of it is set out ahead, so a page in the background keeps time. Returns what
 * stops it.
 */
export function ringSound() {
  const audio = wakeSound("alarms");
  if (!audio) return () => {};
  const out = audio.createGain();
  out.connect(outFor(audio, "alarms"));
  const tones = [];
  for (let round = 0; round < 20; round += 1) {
    const loud = Math.min(0.16, 0.05 + round * 0.02);
    [659.3, 784, 523.3].forEach((pitch, index) => {
      [1, 2.76].forEach((partial, over) => {
        const start = audio.currentTime + 0.05 + round * 3 + index * 0.42;
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        tone.frequency.value = pitch * partial;
        volume.gain.setValueAtTime(0, start);
        volume.gain.linearRampToValueAtTime(over ? loud / 6 : loud, start + 0.01);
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
