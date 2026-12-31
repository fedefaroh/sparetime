// The App Store from the inside: the shop on the High Street, with its lit letters in the beam, the awning, the door and its
// bell, the valley in the window, a cat who watches the pointer, a counter for one app, and shelves for all of them.
// Artwork, so it keeps its own grays in Light and Dark. No React.
import { capitals } from "./home-lettering.js";
import { HEAD, PLINTH, SILL, beam, brushes, front, hollow, ledge, opaque, opening, plinth, shader, wall, windowOn } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const ROOMY = 118; // room for the keys that has space for the word About
export const SHELF_LIP = 13;
const LIP = SHELF_LIP;
const TABS = 26;
// The shop's lit letters, as they stand on its roof on the High Street, here in a recess in the beam.
const P = [[0, 0, 3, 14], [0, 0, 11, 3], [9, 1, 3, 7], [0, 6, 11, 3]];
const LIT = { A: [[1, 0, 10, 3], [0, 1, 3, 13], [9, 1, 3, 13], [0, 7, 12, 3]], P, S: [[1, 0, 11, 3], [0, 1, 3, 6], [1, 5, 10, 3], [9, 6, 3, 7], [0, 11, 11, 3]], T: [[0, 0, 12, 3], [4, 0, 4, 14]], O: [[1, 0, 10, 3], [0, 1, 3, 12], [9, 1, 3, 12], [1, 11, 10, 3]], R: [...P, [7, 8, 3, 3], [9, 10, 3, 4]], E: [[0, 0, 3, 14], [0, 0, 12, 3], [0, 6, 10, 3], [0, 11, 12, 3]] };
export const SIGN = "APPSTORE";
const signAt = (tight) => { const apart = tight ? 13 : 14, gap = tight ? 5 : 8; return { wide: 7 * apart + 12 + gap, x: (i) => i * apart + (i > 2 ? gap : 0) }; };
/** Where everything in the shop is, in drawn pixels. */
export function planStore(W, H) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), wide = w >= 470, h = Math.max(wide ? 330 : 318, Math.ceil(H / scale));
  if (wide) {
    const big = h >= 470 && w >= 700, box = big ? { w: 80, h: 60 } : { w: 64, h: 48 }, row = box.h + 7 + LIP;
    const rows = Math.max(1, Math.floor((h - HEAD - SILL - PLINTH - 5 - TABS - 88) / row)), inner = TABS + rows * row, sill = h - PLINTH - 5 - inner - SILL, top = sill + SILL;
    const lh = Math.min(120, inner - 92), lw = Math.round(lh * 4 / 3), side = Math.max(148, lw + 22);
    const card = { x: 7, y: top + 6, w: side, h: inner - 6 }, look = { x: card.x + Math.round((side - lw) / 2), y: card.y + 11, w: lw, h: lh };
    const shelf = { x: side + 16, y: top + TABS, w: w - side - 23, h: rows * row }, tx = card.x + 11, tw = side - 22, under = look.y + lh + 5;
    return { kind: wide ? "wide" : "narrow", roomy: tw >= ROOMY, scale, w, h, wide, sill, top, card, look, box, row, shelf, columns: Math.floor(shelf.w / (box.w + 16)), name: { x: tx, y: under, w: tw, h: 14 }, line: { x: tx, y: under + 14, w: tw, h: 22 }, keys: { x: tx, y: card.y + card.h - 33, w: tw, h: 23 },
      tabs: { x: shelf.x, y: top + 1, w: shelf.w, h: TABS - 2 }, display: { x: w - 114, y: 7, w: 108, h: 16 }, search: { x: w - 114 - 122, y: 7, w: 112, h: 16 },
      window: { x: side + 16, y: HEAD + 20, w: w - side - 16 - 122, h: sill - HEAD - 20 }, door: { x: Math.round(side / 2) - 14, w: 42 }, right: { x: w - 116, w: 110 } };
  }
  const sill = HEAD + (h >= 400 ? 88 : h >= 350 ? 66 : 52), top = sill + SILL, tall = w < 200 ? 86 : 78, card = { x: 6, y: top + 5, w: w - 12, h: tall };
  const lw = w < 176 ? 60 : 84, look = { x: card.x + 7, y: card.y + Math.round((tall - lw * 0.75) / 2), w: lw, h: lw * 0.75 }, tx = look.x + lw + 7, tw = card.x + card.w - 7 - tx;
  const shelf = { x: 5, y: card.y + tall + 4 + TABS, w: w - 10 }; shelf.h = h - PLINTH - 5 - shelf.y;
  const columns = Math.max(2, Math.floor(shelf.w / 90)), bw = Math.min(80, Math.floor((shelf.w / columns - 12) / 4) * 4), box = { w: bw, h: bw * 0.75 };
  // A row that nearly fits is made to, so no name is left half hidden. A little of the next one shows there's more.
  const rows = shelf.h / (box.h + 7 + LIP);
  if (rows > 1 && rows % 1 > 0.72) { box.h = Math.floor((shelf.h / Math.ceil(rows) - 7 - LIP) / 3) * 3; box.w = box.h / 0.75; }
  return { kind: wide ? "wide" : "narrow", roomy: tw >= ROOMY, scale, w, h, wide, sill, top, card, look, box, row: box.h + 7 + LIP, shelf, columns, name: { x: tx, y: card.y + 6, w: tw, h: 13 }, line: { x: tx, y: card.y + 19, w: tw, h: tall - 51 }, keys: { x: tx, y: card.y + tall - 30, w: tw, h: 23 },
    tabs: { x: 5, y: card.y + tall + 1, w: w - 10, h: TABS - 2 }, display: w >= 290 ? { x: w - 63, y: 7, w: 57, h: 16 } : null, search: null, window: { x: 6, y: HEAD + 17, w: w - 62, h: sill - HEAD - 17 }, door: null, right: { x: w - 53, w: 50 } };
}
/**
 * The shop. `frame(target, n, …)` fills a Uint32Array with moment n: `look` is where the pointer is, in drawn pixels, or null, and
 * `bell` counts down after something is downloaded.
 */
