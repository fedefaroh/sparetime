// What a shot sounds like and what comes back of it, worked out from noise and played from then on. No React.
const { PI, cos, exp, max, min, sin, tanh } = Math;
const chances = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Each gun: how long it goes on, the snap at the front, the blast behind it (how loud, how long, from how high and to how low), the thump under it, and how hard it's driven.
export const SHOTS = Object.freeze({
  rifle: { long: 0.42, snap: 1, blast: [0.9, 0.05, 5200, 700], thump: [0.85, 148, 46, 0.075], drive: 2.6, level: 0.8 },
  smg: { long: 0.26, snap: 0.75, blast: [0.85, 0.026, 6000, 1100], thump: [0.55, 190, 70, 0.04], drive: 2.2, level: 0.56 },
  pistol: { long: 0.3, snap: 0.85, blast: [0.8, 0.032, 5600, 900], thump: [0.6, 178, 60, 0.05], drive: 2.3, level: 0.62 },
  revolver: { long: 0.42, snap: 0.95, blast: [1, 0.055, 4400, 560], thump: [0.9, 138, 44, 0.085], drive: 2.8, level: 0.78 },
  long: { long: 0.62, snap: 1.25, blast: [1, 0.085, 4700, 380], thump: [1, 112, 34, 0.13], drive: 3.2, level: 0.98 },
  shotgun: { long: 0.55, snap: 0.5, blast: [1.15, 0.09, 3000, 300], thump: [1.15, 104, 34, 0.13], drive: 3.1, level: 1 },
  stub: { long: 0.58, snap: 0.55, blast: [1.2, 0.1, 2700, 260], thump: [1.25, 96, 32, 0.14], drive: 3.4, level: 1.04 },
});
export const TAKES = 4; // nobody fires the same shot twice

/** One shot, as samples between -1 and 1. With `quiet` there's something on the end of the barrel: no snap, and mostly the gun itself working. */
export function shotOf(gun, take, rate, quiet = false) {
  const { long, snap, blast, thump, drive } = SHOTS[gun], chance = chances(gun.length * 977 + gun.charCodeAt(0) * 31 + take * 7 + (quiet ? 5 : 0));
  const own = 0.94 + chance() * 0.12, n = Math.round(rate * long * (quiet ? 0.6 : 1)), out = new Float32Array(n); let soft = 0, deep = 0, air = 0, turn = 0, top = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / rate, hiss = chance() * 2 - 1, open = blast[3] + (blast[2] - blast[3]) * exp(-t / (blast[1] * 0.9));
    soft += (hiss - soft) * (1 - exp((-2 * PI * open * own * (quiet ? 0.34 : 1)) / rate)); deep += (soft - deep) * (1 - exp((-2 * PI * 110) / rate)); // the blast, closing down as it goes
    air += (hiss - air) * (1 - exp((-2 * PI * 3200) / rate));
    turn += (2 * PI * (thump[2] + (thump[1] - thump[2]) * exp(-t / (thump[3] * 0.5))) * own) / rate;
    const front = quiet ? 0 : snap * ((t < 0.00045 ? sin((t / 0.00045) * 2 * PI) : 0) + (hiss - air) * exp(-t / 0.0032) * 0.9);
    const body = (soft - deep) * blast[0] * (exp(-t / blast[1]) + 0.13 * exp(-t / (blast[1] * 4.5))) * 1.7, low = sin(turn) * thump[0] * exp(-t / thump[3]) * min(1, t / 0.0016);
    out[i] = tanh((front + body * (quiet ? 0.5 : 1) + low * (quiet ? 0.36 : 1)) * (quiet ? 1.2 : drive)) * min(1, (n - i) / (rate * 0.03)); top = max(top, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i += 1) out[i] /= top;
  return out;
}

/**
 * What comes back, in each sort of place: how long until it's gone, how long before it starts, how bright it is, the walls near enough to be heard one at a
 * time as [when, how much], and how much of it there is. Across open ground it's only the hills, and a good while after.
 */
