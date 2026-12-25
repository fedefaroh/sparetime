// What each station plays. A station sets out its steady sounds once, then returns its
// layers: { every: [least, most] seconds, play(at, count), first?, line? }. A layer with a
// `line` is one of the small moments, and the line is shown as it is heard. Nothing is a
// recording and nothing repeats exactly.
import { makeKit, pick, random } from "./radio-kit.js";
import { KINDS } from "./signal-sounds.js";

const chance = (odds) => Math.random() < odds;
const MOMENT = [50, 120];

const SOUNDS = {
  "rain-window"(kit) {
    kit.bed({ through: [["highpass", 900], ["lowpass", 7000]], gain: 0.16, sway: [0.25, 23] });
    kit.bed({ color: "brown", through: [["lowpass", 260]], gain: 0.16, sway: [0.3, 37] });
    const nextRoom = kit.room(2.6, 0.5, { dry: 0.55, low: 1500 });
    const chords = [[41, 53, 57, 60, 64], [38, 50, 57, 60, 65], [46, 53, 58, 62, 65], [48, 55, 60, 62, 67]];
    const tune = [69, 72, 74, 77, 79];
    return [
      { every: [0.03, 0.22], play: (at) => kit.burst(at, { freq: random(1800, 5200), q: 3, gain: random(0.02, 0.12), dur: random(0.012, 0.04), pan: random(-0.8, 0.8) }) },
      { every: [0.5, 2.4], play: (at) => kit.tone(at, { freq: random(700, 1100), slide: random(1300, 1900), gain: random(0.008, 0.025), dur: 0.05, pan: random(-0.6, 0.6) }) },
      {
        every: [6.6, 7.6],
        first: 2,
        play(at, count) {
          if (count % 5 === 4) return; // a bar's rest
          const [low, ...rest] = chords[count % 4];
          kit.piano(at, low, 0.13, { ring: 6, to: nextRoom });
          rest.forEach((key, i) => chance(0.8) && kit.piano(at + 0.5 + i * 0.55 + random(0, 0.12), key, random(0.06, 0.1), { ring: 5, to: nextRoom }));
          if (chance(0.7)) kit.piano(at + random(3, 3.4), pick(tune), 0.09, { ring: 5, to: nextRoom });
          if (chance(0.45)) kit.piano(at + random(4.4, 5), pick(tune), 0.07, { ring: 5, to: nextRoom });
        },
      },
      {
        every: MOMENT,
        line: "Thunder, a long way off.",
        play: (at) => [0, 0.9, 2.1].forEach((after, i) => kit.burst(at + after, { color: "brown", type: "lowpass", freq: 140 - i * 20, gain: 0.5 - i * 0.12, attack: 0.5, dur: 3.4 })),
      },
    ];
  },

  "late-sun"(kit) {
    kit.bed({ through: [["bandpass", 3000, 0.4]], gain: 0.012 });
    const room = kit.room(1.4, 0.3);
    const beat = 60 / 78;
    // Two bars each: the chord above, and the bass note under it.
    const chords = [[38, [60, 64, 65, 69]], [43, [59, 64, 65, 69]], [36, [59, 62, 64, 67]], [45, [60, 64, 67, 71]]];
    const tune = [72, 74, 76, 79, 81];
    return [
      { every: [0.2, 1.6], play: (at) => kit.burst(at, { type: "highpass", freq: 3000, gain: random(0.01, 0.035), dur: 0.008, pan: random(-0.4, 0.4) }) },
      {
        every: [beat * 4, beat * 4],
        first: 0.6,
        play(at, count) {
          const [low, chord] = chords[Math.floor(count / 2) % 4];
          const human = () => random(0, 0.014);
          const strum = (when, gain, ring) => chord.forEach((key, i) => kit.keys(when + i * 0.012 + human(), key, gain, { ring, to: room }));
          strum(at, 0.055, 2.6);
          if (chance(0.75)) strum(at + beat * 2.66, 0.035, 1.3);
          kit.bass(at + human(), low, 0.2, beat * 2.2);
          kit.bass(at + beat * 2.66 + human(), chance(0.6) ? low + 7 : low + 12, 0.13, beat);
          [0, 2].forEach((n) => kit.tone(at + beat * n, { freq: 95, slide: 42, gain: 0.17, dur: 0.2 }));
          [1, 3].forEach((n) => kit.burst(at + beat * n + human(), { type: "highpass", freq: 1800, gain: 0.05, attack: 0.008, dur: 0.16, pan: 0.15 }));
          for (let n = 0; n < 4; n++) kit.burst(at + beat * (n + 0.66) + human(), { type: "highpass", freq: 6500, gain: random(0.012, 0.028), dur: 0.05, pan: -0.25 });
          if (count % 4 === 3 || chance(0.2)) [1.66, 2.33, 3].forEach((n) => chance(0.7) && kit.keys(at + beat * n + human(), pick(tune), 0.05, { ring: 1.6, to: room, bright: 1.8 }));
        },
      },
      {
        every: MOMENT,
        line: "A bicycle bell, down the road.",
        play: (at) => [0, 0.16, 0.7, 0.86].forEach((after) => [2090, 3320].forEach((freq, i) => kit.tone(at + after, { freq, gain: 0.022 / (i + 1), attack: 0.002, dur: 0.6, pan: 0.6, to: room }))),
      },
    ];
  },

  "after-hours"(kit) {
    kit.bed({ color: "brown", through: [["lowpass", 300]], gain: 0.07, sway: [0.2, 29] });
    kit.bed({ through: [["bandpass", 2200, 0.5]], gain: 0.008 });
    const room = kit.room(3.4, 0.6, { low: 2400 });
    const beat = 60 / 54;
    const chords = [[36, [58, 62, 63, 67]], [32, [55, 60, 63, 67]], [41, [56, 60, 63, 67]], [43, [53, 59, 63, 68]]];
    const tune = [67, 70, 72, 74, 75, 79];
    return [
      {
        every: [beat * 4, beat * 4],
        first: 0.8,
        play(at, count) {
          const [low, chord] = chords[count % 4];
          kit.bass(at, low, 0.24, beat * 3);
          if (chance(0.5)) kit.bass(at + beat * 2.66, low + 7, 0.13, beat * 1.2);
          chord.forEach((key, i) => kit.keys(at + random(0.04, 0.08) + i * 0.05, key, 0.038, { ring: 4, to: room, bright: 0.7 }));
          // Brushes, stirred rather than struck.
          [0, 2].forEach((n) => kit.burst(at + beat * n, { type: "bandpass", freq: 3200, q: 0.5, gain: 0.03, attack: beat * 0.7, dur: beat * 1.7, pan: n ? 0.2 : -0.2 }));
          if (count % 4 === 3) return;
          if (chance(0.75)) kit.piano(at + beat * random(1.2, 1.5), pick(tune), 0.075, { ring: 5, to: room });
          if (chance(0.45)) kit.piano(at + beat * random(2.5, 2.8), pick(tune), 0.055, { ring: 5, to: room });
        },
      },
      { every: MOMENT, line: "A car goes by outside.", play: (at) => kit.burst(at, { color: "pink", type: "lowpass", freq: 220, sweep: [[3, 700], [7, 180]], gain: 0.16, attack: 3, dur: 7 }) },
      { every: [80, 170], line: "Ice settles in a glass.", play: (at) => [0, 0.09, 0.31].forEach((after) => kit.tone(at + after, { freq: random(2600, 3900), gain: 0.03, dur: 0.25, pan: 0.4, to: room })) },
    ];
  },

  "night-train"(kit) {
    kit.bed({ color: "brown", through: [["lowpass", 260]], gain: 0.26, sway: [0.18, 11] });
    kit.bed({ through: [["bandpass", 620, 0.5]], gain: 0.13, sway: [0.35, 17] }); // the carriage, heard on small speakers too
    kit.hum(55, 0.02);
    const far = kit.room(3.6, 1, { dry: 0.25, low: 1100 });
    const wheel = (at, gain) => {
      kit.burst(at, { color: "brown", type: "lowpass", freq: 420, gain: gain * 2.4, attack: 0.006, dur: 0.15 });
      kit.burst(at, { type: "bandpass", freq: 900, q: 1, gain: gain * 0.8, attack: 0.004, dur: 0.07, pan: 0.15 });
    };
    const horn = (at, dur) => [311, 370, 415, 494].forEach((freq) => kit.tone(at, { freq, type: "sawtooth", gain: 0.03, attack: 0.18, dur, to: far }));
    return [
      { every: [1.5, 1.54], first: 0.3, play: (at) => [0, 0.17, 0.62, 0.79].forEach((after, i) => wheel(at + after, i % 2 ? 0.17 : 0.24)) },
      { every: [9, 24], play: (at) => kit.tone(at, { freq: random(180, 240), slide: random(150, 170), type: "triangle", gain: 0.014, attack: 0.3, dur: 1.1, pan: random(-0.6, 0.6) }) },
      { every: MOMENT, line: "The horn, far ahead.", play: (at) => { horn(at, 2.2); horn(at + 2.5, 3.6); } },
      {
        every: [70, 150],
        line: "A crossing goes by.",
        play(at) {
          for (let i = 0; i < 16; i++) {
            const near = 1 - Math.abs(i - 7.5) / 8;
            [1, 2.4].forEach((part) => kit.tone(at + i * 0.38, { freq: (i < 8 ? 740 : 690) * part, gain: (0.05 * near) / part, dur: 0.5, pan: (i - 7.5) / 9 }));
          }
        },
      },
    ];
  },

  "low-tide"(kit) {
    kit.bed({ color: "brown", through: [["lowpass", 420]], gain: 0.15, sway: [0.35, 19] });
    kit.bed({ through: [["highpass", 1400], ["lowpass", 6000]], gain: 0.018, sway: [0.5, 13] });
    const far = kit.room(3, 0.7, { dry: 0.5 });
    return [
      {
        every: [6.5, 10],
        first: 0.4,
        play(at) {
          const pan = random(-0.35, 0.35);
          const size = random(0.7, 1.1);
          kit.burst(at, { color: "pink", type: "lowpass", freq: 260, sweep: [[3, 1900 * size], [8, 320]], gain: 0.55 * size, attack: 3, dur: 9.5, pan });
          kit.burst(at + 3, { type: "highpass", freq: 2600, gain: 0.07 * size, attack: 0.9, dur: 6, pan: pan * 1.6 }); // running back down the sand
        },
      },
      {
        every: MOMENT,
        line: "The harbor bell.",
        play: (at) => [0, 2.3, 3.9].forEach((after, i) => [1, 2.02, 2.95].forEach((part, n) => kit.tone(at + after + random(0, 0.2), { freq: 415 * part, gain: (0.06 - i * 0.012) / (n + 1), dur: 4 / (n + 1), pan: 0.45, to: far }))),
      },
      { every: [70, 160], line: "A boat knocks against the dock.", play: (at) => [0, 0.7, 2.2].forEach((after) => kit.burst(at + after, { color: "brown", type: "lowpass", freq: 330, gain: 0.5, attack: 0.008, dur: 0.22, pan: -0.5, to: far })) },
    ];
  },

  "corner-table"(kit) {
    kit.bed({ through: [["bandpass", 420, 0.5]], gain: 0.07, sway: [0.25, 21] });
    kit.bed({ color: "brown", through: [["lowpass", 200]], gain: 0.08 });
    const room = kit.room(1.1, 0.55, { dry: 0.6 });
    // People talking at other tables: the tune of it, never the words.
    const talk = ({ low, high, pan, gain }) => {
      const mouth = kit.softly(1, room);
      return {
        every: [2.4, 7],
        first: random(0, 2.5),
        play(at) {
          const end = random(1, 3.4);
          const base = random(low, high);
          for (let t = 0; t < end; ) {
            const size = random(0.09, 0.22);
            const freq = base * (1.1 - (0.22 * t) / end) * random(0.94, 1.08);
            if (chance(0.88)) {
              kit.tone(at + t, { freq, slide: freq * random(0.93, 1.05), type: "sawtooth", low: random(380, 900), gain: gain * random(0.5, 1), attack: size * 0.35, dur: size * 1.25, pan, to: mouth });
              if (chance(0.3)) kit.burst(at + t, { freq: random(1800, 3200), gain: gain * 0.25, attack: 0.02, dur: 0.07, pan, to: mouth });
            }
            t += size + (chance(0.12) ? 0.25 : 0.015);
          }
        },
      };
    };
    const cup = (at, gain, pan) => [2350, 3720, 5480].forEach((freq, i) => kit.tone(at, { freq: freq * random(0.97, 1.03), gain: gain / (i + 1), attack: 0.001, dur: 0.28 / (i + 1), pan, to: room }));
    return [
      ...[
        { low: 100, high: 125, pan: -0.7, gain: 0.06 },
        { low: 175, high: 215, pan: -0.45, gain: 0.05 },
        { low: 110, high: 140, pan: 0.35, gain: 0.045 },
        { low: 190, high: 235, pan: 0.65, gain: 0.05 },
        { low: 90, high: 112, pan: 0.1, gain: 0.035 },
        { low: 160, high: 200, pan: 0.85, gain: 0.035 },
      ].map(talk),
      { every: [2, 9], play(at) { const pan = random(-0.8, 0.8); cup(at, random(0.012, 0.035), pan); if (chance(0.5)) cup(at + random(0.08, 0.2), 0.016, pan); } },
      { every: MOMENT, line: "The door opens, and someone comes in.", play(at) { cup(at, 0.03, -0.8); cup(at + 0.22, 0.022, -0.8); kit.burst(at, { color: "pink", type: "lowpass", freq: 900, gain: 0.12, attack: 0.8, dur: 2.6, pan: -0.7 }); kit.burst(at + 2.4, { color: "brown", type: "lowpass", freq: 260, gain: 0.5, dur: 0.2, pan: -0.7, to: room }); } },
      { every: [70, 150], line: "Milk is being steamed.", play: (at) => kit.burst(at, { type: "bandpass", freq: 2600, sweep: [[3.4, 4300]], q: 1.4, gain: 0.07, attack: 0.3, dur: 4, pan: 0.5, to: room }) },
      { every: [60, 140], line: "Someone stirs a cup.", play(at) { for (let i = 0; i < 9; i++) cup(at + i * 0.24 + random(0, 0.03), 0.014, 0.25); } },
    ];
  },

  hearth(kit) {
    kit.bed({ color: "brown", through: [["lowpass", 340]], gain: 0.24, sway: [0.35, 7] });
    kit.bed({ through: [["bandpass", 900, 0.5]], gain: 0.022, sway: [0.5, 5] });
    kit.bed({ through: [["bandpass", 430, 3], ["lowpass", 900]], gain: 0.075, sway: [0.75, 14], drift: [150, 19] }); // the wind outside
    const crackle = (at, gain) => kit.burst(at, { type: "bandpass", freq: random(1100, 4800), q: 1.6, gain, attack: 0.0008, dur: random(0.008, 0.035), pan: random(-0.35, 0.35) });
    return [
      { every: [0.04, 0.4], play: (at) => crackle(at, random(0.03, 0.16)) },
      { every: [1.2, 5], play(at) { for (let i = 0, t = 0; i < random(3, 9); i++, t += random(0.02, 0.09)) crackle(at + t, random(0.12, 0.42)); } },
      { every: MOMENT, line: "A log settles.", play(at) { kit.burst(at, { color: "brown", type: "lowpass", freq: 240, gain: 0.75, attack: 0.01, dur: 0.3 }); kit.burst(at + 0.25, { color: "brown", type: "lowpass", freq: 320, gain: 0.45, attack: 0.01, dur: 0.22 }); for (let i = 0; i < 22; i++) crackle(at + 0.1 + random(0, 1.5), random(0.1, 0.3)); } },
      { every: [70, 150], line: "The wind leans on the window.", play: (at) => kit.burst(at, { color: "pink", type: "bandpass", freq: 340, q: 4, sweep: [[3, 620], [7, 300]], gain: 0.4, attack: 3, dur: 7.5 }) },
    ];
  },

  "long-grass"(kit) {
    kit.bed({ through: [["bandpass", 700, 0.4]], gain: 0.05, sway: [0.6, 16], drift: [250, 27] });
    kit.bed({ through: [["highpass", 3500], ["lowpass", 8000]], gain: 0.01, sway: [0.6, 11] });
    const far = kit.room(3.2, 0.9, { dry: 0.35, low: 1600 });
    const cricket = (freq, pulses, every, gain, pan) => {
      let rest = 0;
      return {
        every: [every, every * 1.06],
        first: random(0, 1.5),
        play(at) {
          if (rest > 0) return void (rest -= 1);
          if (chance(0.04)) rest = Math.round(random(3, 9)); // it stops to listen
          for (let i = 0; i < pulses; i++) kit.tone(at + i * 0.042, { freq: freq * random(0.997, 1.003), gain, attack: 0.012, dur: 0.045, pan });
        },
      };
    };
    return [
      cricket(4350, 3, 0.62, 0.06, -0.55),
      cricket(4020, 4, 0.94, 0.045, 0.5),
      cricket(4680, 3, 0.71, 0.026, 0.85),
      cricket(3780, 2, 1.27, 0.022, -0.9),
      { every: MOMENT, line: "An owl, over by the trees.", play: (at) => [[0, 0.35], [0.75, 0.22], [1.1, 0.22], [1.5, 0.9]].forEach(([after, dur]) => kit.tone(at + after, { freq: 392, slide: 365, gain: 0.11, attack: dur * 0.3, dur: dur + 0.15, pan: 0.4, to: far })) },
      { every: [70, 150], line: "A frog, down by the water.", play: (at) => [0, 0.55, 1.4].forEach((after) => { for (let i = 0; i < 7; i++) kit.tone(at + after + i * 0.035, { freq: 170, type: "triangle", gain: 0.1, attack: 0.006, dur: 0.035, pan: -0.45, to: far }); }) },
    ];
  },

  "even-air"(kit) {
    kit.bed({ color: "brown", through: [["lowpass", 900]], gain: 0.3 });
    kit.bed({ through: [["lowpass", 2600]], gain: 0.09 });
    return [];
  },

  "alder-street"(kit) {
    kit.hum(60, 0.012);
    kit.hum(180, 0.006);
    kit.bed({ through: [["highpass", 2400]], gain: 0.014 });
    kit.bed({ color: "brown", through: [["lowpass", 240]], gain: 0.07, sway: [0.3, 31] });
    const corridor = kit.room(2.4, 0.8, { dry: 0.5, low: 1500 });
    const wall = kit.softly(0.3, corridor);
    const chime = (at) => [523.25, 659.25, 392].forEach((freq, i) => [1, 2.76].forEach((part, n) => kit.tone(at + i * 0.9, { freq: freq * part, gain: 0.07 / (1 + n * 5), dur: 2.6 / (n + 1), to: corridor })));
    const NOTICES = [
      "“This is Alder Street. It is later than you think, and there is no hurry.”",
      "“Found at the depot: one umbrella, black, still wet.”",
      "“The lower bridge is open. Drive it slowly.”",
      "“To whoever left the pears: thank you, again.”",
      "“Frost on the high farms. Bring in whatever you would miss.”",
      "“The reading room is closed. The lamp is left on.”",
      "“No news tonight. We looked.”",
      "“That was the time. We will have another one later.”",
    ];
    let notice = Math.floor(Math.random() * NOTICES.length);
    return [
      { every: [1, 1], play: (at, count) => kit.burst(at, { freq: count % 2 ? 2100 : 2600, q: 4, gain: 0.025, dur: 0.02, pan: 0.3 }) },
      {
        every: [32, 65],
        first: 5,
        line: () => NOTICES[notice++ % NOTICES.length],
        play(at, count) {
          if (count % 3 === 0) chime(at);
          KINDS.voice(kit.ctx, wall, at + (count % 3 === 0 ? 3.4 : 0), { who: "Announcer", dur: 4.6 });
        },
      },
      { every: [80, 170], line: "Footsteps in the corridor.", play(at) { for (let i = 0; i < 8; i++) kit.burst(at + i * 0.58, { color: "brown", type: "lowpass", freq: 420, gain: 0.35 * (1 - i / 10), attack: 0.004, dur: 0.12, pan: -0.6 + i * 0.12, to: corridor }); } },
      { every: [70, 160], line: "A piano, behind the wall of Studio B.", play: (at) => [[0, 69], [0.9, 72], [1.7, 71], [3, 67], [4.2, 64], [5.6, 69]].forEach(([after, key]) => kit.piano(at + after + random(0, 0.12), key, 0.07, { ring: 4, to: corridor })) },
      { every: [100, 200], line: "A door, somewhere below.", play: (at) => KINDS.door(kit.ctx, corridor, at, { gain: 0.1 }) },
    ];
  },
};

