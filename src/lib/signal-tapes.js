// The recordings in The Missing Noon, made in the browser from noise and simple waves.
// A tape is { length, loop, words, layers }. Each layer is { bed(kit), cycle(kit, at) }: `bed`
// is steady sound, `cycle` is what happens once in each `length`. Layers have their own volume,
// so the dial and the filters can move them while the tape runs.
import { makeKit } from "./radio-kit.js";
import { KINDS } from "./signal-sounds.js";

const talk = (kit, at, who, gain, sentences) => {
  const quiet = kit.softly(gain);
  sentences.forEach(([after, dur]) => KINDS.voice(kit.ctx, quiet, at + after, { who, dur }));
};

// The same six notes every time. The fifth key only clicks.
const TUNE = [[0, 64], [1.1, 67], [2.2, 69], [3.7, 67], [5.2, 62], [6.6, 60]];
const phrase = (kit, at, gain, { mended = false, slow = 1 } = {}) => TUNE.forEach(([after, key]) => {
  const when = at + after * slow;
  if (key !== 62 || mended) kit.piano(when, key, gain, { ring: 3.4 });
});
const deadKey = (kit, at) => kit.burst(at + 5.2, { type: "bandpass", freq: 2600, q: 1.2, gain: 0.5, dur: 0.05 });
const ticks = (kit, at, length, gain = 1.6) => {
  for (let t = 0; t < length; t += 1) kit.burst(at + t + 0.4, { freq: t % 2 ? 1500 : 1900, q: 2, gain, dur: 0.09 });
};
const knocks = (kit, at, gain = 0.2) => [0, 0.42, 0.84].forEach((after) => {
  kit.tone(at + after, { freq: 310, gain, attack: 0.002, dur: 0.22 });
  kit.tone(at + after, { freq: 742, gain: gain * 0.4, attack: 0.002, dur: 0.14 });
});
const strike = (kit, at, gain) => [[392, 1, 2.6], [787, 0.5, 1.7], [1180, 0.25, 0.9]].forEach(([freq, part, dur]) => kit.tone(at, { freq, gain: gain * part, attack: 0.004, dur }));
const cord = (kit, at, going) => {
  kit.burst(at, { freq: going ? 2100 : 1400, q: 1, gain: 0.9, dur: 0.06 });
  kit.tone(at, { freq: going ? 240 : 170, gain: 0.25, attack: 0.002, dur: 0.09 });
};
const roomAir = (gain = 0.05) => ({ bed: (kit) => kit.bed({ color: "brown", through: [["lowpass", 500]], gain }) });

const clock = { cycle: (kit, at, length) => ticks(kit, at, length) };
const pipe = { cycle: (kit, at) => knocks(kit, at + 8.6) };