export const ECHOES = Object.freeze({
  street: { long: 1.1, before: 0.02, bright: 3400, walls: [[0.047, 0.8], [0.071, 0.6], [0.118, 0.5], [0.19, 0.3], [0.34, 0.24]], much: 0.5 },
  field: { long: 2.6, before: 0.12, bright: 1000, walls: [[0.42, 0.5], [0.66, 0.4], [1.02, 0.26], [1.5, 0.16]], much: 0.36, thin: 0.3 },
  hill: { long: 3, before: 0.16, bright: 820, walls: [[0.7, 0.5], [0.96, 0.36], [1.55, 0.25], [2.1, 0.13]], much: 0.34, thin: 0.25 },
  wood: { long: 1.5, before: 0.03, bright: 1500, walls: [[0.05, 0.2], [0.083, 0.22], [0.13, 0.2], [0.21, 0.16]], much: 0.38, slow: 0.08 },
  orchard: { long: 1.3, before: 0.05, bright: 1250, walls: [[0.16, 0.28], [0.31, 0.2], [0.7, 0.14]], much: 0.3, slow: 0.06 },
  room: { long: 0.42, before: 0.004, bright: 4200, walls: [[0.009, 0.8], [0.015, 0.7], [0.024, 0.5], [0.033, 0.35]], much: 0.5 },
  hut: { long: 0.24, before: 0.003, bright: 2800, walls: [[0.007, 0.9], [0.012, 0.7], [0.019, 0.4]], much: 0.46 },
  hush: { long: 0.34, before: 0.004, bright: 1700, walls: [[0.008, 0.6], [0.016, 0.45], [0.03, 0.3]], much: 0.4 },
  hall: { long: 1.5, before: 0.012, bright: 2600, walls: [[0.026, 0.6], [0.041, 0.5], [0.06, 0.4], [0.09, 0.3]], much: 0.5 },
  hangar: { long: 3, before: 0.016, bright: 3600, walls: [[0.036, 0.7], [0.072, 0.6], [0.108, 0.5], [0.144, 0.42], [0.18, 0.34], [0.216, 0.27]], much: 0.6, rings: [187, 263, 412] },
});

/** That as samples, one list for each ear, with the same strength whatever the place, so `much` alone says how loud it is. */
export function echoOf(kind, rate) {
  const { long, before, bright, walls, thin = 1, slow = 0, rings = [] } = ECHOES[kind], n = Math.round(rate * long);
  const ears = [0, 1].map((ear) => {
    const chance = chances(kind.length * 131 + kind.charCodeAt(0) + ear * 977), out = new Float32Array(n); let soft = 0, softer = 0, deep = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / rate - before; const hiss = chance() * 2 - 1, share = max(0, t) / long;
      const close = 1 - exp((-2 * PI * bright * 1.5 * (1 - share * 0.75)) / rate); soft += (hiss - soft) * close; softer += (soft - softer) * close; deep += (softer - deep) * (1 - exp((-2 * PI * 140) / rate)); // the top of it goes first
      if (t > 0) out[i] = (softer - deep) * exp((-6.9 * t) / long) * (slow ? 1 - exp(-t / slow) : 1) * thin * (1 - share) * (1 + rings.reduce((sum, pitch) => sum + cos(2 * PI * pitch * t) * 0.5, 0));
    }
    for (const [when, much] of walls) { // each comes back a little smeared, and not to both ears at once
      const from = Math.round((when * (1 + (ear ? 0.021 : -0.021) * (walls.length % 2 ? 1 : -1))) * rate), wide = Math.round(rate * (0.0012 + when * 0.012)); let held = 0, last = 0;
      const grain = 1 - exp((-2 * PI * bright * 1.6) / rate), own = much * Math.sqrt((rate * 0.0018) / wide) * 1.5; for (let i = 0; i < wide * 4 && from + i < n; i += 1) { held += (chance() * 2 - 1 - held) * grain; last += (held - last) * grain; out[from + i] += last * own * exp(-i / wide); }
    }
    return out;
  });
  const whole = Math.sqrt(ears.reduce((sum, ear) => sum + ear.reduce((all, v) => all + v * v, 0), 0) / 2);
  for (const ear of ears) for (let i = 0; i < n; i += 1) ear[i] /= whole;
  return ears;
}
