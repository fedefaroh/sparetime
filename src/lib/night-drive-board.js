// The Road Maker, as a room: a drawing board with the map laid on it, and a tray of tools beside it. No React.
import { HEAD, glow } from "./joinery.js";
import { BAND, LAMP, drawer, edge, finished, keyhole, standing } from "./night-drive-room.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { lay, tint } from "./wood.js";

const GRAYS = [122, 163, 204]; // gravel
const TOOLS = {
  add(p, x, floor, room) { // lengths of road, stacked
    const long = Math.min(33, room - 4), from = x - (long >> 1); standing(p, from, long, floor); for (let k = 0; k < 3; k += 1) { const [a, b, l] = [from + [0, 3, 0][k], floor - 9 - k * 8, long - [0, 5, 1][k]]; p.rect(a - 1, b - 1, l + 2, 8, 13); p.rect(a, b, l, 6, 52 + k * 14); p.rect(a, b, l, 1, 163); for (let i = 3; i < l - 4; i += 8) p.rect(a + i, b + 3, 4, 1, 247); }
  },
  shape(p, x, floor) { // a pair of compasses
    standing(p, x - 13, 27, floor); const t = floor - 36; for (let j = 0; j < 30; j += 1) for (const s of [-1, 1]) { const a = x + s * Math.round(j * 0.4); p.rect(a - 2, t + 5 + j, 5, 1, 13); p.rect(a - 1, t + 5 + j, 3, 1, j > 24 ? 40 : s < 0 ? 204 : 122); } p.disc(x, t + 4, 5, 13); p.disc(x, t + 4, 4, 163); p.disc(x, t + 4, 1, 13); p.rect(x - 1, t - 4, 3, 5, 13); for (let a = -0.5; a <= 0.5; a += 0.04) p.set(Math.round(x + Math.sin(a) * 19), Math.round(t + 4 + Math.cos(a) * 19), 13);
  },
  beside(p, x, floor) { // trees on their stands
    for (const [c, h, g] of [[x + 8, 27, 52], [x - 5, 37, 84]]) { standing(p, c - 8, 17, floor); p.rect(c - 1, floor - 9, 3, 7, 13); p.rect(c - 6, floor - 5, 13, 3, 13); p.rect(c - 5, floor - 4, 11, 1, 163); for (let j = 0; j < h - 8; j += 1) { const a = 1 + Math.round(((j % 9) * 0.55 + j * 0.16)); p.rect(c - a - 1, floor - h + j, a * 2 + 3, 1, 13); for (let i = -a; i <= a; i += 1) p.set(c + i, floor - h + j, i < -a / 3 ? g + 60 : i > a / 2 ? g - 22 : g); } }
  },
  laid(p, x, floor, room) { // samples of what a road's laid with
    const w = room < 38 ? 8 : 11, from = x - Math.round(w * 1.5) - 1, r = seeded(5); standing(p, from, w * 3 + 2, floor); [26, 31, 24].forEach((h, k) => { const a = from + k * (w + 1); p.rect(a - 1, floor - h - 1, w + 2, h, 13); for (let j = 0; j < h - 2; j += 1) for (let i = 0; i < w; i += 1) p.set(a + i, floor - h + j, k === 0 ? (i === w >> 1 && j % 8 < 5 ? 232 : 70 + ((r() * 3) | 0) * 7) : k === 1 ? ((j % 6 === 0 || (i + (((j / 6) | 0) % 2) * 3) % 6 === 0) ? 52 : 163 + ((r() * 2) | 0) * 20) : GRAYS[(r() * 3) | 0]); p.rect(a, floor - h, w, 1, 232); });
  },
  things(p, x, floor) { // a model lighthouse, and a phone box
    standing(p, x - 14, 30, floor); for (let j = 0; j < 28; j += 1) { const a = 3 + (j >> 3), c = x - 5; p.rect(c - a - 1, floor - 30 + j, a * 2 + 3, 1, 13); for (let i = -a; i <= a; i += 1) p.set(c + i, floor - 30 + j, ((j / 7) | 0) % 2 ? (i > 1 ? 40 : 70) : i > 1 ? 190 : 243); } p.rect(x - 10, floor - 32, 11, 2, 13); p.rect(x - 8, floor - 37, 7, 5, 13); p.rect(x - 7, floor - 36, 5, 4, 247); p.rect(x - 9, floor - 39, 9, 2, 13); p.rect(x - 6, floor - 41, 3, 2, 13);
    p.rect(x + 5, floor - 22, 12, 20, 13); p.rect(x + 6, floor - 21, 10, 18, 104); for (let j = 0; j < 3; j += 1) for (let i = 0; i < 2; i += 1) p.rect(x + 7 + i * 4, floor - 18 + j * 5, 3, 4, 220); p.rect(x + 7, floor - 21, 8, 1, 232);
  },
};
/** The Road Maker: the drawing board, and its tray of tools. */
export function createBoard(plan) {
  const { w, h, board, map, shelf, pane, keys, tools, rail } = plan, p = new PixelBuffer(w, h);
  lay(p, 0, HEAD, w, h - HEAD, LAMP.wood - 10, 51, { strength: 0.9, upright: plan.wide, knots: 1 }); tint(p, 0, HEAD, w, 3, -46); tint(p, 0, HEAD + 3, w, 3, -20);
  // the board: four pale planks, with a rail along its top that the road's name is cut in
  tint(p, board.x + 4, board.y + board.h, board.w, 4, -44); p.rect(board.x - 1, board.y - 1, board.w + 2, board.h + 2, 13);
  const n = Math.max(1, Math.round(board.w / 110)); for (let i = 0; i < n; i += 1) { const a = board.x + Math.round((i * board.w) / n), b = board.x + Math.round(((i + 1) * board.w) / n); lay(p, a, board.y, b - a, board.h, LAMP.back + 6 + ((i * 37) % 12), 231 + i * 7, { upright: true, knots: i % 2, strength: 0.7 }); if (i) tint(p, a, board.y, 1, board.h, -46); }
  glow(p, { x: board.x, y: board.y, w: board.w, h: board.h }, board.x + board.w * 0.3, board.y + board.h * 0.2, 40, board.w * 0.5);
  lay(p, rail.x, rail.y, rail.w, rail.h, LAMP.lip, 241, { knots: 1, strength: 0.8 }); tint(p, rail.x, rail.y, rail.w, 1, 40); tint(p, rail.x, rail.y + rail.h - 2, rail.w, 1, -56); p.rect(rail.x, rail.y + rail.h - 1, rail.w, 1, 13); tint(p, rail.x, rail.y + rail.h, rail.w, 3, -40);
  // the sheet, with its paper edge showing round it
  const m = map; tint(p, m.x + 3, m.y + m.h, m.w, 3, -60); tint(p, m.x + m.w, m.y + 4, 3, m.h, -60); p.rect(m.x - 4, m.y - 4, m.w + 8, m.h + 8, 13); p.rect(m.x - 3, m.y - 3, m.w + 6, m.h + 6, 204); p.rect(m.x - 1, m.y - 1, m.w + 2, m.h + 2, 13); 
  // the ruler along its foot
  if (plan.ruler) { const r = plan.ruler; tint(p, r.x + 2, r.y + r.h, r.w, 2, -50); p.rect(r.x - 1, r.y - 1, r.w + 2, r.h + 2, 13); lay(p, r.x, r.y, r.w, r.h, LAMP.light, 251, { strength: 0.5 }); for (let i = 3; i < r.w - 2; i += 4) p.rect(r.x + i, r.y, 1, (i - 3) % 40 === 0 ? 6 : (i - 3) % 20 === 0 ? 4 : 2, 30); }
  if (plan.wide) { tint(p, shelf.x - 6, HEAD, 1, h, -50); tint(p, shelf.x - 5, HEAD, 1, h, 30); }
  p.rect(shelf.x - 1, shelf.y - shelf.deep - 1, shelf.w + 2, shelf.deep + BAND + 1, 13); lay(p, shelf.x, shelf.y - shelf.deep, shelf.w, shelf.deep, LAMP.dark + 34, 261, { upright: true, strength: 0.6 }); tint(p, shelf.x, shelf.y - shelf.deep, shelf.w, 4, -50); glow(p, { x: shelf.x, y: shelf.y - shelf.deep + 4, w: shelf.w, h: shelf.deep - 6 }, shelf.x + shelf.w / 2, shelf.y - 8, 50, shelf.w * 0.4);
  edge(p, shelf.x, shelf.y, shelf.w, BAND, 27); tools.forEach(({ id, cx, w: slot }) => TOOLS[id](p, cx, shelf.y, slot));
  drawer(p, pane, 77); Object.values(keys).forEach((key) => keyhole(p, key)); keyhole(p, rail.key); 
  return finished(p, plan);
}
