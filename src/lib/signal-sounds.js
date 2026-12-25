// Small sounds made in the browser. Each kind is (ctx, out, at, options): it starts at
// `at` on the context's clock and plays into `out`. Used live by the three channels, and
// by makeSound for evidence that needs a tone, a bell or an empty room.
import { encodeWav } from "./line-mix.js";

const RATE = 22050;
const noises = new WeakMap(); // two seconds of noise for each context

function noise(ctx) {
  if (!noises.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return noises.get(ctx);
}

/** A volume that rises for `attack` seconds and has faded away by `end`. */
function swell(ctx, out, at, gain, attack, end) {
  const node = ctx.createGain();
  node.gain.setValueAtTime(0, at);
  node.gain.linearRampToValueAtTime(gain, at + attack);
  node.gain.exponentialRampToValueAtTime(0.0001, end);
  node.connect(out);
  return node;
}

function steady(ctx, out, gain) {
  const node = ctx.createGain();
  node.gain.value = gain;
  node.connect(out);
  return node;
}

function wave(ctx, out, freq, at, end, type = "sine") {
  const source = ctx.createOscillator();
  source.type = type;
  source.frequency.value = freq;
  source.connect(out);
  source.start(at);
  source.stop(end);
  return source;
}

function rush(ctx, out, at, end, type, freq) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  source.buffer = noise(ctx);
  source.loop = true;
  filter.type = type;
  filter.frequency.value = freq;
  source.connect(filter).connect(out);
  source.start(at, Math.random());
  source.stop(end);
}

// How each speaker sits behind the wall: pitch in hertz.
const PITCH = { Announcer: 118, "Cue operator": 196, Engineer: 88, Caller: 165 };

export const KINDS = {
  // Under everything, for as long as `dur`.
  hum(ctx, out, at, { gain, dur }) {
    const node = steady(ctx, out, gain);
    wave(ctx, node, 60, at, at + dur);
    wave(ctx, node, 180, at, at + dur);
  },
  hiss: (ctx, out, at, { gain, dur }) => rush(ctx, steady(ctx, out, gain), at, at + dur, "highpass", 1800),
  air: (ctx, out, at, { gain, dur }) => rush(ctx, steady(ctx, out, gain * 3), at, at + dur, "lowpass", 320),

  tone(ctx, out, at, { freq, dur, gain }) {
    const node = steady(ctx, out, 0);
    node.gain.setValueAtTime(0, at);
    node.gain.linearRampToValueAtTime(gain, at + 0.01);
    node.gain.setValueAtTime(gain, at + dur - 0.02);
    node.gain.linearRampToValueAtTime(0, at + dur);
    wave(ctx, node, freq, at, at + dur);
  },
  bell(ctx, out, at, { dur, gain }) {
    // The clapper strikes about twenty times a second.
    for (let t = 0; t < dur; t += 0.05) {
      const strike = swell(ctx, out, at + t, gain, 0.002, at + t + 0.25);
      wave(ctx, strike, 1180, at + t, at + t + 0.25);
      wave(ctx, strike, 1490, at + t, at + t + 0.25);
    }
  },
  // `loose` leans on each note a little differently every time it is played.
  note(ctx, out, at, { freq, gain, ring = 2.2, loose = false }) {
    const start = at + (loose ? Math.random() * 0.12 : 0);
    const touch = gain * (loose ? 0.75 + Math.random() * 0.4 : 1);
    [1, 0.4, 0.15].forEach((part, i) => wave(ctx, swell(ctx, out, start, touch * part, 0.008, start + ring / (i + 1)), freq * (i + 1), start, start + ring / (i + 1)));
  },
  click: (ctx, out, at, { gain }) => rush(ctx, swell(ctx, out, at, gain, 0.001, at + 0.03), at, at + 0.03, "highpass", 900),
  thud: (ctx, out, at, { gain, low }) => rush(ctx, swell(ctx, out, at, gain * 6, 0.004, at + 0.16), at, at + 0.16, "lowpass", low),
  door(ctx, out, at, { gain }) {
    KINDS.click(ctx, out, at, { gain: gain * 0.5 });
    KINDS.thud(ctx, out, at + 0.1, { gain: gain * 1.5, low: 180 });
    KINDS.thud(ctx, out, at + 0.19, { gain: gain * 0.6, low: 420 });
  },
  creak(ctx, out, at, { gain, dur }) {
    const source = wave(ctx, swell(ctx, out, at, gain, dur * 0.4, at + dur), 210, at, at + dur, "triangle");
    source.frequency.linearRampToValueAtTime(320, at + dur);
  },
  rustle(ctx, out, at, { gain, dur }) {
    for (let t = 0; t < dur; t += 0.13) rush(ctx, swell(ctx, out, at + t, gain * (0.4 + Math.random() * 0.6), 0.03, at + t + 0.12), at + t, at + t + 0.12, "highpass", 2600);
  },
  breath: (ctx, out, at, { gain, dur }) => rush(ctx, swell(ctx, out, at, gain * 4, dur * 0.5, at + dur), at, at + dur, "bandpass", 700),
  cough(ctx, out, at, { gain }) {
    [0, 0.28].forEach((after) => rush(ctx, swell(ctx, out, at + after, gain * 2, 0.02, at + after + 0.2), at + after, at + after + 0.2, "bandpass", 480));
  },
  /** Someone speaking on the far side of a wall: the tune of a sentence without its words. */
  voice(ctx, out, at, { who, dur }) {
    const wall = ctx.createBiquadFilter();
    wall.type = "lowpass";
    wall.frequency.value = 420;
    wall.connect(out);
    const pitch = PITCH[who] ?? 140;
    for (let t = 0; t < dur - 0.1; ) {
      const size = 0.13 + Math.random() * 0.12;
      const fall = 1.08 - (0.2 * t) / dur; // a sentence settles as it ends
      if (Math.random() > 0.12) wave(ctx, swell(ctx, wall, at + t, 0.32, 0.04, at + t + size), pitch * fall * (0.95 + Math.random() * 0.12), at + t, at + t + size, "sawtooth");
      t += size + 0.03;
    }
  },
  ticks(ctx, out, at, { every, gain, dur }) {
    for (let t = 0.5; t < dur; t += every) KINDS.click(ctx, out, at + t, { gain });
  },
};

/** Makes one sound from { length, parts: [{ kind, at, ... }] } and returns an object URL. The caller revokes it. */
export async function makeSound({ length, parts }) {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Ctx(1, Math.round(RATE * length), RATE);
  parts.forEach(({ kind, at = 0, ...options }) => KINDS[kind](ctx, ctx.destination, at, { dur: length, ...options }));
  return URL.createObjectURL(encodeWav(await ctx.startRendering()));
}