export function createStore(plan, part) {
  const { w, h, wide, sill, top, right, door } = plan, hour = HOUR[part], day = part === "day" || part === "morning", p = new PixelBuffer(w, h);
  const cx = Math.round(right.x + right.w / 2), glow = day ? 26 : 96, shade = shader(p, w, sill);
  const lampAt = [cx + (wide ? 34 : 0), ...(door ? [door.x + door.w + 20] : [])], lampY = HEAD + (wide ? 27 : 20);
  wall(p, w, sill, hour.wall - 4, lampAt.map((x) => [x, lampY + 26, glow, 48]));
  const wood = beam(p, w, hour, !wide, signAt(w < 230).wide), sign = signAt(w < 230);
  if (plan.display) hollow(p, plan.display.x, plan.display.y, plan.display.w, plan.display.h, 23, hour);
  if (plan.search) hollow(p, plan.search.x, plan.search.y, plan.search.w, plan.search.h, 23, hour);
  const weather = windowOn(p, plan.window, part, shade);
  if (door) {
    const y = HEAD + 17, tall = sill - y; shade(door.x + 3, y, door.w + 3, tall);
    p.rect(door.x - 1, y - 1, door.w + 2, tall + 1, 13); lay(p, door.x, y, door.w, tall, hour.wood - 26, 140, { upright: true, strength: 0.9 }); tint(p, door.x, y, 1, tall, 40); tint(p, door.x + door.w - 1, y, 1, tall, -40);
    const g = { x: door.x + 6, y: y + 6, w: door.w - 12, h: Math.min(44, tall - 22) }; p.rect(g.x - 1, g.y - 1, g.w + 2, g.h + 2, 13);
    for (let j = 0; j < g.h; j += 1) for (let i = 0; i < g.w; i += 1) p.shade(g.x + i, g.y + j, (day ? 0.72 : 0.14) - (j / g.h) * 0.1 + ((i + j) % 17 < 3 ? 0.12 : 0));
    p.outdoors(g.x, g.y, g.w, g.h, true); p.rect(door.x + door.w - 5, g.y + g.h + 4, 3, 7, 13); p.rect(door.x + door.w - 5, g.y + g.h + 4, 2, 6, 210);
  }
  // The awning's underside, striped, all along the beam.
  for (let x = 0; x < w; x += 1) {
    const pale = Math.floor(x / 11) % 2 === 0, drop = [0, 2, 3, 4, 4, 4, 4, 4, 3, 2, 0][x % 11];
    for (let y = 0; y < 8; y += 1) p.set(x, HEAD + y, stripe(pale, day, y)); for (let y = 0; y < drop; y += 1) p.set(x, HEAD + 8 + y, stripe(pale, day, 9)); p.set(x, HEAD + 8 + drop, 13);
  }
  shade(0, HEAD + 13, w, 4, 26);
  let board = null;
  if (wide) { // A plank on two chains.
    board = { x: cx - 50, y: HEAD + 24, w: 72, h: 32 }; for (const x of [board.x + 8, board.x + board.w - 9]) for (let y = HEAD + 12; y < board.y; y += 1) p.set(x + (y & 1), y, y & 1 ? 13 : 150);
    shade(board.x + 3, board.y + 3, board.w, board.h); p.rect(board.x - 1, board.y - 1, board.w + 2, board.h + 2, 13); lay(p, board.x, board.y, board.w, board.h, hour.lip - 6, 151, { knots: 1 }); tint(p, board.x, board.y, board.w, 1, 40); tint(p, board.x, board.y + board.h - 1, board.w, 1, -50);
  }
  ledge(p, w, sill, hour);
  const cat = { x: cx + (wide ? 30 : 0), y: sill };
  for (let i = -9; i < 17; i += 1) { p.set(cat.x + i, sill, 60); p.set(cat.x + i, sill + 1, hour.dark); }
  const tall = h - PLINTH - top; lay(p, 0, top, w, tall, hour.wood, 51, { strength: 0.9 }); tint(p, 0, top, w, 2, -52); tint(p, 0, top + 2, w, 1, -20);
  front(p, plan.card, hour.wood + 10, 81, wide ? 7 : 4, wide); opening(p, plan.look);
  hollow(p, plan.shelf.x, plan.shelf.y, plan.shelf.w, plan.shelf.h, hour.back, hour); plinth(p, w, h, hour);
  p.outdoors(0, sill, w, h - sill, false);
  const base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, open: p.open, display: plan.display, board, back: wood.back,
    frame(target, moment, { look = null, bell = 0, still: calm = false } = {}) {
      const n = calm ? 0 : moment; target.set(base);
      const { put, box } = brushes(target, w, h);
      weather(put, n);
      // The sign's letters come on one after another, one has a loose wire, and a light runs along them when something's downloaded.
      [...SIGN].forEach((letter, i) => { const on = calm || (moment > 4 + i * 2 && !(i === 5 && [0, 1, 4].includes(n % 151))), lift = !calm && bell > 0 && Math.abs((26 - bell) / 2 - i) < 1 ? 1 : 0; for (const [a, b, c, d] of LIT[letter]) { box(wood.title.x + sign.x(i) + a + 1, 9 + b, c, d, on ? 60 : 13); box(wood.title.x + sign.x(i) + a, 8 + b - lift, c, d, on ? 247 : 84); } });
      lampAt.forEach((at, i) => { const x = at + (calm ? 0 : Math.sin(n * 0.05 + i * 2) * 0.7); for (let y = HEAD + 12; y < lampY; y += 1) put(at, y, 13); box(x - 3, lampY, 7, 2, 13); box(x - 5, lampY + 2, 11, 2, 13); box(x - 6, lampY + 4, 13, 1, 13); box(x - 4, lampY + 5, 9, 1, day ? 204 : 247); box(x - 2, lampY + 6, 5, 1, 247); });
      if (door) { // The bell, and the card on its string.
        const swing = bell && !calm ? Math.sin(bell * 1.4) * Math.min(4, bell / 5) : 0, x = door.x + door.w / 2, y = HEAD + 24;
        box(x - 11, y + 13, 23, 11, 13); box(x - 10, y + 14, 21, 9, 236); const card = new PixelBuffer(21, 9); capitals(card, 10.5, 2, "OPEN", 200); card.pixels.forEach((v, i) => v && put(x - 10 + (i % 21), y + 14 + ((i / 21) | 0), 30));
        for (let i = 0; i < 8; i += 1) { put(x - i, y + 5 + i, 170); put(x + i, y + 5 + i, 170); }
        const bx = door.x + door.w + 5, by = HEAD + 19; box(bx, by - 5, 1, 4, 13); box(bx - 2 + swing, by - 1, 5, 2, 13); box(bx - 3 + swing, by + 1, 7, 4, 13); box(bx - 2 + swing, by + 1, 2, 3, 220); box(bx - 4 + swing, by + 5, 9, 1, 13); put(bx + swing * 1.5, by + 6, 13);
      }
      drawCat(put, box, cat.x, cat.y, n, look, calm);
    } };
}
/** What to put on the counter on a day: apps this person doesn't have first, and a different start each day. */
export function counterApps(programs, isInstalled, date, count) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  const turned = (list) => list.map((_, i) => list[(i + day * count) % list.length]);
  return [...turned(programs.filter(({ id }) => !isInstalled(id))), ...turned(programs.filter(({ id }) => isInstalled(id)))].slice(0, count);
}

