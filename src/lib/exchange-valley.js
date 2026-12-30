// The valley's own market: a back room off the trading hall, with a blackboard, a window, a clerk behind his counter, and on
// it the paper, your book, the day and the bell. Everything's place is worked out here, in drawn pixels. No React.
import { capitals, figureRows } from "./home-lettering.js";
import { windowOn } from "./joinery.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const [CLEAR, SHADOW, INK] = [0, 1, 13];
export const THINGS = ["paper", "book", "days", "bell"];
const FRAME = 5, FRONT = 21;

/** Where things are in a room `w` by `h`. `reading` is when something's open on the board, which then takes the window's place where there's little room. */
export function planMarket(w, h, reading = false) {
  const shape = w >= 300 && h >= 170 ? "wide" : h < 170 ? "low" : "tall", thing = shape === "low" ? 28 : shape === "tall" && h < 230 ? 30 : 36;
  const inside = (outer) => ({ x: outer.x + FRAME, y: outer.y + FRAME, w: outer.w - FRAME * 2, h: outer.h - FRAME * 2 - 5 });
  if (shape === "low") {
    const side = Math.min(136, Math.round(w * 0.36)), board = { x: 5, y: 5, w: w - side - 12, h: h - 10 }, row = Math.floor((h - 4) / 2), each = side / 2;
    const cells = THINGS.map((id, i) => ({ id, x: Math.round(w - side - 2 + (i % 2) * each), y: 2 + Math.floor(i / 2) * row, w: Math.floor(each), h: row, foot: 2 + (Math.floor(i / 2) + 1) * row - 14 }));
    return { shape, w, h, thing: Math.min(thing, row - 19), board, chalk: inside(board), counters: [0, 1].map((i) => ({ x: w - side - 2, y: 2 + (i + 1) * row - 17, w: side, h: 17 })), cells, front: 14, window: null, clerk: null };
  }
  const top = h - FRONT - 5, stand = top + 4 - thing, each = w / 4;
  const cells = THINGS.map((id, i) => ({ id, x: Math.round(i * each) + 1, y: stand - 2, w: Math.floor(each) - 2, h: h - stand + 1, foot: top + 3 })), counters = [{ x: 0, y: top, w, h: h - top }];
  if (shape === "wide") {
    const side = Math.max(86, Math.min(122, Math.round(w * 0.27))), board = { x: 7, y: 6, w: w - side - 14, h: stand - 11 };
    const window = { x: w - side + 4, y: 12, w: side - 14, h: Math.max(40, Math.min(132, top - 100)) };
    return { shape, w, h, thing, board, chalk: inside(board), counters, cells, front: FRONT - 4, window, clerk: { x: Math.round(w - side - 2 + (w > 400 ? 8 : 0)), y: top - 66 } };
  }
  const strip = h >= 262 && !reading ? 62 : 0, board = { x: 4, y: 4 + strip, w: w - 8, h: stand - strip - 8 };
  return { shape, w, h, thing, board, chalk: inside(board), counters, cells, front: FRONT - 4, window: strip ? { x: 6, y: 5, w: w - 62, h: strip - 10 } : null, clerk: strip ? { x: w - 51, y: 4 + strip - 62 } : null };
}

