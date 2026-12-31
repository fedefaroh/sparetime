// What Night Drive's three rooms share: where everything goes at any size, and the beam, drawers and shelves they're built
// with. It's always night here, and the lamp is on. No React.
import { engrave, spell } from "./home-lettering.js";
import { HEAD, PLINTH, hollow, opaque, plinth } from "./joinery.js";
import { HOUR, lay, tint } from "./wood.js";

export const LAMP = HOUR.lamp;
export const BAND = 20; // a shelf's front edge, where the names are cut
const KEY = 25; // how tall a key is, which is more than a fingertip at any size
const NAMES = { ready: ["Just Drive", "Drive"], job: ["Night Shift", "Shift"], friends: ["Taking turns", "Turns"], times: ["Your times", "Times"], maker: ["Road Maker", "Roads"] };

/** The size of a drawn pixel, the room in drawn pixels, its name and the beam. `least` is how low it may be, narrow and wide. */
function sizeUp(W, H, id, least) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2;
  const w = Math.ceil(W / scale);
  const low = Math.ceil(H / scale);
  const wide = w >= 470 || w > low * 1.6;
  const h = Math.max(least[wide ? 1 : 0], low);
  const tight = w < 230;
  const back = { x: 5, y: 4, w: tight ? 22 : 45, h: 22 };
  const left = back.x + back.w + (tight ? 4 : 12);
  const display = wide && w >= 400 ? { x: w - 114, y: 7, w: 108, h: 16 } : null;
  const until = display ? display.x - 6 : w - 3;
  const name = NAMES[id].map((words) => spell(words, tight ? 1 : 2)).find(({ wide: long }) => left + long <= until) ?? spell(NAMES[id][1], 1);
  const x = wide ? left : Math.max(left, Math.min(until - name.wide, Math.round((w - name.wide) / 2)));
  return { kind: wide ? "wide" : "narrow", scale, w, h, wide, tight, tall: !wide && h >= 560, foot: h - PLINTH, back, display, name: { x, y: 5, pixels: name.pixels, w: name.wide } };
}
const spread = (ids, box) => ids.map((id, i) => {
  const [from, to] = [i, i + 1].map((n) => box.x + Math.round((n * box.w) / ids.length));
  return { id, x: from, y: box.y - box.deep, w: to - from, h: box.deep + BAND, cx: (from + to) >> 1 };
});

/** Getting ready: the window, the things on its sill, the drawer and Drive. `id` is which way of driving it's for. */
export function planReady(W, H, id, things) {
  const base = sizeUp(W, H, id, [300, 195]);
  const { w, h, wide, tall, foot } = base;
  if (wide) {
    const across = Math.max(188, Math.min(290, Math.round(w * 0.36)));
    const pane = { x: w - across - 7, y: HEAD + 9, w: across, h: foot - 43 - HEAD - 9 };
    const shelf = { x: 0, y: foot - BAND, w: pane.x - 10, deep: h >= 370 ? 58 : 46 };
    const view = { x: 14, y: HEAD + 13, w: shelf.w - 28, h: shelf.y - shelf.deep - 2 - HEAD - 13 };
    return { ...base, shelf, view, pane, go: { x: pane.x, y: foot - 36, w: across, h: 29 }, things: spread(things, shelf) };
  }
  const high = Math.round(Math.min(w * 0.82, h * (tall ? 0.42 : h < 316 ? 0.22 : 0.25)));
  const view = { x: 11, y: HEAD + 11, w: w - 22, h: high };
  const deep = tall ? 56 : 43;
  const shelf = { x: 0, y: view.y + high + 8 + deep, w, deep };
  const top = shelf.y + BAND + 6;
  return { ...base, shelf, view, pane: { x: 7, y: top, w: w - 14, h: foot - 36 - top }, go: { x: 7, y: foot - 30, w: w - 14, h: KEY }, things: spread(things, shelf) };
}

/** Your times: a book open at two pages with room for both, bound along the top where it's tall, or one page at a time. */
export function planTimes(W, H, turned) {
  const base = sizeUp(W, H, "times", [284, 195]);
  const { w, wide, tall, foot } = base;
  const as = wide ? "open" : tall ? "pad" : "one";
  const across = wide ? Math.min(w - 28, 690) : w - 12;
  const book = { x: Math.round((w - across) / 2), y: HEAD + (wide ? 8 : 7), w: across };
  book.h = Math.min(foot - 38 - book.y, wide ? 460 : 720);
  const inner = { x: book.x + 7, y: book.y + 7, w: across - 14, h: book.h - 14 };
  const half = (inner.w - 1) >> 1;
  const list = 312;
  const pages = {
    open: () => [{ ...inner, w: half, gutter: "right" }, { ...inner, x: inner.x + half + 1, w: inner.w - half - 1, gutter: "left" }],
    pad: () => [{ ...inner, h: list, gutter: "bottom" }, { ...inner, y: inner.y + list + 5, h: inner.h - list - 5, gutter: "top" }],
    one: () => [{ ...inner, gutter: turned ? "left" : "right" }],
  }[as]();
  const words = ({ x, y, w: a, h: b, gutter }) => ({ x: x + (gutter === "left" ? 9 : 5), y: y + (gutter === "top" ? 12 : 3), w: a - 14, h: b - (gutter === "top" ? 14 : gutter === "bottom" ? 12 : 6) });
  const ky = foot - 30;
  const kw = as === "one" ? Math.round((w - 20) / 2) : 150;
  const second = as !== "one" || turned;
  return {
    ...base, as, book, pages, words: pages.map(words),
    go: second ? { x: w - kw - (wide ? book.x : 7), y: ky, w: kw, h: KEY } : null,
    all: as === "one" && turned ? { x: 7, y: ky, w: w - kw - 21, h: KEY } : null,
    pencil: as !== "one" ? { x: book.x + 14, y: ky + 10, long: 118 } : turned ? null : { x: 24, y: ky + 9, long: Math.min(110, w - 70) },
  };
}