const stripe = (pale, day, y) => Math.max(13, (pale ? (day ? 236 : 206) : day ? 84 : 46) - y * 5);
/** The shop's own cat, a little larger. It watches the pointer, blinks, and keeps its own time with its tail. */
function drawCat(put, box, x, floor, n, look, calm) {
  const cy = floor - 21, turn = look ? Math.max(-1, Math.min(1, (look.x - x) / 60)) : calm ? 0 : Math.sin(n * 0.035) * 0.9, nod = look ? Math.max(-1, Math.min(1, (look.y - cy) / 50)) : 0, C = 13;
  for (let j = 0; j < 17; j += 1) { const half = 4 + Math.sqrt(j) * 1.25; box(x - half, floor - 17 + j, half * 2 + 1, 1, C); if (j > 3) put(x - half, floor - 17 + j, 74); }
  const flick = calm ? 0 : Math.max(0, Math.sin(n * 0.11)) * 2.6; for (let i = 0; i < 11; i += 1) box(x + 7 + i, floor - 3 - (i > 6 ? (i - 6) * flick * 0.5 : 0), 2, 3, C);
  const hx = Math.round(x + turn * 2), hy = Math.round(cy + nod); box(hx - 6, hy - 4, 13, 9, C); box(hx - 5, hy - 5, 11, 11, C);
  for (const s of [-1, 1]) { box(hx + (s < 0 ? -6 : 3), hy - 8, 4, 4, C); box(hx + (s < 0 ? -6 : 5), hy - 10, 2, 2, C); }
  for (let i = 0; i < 4; i += 1) put(hx - 6, hy - 3 + i, 74);
  const shut = !calm && n % 47 < 2; for (const s of [-3, 3]) { const e = hx + s + Math.round(turn); if (shut) box(e - 1, hy, 3, 1, 122); else { box(e - 1, hy - 1, 3, 3, 247); box(e + (turn > 0.4 ? 0 : turn < -0.4 ? -1 : 0), hy - 1 + (nod > 0.3 ? 1 : 0), 1, 2, 13); } }
  put(hx + Math.round(turn), hy + 3, 190); put(hx - 1, floor - 1, 60); put(hx + 1, floor - 1, 60);
}
