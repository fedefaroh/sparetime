// Clock's place: Vera's bench. What's being held is large on the left with a plate under it, the rest of its kind stand on
// the shelves beside it, and what can be picked up instead waits along the bench. Everything's place is worked out here, in drawn pixels. No React.
import { spell } from "./home-lettering.js";
import { HEAD, beam, front, glow, hollow, opaque, shelves, wall } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const NAME = [spell("Clock", 3), spell("Clock", 1)];
const INK = 13;
export const LIP = 25; // a shelf's edge, with a name and a line under it

/** `held` is where the thing itself is, `plate` its words and keys, `shelf` the shelves (or the paper over them), `foot` the board under those, and `bench` the four things to pick up. */
export function planClock(W, H) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), tallest = Math.ceil(H / scale);
  const shape = w >= 470 && tallest >= 290 ? "wide" : w >= 380 && tallest < 290 ? "low" : "narrow", wide = shape === "wide", low = shape === "low", tight = w < 180;
  const stand = wide ? 44 : low ? 0 : tallest >= 370 ? 32 : 0, edge = wide ? 24 : 23, footH = 25, row = (wide ? 48 : 38) + LIP;
  let h = tallest, held, plate, shelf;
  if (shape === "narrow") {
    const plateH = 66, least = 5 + row + 14 + footH;
    const spare = () => h - HEAD - stand - edge - plateH - 14;
    h = Math.max(h, HEAD + stand + edge + plateH + 14 + 84 + least);
    const thing = Math.max(84, Math.min(Math.round(w * 0.86), spare() - Math.max(least, Math.round(spare() * 0.5))));
    held = { x: 4, y: HEAD + 4, w: w - 8, h: thing }; plate = { x: 4, y: held.y + thing + 3, w: w - 8, h: plateH };
    const y = plate.y + plateH + 6; shelf = { x: 5, y, w: w - 10, h: h - stand - edge - 4 - footH - y };
  } else {
    h = Math.max(h, low ? 195 : 290);
    const all = Math.min(w - (wide ? 28 : 10), 760), x = Math.round((w - all) / 2), left = wide ? Math.round(Math.min(310, all * 0.42)) : Math.round(all * 0.45), gap = wide ? 18 : 7, plateH = wide ? 68 : 62;
    const top = HEAD + (wide ? 10 : 3), floor = h - edge - stand - (wide ? 6 : 3);
    plate = { x, y: floor - plateH, w: left, h: plateH }; held = { x, y: top, w: left, h: plate.y - top - 4 };
    shelf = { x: x + left + gap, y: top + 1, w: all - left - gap, h: floor - footH - top - 2 };
  }
  const columns = Math.max(2, Math.min(5, Math.floor(shelf.w / (wide ? 76 : 58)))), foot = { x: shelf.x, y: shelf.y + shelf.h, w: shelf.w, h: footH };
  const seat = w >= 290 ? (w >= 470 ? { x: w - 114, y: 7, w: 108, h: 16 } : { x: w - 63, y: 7, w: 57, h: 16 }) : null;
  const long = Math.min(w - (wide ? 28 : 4), 760), from = Math.round((w - long) / 2);
  const bench = [0, 1, 2, 3].map((i) => { const a = Math.round(from + (i * long) / 4), b = Math.round(from + ((i + 1) * long) / 4); return { x: a, y: h - edge - stand, w: b - a, h: edge + stand }; });
  return {
    kind: wide ? "wide" : "narrow", shape, tight, scale, w, h, wide: w >= 470, held, plate, shelf, foot, bench, stand, edge, row, columns, display: seat,
    hours: seat ? { x: seat.x - (w >= 470 ? 76 : 44), y: 4, w: w >= 470 ? 68 : 36, h: 23 } : { x: w - (tight ? 37 : 40), y: 4, w: tight ? 33 : 35, h: 23 },
    docks: w >= 640 ? { x: 190, y: 5, w: w - 114 - 76 - 198, h: 20 } : null,
  };
}

/** The same place with its shelves spaced for `count` things: whole shelves when they all fit, and part of one more when there's more below. `item` is how large one is. */
export function fitShelves(plan, count) {
  const { shelf, columns, row: least } = plan, most = Math.max(1, Math.floor(shelf.h / least)), all = Math.ceil(count / columns) <= most;
  const row = all ? Math.floor(shelf.h / most) : shelf.h / least - most >= 0.35 || most === 1 ? least : Math.floor(shelf.h / (most - 0.4));
  const tallest = plan.shape === "wide" ? 76 : 46; // what's on a shelf is never as large as what's in hand
  return { ...plan, row, item: { w: Math.min(Math.floor(shelf.w / columns) - 4, tallest), h: Math.min(row - LIP, tallest) }, above: Math.max(0, row - LIP - tallest) };
}
/** A small board for whatever is ringing, wherever the person is. */
export function drawNotice(w, h) {
  const p = new PixelBuffer(w, h);
  p.rect(3, 3, w - 3, h - 3, 1); p.rect(0, 0, w - 3, h - 3, INK); front(p, { x: 1, y: 1, w: w - 5, h: h - 5 }, HOUR.day.back, 561, 6, false);
  return p;
}
/** The shelves inside, three rows to repeat. */
export const drawClockShelves = (plan, part) => shelves(plan.shelf.w, plan.columns, plan.row, LIP, HOUR[part]);

