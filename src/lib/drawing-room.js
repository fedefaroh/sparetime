// Pixel Draw's place: the art room of the valley's school. The page stands on an easel by the window, finished drawings are pegged on a
// line to dry, and the pencil, the eraser, the ink and a folded sheet are on the bench. Everything's place is worked out here, in drawn pixels. No React.
import { brushes, glow, opaque, shader, wall, windowOn } from "./joinery.js";
import { HUNG } from "./making-pieces.js";
import { HEAD, along, bench, lintel, planks, shapeOf, string } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13, ROW = HUNG.h + 2;
/** `page` is the 32 by 32 cells, `lines` each string, `line` all of them together, `things` what's on the bench and `keys` the row under it. */
export function planStudio(W, H) {
  const base = shapeOf(W, H, { wide: 300, low: 192, narrow: 284 }), { scale, w, h, shape } = base, unit = scale === 2 ? 0.5 : 1;
  const cells = (room) => Math.floor(room / 32 / unit) * unit * 32;
  let page, line, win = null, keys, top, edge, stand, from = 0, long = w, floor = h;
  if (shape === "wide") {
    const half = Math.round(w * 0.5), size = Math.min(448, cells(Math.min(h - HEAD - 40, half - 26)));
    page = { x: Math.round((half - size) / 2) + 2, y: HEAD + 14 + Math.round((h - HEAD - 40 - size) * 0.3), w: size, h: size };
    from = half + 8; long = w - from; edge = 26; keys = { x: from + 8, y: h - 31, w: long - 16, h: 24 }; top = keys.y - 6 - edge; stand = 54; floor = h - 36;
    const rows = top - stand - HEAD > 146 ? 2 : 1; line = { x: from + 8, y: top - stand - 6 - ROW * rows, w: long - 18, h: ROW * rows };
    const tall = line.y - HEAD - 18; if (tall >= 34) win = { x: from + 8, y: HEAD + 9, w: long - 18, h: tall };
  } else if (shape === "low") {
    const size = cells(h - HEAD - 13); page = { x: 10, y: HEAD + 7, w: size, h: size };
    from = size + 22; long = w - from; edge = 24; keys = { x: from + 4, y: h - 27, w: long - 8, h: 23 }; top = keys.y - 3 - edge; line = { x: from + 7, y: HEAD + 3, w: long - 14, h: ROW }; stand = Math.min(38, top - line.y - ROW - 1);
  } else {
    const size = cells(Math.min(w - 14, h - HEAD - 121)); let spare = h - HEAD - 121 - size;
    edge = 24; stand = spare >= 36 ? Math.min(46, spare) : 0; spare -= stand;
    const tall = spare >= 40 ? spare - 5 : 0; if (tall) win = { x: 6, y: HEAD + 4, w: w - 12, h: tall };
    line = { x: 8, y: HEAD + 3 + (tall ? tall + 5 : 0), w: w - 16, h: ROW }; page = { x: Math.round((w - size) / 2), y: line.y + ROW + 6, w: size, h: size };
    keys = { x: 4, y: h - 27, w: w - 8, h: 23 }; top = keys.y - 3 - edge;
  }
  const things = along(4, from, long).map((box) => ({ ...box, y: top - stand, h: edge + stand }));
  const lines = Array.from({ length: Math.round(line.h / ROW) }, (_, i) => ({ x: line.x, y: line.y + i * ROW, w: line.w }));
  const middle = Math.min(w - 16, 300), notice = { x: Math.round((w - middle) / 2), y: HEAD + 8, w: middle, h: Math.min(212, h - HEAD - 16) };
  return { ...base, page, line, lines, win, keys, things, top, edge, stand, from, long, floor, notice };
}

