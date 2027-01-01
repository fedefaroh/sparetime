// What's under the tyres and round about in Night Drive, as sound: short stretches of tar, stones, grass, snow and sea, worked
// out from noise and played round and round, faster as you go faster. No React.
import { chances, evened } from "./night-drive-engine.js";

/** How fast you'd be going, in metres a second, for a stretch of ground to sound as it was made. */
export const MADE_AT = 12;
/** Metres from one stone to the next, as they're drawn. */
const STONES = Object.freeze({ cobbles: 0.34, flags: 0.92 });

/** Noise with the top taken off and the bottom too, both gently. */
function washed(data, rate, { low, high, chance, shape = () => 1 }) {
  const [a, b] = [low, high].map((pitch) => 1 - Math.exp((-2 * Math.PI * pitch) / rate));
  let [deep, soft] = [0, 0];
  for (let i = -4000; i < data.length; i += 1) {
    soft += (chance() * 2 - 1 - soft) * b;
    deep += (soft - deep) * a;
    if (i >= 0) data[i] += (soft - deep) * shape(i / data.length);
  }
}
/** Lays the end over the beginning, so there's no join. */
function joined(data, rate) {
  const over = Math.min(data.length >> 2, Math.round(rate * 0.25));
  for (let i = 0; i < over; i += 1) {
    const share = i / over;
    const from = data.length - over + i;
    data[from] = data[from] * Math.cos((share * Math.PI) / 2) + data[i] * Math.sin((share * Math.PI) / 2);
  }
  return data.slice(over);
}
/** Small knocks, `each` a second: `even` is how regular they are, and `pitch` what they're made of. */
function knocks(data, rate, { each, long, pitch, even, chance, loud = 1 }) {
  const count = Math.round((each * data.length) / rate);
  const soft = 1 - Math.exp((-2 * Math.PI * pitch) / rate);
  for (let n = 0; n < count; n += 1) {
    const at = Math.floor((((n + (chance() - 0.5) * (1 - even) * 8) / count + 1) % 1) * data.length);
    const own = (even > 0.8 ? 0.6 + chance() * 0.4 : chance() ** 2.4) * loud;
    const length = Math.round(long * rate * (0.6 + chance() * 0.8));
    const grain = soft * (0.5 + chance());
    let held = 0;
    for (let i = 0; i < length; i += 1) {
      held += (chance() * 2 - 1 - held) * Math.min(1, grain);
      data[(at + i) % data.length] += held * own * Math.min(1, i / 12) * (1 - i / length) ** 2.5;
    }
  }
}

