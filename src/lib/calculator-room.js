// Calculator's place: the counter of the valley's hardware shop, with a wall of small drawers behind it. An old adding machine
// stands on it with its paper climbing out, and beside it are the bill on its spike, the scales and the day in blocks. Everything's place is worked out here, in drawn pixels. No React.
import { spell } from "./home-lettering.js";
import { HEAD, beam, front, glow, hollow, opaque } from "./joinery.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const NAME = [spell("Calculator", 3), spell("Calculator", 1)], SLIM = spell("Calculator", 1, true);
const INK = 13;
export const GAP = 3; // between keys
/** Which key is where, by its label. The same order on every screen but a phone on its side, which has no height for five rows. */
export const ROWS = {
  five: [["MC", "MR", "M+", "Undo", "Undo"], ["7", "8", "9", "÷", "C"], ["4", "5", "6", "×", "±"], ["1", "2", "3", "−", "%"], ["0", ".", "Del", "+", "="]],
  four: [["MC", "MR", "7", "8", "9", "÷"], ["M+", "Undo", "4", "5", "6", "×"], ["C", "±", "1", "2", "3", "−"], ["%", "Del", "0", ".", "=", "+"]],
};

/** `paper` is as far as the roll can climb, `body` the part with the keys, `side` the part the paper comes out of, `glass` the wheels, `sheet` where a helper is written, and `bench` the four things to pick up. */
export function planCounter(W, H) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), tallest = Math.ceil(H / scale);
  const shape = w >= 470 && tallest >= 290 ? "wide" : w >= 380 && tallest < 290 ? "low" : "narrow", wide = shape === "wide", low = shape === "low", tight = w < 180;
  const edge = wide ? 24 : 23, stand = wide ? 8 : low ? 0 : tallest >= 370 ? 34 : 0, h = Math.max(tallest, wide ? 290 : low ? 197 : 296), floor = h - edge - stand;
  const rows = low ? ROWS.four : ROWS.five, across = rows[0].length, plan = { kind: wide ? "wide" : "narrow", shape, tight, scale, w, h, wide: w >= 470, edge, stand, floor, rows };
  let paper, body, side, glass, tear, memory = null, keys, handle = null, objects = null, sheet;
  const strip = wide ? 16 : low ? 11 : 13; // over the wheels: what's in memory, and the sum so far
  if (shape === "narrow") {
    const all = Math.min(w - 8, 250), x = Math.round((w - all) / 2), tall = Math.max(22, Math.min(27, Math.floor((floor - HEAD - 150) / 5))), glassH = tall > 23 ? 36 : 32;
    const deep = 9 + glassH + 4 + tall * 5 + GAP * 4 + 6, y = floor - deep;
    body = { x, y, w: all, h: deep }; side = { x: x + all - 32, y: y - 27, w: 32, h: 28 }; tear = { x: side.x + 4, y: side.y + 4, w: 25, h: 23 };
    glass = { x: x + 6, y: y + 9, w: all - 12, h: glassH }; keys = { x: x + 6, y: glass.y + glassH + 4, w: all - 12, h: tall * 5 + GAP * 4 };
    paper = { x: x + 5, y: HEAD + 4, w: all - 41, h: y - HEAD - 1 }; const top = Math.max(HEAD + 40, floor - 222); sheet = { x: x - 1, y: top, w: all + 3, h: floor - top };
  } else {
    const all = Math.min(w - (wide ? 28 : 8), 720), x = Math.round((w - all) / 2), roll = wide ? Math.round(all * 0.24) : 128, wheels = wide ? Math.round(all * 0.385) : all - roll - 22;
    const tall = wide ? Math.max(24, Math.min(33, Math.floor((floor - HEAD - 110) / 6))) : 22, glassH = wide ? 44 : 30, gap = low ? 2 : GAP, count = rows.length;
    const keysH = tall * count + gap * (count - 1), deep = (wide ? 9 : 4) + glassH + (wide ? 7 : 3) + keysH + (wide ? 11 : 4), low2 = wide ? 88 : 60;
    side = { x, y: floor - low2, w: roll + 14, h: low2 }; body = { x: x + roll + 12, y: floor - deep, w: wheels + 14, h: deep };
    glass = { x: body.x + 7, y: body.y + (wide ? 9 : 4), w: wheels, h: glassH }; keys = { x: glass.x, y: glass.y + glassH + (wide ? 7 : 3), w: wheels, h: keysH };
    paper = { x: x + 8, y: HEAD + (wide ? 10 : 3), w: roll, h: side.y - HEAD - (wide ? 6 : -1) };
    memory = { x: x + 8, y: side.y + (wide ? 15 : 9), w: roll, h: wide ? 24 : 18 }; tear = { x: x + 8, y: side.y + (wide ? 49 : 32), w: roll, h: wide ? 28 : 23 };
    const top = wide ? Math.min(body.y - 3, Math.max(HEAD + 10, floor - 236)) : HEAD + 1; sheet = { x: body.x - 2, y: top, w: body.w + 5, h: floor - top + (wide ? 2 : 0) };
    if (wide) { const right = body.x + body.w; handle = { x: right - 3, y: floor - 158, w: 24, h: 128 }; objects = { x: right + 21, w: x + all - right - 21 }; }
  }
  const col = (n) => Math.round((n * (keys.w + GAP)) / across), gapY = low ? 2 : GAP, tall = (keys.h - gapY * (rows.length - 1)) / rows.length, places = {};
  rows.forEach((row, j) => row.forEach((label, i) => { const from = keys.x + col(i), to = keys.x + col(i + 1) - GAP; places[label] = places[label] ? { ...places[label], w: to - places[label].x } : { x: from, y: keys.y + j * (tall + gapY), w: to - from, h: tall }; }));
  const long = Math.min(w - 4, 560), from = Math.round((w - long) / 2), top = h - edge;
  const bench = objects ? [{ x: side.x, y: top, w: body.x + body.w - side.x, h: edge }, ...[0, 1, 2].map((i) => { const a = Math.round(objects.x + (i * objects.w) / 3), b = Math.round(objects.x + ((i + 1) * objects.w) / 3); return { x: a, y: top - 84, w: b - a, h: edge + 84 }; })]
    : [0, 1, 2, 3].map((i) => { const a = Math.round(from + (i * long) / 4), b = Math.round(from + ((i + 1) * long) / 4); return { x: a, y: top - stand, w: b - a, h: edge + stand }; });
  const display = w >= 290 ? (w >= 470 ? { x: w - 114, y: 7, w: 108, h: 16 } : { x: w - 63, y: 7, w: 57, h: 16 }) : null;
  return { ...plan, strip, paper, body, side, glass, keys, places, tear, memory, handle, sheet, bench, display, thing: objects ? Math.min(74, Math.floor(objects.w / 3) - 2) : Math.max(0, stand - 2), docks: w >= 640 ? { x: 232, y: 5, w: w - 114 - 242, h: 20 } : null };
}

