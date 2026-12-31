// What Signal Room is worked with, let into the front of the desk: the dial's glass, the station cut open to show its rooms, a
// clock to set, and what a click might have been. No React.
import { DIAL } from "./signal-case.js";

const HALF = Math.PI / 2;
/** Where 0 on the dial is from the glass's left edge, and how far it is from there to 100. */
export const scaleOf = (w) => ({ from: 12, span: w - 24 });
/** The dial's glass, lit while a tape runs, and its needle. */
export function drawScale(p, w, h, { at, on }) {
  const { from, span } = scaleOf(w), ink = on ? 0.02 : 0.42, mid = Math.round(h * 0.6);
  p.rect(0, 0, w, h, (x, y) => (on ? 0.84 + 0.1 * Math.exp(-(((x - w / 2) / (w * 0.4)) ** 2)) - (y < 4 ? 0.2 : 0) : 0.14 - (y < 4 ? 0.08 : 0)));
  p.rect(from - 4, mid, span + 9, 1, ink);
  for (let n = 0; n <= DIAL; n += span > 170 ? 2 : 5) { const x = Math.round(from + (n / DIAL) * span), ten = n % 10 === 0; p.rect(x, mid - (ten ? 7 : 3), 1, ten ? 8 : 4, ink); }
  for (let n = 0; n <= DIAL; n += 20) { const words = String(n); p.text(Math.round(from + (n / DIAL) * span - (words.length * 4 - 1) / 2), mid - 15, words, ink); }
  const x = Math.round(from + (at / DIAL) * span); p.rect(x - 1, 3, 3, h - 3, 0); p.rect(x, 3, 1, h - 3, on ? 0.45 : 0.95); p.rect(x - 3, h - 6, 7, 6, 0); p.rect(x - 2, h - 5, 5, 4, 0.75);
}

/** The station cut open: two rooms either side of the hall, upstairs and down. Each room has its floor's edge, where its name goes. */
export function planBuilding(w, h) {
  const roof = h > 100 ? 8 : 5, hall = w > 300 ? 44 : 26, wide = Math.floor((w - hall - 6) / 2), tall = Math.floor((h - roof - 1) / 2), edge = h > 84 ? 15 : 13;
  const at = (col, floor) => { const x = 1 + col * (wide + hall + 4), y = roof + floor * tall; return { x, y, w: wide, h: tall, inside: { x: x + 1, y: y + 1, w: wide - 2, h: tall - edge - 1 }, name: { x, y: y + tall - edge, w: wide, h: edge } }; };
  return { w, h, roof, edge, hall: { x: wide + 3, y: roof, w: hall, h: tall * 2 }, rooms: [at(0, 0), at(1, 0), at(0, 1), at(1, 1)] };
}
/** An upright piano with its keys to the right or left; `pressed` is a key going down by itself. */
function upright(p, x, foot, k, lift, pressed = -1) {
  const w = Math.round(19 * k), h = Math.round(15 * k), y = foot - h, ledge = y + Math.round(h * 0.5); p.rect(x - 1, y - 1, w + 2, h + 1, 0); p.rect(x, y, w, h, 0.2 + lift * 0.18); p.rect(x, y, w, 1, 0.34 + lift * 0.36);
  p.rect(x + 2, y + 3, w - 4, Math.max(1, ledge - y - 5), 0.1 + lift * 0.12); p.rect(x - 2, ledge - 1, w + 4, 4, 0); p.rect(x - 1, ledge, w + 2, 2, 0.34 + lift * 0.62); for (let i = 2; i < w; i += 3) p.rect(x + i, ledge, 1, 1, 0);
  if (pressed >= 0) p.rect(x + 1 + pressed * 3, ledge + 1, 2, 1, 0.05);
}
function grand(p, x, foot, k, lift) {
  const w = Math.round(32 * k), y = foot - Math.round(10 * k); p.shape([[x + w * 0.3, y - 1], [x + w * 0.9, y - 12 * k], [x + w * 0.96, y - 10 * k], [x + w * 0.42, y]], 0.05); p.line(x + w * 0.3, y - 1, x + w * 0.9, y - 12 * k, 0.3 + lift * 0.4);
  p.rect(x - 1, y - 1, w + 2, Math.round(5 * k) + 2, 0); p.rect(x, y, w, Math.round(5 * k), 0.2 + lift * 0.18); p.rect(x, y, w, 1, 0.36 + lift * 0.4); p.rect(x - 3, y + 1, Math.round(9 * k), 2, 0.34 + lift * 0.6); for (const a of [2, w - 4]) p.rect(x + a, y + Math.round(5 * k), 2, foot - y - Math.round(5 * k), 0);
}
function stool(p, x, foot, k, lift) { p.rect(x, foot - Math.round(6 * k), Math.round(7 * k), 2, 0.3 + lift * 0.3); p.rect(x + 1, foot - Math.round(6 * k) + 2, 1, Math.round(6 * k) - 2, 0); p.rect(x + Math.round(7 * k) - 2, foot - Math.round(6 * k) + 2, 1, Math.round(6 * k) - 2, 0); }