/** The Road Maker: the board with the map on it, the tray of tools, the drawer under them and four keys. */
export function planMaker(W, H, tools) {
  const base = sizeUp(W, H, "maker", [338, 220]);
  const { w, h, wide, tall, tight, foot } = base;
  const deep = tall || (wide && h >= 370) ? 46 : 42;
  let [board, side] = [];
  if (wide) {
    const across = Math.max(196, Math.min(300, Math.round(w * 0.37)));
    board = { x: 9, y: HEAD + 11, w: w - across - 30, h: foot - HEAD - 24 };
    side = { x: w - across - 8, y: HEAD + 11, w: across, h: foot - HEAD - 18 };
  } else {
    const high = Math.round(h * (tall ? 0.46 : 0.33));
    board = { x: 6, y: HEAD + 7, w: w - 12, h: high };
    side = { x: 6, y: HEAD + high + 16, w: w - 12, h: foot - HEAD - high - 21 };
  }
  const long = tight ? 62 : 84;
  const rail = { x: board.x, y: board.y, w: board.w, h: 27, key: { x: board.x + board.w - long, y: board.y + 1, w: long - 2, h: 22 } };
  const ruler = !tight && board.h > 170 ? { x: board.x + 12, y: board.y + board.h - 13, w: board.w - 24, h: 9 } : null;
  const map = { x: board.x + 9, y: board.y + rail.h + 8, w: board.w - 18, h: board.h - rail.h - 16 - (ruler ? 12 : 0) };
  const shelf = { x: side.x, y: side.y + deep, w: side.w, deep };
  const ky = side.y + side.h - KEY - 1;
  const small = Math.round(side.w * 0.2);
  const rest = side.w - small * 2 - 12;
  const save = Math.round(rest * 0.42);
  const key = (x, width) => ({ x: side.x + x, y: ky, w: width, h: KEY });
  const keys = { undo: key(0, small), redo: key(small + 4, small), save: key(small * 2 + 8, save), go: key(small * 2 + save + 12, rest - save) };
  const top = shelf.y + BAND + 1;
  const photo = tight ? { w: 68, h: 43 } : { w: Math.min(138, Math.round(map.w * 0.36) + 6), h: 0 };
  photo.h ||= Math.round((photo.w - 6) * 0.6) + 6;
  return { ...base, board, rail, ruler, map, photo, shelf, keys, pane: { x: side.x, y: top, w: side.w, h: ky - 7 - top }, tools: spread(tools, shelf) };
}

/** The beam, with the way back let into it and the room's name cut in the wood. */
export function beamOver(p, { w, back, name, display }) {
  lay(p, 0, 0, w, HEAD, LAMP.wood, 11, { knots: Math.max(1, Math.round(w / 210)) });
  tint(p, 0, 0, w, 1, 48); tint(p, 0, HEAD - 5, w, 1, -76); tint(p, 0, HEAD - 4, w, 1, 46); tint(p, 0, HEAD - 3, w, 2, -34); p.rect(0, HEAD - 1, w, 1, 13);
  keyhole(p, back);
  engrave(p, name.x, name.y, name.pixels, LAMP.wood + 66);
  if (display) hollow(p, display.x, display.y, display.w, display.h, 23, LAMP);
}
/** A drawer's floor, let into the wood round it. */
export function drawer(p, b, seed = 71) {
  p.rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 13);
  lay(p, b.x, b.y, b.w, b.h, LAMP.back + 10, seed, { knots: 2, strength: 0.7 });
  tint(p, b.x, b.y, b.w, 2, -90); tint(p, b.x, b.y + 2, b.w, 3, -44); tint(p, b.x, b.y + 5, 2, b.h - 5, -40); tint(p, b.x + b.w - 1, b.y + 5, 1, b.h - 5, -24);
  tint(p, b.x - 1, b.y + b.h + 1, b.w + 3, 1, 48);
}
/** A shelf's front edge, wide enough to cut names in. */
export function edge(p, x, y, w, band, seed) {
  lay(p, x, y - 2, w, 4, LAMP.light - 6, seed, { strength: 0.6 }); tint(p, x, y - 2, w, 1, 20);
  lay(p, x, y + 2, w, band - 2, LAMP.lip, seed + 9, { knots: 1, strength: 0.85 }); tint(p, x, y + 2, w, 1, 34); tint(p, x, y + band - 2, w, 1, -60); p.rect(x, y + band - 1, w, 1, 13);
}
/** Where a key is let into the wood. */
export const keyhole = (p, b) => { p.rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 13); tint(p, b.x - 1, b.y + b.h + 1, b.w + 3, 1, 44); };
/** The shade a thing standing on a shelf throws there. */
export const standing = (p, x, w, floor) => { tint(p, x + 2, floor - 3, w + 3, 1, -30); p.rect(x, floor - 2, w, 1, 40); };
/** The finished picture, for Room. Nothing in the wood itself moves, so it's painted once. */
export function finished(p, plan) {
  plinth(p, plan.w, plan.h, LAMP);
  beamOver(p, plan);
  const base = Uint32Array.from(p.pixels, opaque);
  return { width: plan.w, height: plan.h, steady: true, back: plan.back, display: plan.display, frame: (target) => target.set(base) };
}