/** The room itself, as one still picture. */
export function drawMarket(plan, part) {
  const { w, h, board, counters, window, cells, shape } = plan, hour = HOUR[part], dark = part === "evening" || part === "night", p = new PixelBuffer(w, h);
  // Boarded walls, painted, with the light from the window on them.
  const wall = dark ? hour.wall + 30 : hour.wall - 30;
  for (let x = 0, n = 0; x < w; n += 1) { const wide = 15 + ((n * 7) % 5); lay(p, x, 0, Math.min(wide, w - x), h, wall + ((n * 5) % 9) - 4, 510 + n, { upright: true, strength: 0.34 }); tint(p, x, 0, 1, h, -34); tint(p, x + 1, 0, 1, h, 16); x += wide; }
  for (let i = 0; i < 6; i += 1) { tint(p, 0, i, w, 1, -58 + i * 9); tint(p, i, 0, 1, h, -40 + i * 7); }
  const shade = (x, y, a, b) => tint(p, x, y, a, b, -44);
  if (window) {
    const f = 4;
    shade(window.x - f + 3, window.y - f + 3, window.w + f * 2, window.h + f * 2 + 3);
    p.rect(window.x - f - 1, window.y - f - 1, window.w + f * 2 + 2, window.h + f * 2 + 2, INK);
    lay(p, window.x - f, window.y - f, window.w + f * 2, f, hour.lip, 541, { strength: 0.6 }); lay(p, window.x - f, window.y + window.h, window.w + f * 2, f, hour.lip, 542, { strength: 0.6 });
    lay(p, window.x - f, window.y, f, window.h, hour.lip - 8, 543, { upright: true, strength: 0.6 }); lay(p, window.x + window.w, window.y, f, window.h, hour.lip - 14, 544, { upright: true, strength: 0.6 });
    tint(p, window.x - f, window.y - f, window.w + f * 2, 1, 34); tint(p, window.x - f, window.y + window.h + f - 1, window.w + f * 2, 1, -50);
    windowOn(p, window, part, () => {});
  }
  // The blackboard: slate in a frame, rubbed out and written on again for years, with a ledge for the chalk.
  shade(board.x + 3, board.y + 3, board.w, board.h + 2);
  p.rect(board.x - 1, board.y - 1, board.w + 2, board.h + 2, INK);
  const { x, y, w: a, h: b } = board, f = FRAME - 1, wood = hour.wood - 40;
  lay(p, x, y, a, f, wood, 521); lay(p, x, y + b - f - 2, a, f + 2, wood + 10, 522); lay(p, x, y, f, b, wood + 4, 523, { upright: true }); lay(p, x + a - f, y, f, b, wood - 6, 524, { upright: true });
  tint(p, x, y, a, 1, 44); tint(p, x, y + b - f - 2, a, 1, 52); tint(p, x, y + b - 1, a, 1, -54); tint(p, x, y + 1, 1, b - 2, 24);
  p.rect(x + f, y + f, a - f * 2, b - f * 2 - 2, 34); p.rect(x + f, y + f, a - f * 2, 1, INK); p.rect(x + f, y + f, 1, b - f * 2 - 2, INK);
  const random = seeded(77);
  for (let i = 0; i < (a * b) / 900; i += 1) { // where the duster's been
    const [sx, sy, long, tall, lean] = [x + f + random() * a, y + f + random() * b, 18 + random() * 46, 3 + random() * 6, random() - 0.5];
    for (let d = 0; d < long; d += 1) for (let e = 0; e < tall; e += 1) { const [px, py] = [Math.round(sx + d), Math.round(sy + e + d * lean * 0.4)]; if (px > x + f && px < x + a - f && py > y + f && py < y + b - f - 2 && random() < 0.5) tint(p, px, py, 1, 1, 5); }
  }
  const sill = y + b - f - 3;
  p.rect(x + 14, sill, 9, 2, 240); p.rect(x + 14, sill + 1, 9, 1, 176); p.rect(x + 27, sill, 5, 2, 222);
  p.rect(x + a - 34, sill - 3, 17, 5, INK); p.rect(x + a - 33, sill - 2, 15, 2, 122); p.rect(x + a - 33, sill, 15, 1, 214); // chalks, and the duster
  // The counter: its top, seen a little from above, and its front, where each thing's name is cut.
  counters.forEach((one, n) => {
    shade(one.x, one.y - 3, one.w, 3); p.rect(one.x, one.y - 1, one.w, 1, INK);
    lay(p, one.x, one.y, one.w, 5, hour.lip + 6, 531 + n, { strength: 0.8 }); tint(p, one.x, one.y, one.w, 1, 34); tint(p, one.x, one.y + 4, one.w, 1, -60);
    lay(p, one.x, one.y + 5, one.w, one.h - 5, hour.wood + 4, 535 + n, { knots: 2, strength: 0.9 }); tint(p, one.x, one.y + 5, one.w, 2, -40);
    if (shape === "low") p.rect(one.x - 1, one.y - 1, 1, one.h + 1, INK);
  });
  if (shape !== "low") for (const cell of cells.slice(1)) { tint(p, cell.x - 1, counters[0].y + 7, 1, FRONT - 2, -52); tint(p, cell.x, counters[0].y + 7, 1, FRONT - 2, 34); }
  p.rect(0, 0, w, 1, INK); p.rect(0, 0, 1, h, INK);
  return p;
}

