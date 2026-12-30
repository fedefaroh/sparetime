// Pattern Maker's place: the print room beside the school's art room. The block being cut lies in its iron bed, and what it prints runs
// off a roller down the wall beside it. Everything's place is worked out here, in drawn pixels. No React.
import { glow, opaque } from "./joinery.js";
import { HUNG } from "./making-pieces.js";
import { HEAD, along, bench, lintel, planks, shapeOf, string } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13, ROW = HUNG.h + 2;
/** `block` is the 8 by 8 cells, `paper` what's printed (a cell of it is `print` pixels), `line` the patterns kept, and `sheet` where a drawing is looked at. */
export function planPrint(W, H) {
  const base = shapeOf(W, H, { wide: 300, low: 192, narrow: 340 }), { w, h, shape } = base;
  let block, paper, line, keys, things, top, edge, stand, print, sheet;
  if (shape === "wide") {
    edge = 26; top = h - 6 - edge; stand = 54; keys = { h: 24, y: top - stand - 30 };
    const cell = Math.floor(Math.min(keys.y - HEAD - 26, w * 0.36) / 8), size = cell * 8, room = keys.y - HEAD - 8, x = Math.max(size + 52, 234), left = Math.round((x - 52 - size) / 2);
    block = { x: 20 + left, y: HEAD + 12 + Math.max(0, Math.round((room - size - 16) / 2)), w: size, h: size }; keys = { ...keys, x: 12 + left, w: size + 16 };
    line = { x, y: top - stand - 4 - ROW, w: w - x - 18, h: ROW }; paper = { x, y: HEAD + 16, w: w - x - 16, h: line.y - HEAD - 24 };
    print = Math.max(2, Math.round(paper.h / 70)); things = along(6, 0, w).map((box) => ({ ...box, y: top - stand, h: edge + stand }));
    sheet = { x: 8, y: HEAD + 4, w: Math.max(size + 28, 214), h: top - HEAD - 5 };
  } else if (shape === "low") {
    const size = Math.floor((h - HEAD - 17) / 8) * 8, x = size + 30; block = { x: 11, y: HEAD + 9, w: size, h: size };
    edge = 24; stand = 0; keys = { x: x + 1, y: h - 26, w: w - x - 6, h: 23 }; top = keys.y - 2 - edge; line = { x: x + 4, y: top - ROW - 1, w: w - x - 12, h: ROW }; paper = { x: x + 2, y: HEAD + 7, w: w - x - 8, h: line.y - HEAD - 10 };
    print = 2; things = along(6, x - 5, w - x + 5).map((box) => ({ ...box, y: top, h: edge })); sheet = { x: 1, y: HEAD + 1, w: x - 7, h: h - HEAD - 2 };
  } else {
    edge = 24; stand = 0; keys = { x: 4, y: h - 27, w: w - 8, h: 23 }; top = keys.y - 3 - edge * 2; line = { x: 8, y: top - ROW - 5, w: w - 16, h: ROW };
    const room = line.y - HEAD - 34, size = Math.floor(Math.min(w - 36, room * 0.62) / 8) * 8, tall = room - size;
    paper = { x: 8, y: HEAD + 9, w: w - 16, h: tall }; block = { x: Math.round((w - size) / 2), y: paper.y + tall + 13, w: size, h: size };
    print = 2; things = [0, 1].flatMap((r) => along(3, 0, w).map((box) => ({ ...box, y: top + r * edge, h: edge }))); sheet = { x: 2, y: block.y - 9, w: w - 4, h: h - block.y + 7 };
  }
  const middle = Math.min(w - 16, 300), notice = { x: Math.round((w - middle) / 2), y: HEAD + 8, w: middle, h: Math.min(212, h - HEAD - 16) };
  return { ...base, block, paper, print, line, keys, things, top, edge, stand, sheet, notice };
}

