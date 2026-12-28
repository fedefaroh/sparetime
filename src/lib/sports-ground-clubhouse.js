// Inside the clubhouse: the window, the chalkboard, five nails, the shelf with the mug on it, and whoever's come in. No React.
import { Light } from "./night-drive-light.js";
import { athlete, LOOKS } from "./sports-ground-athletes.js";
import { shade, valley } from "./sports-ground-match.js";
import { limb, speck } from "./sports-ground-people.js";
import { cat } from "./sports-ground-oval.js";
import { NIGHTS, TEAMS, marks } from "./sports-ground-cup.js";
export const HIGH = 416;
const FLOOR = 292;
const FRAME = [66, 46];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Where everything is, on a wide picture and a narrow one. */
const plan = (w) => (w < 600
  ? { board: [14, 24, 236], frames: [[262, 28], [346, 28], [262, 90], [346, 90], [304, 152]], shelf: [276, 238, 104], window: null, stove: [420, 330], lamp: 216, people: [70, 380] }
  : { board: [232, 24, 262], frames: [[530, 28], [612, 28], [694, 28], [571, 92], [653, 92]], shelf: [560, 206, 172], window: [44, 40, 150, 120], stove: [768, 322], lamp: 404, people: [150, 610] });
/** What they wear indoors. */
const COATS = { Finlay: { shirt: 0.9, trim: 0.16, bars: true }, Ines: { shirt: 0.24, trim: 0.7 }, Eli: { shirt: 0.62, trim: 0.2 }, Joan: { shirt: 0.42, trim: 0.9 }, Wen: { shirt: 0.14, trim: 0.5 }, Peg: { shirt: 0.94, trim: 0.2 }, Hal: { shirt: 0.34, trim: 0.7 }, Vera: { shirt: 0.2, trim: 0.9 }, Otto: { shirt: 0.96, trim: 0.4 }, Tam: { shirt: 0.3, trim: 0.8 }, Birdie: { shirt: 0.5, trim: 0.1 }, Bea: { shirt: 0.18, trim: 0.96, band: true }, Rowan: { shirt: 0.26, trim: 0.6 }, Edie: { shirt: 0.56, trim: 0.9 }, Clement: { shirt: 0.12, trim: 0.92 }, Maud: { shirt: 0.7, trim: 0.2 }, Dot: { shirt: 0.86, trim: 0.3 } };
const DRESSED = Object.fromEntries(Object.keys(LOOKS).map((name) => [name, { shirt: 0.4, trim: 0.8, shorts: 0.13, socks: 0.13, long: true, ...COATS[name] }]));
export const coat = (name) => DRESSED[name];
const ARMS = { Finlay: "hips", Wen: "cross", Vera: "cross", Tam: "hips", Clement: "hold", Rowan: "cross", Maud: "hips" };