const DRAW = [
  // Studio A: a grand piano and a microphone, with the tram stop under the window.
  (p, { x, y, w, h }, foot, k, lift, on, t) => {
    const wide = Math.round(w * 0.34), a = x + w - wide - 5, b = y + 4, tall = Math.round(h * 0.5); p.rect(a - 1, b - 1, wide + 2, tall + 2, 0); p.rect(a, b, wide, tall, (i, j) => 0.16 + (j - b) / tall * 0.16);
    p.line(a, b + 2, a + wide - 1, b + 2, 0.45); const post = a + wide - 4; p.rect(post, b + tall - 8, 1, 8, 0.6); p.rect(post - 1, b + tall - 9, 3, 2, 0.8);
    if (on) { const at = Math.round((((t * 13) % (wide + 60)) - 34)), deep = Math.min(tall - 4, 11); for (let i = 0; i < 28; i += 1) { const c = a + at + i; if (c < a || c >= a + wide) continue; p.rect(c, b + tall - deep, 1, deep - 1, i % 7 > 1 && i > 1 && i < 26 ? 0.05 : 0.7); for (let j = 2; j < deep - 5; j += 1) if (i % 7 > 1 && i > 1 && i < 26) p.set(c, b + tall - deep + j, 0.95); if (i === 13) p.line(c, b + 2, c, b + tall - deep, 0.5); } }
    p.rect(a + (wide >> 1), b, 1, tall, 0); p.rect(a - 3, b + tall + 1, wide + 6, 2, 0.3 + lift * 0.4);
    grand(p, x + Math.round(w * 0.12), foot, k, lift); const m = x + Math.round(w * 0.5); p.rect(m, foot - Math.round(15 * k), 1, Math.round(15 * k), 0); p.rect(m - 2, foot - 1, 5, 1, 0); p.rect(m - 1, foot - Math.round(18 * k), 3, 4, 0.5 + lift * 0.4);
  },
  // Studio B: an upright against the hall, and nobody at it.
  (p, { x, w }, foot, k, lift, on, t, alone) => { const a = x + Math.round(w * 0.26), beat = Math.floor(t * 1.1) % 7; upright(p, a, foot, k * 1.12, lift, alone && beat < 6 ? [1, 3, 4, 3, 0, 2][beat] : -1); stool(p, a + Math.round(27 * k), foot, k, lift); const s = x + w - Math.round(16 * k); p.rect(s, foot - Math.round(17 * k), Math.round(9 * k), Math.round(17 * k), 0.12 + lift * 0.1); p.rect(s, foot - Math.round(17 * k), 1, Math.round(17 * k), 0.4 * lift + 0.2); p.rect(s + Math.round(4 * k), foot - Math.round(17 * k), 1, Math.round(17 * k), 0); },
  // The canteen: tables, and the kitchen's kettle through the hatch.
  (p, { x, y, w, h }, foot, k, lift, on, t) => {
    const a = x + 5, wide = Math.round(w * 0.27), b = y + Math.round(h * 0.2), tall = Math.round(h * 0.42); p.rect(a - 1, b - 1, wide + 2, tall + 2, 0); p.rect(a, b, wide, tall, 0.5 + lift * 0.3); p.rect(a - 2, b + tall + 1, wide + 4, 2, 0.3 + lift * 0.5);
    const c = a + (wide >> 1), d = b + tall; p.rect(c - 3, d - 5, 7, 5, 0.05); p.rect(c - 1, d - 7, 3, 2, 0.05); p.rect(c + 4, d - 4, 2, 1, 0.05); if (on) for (let i = 0; i < 9; i += 1) { const up = (t * 9 + i * 2.3) % (tall - 5); p.set(c + 6 + Math.sin(up * 0.7 + i) * 1.6, d - 5 - up, 0.1 + up * 0.02); }
    upright(p, x + Math.round(w * (w < 110 ? 0.38 : 0.42)), foot, k * 0.95, lift * 0.9); const s = x + w - Math.round(24 * k), top = foot - Math.round(8 * k), shake = on && Math.sin(t * 17) > 0.4 ? 1 : 0; p.rect(s, top, Math.round(19 * k), 2, 0.4 + lift * 0.5); p.rect(s + Math.round(9 * k), top + 2, 1, foot - top - 2, 0); for (const i of [3, 12]) { p.rect(s + Math.round(i * k), top - 3 - shake * (i > 4), 4, 3, 0.95); p.rect(s + Math.round(i * k) - 1, top - 1, 6, 1, 0.6); }
  },
  // The rehearsal room: chairs and stands, with the boiler's grating in the floor.
  (p, { x, w }, foot, k, lift, on, t) => {
    const beat = on && (t * 3.2) % 1 < 0.35; upright(p, x + Math.round(w * 0.12), foot - (beat ? 1 : 0), k, lift); for (const part of [0.52, 0.7]) { const a = x + Math.round(w * part); p.rect(a, foot - Math.round(12 * k), 1, Math.round(12 * k), 0.05); p.rect(a - 2, foot - 1, 5, 1, 0.05); p.rect(a - 4, foot - Math.round(15 * k), 8, 5, 0); p.rect(a - 3, foot - Math.round(15 * k) + 1, 6, 3, 0.55 + lift * 0.4); }
    const g = x + w - Math.round(20 * k); for (let i = 0; i < 6; i += 1) p.rect(g + i * 2, foot - 1, 1, 1, beat ? 0.95 : 0.5); if (on) for (let i = 0; i < 6; i += 1) { const up = ((t * 1.6 + i / 6) % 1) * 14; p.set(g + i * 2, foot - 2 - up, 0.75 - up * 0.03); }
  },
];
/** `chosen` and `live` are rooms' numbers. `night` puts every light out but `alone`, where a piano is playing with nobody at it. */
export function drawBuilding(p, plan, { chosen = -1, live = -1, night = false, alone = false, still = false, t = 0 } = {}) {
  const { w, h, roof, hall, rooms } = plan, k = Math.max(1, Math.min(1.9, rooms[0].inside.h / 25)), beat = still ? 0 : t;
  p.rect(0, 0, w, h, 0.05); p.rect(4, 1, w - 8, roof - 1, 0.34); p.rect(4, 1, w - 8, 1, 0.6); p.rect(1, roof - 1, w - 2, 1, 0.75); for (const x of [0.2, 0.82]) p.rect(Math.round(w * x), 0, 6, roof - 1, 0.45);
  // The hall, its stairs, and the clock on the wall it shares with Studio B.
  const lamp = night ? 0.12 : 0.36; p.rect(hall.x, hall.y, hall.w, hall.h, (x, y) => lamp - ((y - hall.y) / hall.h) * 0.1); const steps = Math.floor(hall.h / 2 / 4), half = hall.y + (hall.h >> 1); for (let i = 0; i < steps; i += 1) { const x = hall.x + 2 + Math.round((i / steps) * (hall.w - 6)); p.rect(x, hall.y + hall.h - 4 * (i + 1), Math.ceil(hall.w / steps) + 1, 2, lamp + 0.3); }
  p.rect(hall.x, half, Math.round(hall.w * 0.34), 2, lamp + 0.36);
  const cx = hall.x + hall.w - 8, cy = hall.y + 10, swing = live === 1 && !still ? Math.sin(t * Math.PI) * 3 : 0; p.line(cx, cy + 6, cx + swing, cy + 15, 0.05); p.disc(cx + swing, cy + 15, 1.5, night ? 0.3 : 0.7); p.disc(cx, cy, 6.4, 0); p.disc(cx, cy, 5, night ? 0.4 : 0.95); p.line(cx, cy, cx, cy - 4, 0); p.line(cx, cy, cx - 2, cy + 1, 0);
  rooms.forEach((room, i) => {
    const { inside } = room, on = i === chosen || i === live, lift = night ? (alone && i === 1 ? 0.8 : 0) : on ? 1 : 0.42, foot = inside.y + inside.h, cx0 = inside.x + inside.w * 0.5;
    p.rect(room.x - 1, room.y, room.w + 2, room.h, 0); p.rect(inside.x, inside.y, inside.w, inside.h, (x, y) => 0.1 + lift * (0.24 + 0.24 * Math.exp(-(((x - cx0) / (inside.w * 0.42)) ** 2) - ((y - inside.y) / inside.h) ** 2)));
    p.rect(inside.x, foot - Math.round(inside.h * 0.24), inside.w, 1, 0.1 + lift * 0.16); p.rect(Math.round(cx0), inside.y, 1, 3, 0); p.rect(Math.round(cx0) - 3, inside.y + 3, 7, 1, 0); if (lift > 0.4) p.rect(Math.round(cx0) - 1, inside.y + 4, 3, 1, 0.6 + lift * 0.4);
    DRAW[i](p, inside, foot, k, lift, live === i && !still, beat, alone && i === 1 && !still);
    p.rect(room.name.x, room.name.y, room.name.w, room.name.h - 1, (x, y) => (night && !(alone && i === 1) ? 0.4 : on ? 0.98 : 0.72) - (y === room.name.y ? -0.1 : y > room.name.y + room.name.h - 4 ? 0.12 : 0));
  });
}

