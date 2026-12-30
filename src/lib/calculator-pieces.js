// The moving parts of Calculator's adding machine, and the things beside it: a key, the number wheels, the handle, the roll
// of paper, a bill on its spike, the scales and the day in blocks. 0 is clear, 1 is shadow. No React.
import { capitals, figureRows } from "./home-lettering.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const [CLEAR, SHADOW, INK] = [0, 1, 13];
export const TONE = { digit: 236, work: 178, op: 72, main: 23 }; // the caps: numbers, the ones that change them, and the ones that do sums

// The signs, moulded into their caps: boxes in a square of eleven.
const SIGNS = {
  "+": [[0, 4, 11, 3], [4, 0, 3, 11]], "−": [[0, 4, 11, 3]], "=": [[0, 2, 11, 3], [0, 7, 11, 3]], "÷": [[0, 4, 11, 3], [4, 0, 3, 3], [4, 8, 3, 3]], "±": [[1, 3, 9, 2], [4, 0, 3, 8], [1, 9, 9, 2]],
  "×": Array.from({ length: 9 }, (_, i) => [[i, i + 1, 3, 1], [8 - i, i + 1, 3, 1]]).flat(),
};
export const hasSign = (label) => Object.hasOwn(SIGNS, label);

/** A key's cap: a dished top, and the side of it you see below. One that's `held` down is lit, so it's plain which sum is waiting. */
export function drawCap(w, h, tone, sign = "", held = false) {
  const p = new PixelBuffer(w, h), gray = held ? 240 : TONE[tone], light = gray > 120, skirt = 3;
  p.rect(0, 0, w, h, INK); p.rect(1, 1, w - 2, h - 2, light ? gray - 74 : Math.max(16, gray - 34)); // the side
  p.rect(1, 1, w - 2, h - 1 - skirt, gray);
  p.rect(1, 1, w - 2, 1, Math.min(247, gray + (light ? 20 : 74))); p.rect(1, 1, 1, h - 1 - skirt, Math.min(247, gray + (light ? 12 : 44)));
  tint(p, 3, 3, w - 6, 1, light ? -26 : -14); tint(p, 3, 3, 1, h - skirt - 6, light ? -16 : -10); tint(p, 3, h - skirt - 4, w - 6, 1, light ? 12 : 26); // the dish a finger sits in
  for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) p.set(x, y, INK);
  for (const [x, y, a, b] of SIGNS[sign] ?? []) p.rect(((w - 11) >> 1) + x, ((h - 13) >> 1) + y, a, b, light ? INK : 247);
  return p;
}

const MARKS = { "−": [[2, 6, 6, 2]], "+": [[2, 6, 6, 2], [4, 4, 2, 6]], e: [[1, 4, 6, 2], [0, 5, 2, 7], [1, 11, 7, 2], [6, 5, 2, 3], [0, 7, 8, 2]] };
const THIN = new Set([",", "."]);
/** How wide a wheel is, and the narrow place for a point or a comma, in a window this wide. */
const wheelsIn = (w) => (w >= 208 ? { wide: 14, thin: 6, slim: false } : { wide: w >= 150 ? 10 : 9, thin: w >= 150 ? 5 : 4, slim: true });
/** The places from the right: what each shows, and where. The wheels that aren't needed are blank. */
export function wheelPlaces(text, w) {
  const { wide, thin } = wheelsIn(w), places = [];
  let x = w - 3;
  for (const mark of [...text].reverse()) { const a = THIN.has(mark) ? thin : wide; x -= a; places.push({ mark, x, w: a }); }
  while (x - wide >= 2) { x -= wide; places.push({ mark: "", x, w: wide }); }
  if (x > 2) places.push({ mark: "", x: 2, w: x - 2 }); // the edge of one more
  return places;
}
/** The wheels behind the glass, on their way from what they said to what they say. `turn` is how far they've got, from 0 to 1. */
export function drawWheels(w, h, { text, from = text, turn = 1, shut = false }) {
  const p = new PixelBuffer(w, h), { slim } = wheelsIn(w), top = Math.round((h - 13) / 2);
  p.rect(0, 0, w, h, shut ? 23 : INK);
  if (shut) return p;
  const before = wheelPlaces(from, w);
  wheelPlaces(text, w).forEach(({ mark, x, w: a }, i) => {
    const flat = THIN.has(mark);
    for (let y = 1; y < h - 1; y += 1) { const away = Math.abs(y - (h - 1) / 2) / (h / 2); p.rect(x, y, a - (flat ? 0 : 1), 1, !mark ? (away > 0.86 ? 52 : away > 0.7 ? 84 : away > 0.5 ? 122 : 146) : flat ? 196 : away > 0.86 ? 104 : away > 0.7 ? 178 : away > 0.5 ? 220 : 240); }
    const ink = (sign, dy) => {
      const put = (px, py, b, c) => { for (let j = 0; j < c; j += 1) if (top + py + j + dy > 0 && top + py + j + dy < h - 1) p.rect(x + px, top + py + j + dy, b, 1, INK); };
      if (sign === ".") put((a >> 1) - 1, 10, 2, 3); else if (sign === ",") { put((a >> 1) - 1, 10, 2, 3); put((a >> 1) - 1, 13, 1, 2); }
      else if (MARKS[sign]) for (const [mx, my, b, c] of MARKS[sign]) put(mx + (slim ? 0 : 2), my, b, c);
      else if (sign) figureRows(sign, slim).forEach((row, j) => [...row].forEach((on, k) => on === "#" && put(k + (slim ? 0 : 1), j, 1, 1)));
    };
    const was = before[i]?.mark ?? "";
    if (was === mark || turn >= 1 || flat || THIN.has(was)) ink(mark, 0);
    else { const by = Math.round(turn * h); ink(was, -by); ink(mark, h - by); }
  });
  return p;
}

