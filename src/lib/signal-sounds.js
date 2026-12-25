// Small sounds made in the browser from a list of parts: { length, parts: [{ kind, at, ... }] }.
// Used for evidence that needs a tone, a bell or an empty room rather than a recording.
import { encodeWav } from "@/lib/line-mix";

const RATE = 22050;

function swell(ctx, at, gain, attack, end) {
  const node = ctx.createGain();
  node.gain.setValueAtTime(0, at);
  node.gain.linearRampToValueAtTime(gain, at + attack);
  node.gain.exponentialRampToValueAtTime(0.0001, end);
  node.connect(ctx.destination);
  return node;
}

function wave(ctx, out, freq, at, end, type = "sine") {
  const source = ctx.createOscillator();
  source.type = type;
  source.frequency.value = freq;
  source.connect(out);
  source.start(at);
  source.stop(end);
}

function click(ctx, at, gain) {
  const buffer = ctx.createBuffer(1, Math.round(RATE * 0.03), RATE);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * gain * (1 - i / data.length) ** 6;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(at);
}

const KINDS = {
  hum(ctx, { gain }, length) {
    const node = ctx.createGain();
    node.gain.value = gain;
    node.connect(ctx.destination);
    wave(ctx, node, 60, 0, length);
    wave(ctx, node, 180, 0, length);
  },
  tone(ctx, { at, freq, dur, gain }) {
    const node = ctx.createGain();
    node.gain.setValueAtTime(0, at);
    node.gain.linearRampToValueAtTime(gain, at + 0.01);
    node.gain.setValueAtTime(gain, at + dur - 0.02);
    node.gain.linearRampToValueAtTime(0, at + dur);
    node.connect(ctx.destination);
    wave(ctx, node, freq, at, at + dur);
  },
  bell(ctx, { at, dur, gain }) {
    // The clapper strikes about twenty times a second.
    for (let t = 0; t < dur; t += 0.05) {
      const out = swell(ctx, at + t, gain, 0.002, at + t + 0.25);
      wave(ctx, out, 1180, at + t, at + t + 0.25);
      wave(ctx, out, 1490, at + t, at + t + 0.25);
    }
  },
  note(ctx, { at, freq, gain }) {
    [1, 0.4, 0.15].forEach((part, i) => wave(ctx, swell(ctx, at, gain * part, 0.008, at + 2.2 / (i + 1)), freq * (i + 1), at, at + 2.2 / (i + 1)));
  },
  click: (ctx, { at, gain }) => click(ctx, at, gain),
  ticks(ctx, { every, gain }, length) {
    for (let at = 0.5; at < length; at += every) click(ctx, at, gain);
  },
};

/** Makes the sound and returns an object URL. The caller revokes it. */
export async function makeSound({ length, parts }) {
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Ctx(1, Math.round(RATE * length), RATE);
  parts.forEach((part) => KINDS[part.kind](ctx, part, length));
  return URL.createObjectURL(encodeWav(await ctx.startRendering()));
}
