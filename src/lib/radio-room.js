// Radio's place: one big wooden set on the ledge under a wide window. What's outside the window is wherever the station
// comes from (radio-places.js). The set's glass lights when it plays. No React.
import { drawMug, drawPlant } from "./home-scene.js";
import { spell } from "./home-lettering.js";
import { HEAD, beam, brushes, glow, hollow, ledge, opaque, wall } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { drawPlace } from "./radio-places.js";
import { DIAL_END, DIAL_GAP } from "./radio-stations.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const NAME = [spell("Radio", 3), spell("Radio", 1)];
const VIEW = 1; // stands for the window while the room is drawn
const GLASS = { lit: 214, out: 40 };

/**
 * Where everything is, in drawn pixels. A wide room stands the set in front of the window, a low one beside it, and a narrow
 * one under it. `names` is how the stations are kept: over and under the scale (`rows`), or as keys below the glass (`keys`).
 */
export function planRadio(W, H) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), tallest = Math.ceil(H / scale);
  const kind = w >= 470 && tallest >= 300 ? "wide" : w >= 380 && tallest < 300 ? "low" : "narrow";
  const wide = kind === "wide", low = kind === "low", names = w >= 300 ? "rows" : "keys", tight = w < 180;
  const pad = low ? 3 : wide ? 9 : 6, knob = tight ? 35 : wide ? 52 : 44, row = wide ? 60 : low ? 50 : 56, lift = low ? 5 : 9, head = names === "rows" ? 26 : 42, band = 22;
  const glassTall = names === "rows" ? head + 22 + band + 22 : head + band + 2, keys = names === "keys" ? 116 : 0;
  const inside = glassTall + (keys ? keys + 4 : 0) + (low ? 3 : 6) + row, foot = low ? 3 : wide ? 15 : 8;
  // The speaker is beside the glass where there's width, and a strip over it where there isn't.
  let strip = wide || low ? 0 : names === "rows" ? 46 : 15, h = tallest;
  const setTall = () => pad * 2 + inside + (strip ? strip + 5 : 0) + (low ? 3 : 0);
  if (kind === "narrow" && h - HEAD - foot - setTall() < 76) strip = 0;
  h = Math.max(h, HEAD + foot + setTall() + (low ? 3 : 62));
  const set = { w: wide ? Math.min(w - (w >= 600 ? 84 : 18), 580) : low ? Math.min(280, w - 116) : w - 4, h: setTall() };
  set.x = low ? w - set.w - 4 : Math.round((w - set.w) / 2); set.y = h - foot - set.h;
  const speaker = wide ? { x: set.x + pad, y: set.y + pad, w: Math.round(set.w * 0.235), h: set.h - pad * 2 } : strip ? { x: set.x + pad, y: set.y + pad, w: set.w - pad * 2, h: strip } : null;
  const x = wide ? speaker.x + speaker.w + 9 : set.x + pad, right = set.x + set.w - pad, y = set.y + pad + (strip ? strip + 5 : 0);
  const glass = { x, y, w: right - x, h: glassTall }, at = y + glassTall + (keys ? keys + 4 : 0) + (low ? 3 : 6);
  const inset = names === "rows" ? 29 : 27, mid = { x: x + knob + (tight ? 3 : 6), w: right - x - (knob + (tight ? 3 : 6)) * 2 };
  const beside = names === "rows", sleepWide = beside ? Math.round(mid.w * 0.56) : mid.w;
  const window = low ? { x: 7, y: HEAD + 6, w: set.x - 15, h: h - foot - HEAD - 6 } : { x: 7, y: HEAD + 6, w: w - 14, h: (wide ? h - foot : set.y + 7) - HEAD - 6 };
  const seat = w >= 290 ? (w >= 470 ? { x: w - 114, y: 7, w: 108, h: 16 } : { x: w - 63, y: 7, w: 57, h: 16 }) : null;
  const share = seat ? { x: seat.x - (w >= 470 ? 96 : 50), y: 4, w: w >= 470 ? 88 : 42, h: 23 } : { x: w - (tight ? 31 : 40), y: 4, w: tight ? 27 : 35, h: 23 };
  return {
    kind: wide ? "wide" : "narrow", shape: kind, tight, scale, w, h, wide: w >= 470, names, set, speaker, glass, window, ground: h - foot, foot, share, display: seat,
    clear: low ? window.h : set.y - window.y, head: { x: glass.x + 7, y: glass.y + 3, w: glass.w - 14, h: head - 3 },
    scale0: glass.x + inset, span: glass.w - inset * 2, band: { x: glass.x, y: glass.y + head + (beside ? 22 : 0), w: glass.w, h: band },
    over: beside ? { x: glass.x, y: glass.y + head, w: glass.w, h: 22 } : null, under: beside ? { x: glass.x, y: glass.y + head + 22 + band, w: glass.w, h: 22 } : null,
    keys: keys ? { x: glass.x + 1, y: glass.y + glassTall + 4, w: glass.w - 2, h: keys } : null,
    volume: { x, y: at, w: knob, h: row }, tuning: { x: right - knob, y: at, w: knob, h: row },
    play: beside ? { x: mid.x + sleepWide + 6, y: at + lift, w: mid.w - sleepWide - 6, h: row - lift - 11 } : { x: mid.x, y: at, w: mid.w, h: 22 },
    sleep: { x: mid.x, y: at + (beside ? lift : 24), w: sleepWide, h: row - (beside ? lift : 24) },
    docks: w >= 640 ? { x: 176, y: 5, w: w - 114 - 96 - 184, h: 20 } : null,
  };
}
/** Where on the scale the needle stands, from the left of the glass. */
export const needleAt = (plan, position) => plan.scale0 - plan.glass.x + (position / DIAL_END) * plan.span;