/** The handle at the side. `pull` is how far down it is, from 0 to 1. */
export function drawHandle(w, h, { pull }) {
  const p = new PixelBuffer(w, h), x = 12, foot = h - 10, knob = Math.round(9 + pull * (h - 30));
  p.rect(x - 2, Math.min(knob, foot), 5, Math.abs(foot - knob) + 4, INK); p.rect(x - 1, Math.min(knob, foot), 3, Math.abs(foot - knob) + 3, 163); p.rect(x - 1, Math.min(knob, foot), 1, Math.abs(foot - knob) + 3, 232);
  p.disc(x, foot, 7, INK); p.disc(x, foot, 5, 122); p.disc(x, foot, 2, INK); p.rect(x - 3, foot - 4, 4, 1, 220);
  p.disc(x, knob, 8, INK); p.disc(x, knob, 6, 40); p.rect(x - 4, knob - 4, 4, 2, 186); p.rect(x - 5, knob - 2, 2, 2, 104);
  return p;
}

const PAPER = { morning: 240, day: 244, evening: 228, night: 222 };
/** The roll, torn along its top, bending away as it goes up. */
export function drawRoll(w, h, part) {
  const p = new PixelBuffer(w, h), random = seeded(17), gray = PAPER[part], wide = w - 3;
  for (let x = 0; x < wide; x += 1) {
    const tooth = [2, 1, 0, 1][x % 4];
    for (let y = tooth; y < h; y += 1) p.set(x, y, y === tooth || !x || x === wide - 1 ? INK : y < tooth + 3 ? gray - 34 : y < tooth + 7 ? gray - 14 : random() > 0.985 ? gray - 12 : gray);
  }
  for (let y = 4; y < h; y += 1) p.rect(wide, y, 3, 1, SHADOW);
  return p;
}

const shade = (p, by) => { const from = Uint8Array.from(p.pixels), { width: w, height: h } = p; for (let y = by; y < h; y += 1) for (let x = by; x < w; x += 1) if (from[y * w + x] === CLEAR && from[(y - by) * w + x - by] > SHADOW) p.pixels[y * w + x] = SHADOW; return p; };
const block = (p, x, y, w, h, gray, seed) => { p.rect(x, y, w, h, INK); lay(p, x + 1, y + 1, w - 2, h - 2, gray, seed, { strength: 0.8 }); tint(p, x + 1, y + 1, w - 2, 1, 44); tint(p, x + 1, y + h - 2, w - 2, 1, -40); };

/** Bills on a spike. */
export function drawSpike(w, h, part) {
  const p = new PixelBuffer(w, h), s = w > 44 ? 2 : 1, cx = (w >> 1) - 1, floor = h - 3, base = 7 * s, tall = Math.min(h - 6, 34 * s), wide = Math.min(w - 8, 25 * s);
  block(p, cx - 9 * s, floor - 4 * s, 18 * s + 1, 4 * s, HOUR[part].wood - 40, 811);
  const point = floor - tall; p.rect(cx, point, 1, tall - 4 * s, INK); if (s > 1) p.rect(cx + 1, point + 3, 1, tall - 11, 186);
  [0, 1, 2].forEach((i) => {
    const y = floor - base - 5 * s - i * 5 * s, x = cx - (wide >> 1) + [1, -2, 2, -1][i] * s, lean = [0, 1, -1, 0][i];
    for (let k = 0; k < wide; k += 1) { const dy = Math.round((k / wide) * lean * 2 * s); p.rect(x + k, y + dy, 1, 5 * s, INK); p.rect(x + k, y + dy + 1, 1, 5 * s - 2, k === 0 || k === wide - 1 ? INK : i % 2 ? 220 : 244); }
    p.rect(x + 3 * s, y + 2 * s, wide - 9 * s, 1, 104);
  });
  p.rect(cx, point, 1, floor - base - 15 * s - point + 2 * s, INK);
  return shade(p, s + 1);
}