function drawStill(plan, part) {
  const { w, h, held, plate, shelf, foot, bench, stand, edge, display, shape } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h), top = h - edge, wide = shape === "wide";
  wall(p, w, h, hour.wall - (dark ? 0 : 16), dark ? [[held.x + held.w / 2, held.y + held.h * 0.4, 54, held.w * 0.62]] : [[held.x + held.w * 0.4, held.y, 16, held.w]]);
  // By day the window opposite lies across the wall, behind the clock.
  if (!dark) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = Math.round(held.w * 0.27), b = Math.round(held.h * 0.36); for (let y = 0; y < b; y += 1) { const by = HEAD + 10 + j * (b + 5) + y; if (by < plate.y) tint(p, Math.round(held.x + held.w * 0.3 + i * (a + 6) - by * 0.25), by, a, 1, 12); } }

  // The plate: a board screwed to the wall, for whatever is being held.
  for (let i = 0; i < 4; i += 1) { tint(p, plate.x + 4, plate.y + plate.h + i, plate.w - 3 + i, 1, -44 + i * 8); tint(p, plate.x + plate.w + i, plate.y + 4, 1, plate.h - 4, -44 + i * 8); }
  front(p, plate, hour.back - (dark ? 10 : 2), 501, 4, false);

  // The cabinet round the shelves, and the board under them that its keys are let into.
  p.rect(shelf.x - 4, shelf.y - 4, shelf.w + 8, shelf.h + foot.h + 7, INK); lay(p, shelf.x - 3, shelf.y - 3, shelf.w + 6, 3, hour.lip, 521); tint(p, shelf.x - 3, shelf.y - 3, shelf.w + 6, 1, 36);
  for (const [x, seed] of [[shelf.x - 3, 523], [shelf.x + shelf.w, 527]]) lay(p, x, shelf.y, 3, shelf.h + foot.h + 1, hour.back - 6, seed, { upright: true });
  p.rect(shelf.x - 1, shelf.y - 1, shelf.w + 2, shelf.h + 1, INK);
  lay(p, shelf.x - 3, foot.y, shelf.w + 6, foot.h + 1, hour.wood + 6, 531); tint(p, shelf.x - 3, foot.y, shelf.w + 6, 1, 48); tint(p, shelf.x - 3, foot.y + foot.h, shelf.w + 6, 1, -50); p.rect(shelf.x - 1, foot.y - 1, shelf.w + 2, 1, INK);

  // The bench: its top is where things stand, its edge has their names, and it's been worked on for years.
  if (stand) {
    const deep = wide ? 11 : 7, y = top - deep; tint(p, 0, y - 4, w, 4, -18); p.rect(0, y - 1, w, 1, INK); lay(p, 0, y, w, deep, hour.lip - 6, 541, { strength: 0.9, knots: 3 }); tint(p, 0, y, w, 1, 30);
    for (let i = 0; i < w / 26; i += 1) { const x = (i * 97 + 31) % w, long = 3 + ((i * 7) % 9); for (let k = 0; k < long; k += 1) tint(p, x + k, y + 2 + ((i * 5) % (deep - 4)) + (k > long / 2 ? 1 : 0), 1, 1, -34); }
  }
  p.rect(0, top, w, edge, INK); lay(p, 0, top + 1, w, edge - 2, hour.wood, 547, { knots: 2 }); tint(p, 0, top + 1, w, 1, 52); tint(p, 0, h - 5, w, 4, -52);
  for (const { x } of bench.slice(1)) { tint(p, x, top + 5, 1, edge - 11, -70); tint(p, x + 1, top + 5, 1, edge - 11, 34); }

  if (dark) glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, held.x + held.w * 0.5, held.y + held.h * 0.7, 18, held.w * 0.8);
  const { back, title } = beam(p, w, hour, plan.kind === "narrow", 0, NAME);
  if (display) hollow(p, display.x, display.y, display.w, display.h, 23, hour);
  return { p, back, title };
}

let kept = null;
/** The room itself keeps still. What moves in it is what's held, which keeps time by itself. */
export function drawClockRoom(plan, part) {
  if (kept?.plan !== plan || kept.part !== part) kept = { plan, part, ...drawStill(plan, part) };
  const { p, back, title } = kept, base = Uint32Array.from(p.pixels, opaque);
  return { width: plan.w, height: plan.h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); } };
}
