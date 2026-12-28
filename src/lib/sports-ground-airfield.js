// The airfield behind the football field, at the start of the evening and once it's dark, and where the team pictures are taken. Painted once. No React.
import { Light } from "./night-drive-light.js";
import { limb, mix, speck } from "./sports-ground-people.js";
import { athlete, LOOKS } from "./sports-ground-athletes.js";
import { EDGE, GOAL, POSTS, WIDE } from "./sports-ground-football.js";
export const [S, K, TOP, SIDE, HIGH] = [18, 0.5, 118, 4, 416];
export const FULL = Math.round((POSTS + SIDE) * 2 * S);
export const row = (z) => TOP + (z + EDGE) * S * K;
export const col = (x) => (x + POSTS + SIDE) * S;
export const LAMPS = [col(-18), col(18)];
export const SOCK = 610; // the airfield's own windsock
export const [CROWD, STRIP] = [82, TOP - 82]; // the rows the people on the far side fill
const smooth = (x, y) => { const [a, b] = [Math.floor(x), Math.floor(y)]; const [u, v] = [x - a, y - b].map((t) => t * t * (3 - 2 * t)); return mix(mix(speck(a, b), speck(a + 1, b), u), mix(speck(a, b + 1), speck(a + 1, b + 1), u), v); };