/** The mug. Enamel, with a dark rim, a handle, and the chip. `x` is its middle and `y` what it's standing on. */
function mug(p, x, y, s, lit = 1) {
  const [w, h] = [10 * s, 11 * s];
  for (let a = -1.5; a < 1.5; a += 0.06) for (const r of [3.6 * s, 2.7 * s]) p.rect(x + w / 2 + Math.cos(a) * r * 0.9 - 0.5, y - h * 0.52 + Math.sin(a) * r, Math.max(1, s * 0.9), Math.max(1, s * 0.9), 0.78 * lit);
  p.rect(x - w / 2, y - h, w, h, (c) => { const t = (c - x + w / 2) / w; return lit * (0.98 - Math.max(0, t - 0.55) * 0.75 - (t < 0.12 ? 0.16 : 0)); });
  p.rect(x - w / 2 + s * 0.8, y - s * 0.6, w - s * 1.6, s * 0.7, 0.4 * lit);
  p.rect(x - w / 2 - s * 0.4, y - h - s * 0.6, w + s * 0.8, s * 1.4, 0.12);
  p.rect(x - w * 0.2, y - h - s * 0.6, s * 2, s * 2, 0.1); p.rect(x - w * 0.2 + s * 0.4, y - h - s * 0.8, s * 1.1, s * 1.6, 0.5 * lit); // the chip
}
function lamplight(x, y, at) { return 0.45 + 0.8 * Math.exp(-(((x - at) / 300) ** 2) - (((y - 170) / 210) ** 2)); }
/** The room with nobody in it, once for each evening and each width. */
function empty(w, evening, night) {
  const p = new Light(w, HIGH);
  const { board: [bx, by, bw], frames, shelf: [sx, sy, sw], window: win, stove: [ox, oy], lamp } = plan(w);
  // Boards along the wall, a rail, and the floor.
  p.rect(0, 0, w, FLOOR, (x, y) => { const m = x % 22; return ((m < 1 ? 0.13 : m < 2 ? 0.42 : 0.34 + (speck(x >> 1, y >> 5) - 0.5) * 0.04) + (speck(x, y) - 0.5) * 0.02) * (y > FLOOR - 62 ? 0.66 : 1) * lamplight(x, y, lamp); });
  p.rect(0, FLOOR - 64, w, 4, (x, y) => 0.5 * lamplight(x, y, lamp)); p.rect(0, FLOOR - 60, w, 2, 0.08); p.rect(0, FLOOR - 9, w, 9, (x, y) => 0.24 * lamplight(x, y, lamp));
  p.rect(0, FLOOR, w, HIGH, (x, y) => { const deep = (y - FLOOR) / 124; const across = (x - w / 2) / (0.62 + deep * 0.5); const plank = Math.floor((across + 900) / 46); const m = (((across + 900) % 46) + 46) % 46; return (m < 1.2 ? 0.1 : 0.29 + (speck(plank, 7) - 0.5) * 0.07 + (speck(x >> 3, y) - 0.5) * 0.025) * (0.42 + 0.8 * Math.exp(-(((x - lamp) / 290) ** 2) - (((y - 352) / 90) ** 2))); });
  p.rect(0, FLOOR, w, 2, 0.05);
  // A rug that's been here longer than anybody.
  const mid = w / 2;
  p.shape([[mid - w * 0.36, 340], [mid + w * 0.36, 340], [mid + w * 0.42, 404], [mid - w * 0.42, 404]], (x, y) => { const e = (y - 340) / 64; const edge = Math.min(y - 340, 404 - y); const s = Math.abs(x - mid) / (w * (0.36 + e * 0.06)); return (edge < 4 || s > 0.965 ? 0.52 : edge < 7 || s > 0.945 ? 0.12 : (Math.floor((x - mid + 990) / 9) + Math.floor(y / 6)) % 5 === 0 ? 0.32 : 0.22) * (0.6 + 0.5 * Math.exp(-(((x - lamp) / 260) ** 2))); });
  if (win) {
    const [x, y, wide, tall] = win;
    const sky = valley(evening, night > 2, 1500);
    const out = new Light(150, 118);
    for (let j = 0; j < 118; j += 1) for (let i = 0; i < 150; i += 1) out.level[j * 150 + i] = sky.level[j * 1500 + 92 + i] * (1.75 - night * 0.12);
    p.rect(x - 9, y - 9, wide + 18, tall + 18, 0.5); p.rect(x - 9, y - 9, wide + 18, 2, 0.68); p.rect(x - 5, y - 5, wide + 10, tall + 10, 0.2);
    p.rect(x, y, wide, tall, (c, r) => out.level[Math.min(117, r - y) * 150 + (c - x)]);
    p.rect(x - 16, y + tall + 8, wide + 32, 7, 0.62); p.rect(x - 16, y + tall + 15, wide + 32, 3, 0.1);
    // Eli's tins along the sill.
    for (let i = 0; i < 4; i += 1) { const k = x + 14 + i * 17; p.rect(k, y + tall - 6 - (i % 2) * 4, 12, 14 + (i % 2) * 4, 0.3 + (i % 3) * 0.2); p.rect(k, y + tall - 6 - (i % 2) * 4, 12, 2, 0.85); p.rect(k + 2, y + tall, 8, 4, 0.9); }
    p.rect(x + 100, y + tall - 2, 18, 10, 0.55); for (const [d, up] of [[4, 15], [9, 21], [14, 13]]) { limb(p, x + 100 + d, y + tall - 2, x + 98 + d * 1.2, y + tall - up, 1, 0.6); p.disc(x + 98 + d * 1.2, y + tall - up, 3, 0.74); }
    // Coats on hooks underneath.
    p.rect(x - 14, 192, wide + 28, 5, 0.46); for (let i = 0; i < 5; i += 1) { const k = x + 4 + i * 34; p.rect(k, 196, 3, 6, 0.75); if (i !== 3) p.shape([[k - 5, 202], [k + 8, 202], [k + 13, 254 - (i % 2) * 9], [k - 10, 254 - (i % 2) * 9]], (c) => [0.12, 0.42, 0.2, 0, 0.3][i] * (c % 6 < 1 ? 0.6 : 1)); else { p.disc(k + 1, 208, 8, 0.6); p.rect(k - 11, 210, 25, 3, 0.52); } }
  }
  // The board.
  const tall = 176;
  p.rect(bx - 8, by - 8, bw + 16, tall + 16, 0.5); p.rect(bx - 8, by - 8, bw + 16, 2, 0.7); p.rect(bx - 8, by + tall + 6, bw + 16, 2, 0.12);
  p.rect(bx, by, bw, tall, (x, y) => 0.1 + (speck(x >> 3, y >> 2) - 0.5) * 0.025 + 0.025 * Math.sin(x / 31 + y / 17)); // wiped, but not very well
  p.rect(bx + 8, by + tall + 3, bw - 16, 6, 0.62); p.rect(bx + 24, by + tall, 14, 3, 0.97); p.rect(bx + 46, by + tall, 9, 3, 0.85); p.rect(bx + bw - 54, by + tall - 5, 28, 8, 0.36);
  // Five nails, each with a clean place behind it.
  for (const [x, y] of frames) { p.rect(x + FRAME[0] / 2 - 1, y - 3, 3, 3, 0.95); p.rect(x + 1, y + 1, FRAME[0] - 2, FRAME[1] - 2, (c, r) => p.level[r * w + c] * 1.12); }
  // The shelf, the ring in the dust, and what else is on it.
  p.rect(sx, sy, sw, 6, 0.66); p.rect(sx, sy + 6, sw, 3, 0.1); for (const k of [14, sw - 20]) p.shape([[sx + k, sy + 7], [sx + k + 6, sy + 7], [sx + k + 3, sy + 20]], 0.34);
  p.rect(sx + 8, sy - 23, 30, 23, 0.26); p.rect(sx + 8, sy - 23, 30, 2, 0.5); for (let i = 0; i < 5; i += 1) p.rect(sx + 12, sy - 18 + i * 3, 13, 1, 0.62); p.disc(sx + 31, sy - 12, 3, 0.9); // the radio
  for (const [k, h, tone] of [[sw - 31, 20, 0.3], [sw - 24, 24, 0.56], [sw - 17, 18, 0.18]]) p.rect(sx + k, sy - h, 6, h, tone);
  // The stove.
  p.rect(ox - 5, 0, 11, oy - 58, 0.14); p.rect(ox - 5, 0, 2, oy - 58, 0.34);
  p.rect(ox - 30, oy - 58, 60, 52, (c) => 0.15 + (c < ox - 22 ? 0.12 : 0)); p.rect(ox - 34, oy - 62, 68, 6, 0.34); p.rect(ox - 26, oy - 6, 6, 8, 0.12); p.rect(ox + 20, oy - 6, 6, 8, 0.12);
  p.rect(ox - 17, oy - 44, 34, 24, 0.06); for (let i = 0; i < 4; i += 1) p.rect(ox - 14 + i * 8, oy - 41, 5, 18, 0.95);
  // The kettle.
  p.disc(ox, oy - 71, 11, 0.6); p.rect(ox - 12, oy - 69, 24, 8, 0.52); p.disc(ox - 4, oy - 75, 4, 0.86); limb(p, ox + 10, oy - 68, ox + 19, oy - 77, 3, 0.52); limb(p, ox - 8, oy - 82, ox + 8, oy - 82, 2, 0.24); p.rect(ox - 1, oy - 84, 3, 3, 0.2);
  // The lamp.
  p.rect(lamp, 0, 1, 7, 0.4); p.shape([[lamp - 10, 6], [lamp + 10, 6], [lamp + 24, 17], [lamp - 24, 17]], 0.2); p.rect(lamp - 24, 16, 48, 3, 1);
  p.glow(lamp, 18, 70, 0.32); p.glow(ox, oy - 30, 90, 0.2);
  return p.level;
}
const built = new Map();
const roomOf = (w, evening, night) => {
  const key = `${w}${evening}${night}`;
  if (!built.has(key)) { if (built.size > 8) built.clear(); built.set(key, empty(w, evening, night)); }
  return built.get(key);
};
/** Whether somebody's just begun on the next team's mark, this far through writing up an evening. */
export const chalkingAt = (fresh, moved) => { const row = Math.floor(fresh * 7); return row < 6 && Math.floor((fresh - moved) * 7) < row; };
/** The week in chalk. `fresh` is how far through writing last night's marks they are, from 0 to 1. */
function chalk(p, [bx, by, bw], week, fresh, winner) {
  const write = (x, y, words, tone, size = 2) => p.text(x, y, words, tone, size);
  const all = marks(week);
  const from = bx + 104;
  const step = Math.floor((bw - 116) / 5);
  write(bx + 10, by + 11, "THE CUP", 0.95, 2);
  NIGHTS.forEach(({ name }, i) => { write(from + i * step + step / 2 - 3, by + 11, name[0], i < week.evenings.length ? 0.55 : i === week.evenings.length ? 1 : 0.55, 2); });
  p.rect(bx + 8, by + 28, bw - 16, 1, 0.5);
  const done = week.evenings.length;
  Object.keys(TEAMS).forEach((id, row) => {
    const y = by + 39 + row * 22;
    write(bx + 10, y, TEAMS[id].name.toUpperCase(), winner === id ? 1 : id === "harbour" ? 0.97 : 0.7);
    for (let i = 0; i < 5; i += 1) {
      const x = from + i * step + step / 2;
      const won = all[id][i];
      const k = i === done - 1 ? clamp(fresh * 7 - row, 0, 1) : 1; // each team's in turn
      if (won === undefined || k <= 0) { p.rect(x - 1, y + 4, 2, 2, 0.3); continue; }
      if (won) { const a = Math.min(1, k * 2.5); limb(p, x - 5, y + 5, x - 5 + 4 * a, y + 5 + 5 * a, 2, 0.97); if (k > 0.4) { const b = (k - 0.4) / 0.6; limb(p, x - 1, y + 10, x - 1 + 8 * b, y + 10 - 11 * b, 2, 0.97); } } else p.rect(x - 4, y + 5, 9 * k, 2, 0.4);
    }
    if (winner === id) { p.rect(bx + 9, y + 13, TEAMS[id].name.length * 8, 1, 0.95); }
  });
}
/**
 * `scene`: { week, evening, night, people: [name], speaking, holder, pictures: [Light], fresh, hung, carrying }.
 * `hung` is how long ago the newest picture went up, in sixtieths, and `carrying` who has the mug in their hands.
 */