function drawStill(plan, part) {
  const { w, h, set, speaker, glass, window: win, ground, foot, display } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h);
  wall(p, w, h, hour.wall, dark ? [[w / 2, win.y + win.h * 0.4, 26, w * 0.4]] : []);
  // The window's frame is the same wood, and nothing crosses the view.
  p.rect(win.x - 6, win.y - 6, win.w + 12, win.h + 6, 13);
  lay(p, win.x - 5, win.y - 5, win.w + 10, 5, hour.back, 301); for (const [x, seed] of [[win.x - 5, 305], [win.x + win.w, 309]]) lay(p, x, win.y, 5, win.h, hour.back - 8, seed, { upright: true });
  tint(p, win.x - 5, win.y - 5, win.w + 10, 1, 40); tint(p, win.x, win.y - 1, win.w, 1, -70); tint(p, win.x - 1, win.y, 1, win.h, -70); tint(p, win.x + win.w, win.y, 1, win.h, 30);
  p.rect(win.x, win.y, win.w, win.h, VIEW);
  ledge(p, w, ground, hour, foot);

  // What lives beside the set.
  const spare = set.x - win.x;
  let steam = null;
  if (plan.shape === "wide" && spare > 30) { steam = drawMug(p, set.x - 22, ground, dark ? 163 : 232); drawPlant(p, set.x + set.w + 13, ground, dark ? 60 : 84, dark ? 30 : 52); }
  // The aerial, pulled up.
  const reach = Math.min(plan.clear * 0.62, 84), ax = plan.shape === "low" ? 0 : Math.round(set.x + set.w * 0.9);
  if (ax) { for (let i = 0; i <= reach; i += 1) { const x = Math.round(ax - i * 0.36), y = set.y - 1 - i; p.rect(x - 1, y, 3, 1, 13); p.rect(x, y, 1, 1, i > reach * 0.55 ? 232 : 163); } p.disc(Math.round(ax - reach * 0.36), Math.round(set.y - 2 - reach), 2, 13); p.set(ax - reach * 0.36, set.y - 2 - reach, 247); p.rect(ax - 4, set.y - 4, 9, 4, 13); p.rect(ax - 3, set.y - 3, 7, 1, 163); }

  // The case: one block of wood with its corners worn round, on four feet.
  for (let i = 0; i < Math.min(4, foot - 2); i += 1) tint(p, set.x + 3, ground + i, set.w - 2, 1, -70 + i * 16);
  const body = new PixelBuffer(set.w, set.h), tall = set.h - 3, base = hour.wood - (dark ? 26 : 34);
  lay(body, 0, 0, set.w, tall, base, 331, { knots: Math.max(1, Math.round(set.w / 170)) });
  lay(body, 0, 0, set.w, 5, base + 26, 337); tint(body, 0, 0, set.w, 1, 44); tint(body, 0, 5, set.w, 1, -64); tint(body, 0, 1, 1, tall, 30); tint(body, set.w - 2, 1, 2, tall, -40); tint(body, 0, tall - 4, set.w, 4, -44);
  const round = [5, 3, 2, 1, 1];
  for (let y = 0; y < set.h; y += 1) for (let x = 0; x < set.w; x += 1) {
    const cut = Math.max(round[y] ?? 0, round[tall - 1 - y] ? Math.max(0, round[tall - 1 - y] - 1) : 0), side = Math.min(x, set.w - 1 - x);
    if (y >= tall) { if ((x > 16 && x < 34) || (x < set.w - 16 && x > set.w - 34)) p.set(set.x + x, set.y + y, 13); continue; }
    if (side < cut) continue;
    p.set(set.x + x, set.y + y, side === cut || y === 0 || y === tall - 1 || side < (round[y - 1] ?? 0) ? 13 : body.pixels[y * set.w + x]);
  }
  if (plan.shape === "wide") for (const x of [set.x + 3, set.x + set.w - 6]) for (const y of [set.y + 9, set.y + tall - 9]) peg(p, x, y);

  // Cloth behind slats, and the glass let into the front.
  if (speaker) {
    hollow(p, speaker.x, speaker.y, speaker.w, speaker.h, 52, hour);
    for (let y = 4; y < speaker.h; y += 1) for (let x = 1; x < speaker.w; x += 1) if ((x + y) % 2) p.set(speaker.x + x, speaker.y + y, 30);
    const upright = speaker.h > 60, every = 11; for (let i = every; i < (upright ? speaker.w : speaker.w) - 4; i += every) { lay(p, speaker.x + i, speaker.y + 1, 4, speaker.h - 1, base + 8, 350 + i, { upright: true, strength: 0.7 }); tint(p, speaker.x + i, speaker.y + 1, 1, speaker.h - 1, 34); tint(p, speaker.x + i + 3, speaker.y + 1, 1, speaker.h - 1, -50); tint(p, speaker.x + i, speaker.y + 1, 4, 3, -50); }
  }
  hollow(p, glass.x, glass.y, glass.w, glass.h, GLASS.out, hour);
  const { back, title } = beam(p, w, hour, plan.kind === "narrow", 0, NAME);
  if (display) hollow(p, display.x, display.y, display.w, display.h, 23, hour);
  for (let i = 0; i < w * h; i += 1) p.open[i] = p.pixels[i] === VIEW ? 1 : 0;
  return { p, back, title, steam };
}