export const TAPES = {
  tune: {
    length: 12,
    loop: true,
    layers: {
      static: { bed: (kit) => kit.bed({ color: "white", through: [["bandpass", 2400, 0.4]], gain: 0.3, sway: [0.25, 1.7] }) },
      today: { cycle: (kit, at) => talk(kit, at, "Announcer", 1.5, [[0.2, 3.4], [4.1, 2.6], [7.2, 4.2]]) },
      pips: { cycle: (kit, at) => { for (let t = 0; t < 12; t += 3) [0, 0.5, 1].forEach((after) => kit.tone(at + t + after, { freq: 880, gain: 0.14, dur: 0.18 })); } },
      quiet: roomAir(0.04),
    },
  },
  clean: {
    length: 12,
    loop: true,
    words: "Hum, hiss and people talking on another line. As those go: a slow piano with one key that only clicks, a clock, and a pipe that knocks.",
    layers: {
      hum: { bed: (kit) => { kit.hum(100, 0.16); kit.hum(200, 0.09); kit.hum(300, 0.05); } },
      hiss: { bed: (kit) => kit.bed({ color: "white", through: [["highpass", 1600]], gain: 0.28 }) },
      voices: {
        cycle(kit, at) {
          talk(kit, at, "Cue operator", 0.9, [[0.4, 2.6], [6.3, 2.8]]);
          talk(kit, at, "Engineer", 1.6, [[3.4, 2.4], [9.4, 2.2]]);
        },
      },
      piano: { cycle: (kit, at) => phrase(kit, at + 0.5, 0.13) },
      high: { cycle: (kit, at) => { deadKey(kit, at + 0.5); ticks(kit, at, 12, 1.1); } },
      low: { cycle: (kit, at) => knocks(kit, at + 8.6, 0.12) },
    },
  },
  room: {
    length: 24,
    words: "The piano plays, with its one dead key, then stops. In the gap: a large clock ticking slowly, and three knocks on a pipe. The piano starts again.",
    layers: {
      air: roomAir(),
      clock,
      piano: { cycle: (kit, at) => { phrase(kit, at + 0.5, 0.13); deadKey(kit, at + 0.5); phrase(kit, at + 15, 0.13); deadKey(kit, at + 15); } },
      pipe: { cycle: (kit, at) => { knocks(kit, at + 10.2); knocks(kit, at + 13.4); } },
    },
  },
  "studio-a": {
    length: 9,
    layers: {
      air: roomAir(),
      lamp: { bed: (kit) => { kit.hum(120, 0.02); kit.hum(360, 0.03); } },
      tram: {
        cycle(kit, at) {
          kit.burst(at + 1, { color: "brown", type: "lowpass", freq: 300, sweep: [[3, 900], [6, 260]], gain: 1.1, attack: 2.8, dur: 6.5 });
          kit.burst(at + 2.6, { type: "bandpass", freq: 1700, q: 12, sweep: [[1.6, 2300]], gain: 0.5, attack: 0.7, dur: 2.2 });
          [0, 0.35].forEach((after) => KINDS.bell(kit.ctx, kit.softly(0.5), at + 5.6 + after, { gain: 0.08, dur: 0.05 }));
        },
      },
    },
  },
  "studio-b": { length: 9, layers: { air: roomAir(), clock, pipe: { cycle: (kit, at) => knocks(kit, at + 3.6) } } },
  canteen: {
    length: 9,
    layers: {
      air: roomAir(),
      cups: { cycle: (kit, at) => [0.6, 1.1, 2.9, 4.2, 4.5, 6.4].forEach((after, i) => kit.tone(at + after, { freq: 2100 + ((i * 370) % 900), gain: 0.07, attack: 0.001, dur: 0.3 })) },
      kettle: {
        cycle(kit, at) {
          kit.burst(at + 1, { color: "pink", type: "lowpass", freq: 700, gain: 0.35, attack: 5, dur: 8 });
          kit.burst(at + 4, { type: "bandpass", freq: 1900, q: 18, sweep: [[3, 2700]], gain: 0.8, attack: 3, dur: 5 });
        },
      },
    },
  },
  rehearsal: {
    length: 9,
    layers: {
      air: roomAir(0.09),
      boiler: {
        cycle(kit, at) {
          for (let t = 0.2; t < 8.6; t += 0.42) {
            kit.tone(at + t, { freq: 105, slide: 70, gain: 0.3, dur: 0.2 });
            kit.burst(at + t, { color: "brown", type: "lowpass", freq: 420, gain: 0.7, dur: 0.12 });
          }
        },
      },
    },
  },
  cut: {
    length: 39,
    words: "A man reads farm prices and is cut off. Two clicks, close together. Quiet. A few seconds later a clock strikes twelve times. Then, far off, a piano.",
    layers: {
      air: roomAir(),
      announcer: { cycle: (kit, at) => talk(kit, at, "Announcer", 1.5, [[0.2, 2.9], [3.5, 2.5]]) },
      cord: { cycle: (kit, at) => { cord(kit, at + 6.2, true); cord(kit, at + 6.85, false); } },
      hour: { cycle: (kit, at) => { for (let i = 0; i < 12; i++) strike(kit, at + 11 + i * 1.6, 0.16); } },
      piano: { cycle: (kit, at) => { phrase(kit, at + 30.5, 0.07); } },
    },
  },
  whole: {
    length: 32,
    words: "Two clicks. The piano, clear now, plays the same few notes twice, with the clock and the pipe behind it. Two clicks. A man's voice carries on in the middle of a sentence.",
    layers: {
      air: roomAir(),
      cord: { cycle: (kit, at) => { cord(kit, at + 0.4, true); cord(kit, at + 1, false); cord(kit, at + 25, true); cord(kit, at + 25.6, false); } },
      clock: { cycle: (kit, at) => ticks(kit, at + 1.4, 23, 1.1) },
      piano: { cycle: (kit, at) => { phrase(kit, at + 2.4, 0.16); deadKey(kit, at + 2.4); phrase(kit, at + 13.5, 0.16); deadKey(kit, at + 13.5); } },
      pipe: { cycle: (kit, at) => knocks(kit, at + 11, 0.14) },
      announcer: { cycle: (kit, at) => talk(kit, at, "Announcer", 1.5, [[26, 2.4], [28.9, 2.6]]) },
    },
  },
  tonight: {
    length: 17,
    words: "An open line. The same notes, slower. Every key sounds. None of them click.",
    layers: { air: roomAir(), piano: { cycle: (kit, at) => phrase(kit, at + 1.6, 0.14, { mended: true, slow: 1.45 }) } },
  },
};

/** Sets a tape going at `from`, playing into `out`. `mix` is each layer's volume, 1 if not given. */
export function startTape(ctx, out, id, from, mix = {}) {
  const { length, loop = false, layers } = TAPES[id];
  const made = Object.entries(layers).map(([name, layer]) => {
    const bus = ctx.createGain();
    bus.gain.value = mix[name] ?? 1;
    bus.connect(out);
    const kit = makeKit(ctx, bus);
    layer.bed?.(kit);
    return { name, layer, bus, kit };
  });
  let next = from;
  return {
    ends: loop ? Infinity : from + length,
    /** Makes everything that begins before `until`. `now` lets a page that slept skip what it missed. */
    pump(until, now) {
      while (next < until && (loop || next === from)) {
        if (next >= now - 0.5) made.forEach(({ layer, kit }) => layer.cycle?.(kit, next, length));
        next += length;
      }
    },
    setMix: (levels, at) => made.forEach(({ name, bus }) => levels[name] !== undefined && bus.gain.setTargetAtTime(levels[name], at, 0.06)),
    end: (at) => made.forEach(({ kit }) => kit.end(at)),
  };
}
