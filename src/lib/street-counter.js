// The place of High Street: a shop counter under a window that has the whole town in it. Everything there is to handle has one
// place on the counter, whatever's happening: the shop you're in, the wireless, the dice and what's said, and the purses. No React.
import { HIGH, MAP, WIDE } from "./high-street-draw.js";
import { ROOM } from "./high-street-rooms.js";
import { slab } from "./hearth-room.js";
import { opaque, shader } from "./joinery.js";
import { HEAD, lintel, planks, shapeOf } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13, SILL = 7;
export const NAMES = ["High Street", "High St"];
const LEAST = { wide: 300, low: 195, narrow: 284 };
const share = (x, w, many, gap) => Array.from({ length: many }, (_, i) => { const from = Math.round((i * (w + gap)) / many), to = Math.round(((i + 1) * (w + gap)) / many) - gap; return { x: x + from, w: to - from }; });

/**
 * Where everything is. `town` is the window, with `zoom` CSS pixels to each of the town's own; `whole` when none of it is out of sight,
 * and otherwise there may be a `map`. On the counter: the shop `front` (big screens; elsewhere it's in with the `talk`), the `radio`,
 * the `talk`, the `purses` and the `keys`. While `reading`, a `page` lies over all but the purses.
 */
export function planCounter(W, H, { reading = false, before = false } = {}) {
  const base = shapeOf(W, H, LEAST), { w, h, scale, shape } = base, wide = shape === "wide", low = shape === "low", foot = h - (wide ? 6 : 3);
  const zoom = wide ? [3, 2, 1.5].find((k) => WIDE * k <= W + 1 && HIGH * k <= H * 0.46) ?? 1 : 1, full = Math.ceil((HIGH * zoom) / scale), across = Math.ceil((WIDE * zoom) / scale);
  if (low) {
    const town = { x: 0, y: HEAD, w: Math.round(w * 0.5), h: h - HEAD }, x = town.w + 6, side = w - x - 3, purses = { x, y: HEAD + 4, w: side, h: 27 }, y = purses.y + purses.h + 3, keys = [{ x: x + side - 62, w: 30 }, { x: x + side - 30, w: 30 }].map((key) => ({ ...key, y, h: 23 })), from = y + 26;
    const talk = { x, y: from, w: side, h: foot - from };
    return { ...base, zoom, whole: false, town, map: null, front: null, radio: { x, y, w: side - 65, h: 23 }, talk, purses, keys, page: reading ? { x, y: purses.y, w: side, h: foot - purses.y } : null };
  }
  if (!wide) {
    const tight = h < 340, map = h >= 390 && !before && !reading ? Math.round((MAP[1] * w) / MAP[0]) : 0, room = tight ? (before ? 176 : 152) : before ? 200 : 184, strip = tight ? 23 : 29, high = Math.min(full, h - HEAD - 2 - room - map), town = { x: 0, y: HEAD, w, h: high };
    const top = HEAD + high + map + 4, x = 3, side = w - 6, purses = { x, y: top, w: side, h: 27 }, y = top + 30, keys = [{ x: x + side - 62, w: 30 }, { x: x + side - 30, w: 30 }].map((key) => ({ ...key, y, h: strip })), from = y + strip + 3;
    return { ...base, zoom, whole: across <= w, town, map: map ? { x: 0, y: HEAD + high, w, h: map } : null, front: null, radio: { x, y, w: side - 65, h: strip }, talk: { x, y: from, w: side, h: foot - from }, purses, keys, page: reading ? { x, y: top, w: side, h: foot - top } : null };
  }
  const need = 162, high = Math.min(full, h - HEAD - SILL - 6 - need), town = { x: Math.max(0, Math.round((w - across) / 2)), y: HEAD, w: Math.min(w, across), h: high }, top = HEAD + high + SILL + 5, tall = foot - top;
  const big = w >= 600, [fw, fh] = big ? ROOM : ROOM.map((side) => side / 2), edge = w > 700 ? Math.round((w - 700) / 2) + 9 : 9, front = { x: edge + 3, y: top + 3, w: fw, h: fh }, pw = Math.min(186, Math.round(w * 0.275)), px = w - edge - pw;
  const talk = { x: front.x + fw + 11, y: top, w: px - 9 - front.x - fw - 11, h: tall }, under = front.y + fh + 8, radio = { x: edge, y: under, w: fw + 6, h: foot - under }, purses = { x: px, y: top, w: pw, h: tall - 31 };
  return { ...base, zoom, whole: across <= w, town, map: null, front, radio, talk, purses, keys: share(px, pw, 3, 4).map((key) => ({ ...key, y: foot - 25, h: 23 })), page: reading ? { x: edge, y: top, w: px - 9 - edge, h: tall } : null };
}