/** Enamel over cast metal, with its corners rounded and light from the upper left. */
function cast(p, { x, y, w, h }, gray, round, seed) {
  const random = seeded(seed), inset = (j) => { const n = Math.min(j, h - 1 - j); return n < round ? Math.round(round - Math.sqrt(round * round - (round - n - 0.5) ** 2)) : 0; };
  for (let j = 0; j < h; j += 1) {
    const cut = j > h / 2 ? Math.min(2, inset(j)) : inset(j);
    for (let i = cut; i < w - cut; i += 1) {
      const rim = i === cut || i === w - 1 - cut || !j || j === h - 1 || (inset(j) !== inset(j - 1) && j < h / 2 && (i < inset(j - 1) || i >= w - inset(j - 1)));
      const lit = j === 1 || j === 2 ? 58 : i <= cut + 1 ? 30 : j >= h - 4 ? -34 : i >= w - cut - 3 ? -30 : 0;
      p.set(x + i, y + j, rim ? INK : Math.max(20, gray + lit + (random() > 0.86 ? (random() > 0.5 ? 6 : -7) : 0)));
    }
  }
}
const shadow = (p, { x, y, w, h }, by) => { for (let i = 1; i <= by; i += 1) { tint(p, x + w - 1 + i, y + by, 1, h - by, -46 + i * 4); tint(p, x + by, y + h - 1 + i, w, 1, -46 + i * 4); } };
const screw = (p, x, y) => { p.disc(x, y, 2, INK); p.disc(x, y, 1, 178); p.set(x - 1, y - 1, 232); p.set(x + 1, y + 1, 84); };