// Brings every station to about the same loudness on a small speaker. Set by rendering a
// minute of each and measuring what is left above 250 Hz; measure again after changing one.
export const LEVELS = {
  "rain-window": 0.9, "late-sun": 1, "after-hours": 1.1, "night-train": 1.25, "low-tide": 1,
  "corner-table": 3.6, hearth: 1.25, "long-grass": 2.7, "even-air": 0.85, "alder-street": 2.7,
};

/**
 * One station playing into `out`. pump(until) sets up everything before that time and
 * returns the moments among it as [{ at, line }]; end(at) stops what is still sounding.
 */
export function startStation(ctx, out, id, from) {
  const level = ctx.createGain();
  const floor = ctx.createBiquadFilter(); // the rumble no speaker plays would only take up room
  floor.type = "highpass";
  floor.frequency.value = 35;
  level.gain.value = LEVELS[id] ?? 1;
  level.connect(floor).connect(out);
  const kit = makeKit(ctx, level);
  const layers = SOUNDS[id](kit).map((layer) => ({
    ...layer,
    count: 0,
    // A moment never comes at once: a station settles first.
    next: from + (layer.first ?? (layer.line ? random(18, layer.every[1]) : random(0, Math.min(3, layer.every[1])))),
  }));
  return {
    pump(until, now = 0) {
      const moments = [];
      for (const layer of layers) {
        while (layer.next < until) {
          if (layer.next < now) layer.next = now + 0.05; // woke late: carry on from here
          layer.play(layer.next, layer.count);
          if (layer.line) moments.push({ at: layer.next, line: typeof layer.line === "function" ? layer.line() : layer.line });
          layer.count += 1;
          layer.next += random(...layer.every);
        }
      }
      return moments;
    },
    end: (at) => kit.end(at),
  };
}