/** A pair of scales, level. */
export function drawScales(w, h, part) {
  const p = new PixelBuffer(w, h), s = w > 44 ? 2 : 1, cx = (w >> 1) - 1, floor = h - 3, tall = Math.min(h - 6, 32 * s), top = floor - tall, reach = Math.min((w >> 1) - 6 * s, 13 * s + (s > 1 ? 1 : 0)), pan = 5 * s, drop = Math.round(tall * 0.52);
  block(p, cx - 8 * s, floor - 4 * s, 16 * s + 1, 4 * s, HOUR[part].wood - 40, 821);
  p.rect(cx - s, top + 2 * s, s * 2 + 1, tall - 6 * s, INK); if (s > 1) p.rect(cx - 1, top + 5, 1, tall - 14, 204); p.disc(cx, top + s, s + 1, INK); p.set(cx, top + s, 220);
  p.rect(cx - reach, top + 4 * s, reach * 2 + 1, s + 1, INK); if (s > 1) p.rect(cx - reach + 1, top + 4 * s + 1, reach * 2 - 1, 1, 186);
  for (const side of [-1, 1]) { const x = cx + side * reach, y = top + 4 * s + drop; p.line(x, top + 5 * s, x - pan, y, 52); p.line(x, top + 5 * s, x + pan, y, 52); for (let j = 0; j < 3 * s; j += 1) { const a = pan + 1 - Math.round((j * j) / (s * 3)); p.rect(x - a, y + j, a * 2 + 1, 1, INK); if (j && j < 3 * s - 1) p.rect(x - a + 1, y + j, a * 2 - 1, 1, j === 1 ? 220 : 146); } }
  return shade(p, s + 1);
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** Today, set in two wooden blocks on a stand. */
export function drawBlocks(w, h, { month, day }, part) {
  const p = new PixelBuffer(w, h), big = w > 44, cx = (w >> 1) - 1, floor = h - 3, side = big ? 23 : 13, wood = HOUR[part].lip, y = floor - (big ? 15 : 10) - side + 1;
  block(p, cx - side - 4, floor - (big ? 15 : 10), side * 2 + 9, big ? 15 : 10, HOUR[part].wood - 34, 831);
  p.rect(cx - 8, floor - (big ? 11 : 8), 17, 7, INK); capitals(p, cx + 0.5, floor - (big ? 10 : 7), MONTHS[month], 232);
  [...String(day).padStart(2, "0")].forEach((digit, i) => {
    const x = cx - side + i * side + (i ? 1 : 0); block(p, x, y, side, side, wood, 841 + i);
    const rows = figureRows(digit, true); if (big) rows.forEach((row, j) => [...row].forEach((on, k) => on === "#" && p.set(x + 8 + k, y + 5 + j, INK))); else smallFigure(p, x + 3, y + 2, digit);
  });
  return shade(p, big ? 3 : 2);
}
/** A figure for the smallest blocks, three by five, doubled. */
function smallFigure(p, x, y, digit) {
  const rows = { 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71122", 8: "75757", 9: "75717" }[digit];
  [...rows].forEach((row, j) => { for (let k = 0; k < 3; k += 1) if (row & (4 >> k)) p.rect(x + k * 2, y + j * 2 - (j > 2 ? 1 : 0), 2, j === 2 ? 1 : 2, INK); });
}

/** The machine itself, small, for when something else is in front of it. */
export function drawMachineSmall(w, h) {
  const p = new PixelBuffer(w, h), cx = (w >> 1) - 1, floor = h - 3;
  p.rect(cx - 7, floor - 28, 14, 14, INK); p.rect(cx - 6, floor - 27, 12, 13, 240); for (const [y, a] of [[24, 8], [21, 5], [18, 7]]) p.rect(cx - 4, floor - y, a, 1, 84);
  p.rect(cx - 12, floor - 17, 24, 17, INK); p.rect(cx - 11, floor - 16, 22, 15, 96); p.rect(cx - 11, floor - 16, 22, 1, 163); p.rect(cx - 9, floor - 14, 18, 3, 232);
  for (let j = 0; j < 3; j += 1) for (let i = 0; i < 5; i += 1) p.rect(cx - 9 + i * 4, floor - 9 + j * 3, 2, 2, i > 2 ? INK : 232);
  return shade(p, 2);
}