function drawer(p, box, hour, seed) {
  const { x, y, w, h } = box, random = seeded(seed + 3);
  front(p, box, hour.back - 22 + ((seed * 29) % 13) - 6, 700 + seed * 5, 3, false);
  const cw = Math.min(20, w - 14), cx = x + ((w - cw) >> 1), cy = y + 5;
  p.rect(cx - 1, cy - 1, cw + 2, 9, INK); p.rect(cx, cy, cw, 7, seed % 5 === 2 ? 186 : 226); tint(p, cx - 1, cy + 8, cw + 2, 1, 34);
  if (seed % 4 === 1) for (const i of [0, 1, 2]) { p.rect(cx + 3 + i * 5, cy + 1, 3, 1, 40); p.rect(cx + 4 + i * 5, cy + 2, 1, 4, 40); } // nails
  else if (seed % 4 === 2) for (const i of [0, 1]) { p.rect(cx + 3 + i * 7, cy + 2, 4, 3, 40); p.set(cx + 4 + i * 7, cy + 3, 226); p.set(cx + 5 + i * 7, cy + 3, 226); } // nuts
  else if (seed % 4 === 3) { p.rect(cx + 3, cy + 2, 5, 4, 52); p.rect(cx + 9, cy + 2, 5, 4, 52); p.rect(cx + 8, cy + 1, 1, 6, INK); } // a hinge
  else { p.rect(cx + 3, cy + 2, 6 + ((random() * 6) | 0), 1, 52); p.rect(cx + 3, cy + 4, 4 + ((random() * 5) | 0), 1, 84); }
  const px = x + (w >> 1), py = y + h - 9; // a cup to pull it by
  p.rect(px - 6, py, 12, 5, INK); p.rect(px - 5, py, 10, 4, 104); p.rect(px - 5, py, 10, 1, 186); p.rect(px - 4, py + 3, 8, 1, 30); tint(p, px - 5, py + 5, 13, 1, -46);
}