function drawStill(plan, part) {
  const { w, h, block, paper, line, shape, top, edge, stand, things } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h), wide = shape === "wide";
  planks(p, 0, HEAD, w, h - HEAD, hour.back - (dark ? 34 : 8), 1011); tint(p, 0, HEAD, w, 5, -30);
  // The roller, and the paper coming off it.
  const bar = { x: paper.x - 7, y: paper.y - 8, w: paper.w + 14 };
  for (let i = 1; i < 5; i += 1) tint(p, paper.x + paper.w + i, paper.y + 4, 1, paper.h, -44 + i * 6);
  tint(p, paper.x + 4, paper.y + paper.h + 1, paper.w, 3, -40);
  p.rect(bar.x + 3, bar.y, bar.w - 6, 9, INK); [146, 232, 247, 226, 186, 146, 104].forEach((gray, j) => p.rect(bar.x + 4, bar.y + 1 + j, bar.w - 8, 1, gray));
  for (const x of [bar.x, bar.x + bar.w - 5]) { p.rect(x, bar.y - 1, 5, 11, INK); p.rect(x + 1, bar.y, 3, 9, 84); p.rect(x + 1, bar.y, 1, 9, 186); }
  p.rect(paper.x - 1, paper.y, paper.w + 2, paper.h + 1, INK); p.rect(paper.x, paper.y, paper.w, paper.h, 247);
  string(p, line);

  // The bed: iron, with a screw at each corner to hold the block.
  const rim = wide ? 9 : 7, bed = { x: block.x - rim, y: block.y - rim, w: block.w + rim * 2, h: block.h + rim * 2 };
  for (let i = 1; i <= 5; i += 1) { tint(p, bed.x + bed.w - 1 + i, bed.y + 5, 1, bed.h - 5, -46 + i * 5); tint(p, bed.x + 5, bed.y + bed.h - 1 + i, bed.w, 1, -46 + i * 5); }
  p.rect(bed.x, bed.y, bed.w, bed.h, INK); p.rect(bed.x + 1, bed.y + 1, bed.w - 2, bed.h - 2, 92); p.rect(bed.x + 1, bed.y + 1, bed.w - 2, 2, 163); p.rect(bed.x + 1, bed.y + 1, 1, bed.h - 2, 146); p.rect(bed.x + 1, bed.y + bed.h - 3, bed.w - 2, 2, 52);
  for (const x of [bed.x + 4, bed.x + bed.w - 5]) for (const y of [bed.y + 4, bed.y + bed.h - 5]) { p.disc(x, y, 2, INK); p.disc(x, y, 1, 204); p.set(x + 1, y + 1, 84); }
  p.rect(block.x - 1, block.y - 1, block.w + 2, block.h + 2, INK); p.rect(block.x, block.y, block.w, block.h, 60);

  const first = things[0], across = shape === "narrow" ? 3 : 6, cuts = things.slice(1, across).map(({ x }) => x), box = { x: first.x, w: w - first.x };
  bench(p, { ...box, y: top, deep: stand ? 13 : 4, edge, cuts }, hour, 1031);
  if (shape === "narrow") bench(p, { ...box, y: top + edge, deep: 0, edge, cuts }, hour, 1041);
  const under = top + edge * (shape === "narrow" ? 2 : 1); if (under < h) { lay(p, box.x, under, box.w, h - under, hour.wood - 40, 1051, { strength: 0.9 }); tint(p, box.x, under, box.w, 2, -40); }
  if (dark) glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, block.x + block.w * 0.6, block.y, 26, w * 0.5);
  const { back, title } = lintel(p, plan, hour, ["Pattern Maker", "Patterns"]);
  return { p, back, title };
}
let kept = null;
export function drawPrint(plan, part) {
  if (kept?.plan !== plan || kept.part !== part) kept = { plan, part, ...drawStill(plan, part) };
  const { p, back, title } = kept, base = Uint32Array.from(p.pixels, opaque);
  return { width: plan.w, height: plan.h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); } };
}