const waves = (t, ...all) => all.reduce((sum, [pace, from]) => sum + Math.sin(2 * Math.PI * (pace * t + from)), 0) / all.length;
// Each fills `data`, and says how many seconds of it there are.
const MADE = Object.freeze({
  // Plain moving air, for wind, rain and water on the road.
  air: [3, (data, rate, chance) => washed(data, rate, { low: 20, high: 9000, chance })],
  // Low and close, with the hum of the tread in it.
  tar: [3, (data, rate, chance) => {
    washed(data, rate, { low: 190, high: 900, chance });
    washed(data, rate, { low: 900, high: 2600, chance, shape: (t) => 0.5 + waves(t, [7, 0.2], [13, 0.6]) * 0.12 });
  }],
  grass: [3, (data, rate, chance) => {
    washed(data, rate, { low: 420, high: 2800, chance, shape: (t) => 0.55 + waves(t, [11, 0.1], [19, 0.4], [29, 0.8]) * 0.5 });
    knocks(data, rate, { each: 9, long: 0.07, pitch: 260, even: 0.2, chance, loud: 2.6 });
  }],
  gravel: [3, (data, rate, chance) => {
    washed(data, rate, { low: 260, high: 1300, chance, shape: () => 0.4 });
    knocks(data, rate, { each: 260, long: 0.007, pitch: 4200, even: 0, chance, loud: 1.1 });
    knocks(data, rate, { each: 34, long: 0.02, pitch: 1500, even: 0, chance, loud: 1.7 });
  }],
  cobbles: [102 * STONES.cobbles / MADE_AT, (data, rate, chance) => {
    washed(data, rate, { low: 120, high: 700, chance, shape: () => 0.35 });
    knocks(data, rate, { each: MADE_AT / STONES.cobbles, long: 0.021, pitch: 900, even: 0.97, chance, loud: 2.4 });
  }],
  flags: [36 * STONES.flags / MADE_AT, (data, rate, chance) => {
    washed(data, rate, { low: 190, high: 1100, chance, shape: () => 0.3 });
    knocks(data, rate, { each: MADE_AT / STONES.flags, long: 0.03, pitch: 620, even: 0.98, chance, loud: 2 });
  }],
  // Snow packs down under you: soft, and it creaks.
  snow: [3, (data, rate, chance) => {
    washed(data, rate, { low: 240, high: 1000, chance, shape: () => 0.7 });
    knocks(data, rate, { each: 120, long: 0.012, pitch: 1700, even: 0.1, chance, loud: 0.9 });
  }],
  // Rubber letting go: two notes that can't hold still, with the road in them.
  squeal: [2.5, (data, rate, chance) => {
    const turns = [0, 0];
    const drifts = [0, 0];
    for (let i = 0; i < data.length; i += 1) {
      for (let n = 0; n < 2; n += 1) {
        drifts[n] += (chance() * 2 - 1 - drifts[n]) * 0.0016;
        turns[n] += ([840, 1085][n] * (1 + drifts[n] * 1.5)) / rate;
        const w = 2 * Math.PI * turns[n];
        data[i] += (Math.sin(w) + Math.sin(w * 2) * 0.42 + Math.sin(w * 3) * 0.2 + Math.sin(w * 4) * 0.08) * (0.5 + drifts[n] * 9) * (n ? 0.6 : 1);
      }
    }
    const rough = new Float32Array(data.length);
    washed(rough, rate, { low: 500, high: 2400, chance });
    for (let i = 0; i < data.length; i += 1) data[i] = Math.tanh(data[i] * 0.9) + rough[i] * 0.5;
  }],
  drops: [3, (data, rate, chance) => knocks(data, rate, { each: 52, long: 0.016, pitch: 3200, even: 0, chance })],
  // Waves come in, break, and run back down the stones. No two of the four are the same.
  sea: [19, (data, rate, chance) => {
    const comes = [[0.06, 1], [0.3, 0.72], [0.52, 0.94], [0.78, 0.66]];
    const wave = (t, rise, falls) => comes.reduce((sum, [at, loud]) => {
      const since = (((t - at + 0.1 + 1) % 1) - 0.1) * 19;
      return sum + loud * (since < 0 ? Math.exp(since * rise) : Math.exp(-since * falls));
    }, 0);
    washed(data, rate, { low: 60, high: 420, chance, shape: (t) => 0.5 + wave(t, 1.1, 0.75) * 1.9 });
    washed(data, rate, { low: 700, high: 3600, chance, shape: (t) => 0.05 + wave(t - 0.02, 2.6, 0.5) * 0.5 });
  }],
  // Wind in a great many leaves, a long way up.
  leaves: [13, (data, rate, chance) => {
    washed(data, rate, { low: 1100, high: 4200, chance, shape: (t) => Math.max(0.12, 0.5 + waves(t, [1, 0.1], [3, 0.55], [5, 0.3]) * 0.8) });
    washed(data, rate, { low: 90, high: 420, chance, shape: (t) => 0.5 + waves(t, [2, 0.4], [3, 0.1]) * 0.3 });
  }],
});
export const GROUNDS = Object.freeze(Object.keys(MADE));
/** One of them, as samples. The stones in a street are exactly as far apart as they're drawn, so those aren't joined: they already meet. */
export function groundLoop(name, rate) {
  const [seconds, fill] = MADE[name];
  const meets = name === "cobbles" || name === "flags" || name === "drops";
  const data = new Float32Array(Math.round((seconds + (meets ? 0 : 0.25)) * rate));
  fill(data, rate, chances(name.length * 977 + name.charCodeAt(0)));
  return evened(meets ? data : joined(data, rate), rate, 0.14);
}

/** Two rows of houses, heard as what comes back from them. */
export function streetEcho(rate) {
  const data = new Float32Array(Math.round(rate * 0.42));
  const chance = chances(41);
  for (const [at, loud] of [[0.021, 0.8], [0.034, -0.62], [0.049, 0.5], [0.071, -0.4], [0.096, 0.3]]) data[Math.round(at * rate)] += loud;
  let held = 0;
  for (let i = Math.round(0.018 * rate); i < data.length; i += 1) {
    held += (chance() * 2 - 1 - held) * 0.3;
    data[i] += held * 0.3 * Math.exp((-7.5 * i) / data.length);
  }
  return data;
}