/** The glass, lit or not, with its scale. Marks are where the needle stops. */
function drawGlass(plan, lit) {
  const { w, h } = plan.glass, p = new PixelBuffer(w, h), ink = lit ? 13 : 122, y = plan.band.y - plan.glass.y;
  p.rect(0, 0, w, h, lit ? GLASS.lit : GLASS.out);
  if (lit) { p.wash(0, 0, w, h, (a, b) => 0.79 + 0.13 * Math.exp(-(((a - w / 2) / (w * 0.42)) ** 2) - ((b - h * 0.55) / (h * 0.6)) ** 2) - (Math.min(a, w - a) < 5 ? 0.06 : 0)); }
  p.rect(0, 0, w, 2, 13); p.rect(0, 2, w, 1, lit ? 122 : 24); p.rect(0, 2, 1, h - 2, lit ? 122 : 24);
  const from = plan.scale0 - plan.glass.x, both = plan.names === "rows", mid = y + 11;
  p.rect(from - 4, mid, plan.span + 9, 1, ink);
  for (let i = 0; i <= DIAL_END; i += plan.span > 260 ? 1 : 2) {
    const x = Math.round(from + (i / DIAL_END) * plan.span), station = i % DIAL_GAP === 0, half = i % 5 === 0;
    if (!station) { p.rect(x, mid - (half ? 3 : 1), 1, half ? 7 : 3, lit ? (half ? 84 : 122) : 84); continue; }
    const up = !both || (i / DIAL_GAP) % 2 === 0; p.rect(x - 1, up ? mid - 8 : mid, 2, 9, ink); if (!both) p.rect(x - 1, mid, 2, 6, ink);
  }
  return p;
}

let kept = null; // the last still room, so changing the station doesn't cut the wood again
const places = new Map();
const placeFor = (id, w, h, f) => {
  const key = `${id} ${w} ${h} ${f}`;
  if (!places.has(key)) { if (places.size > 24) places.clear(); places.set(key, drawPlace(id, w, h, f)); }
  return places.get(key);
};