function drawStill(plan, part) {
  const { w, h, page, line, lines, win, shape, top, edge, from, long, floor, things } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h), wide = shape === "wide";
  const shade = shader(p, w, h), rail = win ? line.y - 6 : HEAD;
  wall(p, w, h, hour.wall, [[w * 0.3, HEAD + 30, dark ? 44 : 14, w * 0.3]]);
  planks(p, 0, rail, w, h - rail, hour.back - (dark ? 26 : 2), 911);
  if (win) { lay(p, 0, rail, w, 5, hour.lip - 6, 905, { strength: 0.7 }); tint(p, 0, rail, w, 1, 40); p.rect(0, rail - 1, w, 1, INK); p.rect(0, rail + 5, w, 1, INK); tint(p, 0, rail + 6, w, 3, -40); }
  const weather = win ? windowOn(p, win, part, shade) : null;
  if (win) { lay(p, win.x - 3, win.y + win.h, win.w + 6, 4, hour.lip, 907, { strength: 0.7 }); p.rect(win.x - 3, win.y + win.h + 4, win.w + 6, 1, INK); tint(p, win.x - 3, win.y + win.h, win.w + 6, 1, 40); }
  if (wide) { // the floor
    p.rect(0, floor - 5, from, 5, INK); lay(p, 0, floor - 4, from, 3, hour.lip - 20, 903, { strength: 0.6 });
    for (let y = floor, i = 0; y < h; y += 12, i += 1) { lay(p, 0, y, from, Math.min(12, h - y), hour.wood - 34 - i * 4, 931 + i, { strength: 0.9 }); tint(p, 0, y, from, 1, -60); }
  }
  for (const one of lines) string(p, one);

  // The easel: three legs, a board, a clamp at its head and the ledge the board stands on.
  const cx = page.x + (page.w >> 1), foot = page.y + page.h, wood = hour.wood + 4;
  const leg = (x0, y0, x1, y1, thick, seed) => { for (let y = y0; y < y1; y += 1) { const x = Math.round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)); tint(p, x + thick, y + 2, 4, 1, -34); p.rect(x - 1, y, thick + 2, 1, INK); lay(p, x, y, thick, 1, wood - 12, seed); tint(p, x, y, 2, 1, 28); tint(p, x + thick - 2, y, 2, 1, -30); } };
  if (wide) {
    leg(cx - 3, HEAD, cx - 3, h - 12, 8, 941); leg(page.x + 34, page.y - 6, page.x + 10, h - 5, 8, 943); leg(page.x + page.w - 42, page.y - 6, page.x + page.w - 18, h - 5, 8, 945);
    for (const x of [page.x + 8, page.x + page.w - 20]) tint(p, x, h - 5, 22, 2, -50);
  }
  for (let i = 1; i <= 4; i += 1) { tint(p, page.x + page.w + 3 + i, page.y + 3, 1, page.h, -40 + i * 5); }
  p.rect(page.x - 4, page.y - 4, page.w + 8, page.h + 8, INK); lay(p, page.x - 3, page.y - 3, page.w + 6, page.h + 6, hour.wood - 30, 951, { strength: 0.8 }); tint(p, page.x - 3, page.y - 3, page.w + 6, 1, 46);
  p.rect(page.x - 1, page.y - 1, page.w + 2, page.h + 2, INK); p.rect(page.x, page.y, page.w, page.h, 247);
  const grip = shape === "low" ? 0 : 30; if (grip) { const y = page.y - 7; p.rect(cx - 15, y, grip, 7, INK); lay(p, cx - 14, y + 1, grip - 2, 5, hour.lip, 953); tint(p, cx - 14, y + 1, grip - 2, 1, 40); p.disc(cx, y + 3, 2, INK); p.set(cx - 1, y + 2, 232); }
  const deep = shape === "wide" ? 9 : 6, out = Math.min(12, page.x - 1); p.rect(page.x - out, foot + 2, page.w + out * 2, deep, INK); lay(p, page.x - out + 1, foot + 3, page.w + out * 2 - 2, deep - 2, hour.lip - 4, 957, { strength: 0.8 }); tint(p, page.x - out + 1, foot + 3, page.w + out * 2 - 2, 1, 44); tint(p, page.x - out + 3, foot + 2 + deep, page.w + out * 2, 3, -46);
  if (wide) { p.rect(page.x + 18, foot - 1, 15, 4, INK); p.rect(page.x + 19, foot, 13, 2, 247); p.rect(page.x + 40, foot - 1, 7, 4, INK); p.rect(page.x + 41, foot, 5, 2, 204); } // chalk ends on the ledge

  if (wide) { tint(p, from - 5, top - 12, 5, h - top + 12, -34); p.rect(from - 1, top - 13, 1, h - top + 13, INK); }
  bench(p, { x: from, y: top, w: long, deep: plan.stand ? 12 : 5, edge, cuts: things.slice(1).map(({ x }) => x) }, hour, 961);
  lay(p, from, top + edge, long, h - top - edge, hour.wood - 40, 967, { strength: 0.9 }); tint(p, from, top + edge, long, 3, -40);
  if (dark) glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, page.x + page.w * 0.5, page.y + 20, 26, w * 0.5);
  const { back, title } = lintel(p, plan, hour, ["Pixel Draw"]);
  return { p, back, title, weather };
}
let kept = null;
/** Only the weather outside the window moves. */
export function drawStudio(plan, part) {
  if (kept?.plan !== plan || kept.part !== part) kept = { plan, part, ...drawStill(plan, part) };
  const { p, back, title, weather } = kept, base = Uint32Array.from(p.pixels, opaque);
  return { width: plan.w, height: plan.h, back, title, display: plan.display, pixels: p, steady: !weather, frame(target, n = 0) { target.set(base); weather?.(brushes(target, plan.w, plan.h).put, n); } };
}
