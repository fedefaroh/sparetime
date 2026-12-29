// Wood, grown rather than painted: the rings of a trunk cut lengthwise, bending round its knots, with fibre and
// pores along the grain. Home's cabinet is made of it. No React.

/** The grays of the room at each part of the day, from the wall to paper. Five steps apart from one another at every hour. */
export const HOUR = {
  morning: { wall: 184, wood: 176, back: 200, lip: 220, light: 244, dark: 84, paper: 244 },
  day: { wall: 206, wood: 188, back: 210, lip: 228, light: 247, dark: 92, paper: 247 },
  evening: { wall: 98, wood: 160, back: 182, lip: 204, light: 230, dark: 58, paper: 236 },
  night: { wall: 60, wood: 148, back: 170, lip: 194, light: 220, dark: 44, paper: 232 },
  // Not an hour of the day: Night Drive's own rooms, where it's always night and the lamp is on.
  lamp: { wall: 48, wood: 138, back: 160, lip: 188, light: 216, dark: 38, paper: 232 },
};

const hash = (a, b) => { let n = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); n ^= n >>> 15; n = Math.imul(n, 2246822519); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
const ease = (t) => t * t * (3 - 2 * t);
/** Smooth noise, from -1 to 1. */
function noise(x, y, seed) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(x - i), ease(y - j)];
  const at = (a, b) => hash(i + a + seed * 57, j + b + seed * 131);
  return ((at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v) * 2 - 1;
}

/**
 * One board. Returns how much lighter or darker the wood is at `u` along the grain and `v` across it.
 * `long` and `wide` are the board's size, `knots` how many it has.
 */
function board(long, wide, seed, knots = 0) {
  const heart = wide * (0.25 + hash(seed, 1) * 0.5); // where the middle of the tree runs
  const crown = long * (hash(seed, 2) * 1.4 - 0.2); // where the rings close into an arch
  const stretch = 13 + hash(seed, 3) * 9;
  const eyes = Array.from({ length: knots }, (_, i) => ({ u: long * ((i + 0.25 + hash(seed, 20 + i) * 0.5) / knots), v: wide * (0.22 + hash(seed, 30 + i) * 0.56), r: 1.8 + hash(seed, 40 + i) * 1.5 }));
  return (u, v) => {
    let bent = v + noise(u / 64, v / 22, seed) * 3.4 + noise(u / 21, v / 9, seed + 1) * 0.9;
    let inKnot = 0;
    for (const { u: ku, v: kv, r } of eyes) {
      const [du, dv] = [(u - ku) / 2.1, v - kv];
      const away = Math.hypot(du, dv);
      if (away < r + 1.4) inKnot = Math.max(inKnot, away < r ? (Math.floor(away * 1.3 + 0.4) % 2 ? 0.75 : 1.15) : 0.55);
      bent -= Math.sign(dv || 1) * r * 1.9 * Math.exp(-((du / (r * 3.2)) ** 2) - (dv / (r * 2.6)) ** 2);
    }
    if (inKnot) return -34 * inKnot;
    const ring = Math.hypot(bent - heart, (u - crown) / stretch) / (3.5 + noise(u / 200, 3, seed) * 0.7) + noise(u / 90, v / 30, seed + 2) * 0.35 + noise(u / 17, v / 3, seed + 7) * 0.13;
    const part = ring - Math.floor(ring);
    const strong = 0.55 + hash(Math.floor(ring), seed) * 0.75; // some years are leaner than others
    // Pale early growth darkens slowly, then ends in one narrow line.
    const year = part > 0.93 ? -19 * strong : 5 - 17 * strong * part ** 3;
    // Fibre: long thin streaks, no two rows alike.
    const fibre = noise(u / 46, v * 1.7, seed + 5) * 6 + noise(u / 13, v * 2.3, seed + 6) * 3;
    const pore = hash(Math.floor((u + hash(v, seed) * 9) / 5), v * 7 + seed) > 0.945 ? -10 : 0;
    return year + fibre + pore + noise(u / 34, v / 1.6, seed + 3) * 4.5 + noise(u / 120, v / 40, seed + 4) * 6;
  };
}

/** Lays a board over a place. `upright` turns its grain to run down; `strength` softens it. */
export function lay(p, x, y, w, h, gray, seed, { upright = false, knots = 0, strength = 1 } = {}) {
  const grain = upright ? board(h, w, seed, knots) : board(w, h, seed, knots);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
    const value = gray + (upright ? grain(j, i) : grain(i, j)) * strength;
    p.set(x + i, y + j, Math.max(13, Math.min(247, Math.round(value / 4) * 4)));
  }
}
/** Makes what's there lighter or darker, keeping its grain. */
export function tint(p, x, y, w, h, by) {
  for (let j = Math.max(0, y); j < Math.min(p.height, y + h); j += 1) for (let i = Math.max(0, x); i < Math.min(p.width, x + w); i += 1) { const at = j * p.width + i; p.pixels[at] = Math.max(6, Math.min(250, p.pixels[at] + by)); }
}
/** The end of a wooden peg, holding a joint. */
export function peg(p, x, y) { tint(p, x, y, 3, 3, -26); tint(p, x, y, 3, 1, -30); tint(p, x + 1, y + 1, 1, 1, 34); tint(p, x, y + 3, 3, 1, 30); }