/** The room with `station` outside. `live()` gives how loud it is now, from 0 to 1. */
export function drawRadioRoom(plan, part, { station, on, between, moment, live = () => 0 }) {
  if (kept?.plan !== plan || kept.part !== part) kept = { plan, part, ...drawStill(plan, part), glass: [drawGlass(plan, false), drawGlass(plan, true)] };
  const { p, back, title, steam } = kept, { w, h, window: win, glass, speaker, clear } = plan, view = placeFor(station, win.w, win.h, clear);
  const base = Uint32Array.from(p.pixels, opaque), shown = kept.glass[on ? 1 : 0];
  for (let y = 0; y < win.h; y += 1) for (let x = 0; x < win.w; x += 1) { const at = (win.y + y) * w + win.x + x; if (p.open[at]) base[at] = opaque(view.picture.pixels[y * win.w + x]); }
  for (let y = 0; y < glass.h; y += 1) for (let x = 0; x < glass.w; x += 1) base[(glass.y + y) * w + glass.x + x] = opaque(shown.pixels[y * glass.w + x]);
  if (on) { const lamp = new PixelBuffer(w, h); lamp.pixels.set(p.pixels); glow(lamp, { x: plan.set.x + 2, y: glass.y + glass.h + 1, w: plan.set.w - 4, h: 16 }, glass.x + glass.w / 2, glass.y + glass.h, 34, glass.w * 0.4); for (let y = glass.y + glass.h + 2; y < glass.y + glass.h + 17 && y < h; y += 1) for (let x = plan.set.x + 2; x < plan.set.x + plan.set.w - 2; x += 1) base[y * w + x] = opaque(lamp.pixels[y * w + x]); }
  let level = 0, seen = 0, last = -1;
  return {
    width: w, height: h, back, title, display: plan.display, pixels: p, base,
    /** The place moves while its station plays, and waits while it doesn't. */
    frame(target, n, { still } = {}) {
      target.set(base);
      const { put } = brushes(target, w, h);
      if (n !== last) { if (on) seen = n; last = n; }
      view.move((x, y, gray) => { const a = Math.round(x), b = Math.round(y); if (a >= 0 && b >= 0 && a < win.w && b < win.h && p.open[(win.y + b) * w + win.x + a]) target[(win.y + b) * w + win.x + a] = opaque(gray); }, still ? 40 : on ? n : seen || 40, on ? moment : null);
      if (between && on) { let r = (n + 7) * 7919 + 1; for (let y = win.y; y < win.y + win.h; y += 1) for (let x = win.x; x < win.x + win.w; x += 1) if (p.open[y * w + x]) { r = (Math.imul(r, 1103515245) + 12345) | 0; const k = (r >>> 16) & 15; if (k < 10) target[y * w + x] = opaque([13, 30, 30, 52, 52, 84, 84, 104, 122, 163][k]); } }
      level += ((on ? live() : 0) - level) * 0.6;
      if (speaker && on) { const upright = speaker.h > 60, cx = speaker.w / 2, cy = speaker.h / 2, far = Math.hypot(cx, cy); for (let y = 6; y < speaker.h - 1; y += 3) for (let x = 2; x < speaker.w - 1; x += 3) if (x % 11 > 3 || x < 11) { const away = upright ? Math.hypot(x - cx, y - cy) / far : Math.abs(x - cx) / cx; if (away < 0.16 + level * 1.5) put(speaker.x + x, speaker.y + y, away < 0.1 + level * 0.7 ? 190 : 122); } }
      if (steam) for (let i = 0; i < 10; i += 1) put(steam.x + Math.sin((still ? 0 : n) * 0.12 + i * 0.7) * (0.6 + i * 0.16), steam.y - i * 2, i < 5 ? 232 : 163);
    },
  };
}

/** A knob, turned to `angle` (0 is straight up, in degrees), with marks round it when it goes from one end to the other. `at` is how many of them it has passed. */
export function drawKnob(w, h, angle, marks = 0, at = 0) {
  const p = new PixelBuffer(w, h), size = Math.min(w, h), cx = Math.floor(w / 2), cy = Math.floor(size / 2), r = Math.floor(size / 2) - (marks ? 5 : 3), turn = (angle * Math.PI) / 180;
  for (let y = -r - 2; y <= r + 4; y += 1) for (let x = -r - 2; x <= r + 4; x += 1) if (Math.hypot(x - 1, y - 3) < r + 1.5) p.set(cx + x, cy + y, VIEW);
  for (let y = -r - 1; y <= r + 1; y += 1) for (let x = -r - 1; x <= r + 1; x += 1) {
    const away = Math.hypot(x, y); if (away > r + 0.6) continue;
    const round = Math.atan2(x, -y), lit = Math.cos(round + 0.7);
    if (away > r - 0.6) p.set(cx + x, cy + y, 13);
    else if (away > r - 5) p.set(cx + x, cy + y, Math.sin((round - turn) * 18) > 0 ? 84 + Math.round(lit * 4) * 9 : 30);
    else if (away > r - 6) p.set(cx + x, cy + y, 13);
    else { const ring = Math.round(away) % 4 === 0 ? -8 : 0; p.set(cx + x, cy + y, Math.max(20, Math.min(247, Math.round((168 + lit * (away / r) * 58 + ring) / 8) * 8))); }
  }
  for (let i = r * 0.34; i < r - 6; i += 0.5) for (const side of [-0.6, 0, 0.6]) { const x = cx + Math.sin(turn) * i + Math.cos(turn) * side, y = cy - Math.cos(turn) * i + Math.sin(turn) * side; p.set(Math.round(x), Math.round(y), 13); }
  for (let i = 0; i < marks; i += 1) { const a = ((-135 + (270 * i) / (marks - 1)) * Math.PI) / 180; for (const far of [r + 3, r + 4]) p.set(Math.round(cx + Math.sin(a) * far), Math.round(cy - Math.cos(a) * far), i <= at ? 13 : 76); }
  return p;
}