/** A small biplane seen from the side, its nose the way `d` says. */
export function plane(p, x, y, size, d, tone = 0.5, { spin = 0, low = Infinity } = {}) {
  const at = (a, b) => [x + a * d * size, y + b * size];
  p.shape([at(-20, -2), at(-20, -4), at(12, -7), at(17, -5), at(17, 1), at(10, 3)], (c, r) => tone * (r < y - 3 * size ? 1.25 : 0.85), low);
  p.shape([at(-20, -3), at(-25, -11), at(-20, -11), at(-14, -4)], tone * 1.1, low); p.shape([at(-26, -3), at(-14, -3), at(-14, -2), at(-26, -2)], tone * 0.6, low);
  for (const [b, t] of [[-15, 1.4], [0, 0.95]]) p.shape([at(-5, b), at(13, b), at(13, b + 1.8), at(-5, b + 1.8)], tone * t, low);
  for (const a of [-3, 11]) limb(p, ...at(a, -14), ...at(a, 0), Math.max(1, size), tone * 1.3);
  limb(p, ...at(4, 3), ...at(2, 8), Math.max(1, size), tone * 0.8); p.disc(...at(2, 9), 2.6 * size, 0.04); p.disc(...at(2, 9), 1.1 * size, 0.6);
  p.rect(...(d > 0 ? at(0, -8) : at(5, -8)), 5 * size, 2 * size, 0.03);
  const blade = spin ? 7 + Math.sin(spin) * 2 : 8; limb(p, ...at(18.5, -2 - blade), ...at(18.5, -2 + blade), Math.max(1, size * 0.8), spin ? tone * 0.9 : 0.8);
}
function hangar(p, x, w, base, lit, name, wet) {
  for (let k = 0; k < w; k += 1) { const h = 25 + Math.sqrt(Math.max(0, 1 - ((k - w / 2) / (w / 2)) ** 2)) * 17; p.rect(x + k, base - h, 1, h, (c, r) => (r < base - h + 2 ? (wet ? 0.62 : 0.44) : r < base - 25 ? 0.23 : 0.17) + (k % 8 ? 0 : 0.05)); }
  const [door, wide] = [x + w * 0.16, w * 0.68];
  if (lit) {
    p.rect(door, base - 24, wide, 24, (c, r) => 0.6 + 0.28 * (1 - Math.abs(c - door - wide / 2) / (wide / 2)) - (r > base - 5 ? 0.18 : 0));
    for (const k of [0.25, 0.75]) { p.rect(door + wide * k - 3, base - 24, 6, 2, 1); }
  } else { p.rect(door, base - 24, wide, 24, (c) => 0.1 + (Math.floor((c - door) / (wide / 6)) % 2) * 0.03); for (let i = 0; i < 6; i += 1) p.rect(door + (i * wide) / 6 + 3, base - 20, 5, 4, 0.2); }
  if (name) p.text(x + w / 2 - (name.length * 4 - 1) / 2, base - 36, name, 0.9, 1);
}
/** Everybody on the far side, watching, cheering (in two lots, so they don't all jump at once), or looking up. */
function crowd(base, evening) {
  const folk = [];
  const every = Object.values(LOOKS);
  for (let x = 16; x < FULL - 10; x += 13 + speck(x, 4) * 22) { if (speck(x, 9) < 0.14) x += 26; folk.push({ x, n: folk.length }); }
  return ["down", "one", "two", "look"].map((mood) => {
    const strip = new Light(FULL, STRIP + 3);
    for (let y = 0; y < strip.height; y += 1) strip.level.set(base.level.subarray((CROWD + y) * FULL, (CROWD + y + 1) * FULL), y * FULL);
    for (const { x, n } of folk) {
      const small = speck(n, 3) < 0.16;
      const glad = (mood === "one" && n % 2) || (mood === "two" && !(n % 2));
      const coat = 0.14 + speck(n, 7) * 0.5;
      const look = { ...every[Math.floor(speck(n, 11) * every.length)], tall: 1 };
      const kit = { shirt: coat, trim: speck(n, 8) > 0.5 ? 0.9 : 0.1, shorts: 0.12 + speck(n, 12) * 0.2, socks: 0.1, long: true };
      const arms = mood === "look" ? (n % 3 ? "brow" : "point") : mood !== "down" ? "up" : evening === "rain" ? "down" : ["down", "cup", "cross", "hips", "down"][Math.floor(speck(n, 13) * 5)];
      const y = STRIP - 1 - speck(n, 14) * 3;
      athlete(strip, x, y, small ? 17 : 25, kit, look, { view: "front", arms, up: glad ? 4 : 0, side: n % 2 ? 1 : -1 });
      if (evening === "rain" && n % 3 === 0 && mood !== "one" && mood !== "two") { strip.rect(x + 5, y - 30, 1, 17, 0.7); for (let k = 0; k < 5; k += 1) strip.rect(x + 5 - 4 - k * 2, y - 34 + k, 9 + k * 4, 1, n % 2 ? 0.75 - k * 0.04 : 0.2); }
    }
    // The rope they're all behind.
    for (let x = 0; x < FULL; x += 1) { const sag = Math.sin(((x % 60) / 60) * Math.PI) * 2; strip.rect(x, STRIP - 10 + sag, 1, 1, 0.92); }
    for (let x = 0; x < FULL; x += 60) { strip.rect(x - 1, STRIP - 12, 3, 13, 0.75); strip.rect(x - 1, STRIP - 12, 3, 2, 1); }
    return strip;
  });
}
function paint(evening, late) {
  const p = new Light(FULL, HIGH);
  const [wet, mist] = [evening === "rain", evening === "mist"];
  p.rect(0, 0, FULL, TOP, (x, y) => (late ? 0.045 : 0.085) + (y / 100) ** 2 * (late ? 0.1 : wet || mist ? 0.24 : 0.42) + speck(x, y) * 0.012);
  if (!mist) for (let i = 0; i < (wet ? 12 : late ? 190 : 46); i += 1) p.set(speck(i, 1) * FULL, speck(i, 2) * 66, 0.3 + speck(i, 3) * 0.65);
  if (evening === "clear") { const [mx, my] = late ? [1130, 24] : [1040, 44]; p.glow(mx, my, 34, 0.22); p.disc(mx, my, 8, 0.95); p.disc(mx + 4, my - 2, 7, late ? 0.08 : 0.15); }
  if (!late && !mist) for (let i = 0; i < 9; i += 1) { const [x, y, long] = [speck(i, 21) * FULL, 34 + speck(i, 22) * 34, 70 + speck(i, 23) * 150]; for (let k = 0; k < long; k += 1) for (let r = 0; r < Math.sin((k / long) * Math.PI) * 2.6; r += 1) p.add(x + k, y - r, wet ? -0.03 : 0.07); }
  // The hills on the other side of the valley, and the lights in them.
  for (const [high, tone, seed] of [[66, late ? 0.07 : 0.17, 0], [77, late ? 0.045 : 0.1, 5]]) for (let x = 0; x < FULL; x += 1) { const top = high + Math.sin(x / 150 + seed) * 7 + Math.sin(x / 57 + seed * 2) * 3; p.rect(x, top, 1, TOP - top, mist ? 0.2 + tone * 0.5 : tone); }
  if (!mist) for (let i = 0; i < 24; i += 1) { const x = speck(i, 31) * FULL; p.set(x, 82 + speck(i, 32) * 5, 0.9); p.set(x + 1, 82 + speck(i, 32) * 5, 0.6); }
  // Grass, then the runway: its lamps, and the bars at the end of it.
  p.rect(0, 90, FULL, TOP - 90, (x, y) => 0.13 + speck(x >> 1, y) * 0.05);
  p.rect(0, 97, FULL, 9, (x, y) => (wet ? 0.27 : 0.21) + speck(x, y) * 0.03);
  for (let x = 6; x < FULL; x += 30) p.rect(x, 101, 13, 1, 0.62);
  for (const x of [60, FULL - 96]) for (let k = 0; k < 5; k += 1) p.rect(x, 98 + k * 1.6, 34, 1, 0.8);
  for (let x = 20; x < FULL; x += 44) { p.glow(x, 96, late ? 9 : 6, late ? 0.62 : 0.4); p.set(x, 95, 1); p.set(x + 1, 95, 1); if (wet) p.rect(x, 98, 1, 6, 0.5); }
  hangar(p, 96, 170, 97, true, "ENGINES", wet); hangar(p, 280, 112, 97, false, "", wet); hangar(p, 1030, 176, 97, true, "AIR MAIL", wet); hangar(p, 1222, 112, 97, false, "", wet);
  // Otis's engine, in pieces since the spring, and the wing it belongs to. Next door, sacks of post.
  plane(p, 196, 88, 0.95, -1, 0.2); p.rect(144, 84, 12, 9, 0.09); p.disc(150, 82, 4, 0.14); for (let i = 0; i < 6; i += 1) p.rect(136 + i * 4, 94 - speck(i, 41) * 3, 2, 2, 0.1); limb(p, 226, 96, 229, 77, 1, 0.15); limb(p, 233, 96, 229, 77, 1, 0.15);
  for (let i = 0; i < 7; i += 1) { p.disc(1096 + i * 7, 93 - (i % 3 === 1 ? 6 : 0), 4, 0.24 + (i % 2) * 0.16); } p.rect(1148, 86, 14, 11, 0.12); p.rect(1150, 88, 10, 1, 0.6);
  // The tower Tam watches from.
  p.shape([[704, 97], [708, 58], [728, 58], [732, 97]], (x) => (x < 716 ? 0.3 : 0.2)); for (const y of [66, 76, 86]) p.rect(715, y, 4, 5, y === 76 ? 0.9 : 0.08);
  p.rect(695, 54, 46, 4, 0.4); p.rect(699, 43, 38, 12, 0.92); for (const k of [699, 708, 717, 727, 736]) p.rect(k, 43, 1, 12, 0.1); p.rect(711, 47, 4, 8, 0.12); p.disc(713, 46, 2, 0.12); p.rect(695, 39, 46, 4, 0.34); p.rect(717, 28, 1, 11, 0.5); p.rect(730, 32, 1, 8, 0.4);
  if (late) p.glow(718, 49, 52, 0.12, 97);
  // Lou's lorry, and two that aren't flying tonight.
  p.rect(846, 84, 40, 11, 0.44); p.rect(846, 84, 40, 2, 0.75); p.rect(889, 80, 13, 15, 0.32); p.rect(895, 83, 7, 5, 0.7); for (const k of [854, 870, 895]) { p.disc(k, 96, 3.4, 0.03); p.set(k, 96, 0.6); } p.text(855, 88, "FUEL", 0.05, 1);
  plane(p, 494, 88, 1.05, 1, 0.42); plane(p, 964, 88, 1.05, -1, 0.5);
  p.rect(SOCK, 62, 1, 36, 0.6);
  if (mist) p.rect(0, 40, FULL, TOP - 40, (x, y) => mix(p.level[y * FULL + x], 0.31, Math.min(0.72, (y - 40) / 50) * (0.75 + smooth(x / 50, y / 12) * 0.35)));
  const scene = { p, late };
  // The grass, mown in stripes, worn down the middle, with the light on it.
  p.rect(0, TOP - 12, FULL, HIGH, (x, y) => {
    const yard = x / S - POSTS - SIDE;
    const z = (y + 0.5 - TOP) / (S * K) - EDGE;
    let light = late ? 0.72 : 0.86;
    for (const lamp of LAMPS) light += (late ? 0.5 : 0.4) * Math.exp(-((x - lamp) ** 2) / 90000 - (y - 210) ** 2 / 26000);
    const stripe = Math.floor((yard + 100) / 5) % 2;
    const blade = (speck(x, y) - 0.5) * 0.085 + (speck(x >> 1, y >> 2) - 0.5) * 0.045;
    let tone = 0.285 + stripe * 0.05 + blade;
    const [ax, az] = [Math.abs(yard), Math.abs(z)];
    if (ax > GOAL && ax < POSTS && az < EDGE) tone = 0.235 + (Math.floor((yard + z + 200) / 2) % 2) * 0.075 + blade * 0.8;
    const bare = Math.exp(-(z * z) / 26) * Math.max(0, 1 - (ax / 33) ** 4) * 0.62 + smooth(x / 34, y / 13) * 0.62 - 0.52;
    if (bare > 0 && az < EDGE) tone = mix(tone, (wet ? 0.17 : 0.4) + (speck(x, y) - 0.5) * 0.1, Math.min(0.75, bare * 3.2) * (speck(x, y + 7) > 0.24 ? 1 : 0.35));
    if (az > EDGE + 0.3) tone *= 0.82;
    if (wet) { const pool = smooth(x / 46, y / 9 + 40); tone *= 0.88; if (pool > 0.76) tone = mix(tone, 0.36, Math.min(0.6, (pool - 0.76) * 6)) + (speck(x >> 3, y >> 1) - 0.5) * 0.03; }
    return tone * light;
  });
  // Chalk. It wears where people run.
  const mark = (x, y, w, h, tone = 0.9) => p.rect(x, y, w, h, (c, r) => { const worn = Math.exp(-((r - row(0)) ** 2) / 2600) * 0.5; return speck(c, r) < worn * 0.35 ? p.level[r * FULL + c] : tone * (0.84 + speck(c, r) * 0.16) * (late ? 0.97 : 1); });
  for (const z of [-EDGE, EDGE]) mark(col(-POSTS), row(z) - 1, POSTS * 2 * S, z > 0 ? 4 : 2, 0.96);
  for (const x of [-POSTS, POSTS]) mark(col(x) - 1, row(-EDGE), 3, WIDE * S * K);
  for (let yard = -GOAL; yard <= GOAL; yard += 5) { const goal = Math.abs(yard) === GOAL; mark(col(yard) - (goal ? 2 : 1), row(-EDGE), goal ? 5 : 2, WIDE * S * K, goal ? 0.98 : 0.6); }
  for (let yard = -GOAL + 1; yard < GOAL; yard += 1) for (const z of [-EDGE + 0.5, -4, 4, EDGE - 0.9]) mark(col(yard), row(z), 1, 4, 0.55);
  const chalked = (x, y, words, tone, size) => { const t = new Light(words.length * 4 * size, 5 * size); t.text(0, 0, words, 1, size); for (let r = 0; r < t.height; r += 1) for (let c = 0; c < t.width; c += 1) if (t.level[r * t.width + c]) p.set(x + c, y + r, tone * (0.8 + smooth((x + c) / 5, (y + r) / 3) * 0.2)); };
  for (let yard = -20; yard <= 20; yard += 10) for (const z of [-9.5, 8]) { const words = String(GOAL - Math.abs(yard)); chalked(col(yard) - 17, row(z), words[0], 0.66, 4); chalked(col(yard) + 6, row(z), words[1], 0.66, 4); }
  for (const [side, name] of [[-1, "HARBOUR"], [1, "AIRFIELD"]]) [...name].forEach((letter, i) => chalked(Math.round(col((GOAL + 3) * side) - 7), Math.round(row(0) + (i - name.length / 2) * 28 + 2), letter, 0.86, 5));
  // What's been put down on this side: coats on a bench, spare balls, soup, Joan's baby.
  bits(p, late);
  scene.crowd = crowd(p, evening);
  return scene;
}
function bits(p, late) {
  const y = 406;
  const under = (x, w) => p.rect(x - w / 2, y - 1, w, 4, (c, r) => p.level[r * FULL + c] * 0.5);
  const bench = (x) => { under(x + 44, 96); p.rect(x, y - 17, 88, 4, 0.55); p.rect(x, y - 13, 88, 1, 0.2); for (const k of [6, 78]) p.rect(x + k, y - 13, 4, 14, 0.3); };
  bench(330); p.shape([[340, y - 6], [342, y - 21], [362, y - 21], [366, y - 5]], 0.9); for (const k of [346, 354]) p.rect(k, y - 20, 3, 14, 0.5); p.shape([[374, y - 9], [377, y - 21], [392, y - 21], [396, y - 8]], 0.14); p.disc(405, y - 20, 4, 0.72);
  bench(1010); p.shape([[1022, y - 7], [1026, y - 21], [1044, y - 21], [1046, y - 6]], 0.1); p.rect(1024, y - 15, 21, 2, 0.95); p.rect(1062, y - 24, 14, 7, 0.32); p.rect(1059, y - 18, 20, 2, 0.2);
  under(500, 44); for (const [a, b] of [[-11, -5], [0, -5], [11, -5], [-5, -11], [6, -11]]) for (let k = -6; k <= 6; k += 1) { const r = 3.6 * Math.sqrt(1 - (k / 6.6) ** 2); p.rect(500 + a + k, y + b - r, 1, r * 2, 0.66 - Math.abs(k) * 0.02); if (Math.abs(k) < 3) p.set(500 + a + k, y + b - 2, 1); }
  under(664, 50); p.rect(644, y - 14, 40, 15, 0.34); p.rect(644, y - 14, 40, 2, 0.6); p.rect(650, y - 32, 18, 18, 0.74); p.rect(650, y - 32, 5, 18, 0.95); p.rect(648, y - 34, 22, 3, 0.5); p.rect(668, y - 20, 4, 2, 0.9); for (const k of [674, 679]) p.rect(k, y - 18, 4, 4, 1);
  under(812, 44); p.shape([[792, y - 30], [830, y - 30], [824, y - 14], [799, y - 14]], 0.5); p.shape([[792, y - 30], [796, y - 39], [804, y - 42], [812, y - 41], [812, y - 30]], 0.36); p.rect(792, y - 31, 40, 2, 0.8); limb(p, 830, y - 30, 840, y - 38, 2, 0.8); for (const k of [802, 822]) { p.disc(k, y - 7, 6.5, 0.7); p.disc(k, y - 7, 5, 0.1); p.disc(k, y - 7, 1.3, 0.8); }
  for (const x of [600, 926]) { p.glow(x, y - 9, late ? 46 : 32, late ? 0.5 : 0.35); p.rect(x - 4, y - 14, 8, 13, 0.2); p.rect(x - 2, y - 12, 4, 9, 1); p.rect(x - 3, y - 17, 6, 1, 0.6); }
}
/** The whole evening, before and after dark. `marks` is where people have come down, `peg` where the judge is. */
export function createScene(evening = "clear") {
  return { evening, halves: [paint(evening, false), paint(evening, true)], marks: [], peg: null, was: "", photos: {} };
}