/** The room. The town, the shop and the dice draw themselves. */
export function drawCounter(plan, part) {
  const { w, h, shape, town, front, radio, talk, purses, page } = plan, hour = HOUR[part], p = new PixelBuffer(w, h), shade = shader(p, w, h), wide = shape === "wide", dark = part === "night" || part === "evening", wood = hour.wood - (dark ? 40 : 34);
  // The wall the window is in, and the counter that comes forward from under it.
  planks(p, 0, HEAD, w, h - HEAD, hour.wood - 62, 4011);
  const top = shape === "low" ? HEAD : (plan.map ? plan.map.y + plan.map.h : town.y + town.h), from = shape === "low" ? town.w : 0;
  p.rect(from, top, w - from, h - top, INK); lay(p, from, top + 1, w - from, h - top - 1, wood, 4021, { knots: 5 }); tint(p, from, top + 1, w - from, 1, 40);
  if (wide) {
    lay(p, 0, top + 1, w, SILL - 2, hour.lip, 4031, {}); tint(p, 0, top + 1, w, 1, 40); tint(p, 0, top + SILL - 2, w, 2, -50); p.rect(0, top + SILL, w, 1, INK); tint(p, 0, top + SILL + 1, w, 3, -34);
    if (town.x > 2) for (const x of [town.x - 5, town.x + town.w]) { p.rect(x - 1, HEAD, 7, town.h, INK); lay(p, x, HEAD, 5, town.h, hour.lip, 4041, { upright: true }); }
  } else if (shape === "low") { p.rect(town.w, HEAD, 1, h - HEAD, INK); tint(p, town.w + 1, HEAD, 2, h - HEAD, -36); }
  p.rect(town.x, town.y, town.w, town.h, INK); tint(p, from, HEAD, w, 2, -36);
  if (page) {
    // A page from the book, a little yellowed, with the edges of the others under it.
    const paper = dark ? 208 : 230; shade(page.x + 3, page.y + 3, page.w, page.h); p.rect(page.x - 1, page.y - 1, page.w + 2, page.h + 2, INK); p.rect(page.x, page.y, page.w, page.h, paper - 40); p.rect(page.x, page.y, page.w - 3, page.h - 3, paper);
    for (let y = 0; y < page.h - 3; y += 1) for (let x = 0; x < page.w - 3; x += 1) if ((x * 7 + y * 13 + ((x * y) % 11)) % 31 < 2) p.set(page.x + x, page.y + y, paper - 10);
    tint(p, page.x, page.y, 4, page.h - 3, -26); tint(p, page.x + page.w - 3, page.y, 1, page.h - 3, -60); tint(p, page.x, page.y + page.h - 3, page.w - 2, 1, -60);
  } else {
    slab(p, talk, hour.lip - 4, 4051, shade);
    if (front) { shade(front.x, front.y, front.w + 6, front.h + 6); p.rect(front.x - 4, front.y - 4, front.w + 8, front.h + 8, INK); lay(p, front.x - 3, front.y - 3, front.w + 6, front.h + 6, dark ? 74 : 92, 4061, {}); p.rect(front.x - 1, front.y - 1, front.w + 2, front.h + 2, INK); }
    if (radio) { tint(p, radio.x, radio.y, radio.w, radio.h, dark ? 20 : 26); tint(p, radio.x, radio.y, radio.w, 2, -46); tint(p, radio.x, radio.y, 1, radio.h, -30); tint(p, radio.x, radio.y + radio.h, radio.w, 1, 40); }
  }
  if (wide || !page) { tint(p, purses.x, purses.y, purses.w, purses.h, -14); tint(p, purses.x, purses.y, purses.w, 2, -30); }
  const { back, title } = lintel(p, plan, hour, NAMES), base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); } };
}