function drawStill(plan, part) {
  const { w, h, floor, edge, stand, body, side, glass, places, tear, memory, display, shape, paper, handle } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h), top = h - edge, wide = shape === "wide", low = shape === "low";
  // The drawers go up behind the counter and out of sight.
  const deep = wide ? 14 : stand ? stand - 6 : 5, back = top - deep, count = Math.max(4, Math.round(w / 53)), tall = 29;
  const boards = wide ? 88 : 0, foot = back - boards; // plain boards behind what stands on the counter, so it's seen
  p.rect(0, HEAD, w, back - HEAD, INK);
  for (let r = 0; foot - r * tall > HEAD; r += 1) for (let c = 0; c < count; c += 1) { const a = Math.round((c * w) / count), b = Math.round(((c + 1) * w) / count); drawer(p, { x: a + 2, y: foot - (r + 1) * tall + 1, w: b - a - 4, h: tall - 4 }, hour, r * count + c); }
  tint(p, 0, HEAD, w, back - HEAD, dark ? -60 : -48); tint(p, 0, HEAD, w, 5, -30);
  if (boards) {
    for (let x = 0, i = 0; x < w; x += 34, i += 1) { lay(p, x, foot, Math.min(34, w - x), boards, hour.back - (dark ? 44 : 6) - ((i * 5) % 9), 761 + i, { upright: true, strength: 0.6 }); tint(p, x, foot, 1, boards, -56); tint(p, x + 1, foot, 1, boards, 22); }
    lay(p, 0, foot, w, 7, hour.lip - (dark ? 34 : 6), 759, { strength: 0.7 }); tint(p, 0, foot, w, 1, 40); p.rect(0, foot + 6, w, 1, INK); tint(p, 0, foot + 7, w, 3, -40); p.rect(0, foot - 1, w, 1, INK);
  }
  tint(p, 0, back - 5, w, 5, -26);
  // By day the shop's window lies across them.
  if (!dark) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = Math.round(w * 0.12), b = Math.round((back - HEAD) * 0.3); for (let y = 0; y < b; y += 1) { const by = HEAD + 14 + j * (b + 5) + y; if (by < back) tint(p, Math.round(w * (wide ? 0.62 : 0.4) + i * (a + 6) - by * 0.25), by, a, 1, 14); } }

  // The counter: worn along the front, where everyone has leaned on it.
  p.rect(0, back - 1, w, 1, INK); lay(p, 0, back, w, deep, hour.lip - 8, 741, { strength: 0.9, knots: 3 }); tint(p, 0, back, w, 1, 30); tint(p, 0, top - 3, w, 2, 16);
  for (let i = 0; i < w / 30; i += 1) { const x = (i * 113 + 17) % w, long = 3 + ((i * 7) % 8); if (deep > 7) for (let k = 0; k < long; k += 1) tint(p, x + k, back + 3 + ((i * 5) % (deep - 5)), 1, 1, -30); }
  p.rect(0, top, w, edge, INK); lay(p, 0, top + 1, w, edge - 2, hour.wood, 747, { knots: 2 }); tint(p, 0, top + 1, w, 1, 52); tint(p, 0, h - 5, w, 4, -52);
  for (const { x } of plan.bench.slice(1)) { tint(p, x, top + 5, 1, edge - 11, -70); tint(p, x + 1, top + 5, 1, edge - 11, 34); }

  // The machine. The part the paper comes out of is behind the part with the keys.
  const enamel = dark ? 74 : 96;
  shadow(p, body, wide ? 5 : 3); if (!wide && !low) shadow(p, { ...side, h: side.h - 4 }, 3);
  for (const x of [side.x + 8, body.x + body.w - 20]) if (floor + 3 < top) { p.rect(x, floor - 1, 12, 4, INK); tint(p, x + 2, floor + 3, 14, 1, -50); }
  if (handle) { p.rect(body.x + body.w - 1, floor - 50, 9, 22, INK); p.rect(body.x + body.w, floor - 49, 7, 20, 122); p.rect(body.x + body.w, floor - 49, 7, 2, 204); }
  cast(p, side, enamel, wide ? 6 : 4, 31); cast(p, body, enamel, wide ? 7 : 5, 37);
  // Where the paper comes up: a slot, and the toothed bar it's torn on.
  const slot = shape === "narrow" ? { x: paper.x - 1, y: body.y, w: paper.w + 2 } : { x: paper.x - 2, y: side.y, w: paper.w + 4 };
  p.rect(slot.x, slot.y, slot.w, 6, INK); for (let x = 1; x < slot.w - 1; x += 1) { const y = slot.y + 2 - (x % 4 === 1 ? 1 : x % 4 === 2 ? 1 : 0); for (let j = y; j < slot.y + 5; j += 1) p.set(slot.x + x, j, j === y ? 247 : j === slot.y + 4 ? 104 : 186); }
  // The glass over the wheels, and the well every key stands in.
  const rim = ({ x, y, w: a, h: b }, by = 2) => { p.rect(x - by, y - by, a + by * 2, b + by * 2, INK); p.rect(x - by, y - by, a + by * 2, 1, 40); tint(p, x - by, y + b + by, a + by * 2, 1, 60); };
  rim(glass); p.rect(glass.x, glass.y, glass.w, glass.h, 23);
  if (memory) { rim(memory, 1); p.rect(memory.x, memory.y, memory.w, memory.h, 23); }
  for (const box of [...Object.values(places), tear]) { p.rect(box.x - 1, box.y - 1, box.w + 2, box.h + 2, INK); tint(p, box.x - 1, box.y + box.h + 1, box.w + 2, 1, 56); }
  if (wide) for (const [x, y] of [[side.x + 4, side.y + side.h - 7], [body.x + body.w - 6, body.y + 6], [body.x + body.w - 6, body.y + body.h - 7], [body.x + 5, body.y + body.h - 7]]) screw(p, x, y);

  if (dark) glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, body.x + body.w * 0.4, body.y, 26, body.w * 0.9);
  const { back: way, title } = beam(p, w, hour, plan.kind === "narrow", 0, w < 176 ? [SLIM, SLIM] : NAME);
  if (display) hollow(p, display.x, display.y, display.w, display.h, 23, hour);
  return { p, back: way, title };
}

let kept = null;
/** The room keeps still. The wheels, the keys, the handle and the paper move by themselves. */
export function drawCounter(plan, part) {
  if (kept?.plan !== plan || kept.part !== part) kept = { plan, part, ...drawStill(plan, part) };
  const { p, back, title } = kept, base = Uint32Array.from(p.pixels, opaque);
  return { width: plan.w, height: plan.h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); } };
}
