// Small sounds made in the browser. Each kind is (ctx, out, at, options): it starts at
// `at` on the context's clock and plays into `out`. Used by Signal Room's tapes and by
// Radio's Alder Street station.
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
  bell(ctx, out, at, { dur, gain }) {
    // The clapper strikes about twenty times a second.
    for (let t = 0; t < dur; t += 0.05) {
      const strike = swell(ctx, out, at + t, gain, 0.002, at + t + 0.25);
      wave(ctx, strike, 1180, at + t, at + t + 0.25);
      wave(ctx, strike, 1490, at + t, at + t + 0.25);
    }
  },
  click: (ctx, out, at, { gain }) => rush(ctx, swell(ctx, out, at, gain, 0.001, at + 0.03), at, at + 0.03, "highpass", 900),
  thud: (ctx, out, at, { gain, low }) => rush(ctx, swell(ctx, out, at, gain * 6, 0.004, at + 0.16), at, at + 0.16, "lowpass", low),
  door(ctx, out, at, { gain }) {
    KINDS.click(ctx, out, at, { gain: gain * 0.5 });
    KINDS.thud(ctx, out, at + 0.1, { gain: gain * 1.5, low: 180 });
    KINDS.thud(ctx, out, at + 0.19, { gain: gain * 0.6, low: 420 });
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
};