export function drawRoom(p, scene, time = 0) {
  const { week, evening, night, people, speaking, holder, pictures, fresh = 1, hung = 999, carrying = null } = scene;
  const w = p.width;
  const { board, frames, shelf: [sx, sy, sw], window: win, stove: [ox, oy], lamp, people: [left, right] } = plan(w);
  p.level.set(roomOf(w, evening, night));
  if (win && time) { // the light at the lighthouse, and rain on the glass
    const turn = Math.cos(time / 105);
    const [lx, ly] = [win[0] + 76, win[1] + 41];
    p.glow(lx, ly, 12 + 8 * (1 - Math.abs(turn)), 0.3 + 0.5 * (1 - Math.abs(turn)), win[1] + 80);
    for (let k = 4; k < 74 * Math.abs(turn); k += 1) { const x = lx + Math.sign(turn) * k; for (let j = -k * 0.06; j <= k * 0.06; j += 1) p.add(x, ly + j, 0.18 * (1 - k / 90)); }
    if (evening === "rain") for (let i = 0; i < 16; i += 1) { const y = (speck(i, 3) * 120 + time * (0.2 + speck(i, 4) * 0.7)) % 114; const x = win[0] + 3 + speck(i, 5) * 144; p.add(x, win[1] + y, 0.4); p.add(x, win[1] + y + 1, 0.4); p.add(x, win[1] + y + 2, 0.2); }
  }
  if (win) { p.rect(win[0] + 73, win[1], 4, 114, 0.5); p.rect(win[0], win[1] + 54, 150, 4, 0.5); }
  chalk(p, board, week, fresh, carrying ? week.winner : null);
  pictures.forEach((picture, i) => {
    const [x, y] = frames[i];
    const swing = i === pictures.length - 1 && hung < 100 ? Math.sin(hung / 7) * 5 * (1 - hung / 100) : 0;
    const drop = i === pictures.length - 1 && hung < 10 ? hung - 10 : 0;
    for (let c = -3; c < FRAME[0] + 3; c += 1) { const lean = Math.round((c / FRAME[0] - 0.5) * swing + drop); p.rect(x + c, y - 3 + lean, 1, FRAME[1] + 6, c < 0 || c >= FRAME[0] ? 0.86 : (_, r) => { const j = r - y - lean; return j < 0 || j >= FRAME[1] ? 0.86 : picture.level[j * FRAME[0] + c]; }); }
    p.rect(x - 3, y + FRAME[1] + 3, FRAME[0] + 6, 2, 0.06);
  });
  // The mug's place.
  const mx = sx + sw * 0.52;
  if (holder === "harbour" && !carrying) { p.glow(mx, sy - 16, 34, 0.24); mug(p, mx, sy, 2); } else for (let a = 0; a < 6.28; a += 0.08) p.set(mx + Math.cos(a) * 13, sy + 2.4 + Math.sin(a) * 2, 0.16);
  if (time) { for (let i = 0; i < 4; i += 1) { const t = (time / 150 + i / 4) % 1; p.glow(ox + 20 + Math.sin(t * 6 + i) * 4 * t + t * 6, oy - 79 - t * 40, 3 + t * 8, 0.24 * (1 - t)); } p.glow(ox, oy - 32, 46 + Math.sin(time / 9) * 3, 0.12 + 0.05 * Math.sin(time / 6.3)); }
  // Whoever's come.
  const many = people.length > 5;
  const narrow = w < 600;
  const rows = many ? [people.slice(5), people.slice(0, 5)] : [people];
  rows.forEach((row, back) => {
    const front = back === rows.length - 1;
    const y = front ? (many ? 404 : 396) : 352;
    const h = (narrow ? 122 : 134) * (front ? 1 : 0.9);
    const room = many ? [narrow ? 36 : 120, narrow ? w - 92 : w - 190] : [left, right];
    const gap = Math.min(narrow ? 92 : 150, (room[1] - room[0]) / Math.max(1, row.length - 1));
    const middle = many ? (room[0] + room[1]) / 2 : (left + right) / 2 - (narrow ? 20 : 0);
    row.forEach((name, i) => {
      const x = middle + (i - (row.length - 1) / 2) * gap + (many && !front ? gap * 0.62 : 0);
      const says = speaking === name;
      const has = carrying === name;
      shade(p, x, y, h * 0.4, 0.4, 1.3);
      const hand = athlete(p, x, y, h, coat(name), LOOKS[name], { view: "front", arms: has ? "up" : many ? "cup" : ARMS[name] ?? (i % 2 ? "down" : "cup"), sway: time ? Math.sin(time / 50 + i * 1.7) * 0.2 : 0, up: says && time ? Math.abs(Math.sin(time / 10)) * 2.5 : has && time ? Math.abs(Math.sin(time / 11)) * 4 : 0 });
      if (has && hand) mug(p, hand[0], hand[1] + 6, 2);
      const size = 2;
      const long = (name.length * 4 - 1) * size;
      if (says) { const top = Math.round(y - h * (LOOKS[name].tall ?? 1) - 22); const at = clamp(Math.round(x - long / 2), 6, w - long - 6); p.rect(at - 5, top - 4, long + 10, 18, 0.97); p.text(at, top, name.toUpperCase(), 0.04, size); }
    });
  });
  if (speaking === "Radio") { const [x, y] = [sx + 23, sy - 12]; p.glow(x + 8, y, 26, 0.35); for (let k = 0; k < 3; k += 1) for (let a = -2.2; a < -0.9; a += 0.1) p.set(x + Math.cos(a) * (18 + k * 6 + (time ? (time / 5) % 6 : 0)), y + Math.sin(a) * (18 + k * 6 + (time ? (time / 5) % 6 : 0)), 0.85); }
  if (!many) { const cx = ox - (narrow ? 44 : 84); shade(p, cx, narrow ? 400 : 372, 15, 0.4, 1.6); cat(p, cx, narrow ? 400 : 372, 2, { turn: time ? Math.sin(time / 130) : 0, blink: time % 260 > 250, time }); } else { shade(p, narrow ? 24 : 92, 402, 15, 0.4, 1.6); cat(p, narrow ? 24 : 92, 402, 2, { turn: 1, blink: time % 260 > 250, time }); }
}
/** The radio, for beside what it says. */
export function radioFace(p) {
  p.rect(0, 0, 72, 72, 0.16); p.rect(8, 22, 56, 36, 0.4); p.rect(8, 22, 56, 2, 0.75); limb(p, 50, 22, 60, 8, 2, 0.6);
  for (let i = 0; i < 6; i += 1) p.rect(14, 29 + i * 4, 26, 2, 0.85); p.disc(53, 34, 5, 0.95); p.disc(53, 48, 4, 0.7);
}
/** A team picture made small enough for its frame. */
export function small(from) {
  const p = new Light(...FRAME);
  const [x0, y0, wide, tall] = [16, 96, 418, 291];
  for (let j = 0; j < FRAME[1]; j += 1) for (let i = 0; i < FRAME[0]; i += 1) {
    const [a, b, c, d] = [x0 + (i * wide) / FRAME[0], x0 + ((i + 1) * wide) / FRAME[0], y0 + (j * tall) / FRAME[1], y0 + ((j + 1) * tall) / FRAME[1]].map(Math.floor);
    let [sum, n] = [0, 0];
    for (let y = c; y < d; y += 1) for (let x = a; x < b; x += 1) { sum += from.level[y * from.width + x]; n += 1; }
    p.level[j * FRAME[0] + i] = clamp((sum / n) * 1.25, 0, 1);
  }
  return p;
}