/** A clock's face with its hands at `minutes` past midnight. */
export function drawFace(p, size, minutes) {
  const c = (size - 1) / 2, r = c - 0.5, hand = (turn, long, thick) => { const a = turn * 4 * HALF; for (let i = -2; i <= long; i += 0.4) for (let s = -thick; s <= thick; s += 0.5) p.set(Math.round(c + Math.sin(a) * i + Math.cos(a) * s), Math.round(c - Math.cos(a) * i + Math.sin(a) * s), 0.02); };
  p.disc(c, c, r, 0); p.disc(c, c, r - 1, 0.5); p.disc(c, c, r - 3, 0.05); p.disc(c, c, r - 4, 0.93);
  for (let i = 0; i < 60; i += 1) { const a = (i / 60) * 4 * HALF, five = i % 5 === 0; if (!five && r < 40) continue; for (let k = r - (five ? 9 : 7); k < r - 5; k += 0.5) p.set(Math.round(c + Math.sin(a) * k), Math.round(c - Math.cos(a) * k), five ? 0.05 : 0.45); if (i % 15 === 0) for (let k = r - 10; k < r - 5; k += 0.5) p.set(Math.round(c + Math.sin(a) * k + Math.abs(Math.cos(a))), Math.round(c - Math.cos(a) * k + Math.abs(Math.sin(a))), 0.05); }
  hand(minutes / 720, r * 0.46, 1); hand(minutes / 60, r * 0.74, r > 34 ? 0.5 : 0); p.disc(c, c, 2, 0.02);
}

const strip = (p) => { p.rect(1, 5, 22, 14, 0); p.rect(2, 6, 20, 12, 0.93); p.rect(3, 12, 18, 1, 0.1); };
/** What each answer about the cut would look like, 24 across and 24 down. */
export const SOUNDS = {
  door(p) { p.rect(6, 1, 13, 22, 0); p.rect(7, 2, 11, 21, 0.12); p.shape([[7, 2], [14, 4], [14, 24], [7, 23]], 0.72); p.line(14, 4, 14, 23, 0); p.disc(12, 14, 1, 0); p.rect(3, 23, 19, 1, 0); },
  clicks(p) { strip(p); for (const x of [9, 13]) { p.rect(x, 8, 1, 9, 0.02); p.rect(x + 1, 10, 1, 5, 0.02); } },
  switch(p) { p.rect(4, 3, 16, 19, 0); p.rect(5, 4, 14, 17, 0.62); p.disc(11.5, 14, 4, 0); p.disc(11.5, 14, 2.6, 0.35); p.line(11, 14, 15, 6, 0); p.line(12, 14, 16, 6, 0); p.disc(15.5, 6, 2, 0); p.set(15, 5, 0.95); },
  nothing: strip,
};
