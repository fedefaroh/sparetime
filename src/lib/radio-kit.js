// The instruments and weather Radio's stations are made from. Everything is made in the
// browser from noise and simple waves. `at` is always a time on the context's clock.
const between = (low, high) => low + Math.random() * (high - low);
export const random = between;
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const pitch = (key) => 440 * 2 ** ((key - 69) / 12); // piano keys, 69 is A

const SECONDS = 9;
const JOIN = 0.5; // the end of a noise blends into its start, so its loop is never heard
const noises = new WeakMap();

function fillNoise(data, color) {
  let b0 = 0, b1 = 0, b2 = 0, brown = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    if (color === "white") data[i] = white;
    else if (color === "pink") {
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = b0 + b1 + b2 + white * 0.1848;
    } else {
      brown = (brown + 0.02 * white) / 1.02;
      data[i] = brown;
    }
  }
}

/** Nine seconds of stereo noise that loops without a seam, at the same loudness for every color. */
function noise(ctx, color) {
  if (!noises.has(ctx)) noises.set(ctx, {});
  const made = noises.get(ctx);
  if (made[color]) return made[color];
  const length = Math.round(ctx.sampleRate * SECONDS);
  const join = Math.round(ctx.sampleRate * JOIN);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const raw = new Float32Array(length + join);
    fillNoise(raw, color);
    const data = buffer.getChannelData(channel);
    let power = 0;
    for (let i = 0; i < length; i++) {
      const t = i / join;
      data[i] = t < 1 ? raw[i] * Math.sqrt(t) + raw[length + i] * Math.sqrt(1 - t) : raw[i];
      power += data[i] * data[i];
    }
    const scale = 0.25 / Math.sqrt(power / length);
    for (let i = 0; i < length; i++) data[i] *= scale;
  }
  made[color] = buffer;
  return buffer;
}