/** Where the team pictures are taken: in front of the hangar before, inside it at half-time, and on the runway after. */
export function backdrop(kind, w, evening) {
  const p = new Light(w, HIGH);
  const wet = evening === "rain";
  const middle = w < 600 ? w / 2 : 252;
  if (kind === "after") {
    // Down the runway, with Bea's lamps lit all the way to the end of it.
    const [vx, vy] = [w < 600 ? w * 0.5 : 470, 128];
    p.rect(0, 0, w, vy, (x, y) => 0.05 + (y / vy) ** 2.4 * 0.17 + speck(x, y) * 0.012);
    if (evening !== "mist") for (let i = 0; i < (wet ? 14 : 170); i += 1) p.set(speck(i, 1) * w, speck(i, 2) * 116, 0.35 + speck(i, 3) * 0.65);
    for (let x = 0; x < w; x += 1) { const t = vy - 13 + Math.sin(x / 90) * 6 + Math.sin(x / 31) * 2; p.rect(x, t, 1, vy - t, 0.045); }
    p.rect(0, vy, w, HIGH - vy, (x, y) => { const d = (y - vy) / (HIGH - vy); const edge = 14 + d * 420; const off = Math.abs(x - vx); if (off > edge) return 0.12 + speck(x >> 1, y) * 0.07; let t = 0.2 + d * 0.09 + speck(x, y) * 0.035; const dash = 60 / (d + 0.06); if (off < 1 + d * 13 && Math.floor(dash / 14) % 2) t = 0.72 + speck(x, y) * 0.1; if (wet) t += Math.max(0, smooth(x / 40, y / 7) - 0.6) * 0.5; return t; });
    for (let i = 0; i < 15; i += 1) { const d = 0.86 ** i * 0.95; const y = vy + d * (HIGH - vy); for (const s of [-1, 1]) { const x = vx + s * (18 + d * 425); p.glow(x, y - d * 16, 6 + d * 44, 0.75); p.rect(x - d * 5, y - d * 19, 1 + d * 10, 1 + d * 11, 1); p.rect(x - d * 1.5, y - d * 8, 1 + d * 3, d * 9, 0.35); } }
    p.rect(vx + 60, vy - 44, 11, 40, 0.13); p.rect(vx + 55, vy - 55, 21, 12, 0.93); p.rect(vx + 53, vy - 58, 25, 3, 0.25); p.glow(vx + 65, vy - 50, 40, 0.2);
  } else if (kind === "tea") {
    // Inside, where it's warm. Tools on the wall, a wing overhead, and the engine that's been in pieces since the spring.
    p.rect(0, 0, w, 270, (x, y) => 0.24 + (x % 34 < 2 ? 0.06 : 0) + speck(x, y) * 0.02 + 0.2 * Math.exp(-((x - middle) ** 2) / 60000 - ((y - 120) ** 2) / 14000));
    for (let x = -20; x < w; x += 130) { limb(p, x, 70, x + 65, 14, 5, 0.13); limb(p, x + 65, 14, x + 130, 70, 5, 0.13); } p.rect(0, 68, w, 6, 0.14); p.rect(0, 12, w, 4, 0.12);
    p.rect(0, 270, w, HIGH - 270, (x, y) => 0.36 + 0.12 * Math.exp(-((x - middle) ** 2) / 50000) - ((y - 270) / 146) * 0.08 + speck(x, y) * 0.035 - ((x + (y - 270) * (x - middle) * -0.006) % 78 < 1.5 ? 0.09 : 0));
    p.rect(0, 268, w, 3, 0.1);
    for (const x of w < 600 ? [90, 360] : [110, 400, 690]) { p.rect(x, 0, 2, 52, 0.08); p.shape([[x - 20, 66], [x - 7, 50], [x + 9, 50], [x + 22, 66]], 0.1); p.rect(x - 11, 66, 24, 4, 1); p.glow(x, 72, 120, 0.3); }
    p.rect(middle - 190, 96, 150, 4, 0.12); for (let i = 0; i < 11; i += 1) { const x = middle - 182 + i * 13; limb(p, x, 100, x, 112 + (i % 4) * 5, 2 + (i % 3), 0.72 - (i % 2) * 0.4); p.rect(x - 3, 110 + (i % 4) * 5, 7, 4, 0.72 - (i % 2) * 0.4); }
    p.shape([[middle + 10, 92], [w, 78], [w, 98], [middle + 10, 106]], 0.62); for (let x = middle + 30; x < w; x += 26) p.rect(x, 80, 2, 24, 0.44);
    for (const x of [middle + 175, middle + 220]) { p.rect(x, 196, 5, 74, 0.13); } p.disc(middle + 200, 186, 26, 0.16); for (let i = 0; i < 7; i += 1) { const a = (i / 7) * 6.283; limb(p, middle + 200, 186, middle + 200 + Math.cos(a) * 31, 186 + Math.sin(a) * 31, 9, 0.32 + (i % 2) * 0.12); } p.disc(middle + 200, 186, 9, 0.8);
  } else {
    // Out in front of the hangar with the doors open.
    p.rect(0, 0, w, 280, (x, y) => (wet || evening === "mist" ? 0.13 : 0.09) + (y / 280) ** 1.6 * 0.26 + speck(x, y) * 0.012);
    if (evening === "clear") for (let i = 0; i < 60; i += 1) p.set(speck(i, 1) * w, speck(i, 2) * 90, 0.4 + speck(i, 3) * 0.5);
    const [left, wide] = [middle - 262, 524];
    for (let k = 0; k < wide; k += 1) { const h = 128 + Math.sqrt(Math.max(0, 1 - ((k - wide / 2) / (wide / 2)) ** 2)) * 116; p.rect(left + k, 280 - h, 1, h, (c, r) => (r < 284 - h ? 0.6 : 0.2) + (k % 18 < 2 ? 0.05 : 0) + speck(c, r) * 0.015); }
    p.rect(middle - 196, 92, 392, 190, (x, y) => 0.8 - Math.abs(x - middle) * 0.0011 - (y > 240 ? 0.1 : 0) + speck(x, y) * 0.02); p.rect(middle - 200, 88, 400, 5, 0.1);
    for (const s of [-1, 1]) { p.rect(s < 0 ? middle - 222 : middle + 172, 92, 50, 190, (x) => 0.29 + (x % 12 < 2 ? -0.07 : 0)); }
    const sign = "THE AIRFIELD"; p.rect(middle - 82, 56, 164, 25, 0.06); p.text(middle - 70, 61, sign, 0.95, 3);
    // The mail plane, nose out.
    p.rect(middle - 176, 118, 352, 8, 0.3); p.rect(middle - 176, 118, 352, 2, 0.5); p.rect(middle - 160, 190, 320, 8, 0.24); for (const k of [-140, -74, 74, 140]) p.rect(middle + k - 2, 126, 4, 66, 0.2);
    p.disc(middle, 160, 34, 0.22); p.disc(middle, 160, 25, 0.12); for (let i = 0; i < 7; i += 1) { const a = (i / 7) * 6.283 - 1.57; p.disc(middle + Math.cos(a) * 18, 160 + Math.sin(a) * 18, 5, 0.42); } limb(p, middle - 40, 132, middle + 40, 188, 7, 0.62); p.disc(middle, 160, 7, 0.95);
    if (evening === "mist") p.rect(0, 0, w, 280, (x, y) => mix(p.level[y * w + x], 0.34, 0.2 + smooth(x / 70, y / 22) * 0.38));
    p.rect(0, 280, w, HIGH - 280, (x, y) => { const spill = Math.max(0, 1 - Math.abs(x - middle) / (200 + (y - 280) * 0.7)); return 0.23 + spill * (wet ? 0.36 : 0.28) * (1 - (y - 280) / 260) + (speck(x, y) - 0.5) * 0.04 - ((y - 280) % 46 < 1 ? 0.05 : 0) + (wet ? Math.max(0, smooth(x / 40, y / 7) - 0.62) * 0.5 : 0); });
  }
  return p;
}