/** What's behind a thing falls dark to its right and below it. */
function shadowed(p, deep = 2) {
  const { width: w, height: h, pixels } = p, solid = Uint8Array.from(pixels, (gray) => (gray > SHADOW ? 1 : 0));
  for (let y = deep; y < h; y += 1) for (let x = deep; x < w; x += 1) if (!solid[y * w + x] && solid[(y - deep) * w + x - deep]) pixels[y * w + x] = SHADOW;
  return p;
}

/** The Valley Ledger, folded, on the pile it came in with. */
export function drawPaper(size) {
  const p = new PixelBuffer(size + 8, size), w = size + 5, tall = Math.round(size * 0.72), y = size - tall - 5;
  for (let i = 0; i < 3; i += 1) { p.rect(i % 2, y + tall - 4 + i * 3, w - (i % 2), 4, INK); p.rect(1 + (i % 2), y + tall - 3 + i * 3, w - 2 - (i % 2), 2, 186 - i * 14); }
  p.rect(0, y, w, tall, INK); p.rect(1, y + 1, w - 2, tall - 2, 238); p.rect(1, y + tall - 3, w - 2, 2, 196);
  const c = w >> 1; capitals(p, c, y + 3, "LEDGER", INK);
  p.rect(3, y + 10, w - 6, 1, INK);
  const lines = tall - 16; p.rect(3, y + 12, 12, Math.max(4, lines - 1), 84); p.rect(4, y + 13, 10, 3, 163); p.line(4, y + 11 + lines, 14, y + 15, 122); // its picture
  for (let j = 0; j < lines; j += 2) p.rect(17, y + 12 + j, w - 21 - ((j * 5) % 7), 1, j ? 122 : INK);
  return shadowed(p);
}
/** Your book: cloth boards, a leather spine, and a ribbon where you left off. */
export function drawBook(size) {
  const p = new PixelBuffer(size + 8, size), w = size + 4, tall = Math.round(size * 0.78), y = size - tall - 3;
  p.rect(1, y + 2, w, tall, INK); p.rect(2, y + tall - 2, w - 2, 3, 226); p.rect(2, y + tall - 1, w - 2, 1, 150); // its pages
  p.rect(0, y, w, tall - 2, INK); p.rect(1, y + 1, w - 2, tall - 4, 72);
  for (let j = 0; j < tall - 4; j += 1) for (let i = 0; i < w - 2; i += 1) if ((i * 3 + j * 5) % 7 === 0) p.set(1 + i, y + 1 + j, 84);
  p.rect(1, y + 1, 7, tall - 4, 40); p.rect(1, y + 1, 1, tall - 4, 96); p.rect(8, y + 1, 1, tall - 4, INK); p.rect(1, y + 1, w - 2, 1, 122);
  for (const j of [4, tall - 9]) p.rect(1, y + j, 7, 1, 140);
  const c = 8 + ((w - 9) >> 1); p.rect(c - 11, y + 5, 22, 9, INK); p.rect(c - 10, y + 6, 20, 7, 226); capitals(p, c, y + 7, "BOOK", INK);
  p.rect(w - 9, y + tall - 2, 3, 6, 163); p.set(w - 8, y + tall + 3, CLEAR);
  return shadowed(p);
}
/** The day, on a pad: a leaf comes off each time the bell is rung. */
export function drawDay(size, day) {
  const p = new PixelBuffer(size + 8, size), w = size + 2, y = size - Math.round(size * 0.9), tall = size - y - 3;
  p.rect(0, y + tall - 6, w, 8, INK); p.rect(1, y + tall - 5, w - 2, 6, 110); p.rect(1, y + tall - 5, w - 2, 1, 176); // its stand
  const x = 3, a = w - 6;
  for (let i = 2; i >= 0; i -= 1) { p.rect(x + i, y + i, a, tall - 6, INK); p.rect(x + 1 + i, y + 1 + i, a - 2, tall - 8, 204 + (2 - i) * 18); }
  const small = size < 32, band = small ? 3 : 7;
  p.rect(x + 1, y + 1, a - 2, band, 23); if (!small) capitals(p, x + (a >> 1), y + 2, "DAY", 240);
  for (const i of [5, a - 7]) { p.rect(x + i, y - 2, 2, 4, INK); p.set(x + i, y - 1, 204); } // the rings it hangs from
  const digits = [...String(day)], slim = digits.length > 1, each = slim ? (digits.length > 2 ? 9 : 10) : 12, rows = (one) => figureRows(one, slim), high = rows("0").length, wide = digits.length * each - 2;
  if (!small && wide <= a - 4 && high <= tall - 16) digits.forEach((one, i) => rows(one).forEach((row, j) => [...row].forEach((on, k) => on === "#" && p.set(x + ((a - wide) >> 1) + i * each + k, y + 9 + Math.max(0, (tall - 16 - high) >> 1) + j, INK))));
  else digits.forEach((one, i) => { const thick = { 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717", 6: "74757", 7: "71122", 8: "75757", 9: "75717" }[one], from = x + ((a - digits.length * 7 + 1) >> 1); [...thick].forEach((row, j) => { for (let k = 0; k < 3; k += 1) if (row & (4 >> k)) p.rect(from + i * 7 + k * 2, y + band + (small ? 1 : 3) + j * 2, 2, 2, INK); }); });
  return shadowed(p);
}
/** The bell, brass, on its own small gallows. `lean` is how far it's swung, from -1 to 1. */
export function drawBell(size, lean = 0) {
  const w = size + 8, p = new PixelBuffer(w, size), c = (w >> 1) - 1, foot = size - 3, reach = size >> 1;
  p.rect(c - reach, foot - 4, reach * 2 + 1, 6, INK); p.rect(c - reach + 1, foot - 3, reach * 2 - 1, 4, 110); p.rect(c - reach + 1, foot - 3, reach * 2 - 1, 1, 176);
  for (const s of [-1, 1]) { const x = c + s * (reach - 4); p.rect(x - 2, 1, 5, foot - 4, INK); p.rect(x - 1, 2, 3, foot - 6, 122); p.rect(x - 1, 2, 1, foot - 6, 176); }
  p.rect(c - reach, 0, reach * 2 + 1, 6, INK); p.rect(c - reach + 1, 1, reach * 2 - 1, 4, 138); p.rect(c - reach + 1, 1, reach * 2 - 1, 1, 196);
  const tall = size - 17, half = (j) => { const t = j / tall; return t < 0.18 ? 2 + t * 18 : t < 0.7 ? 5.4 + (t - 0.18) * 4.2 : 7.6 + ((t - 0.7) / 0.3) ** 1.6 * 4.2; };
  const k = size >= 34 ? 1 : 0.8, sway = (j) => Math.round((j / tall) * lean * 5);
  p.disc(c + Math.round(sway(tall) * 1.5), 7 + tall, 2, INK); p.set(c + Math.round(sway(tall) * 1.5), 7 + tall, 122); // its tongue
  for (let j = 0; j < tall; j += 1) {
    const r = Math.round(half(j) * k), x = c + sway(j);
    for (let i = -r - 1; i <= r + 1; i += 1) {
      const t = i / (r || 1), edge = Math.abs(i) > r || j === 0 || j === tall - 1;
      p.set(x + i, 6 + j, edge ? INK : t < -0.72 ? 122 : t < -0.5 ? 204 : t < -0.22 ? 247 : t < 0.12 ? 196 : t < 0.55 ? 146 : 92);
    }
  }
  for (const j of [Math.round(tall * 0.24), Math.round(tall * 0.74)]) { const r = Math.round(half(j) * k); for (let i = -r; i <= r; i += 1) p.set(c + sway(j) + i, 6 + j, 60); }
  return shadowed(p);
}

/** The clerk, from the waist up: he's kept this board as long as anyone can remember. `blink`, and `up` a pixel as he looks up at the bell. */
export function drawClerk({ blink = false, up = 0 } = {}) {
  const p = new PixelBuffer(46, 66), c = 23, y = 4 - up, [skin, shade, shirt, fold, cloth, lit] = [212, 170, 238, 190, 58, 84];
  const row = (cx, j, half, gray) => p.rect(cx - half, j, half * 2 + 1, 1, gray);
  // his shoulders, sleeves and waistcoat
  for (let j = 38; j < 66; j += 1) { const half = Math.min(20, 9 + Math.round(Math.sqrt((j - 37) * 14))); row(c, j, half, INK); row(c, j, half - 1, shirt); }
  for (let j = 44; j < 66; j += 1) { p.rect(c + 13, j, 6, 1, fold); p.set(c - 12, j, fold); p.set(c - 13, j, INK); p.set(c + 12, j, INK); }
  for (const s of [-1, 1]) { p.rect(s < 0 ? c - 19 : c + 13, 50, 7, 3, INK); p.rect(s < 0 ? c - 18 : c + 13, 51, 6, 1, 122); } // the bands that keep his cuffs out of the ink
  for (let j = 40; j < 66; j += 1) { const open = Math.max(0, 8 - ((j - 40) >> 1)); for (const s of [-1, 1]) for (let i = open; i <= 11; i += 1) p.set(c + s * i, j, i === open ? INK : s < 0 && i > 8 ? lit : cloth); }
  for (let j = 58; j < 66; j += 4) p.set(c + 1, j, 204);
  p.line(c + 3, 60, c + 9, 58, 204);
  // his neck, collar and bow tie
  p.rect(c - 4, 32 + y - 4, 9, 9, shade); p.rect(c - 6, 38, 13, 3, INK); p.rect(c - 5, 38, 11, 2, 247);
  p.rect(c - 5, 40, 4, 5, INK); p.rect(c + 2, 40, 4, 5, INK); p.rect(c - 1, 41, 3, 3, INK); p.set(c - 4, 41, 122); p.set(c + 3, 41, 122);
  // his head
  const widths = [5, 7, 8, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9, 8, 8, 7, 6, 5, 3];
  widths.forEach((half, j) => { row(c, y + 7 + j, half + 1, INK); row(c, y + 7 + j, half, skin); p.rect(c + half - 2, y + 7 + j, 3, 1, shade); });
  p.rect(c - 5, y + 6, 11, 1, INK);
  for (const s of [-1, 1]) { p.rect(c + s * 11 - 1, y + 17, 3, 6, INK); p.rect(c + s * 11, y + 18, 1, 4, s < 0 ? skin : shade); p.rect(s < 0 ? c - 10 : c + 8, y + 12, 3, 9, 150); } // ears, and what's left of his hair
  p.rect(c - 10, y + 9, 21, 5, INK); p.rect(c - 9, y + 10, 19, 2, 96); // the shade over his eyes
  p.rect(c - 13, y + 14, 27, 3, INK); p.rect(c - 12, y + 14, 25, 1, 72); p.rect(c - 9, y + 17, 19, 1, shade);
  for (const s of [-1, 1]) { const x = c + s * 5; p.rect(x - 3, y + 18, 7, 6, INK); p.rect(x - 2, y + 19, 5, 4, blink ? skin : 240); if (blink) p.rect(x - 2, y + 21, 5, 1, 84); else p.rect(x - (up ? 0 : 1), y + (up ? 19 : 20), 2, 2, INK); }
  p.rect(c - 1, y + 20, 3, 1, INK); p.rect(c, y + 21, 2, 4, shade); p.rect(c - 1, y + 24, 3, 1, 150);
  p.rect(c - 5, y + 26, 11, 2, 122); p.rect(c - 6, y + 27, 3, 2, 122); p.rect(c + 4, y + 27, 3, 2, 122); p.rect(c - 4, y + 26, 9, 1, 163); // his moustache
  p.rect(c - 2, y + 29, 5, 1, 122);
  return p;
}

/** Coins on their edges, one after another: a stretch of them to repeat. */
export function drawCoins(tall) {
  const p = new PixelBuffer(6, tall);
  for (let i = 0; i < 6; i += 1) for (let j = 0; j < tall; j += 1) { const t = j / tall, side = [INK, 232, 190, 150, 176, 122][i]; p.set(i, j, j === 0 || j === tall - 1 ? INK : i ? Math.max(30, Math.round(side * (t < 0.25 ? 0.86 : t < 0.5 ? 1.06 : t < 0.8 ? 0.8 : 0.56))) : INK); }
  return p;
}