export function makeKit(ctx, out) {
  const lasting = []; // sources that play until the station ends

  const filter = (type, freq, q = 0.7) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = freq;
    node.Q.value = q;
    return node;
  };
  const chain = (source, nodes, to) => [...nodes, to].reduce((from, node) => (from.connect(node), node), source);
  const placed = (pan) => {
    if (!pan || !ctx.createStereoPanner) return [];
    const node = ctx.createStereoPanner();
    node.pan.value = pan;
    return [node];
  };
  /** A volume that rises over `attack` and has died away by `at + dur`. */
  const swell = (at, gain, attack, dur) => {
    const node = ctx.createGain();
    node.gain.setValueAtTime(0, at);
    node.gain.linearRampToValueAtTime(gain, at + attack);
    node.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    return node;
  };
  const lfo = (param, depth, period) => {
    const wave = ctx.createOscillator();
    const size = ctx.createGain();
    wave.frequency.value = 1 / period;
    size.gain.value = depth;
    wave.connect(size).connect(param);
    wave.start();
    lasting.push(wave);
  };

  const kit = {
    ctx,
    out,
    /** Steady noise under everything. `sway` lets it rise and fall: [how much, seconds]. */
    bed({ color = "pink", through = [], gain, sway, drift, pan, to = out }) {
      const source = ctx.createBufferSource();
      source.buffer = noise(ctx, color);
      source.loop = true;
      const volume = ctx.createGain();
      volume.gain.value = gain;
      const filters = through.map((each) => filter(...each));
      if (sway) lfo(volume.gain, gain * sway[0], sway[1]);
      if (drift) lfo(filters[0].frequency, drift[0], drift[1]);
      chain(source, [...filters, volume, ...placed(pan)], to);
      source.start(0, Math.random() * SECONDS);
      lasting.push(source);
    },
    hum(freq, gain, to = out) {
      const wave = ctx.createOscillator();
      const volume = ctx.createGain();
      wave.frequency.value = freq;
      volume.gain.value = gain;
      wave.connect(volume).connect(to);
      wave.start();
      lasting.push(wave);
    },
    /** One burst of noise: a drop, a crackle, a wave, a brush. `sweep` moves its filter: [[seconds, hertz], ...]. */
    burst(at, { color = "white", type = "bandpass", freq = 1000, q = 0.7, gain, attack = 0.002, dur, pan, sweep, to = out }) {
      const source = ctx.createBufferSource();
      source.buffer = noise(ctx, color);
      source.loop = true;
      const tone = filter(type, freq, q);
      if (sweep) {
        tone.frequency.setValueAtTime(freq, at);
        sweep.forEach(([after, next]) => tone.frequency.linearRampToValueAtTime(next, at + after));
      }
      chain(source, [tone, swell(at, gain, attack, dur), ...placed(pan)], to);
      source.start(at, Math.random() * SECONDS);
      source.stop(at + dur + 0.02);
    },
    /** One plain tone, sliding to `slide` hertz if given. */
    tone(at, { freq, gain, attack = 0.006, dur, type = "sine", slide, low, pan, to = out }) {
      const wave = ctx.createOscillator();
      wave.type = type;
      wave.frequency.setValueAtTime(freq, at);
      if (slide) wave.frequency.exponentialRampToValueAtTime(slide, at + dur);
      chain(wave, [...(low ? [filter("lowpass", low)] : []), swell(at, gain, attack, dur), ...placed(pan)], to);
      wave.start(at);
      wave.stop(at + dur + 0.02);
    },
    /** A felted upright: a few slightly stretched strings, high ones dying first, and the hammer. */
    piano(at, key, gain, { ring = 4, to = out } = {}) {
      const base = pitch(key);
      [1, 0.45, 0.2, 0.1, 0.05].forEach((part, i) => {
        const n = i + 1;
        kit.tone(at, { freq: base * n * (1 + 0.0004 * n * n), gain: gain * part, dur: ring / (1 + i * 0.7), to });
      });
      kit.tone(at, { freq: base * 1.0016, gain: gain * 0.4, dur: ring * 0.8, to }); // the second string
      kit.burst(at, { type: "lowpass", freq: 500, gain: gain * 0.5, dur: 0.05, to });
    },
    /** An electric piano: one wave bending another, brighter when it is struck. */
    keys(at, key, gain, { ring = 2.4, to = out, bright = 1.4 } = {}) {
      const freq = pitch(key);
      const carrier = ctx.createOscillator();
      const bender = ctx.createOscillator();
      const bend = swell(at, freq * bright, 0.003, ring * 0.6);
      carrier.frequency.value = freq;
      bender.frequency.value = freq;
      bender.connect(bend).connect(carrier.frequency);
      chain(carrier, [swell(at, gain, 0.008, ring)], to);
      for (const wave of [carrier, bender]) {
        wave.start(at);
        wave.stop(at + ring + 0.02);
      }
    },
    bass(at, key, gain, ring = 1.4, to = out) {
      kit.tone(at, { freq: pitch(key), gain, attack: 0.015, dur: ring, to });
      kit.tone(at, { freq: pitch(key) * 2, gain: gain * 0.3, attack: 0.01, dur: ring * 0.5, to });
    },
    /** Somewhere to play into: straight through, plus `wet` of a room that rings for `seconds`. */
    room(seconds, wet, { dry = 1, low } = {}) {
      const input = ctx.createGain();
      const start = low ? filter("lowpass", low) : ctx.createGain();
      input.connect(start);
      const direct = ctx.createGain();
      direct.gain.value = dry;
      start.connect(direct).connect(out);
      const size = Math.round(ctx.sampleRate * seconds);
      const echo = ctx.createBuffer(2, size, ctx.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = echo.getChannelData(channel);
        let soft = 0;
        for (let i = 0; i < size; i++) {
          soft += 0.35 * (Math.random() * 2 - 1 - soft);
          data[i] = soft * (1 - i / size) ** 3;
        }
      }
      const walls = ctx.createConvolver();
      const amount = ctx.createGain();
      walls.buffer = echo;
      amount.gain.value = wet;
      start.connect(walls).connect(amount).connect(out);
      return input;
    },
    /** A quieter way into `to`. */
    softly(gain, to = out) {
      const node = ctx.createGain();
      node.gain.value = gain;
      node.connect(to);
      return node;
    },
    end(at) {
      lasting.forEach((source) => source.stop(at));
    },
  };
  return kit;
}
