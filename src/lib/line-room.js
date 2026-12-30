// Internet's place: the line room, where every wire in the valley comes in. A window with the poles going off across the fields, a board with
// a socket for each site and a cord in the one that's being read, and a screen let into its own cabinet. Drawn pixels. No React.
import { front, glow, hollow, opaque, shader, windowOn } from "./joinery.js";
import { HEAD, bench, lintel, planks, shapeOf } from "./making-room.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, peg, tint } from "./wood.js";

const INK = 13, BAR = 23;
export const SOCKETS = ["directory", "alder", "tern", "wren"];
/** `screen` is the glass, `bar` the keys and the address over it, `sockets` a place for each of SOCKETS (`jacks` is where each one's hole is), `loose` where the plug lies when it's in none of them, `drawer` the kept pages, and `sheet` where they're looked at. */
export function planLine(W, H) {
  const base = shapeOf(W, H, { wide: 300, low: 187, narrow: 284 }), { w, h, shape } = base;
  if (shape === "narrow") {
    const board = { x: 4, y: h - 45, w: w - 8, h: 41 }, keys = { x: 4, y: board.y - 27, w: w - 8, h: BAR };
    const cabinet = { x: 3, y: HEAD + 3, w: w - 6, h: keys.y - HEAD - 7 }, bar = { x: cabinet.x + 5, y: cabinet.y + 5, w: cabinet.w - 10, h: BAR };
    const screen = { x: cabinet.x + 6, y: bar.y + BAR + 5, w: cabinet.w - 12, h: cabinet.y + cabinet.h - bar.y - BAR - 11 };
    const sockets = SOCKETS.map((_, i) => { const [a, b] = [i, i + 1].map((n) => Math.round((n * board.w) / 4)); return { x: board.x + a, y: board.y, w: b - a, h: board.h }; });
    return { ...base, board, keys, cabinet, bar, screen, sockets, jacks: sockets.map((s) => ({ x: s.x + (s.w >> 1), y: s.y + 12 })), drawer: null, win: null, sheet: { x: screen.x - 1, y: screen.y - 2, w: screen.w + 5, h: screen.h + 7 }, outlet: { x: w >> 1, y: board.y - 1 }, loose: { x: (w >> 1) + 6, y: board.y + 12 } };
  }
  const low = shape === "low", left = low ? 116 : Math.min(208, Math.round(w * 0.3)), edge = low ? 25 : 30, top = h - edge - (low ? 2 : 6), row = low ? Math.floor((top - HEAD - 12) / 4) : Math.max(25, Math.min(34, Math.floor((top - HEAD - 100) / 4)));
  const board = { x: 8, y: top - row * 4 - (low ? 4 : 14), w: left - 14, h: row * 4 }, cabinet = { x: left + (low ? 2 : 6), y: HEAD + (low ? 3 : 9), w: w - left - (low ? 5 : 14), h: h - HEAD - (low ? 6 : 17) };
  const rim = low ? 5 : 8, bar = { x: cabinet.x + rim, y: cabinet.y + rim, w: cabinet.w - rim * 2, h: BAR }, screen = { x: cabinet.x + rim + 1, y: bar.y + BAR + (low ? 4 : 7), w: cabinet.w - rim * 2 - 2, h: cabinet.y + cabinet.h - rim - bar.y - BAR - (low ? 5 : 8) };
  const sockets = SOCKETS.map((_, i) => ({ x: board.x, y: board.y + i * row, w: board.w, h: row })), wall = { x: 12, y: HEAD + 9, w: left - 22, h: board.y - HEAD - 24 };
  return { ...base, board, keys: null, cabinet, bar, screen, sockets, jacks: sockets.map((s) => ({ x: s.x + s.w - (low ? 12 : 17), y: s.y + (s.h >> 1) })), drawer: { x: 8, y: top + 1, w: left - 14, h: edge - 2 }, top, edge, left,
    win: low || wall.h < 40 ? null : wall, sheet: { x: 5, y: HEAD + 3, w: left - 5, h: h - HEAD - 7 }, outlet: { x: cabinet.x + 1, y: cabinet.y + cabinet.h - 22 }, loose: { x: left - 30, y: top - 5 } };
}

/** The poles outside, going off across the valley with the wires between them, and the near one they come in from. */
function poles(p, win, night) {
  const gray = night ? 44 : INK, out = (x, y) => x > win.x + 4 && x < win.x + win.w - 5 && y > win.y + 4 && y < win.y + win.h - 1 && p.open[y * p.width + x];
  const put = (x, y, g = gray) => { const [a, b] = [Math.round(x), Math.round(y)]; if (out(a, b)) p.set(a, b, g); };
  const stands = [[0.66, 0.1, 1], [0.4, 0.38, 0.62], [0.26, 0.52, 0.4], [0.16, 0.6, 0.26]].map(([x, y, k]) => ({ x: win.x + win.w * x, y: win.y + win.h * y, k }));
  for (const { x, y, k } of stands) {
    const tall = win.h * (k > 0.9 ? 1 : k * 0.75), arm = Math.round(13 * k);
    for (let j = 0; j < tall; j += 1) for (let i = 0; i < Math.max(1, Math.round(3 * k)); i += 1) put(x + i, y + j);
    for (const dy of [4, 11]) for (let i = -arm; i <= arm + 1; i += 1) { put(x + i, y + dy * k); if (k > 0.9) put(x + i, y + dy + 1); }
    if (k > 0.5) for (const i of [-arm, -arm / 2, arm / 2, arm]) { put(x + i, y + 4 * k - 1, 220); put(x + i, y + 4 * k - 2, 220); }
  }
  const lines = [];
  for (const side of [-1, 1]) for (let n = 0; n < stands.length - 1; n += 1) {
    const [a, b] = [stands[n + 1], stands[n]], from = { x: a.x + side * 13 * a.k, y: a.y + 4 * a.k }, to = { x: b.x + side * 13 * b.k, y: b.y + 4 * b.k }, long = Math.ceil(to.x - from.x);
    for (let i = 0; i <= long; i += 1) { const t = i / long, spot = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * 9 * b.k }; put(spot.x, spot.y); if (side > 0) lines.push({ ...spot, n }); }
  }
  // Nearest last, so whatever comes in goes from the far end to the window.
  return lines.sort((a, b) => b.n - a.n || a.x - b.x).filter(({ x, y }) => out(Math.round(x), Math.round(y)));
}
/** A hole for a plug, in its brass ring. */
function jack(p, x, y) { p.disc(x, y, 6, INK); p.disc(x, y, 5, 146); p.disc(x - 1, y - 1, 4, 204); p.disc(x, y, 3, 92); p.disc(x, y, 2, INK); tint(p, x - 5, y + 7, 11, 1, 40); }
/** A small lamp behind glass. */
function lamp(p, x, y, on) { p.disc(x, y, 4, INK); p.disc(x, y, 3, on ? 247 : 70); if (on) glow(p, { x: x - 12, y: y - 12, w: 25, h: 25 }, x, y, 46, 8); else p.set(x - 1, y - 1, 130); }

function drawStill(plan, part) {
  const { w, h, shape, board, cabinet, screen, bar, win, sockets, jacks, drawer, top, edge, left } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h), narrow = shape === "narrow";
  planks(p, 0, HEAD, w, h - HEAD, hour.back - (dark ? 40 : 16), 2011); tint(p, 0, HEAD, w, 5, -34);
  let weather = null, lines = [];
  if (win) {
    weather = windowOn(p, win, part, shader(p, w, h)); lines = poles(p, win, dark);
    lay(p, win.x - 4, win.y + win.h, win.w + 8, 5, hour.lip, 2017, { strength: 0.7 }); tint(p, win.x - 4, win.y + win.h, win.w + 8, 1, 46); p.rect(win.x - 4, win.y + win.h + 5, win.w + 8, 1, INK); tint(p, win.x - 2, win.y + win.h + 6, win.w + 6, 3, -44);
  }
  if (!narrow) {
    // The bench along the wall, with the drawer of kept pages in its edge.
    bench(p, { x: 0, y: top, w: left, deep: shape === "low" ? 3 : 9, edge }, hour, 2031);
    front(p, { x: drawer.x, y: drawer.y + 2, w: drawer.w, h: drawer.h - 4 }, hour.lip - 4, 2037, 4, false);
    const under = top + edge; lay(p, 0, under, left, h - under, hour.wood - 44, 2041); p.rect(0, under, left, 1, INK);
  }
  // The board: a slab of its own, screwed to the wall, with the wires going in at its head.
  if (win) for (let i = 0; i < 4; i += 1) { const x = win.x + win.w - 34 + i * 7; for (let y = win.y + win.h + 6; y < board.y; y += 1) { p.set(x, y, INK); p.set(x + 1, y, 92); } p.rect(x - 1, win.y + win.h + 8, 4, 2, 220); }
  for (let i = 1; i < 4; i += 1) { tint(p, board.x + board.w - 1 + i, board.y + 3, 1, board.h, -46 + i * 8); tint(p, board.x + 3, board.y + board.h - 1 + i, board.w, 1, -46 + i * 8); }
  p.rect(board.x - 1, board.y - 1, board.w + 2, board.h + 2, INK); lay(p, board.x, board.y, board.w, board.h, hour.wood + 6, 2051, { knots: 2 }); tint(p, board.x, board.y, board.w, 1, 54); tint(p, board.x, board.y, 1, board.h, 26); tint(p, board.x, board.y + board.h - 1, board.w, 1, -56);
  sockets.slice(1).forEach((s) => { if (narrow) { tint(p, s.x, s.y + 3, 1, s.h - 6, -70); tint(p, s.x + 1, s.y + 3, 1, s.h - 6, 34); } else { tint(p, s.x + 3, s.y, s.w - 6, 1, -70); tint(p, s.x + 3, s.y + 1, s.w - 6, 1, 34); } });
  jacks.forEach(({ x, y }) => jack(p, x, y));

  // The cabinet, its glass, and the slot the address is written in.
  for (let i = 1; i < 6; i += 1) { tint(p, cabinet.x + cabinet.w - 1 + i, cabinet.y + 5, 1, cabinet.h - 5, -46 + i * 6); tint(p, cabinet.x + 5, cabinet.y + cabinet.h - 1 + i, cabinet.w, 1, -46 + i * 6); }
  p.rect(cabinet.x - 1, cabinet.y - 1, cabinet.w + 2, cabinet.h + 2, INK); lay(p, cabinet.x, cabinet.y, cabinet.w, cabinet.h, hour.wood + 12, 2061, { knots: 3 }); tint(p, cabinet.x, cabinet.y, cabinet.w, 2, 46); tint(p, cabinet.x, cabinet.y, 1, cabinet.h, 30); tint(p, cabinet.x, cabinet.y + cabinet.h - 2, cabinet.w, 2, -56); tint(p, cabinet.x + cabinet.w - 1, cabinet.y, 1, cabinet.h, -40);
  if (shape === "wide") for (const x of [cabinet.x + 2, cabinet.x + cabinet.w - 5]) for (const y of [cabinet.y + 3, cabinet.y + cabinet.h - 6]) peg(p, x, y);
  hollow(p, screen.x - 1, screen.y - 1, screen.w + 2, screen.h + 2, 30, hour);
  p.rect(bar.x, bar.y, bar.w, bar.h, INK); tint(p, bar.x, bar.y + bar.h, bar.w, 1, 50);
  if (dark) glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, screen.x, screen.y + screen.h * 0.4, 20, w * 0.3);
  const { back, title } = lintel(p, plan, hour, ["Internet"]);
  return { p, back, title, weather, lines };
}

/** Draws the cord with its plug at `to`: pushed in, or lying loose. `put(x, y, gray)` is a pixel and `shade(x, y)` its shadow. */
export function drawCord(put, shade, plan, to, plugged) {
  const { outlet, shape } = plan, narrow = shape === "narrow", box = (x, y, w, h, gray) => { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) put(x + i, y + j, gray); };
  if (narrow) box(outlet.x - 3, outlet.y - 1, 7, 3, INK);
  else { box(outlet.x - 3, outlet.y - 4, 5, 9, INK); box(outlet.x - 2, outlet.y - 3, 3, 7, 122); }
  // It leaves the plug, hangs, and comes up into the cabinet.
  const from = { x: outlet.x - (narrow ? 0 : 2), y: outlet.y }, out = !plugged ? 24 : shape === "low" ? 26 : 16;
  const hang = narrow ? [{ x: to.x, y: to.y - 12 }, { x: from.x, y: from.y + 5 }] : [{ x: to.x + (from.x < to.x + 10 ? 8 : out), y: to.y + 8 + Math.max(0, from.y - to.y) * 0.5 }, { x: from.x - 15, y: from.y + (to.y > from.y - 24 ? 6 : 15) }];
  const long = 200, mix = (key, t) => to[key] * (1 - t) ** 3 + 3 * hang[0][key] * t * (1 - t) ** 2 + 3 * hang[1][key] * t * t * (1 - t) + from[key] * t ** 3;
  const spots = Array.from({ length: long + 1 }, (_, i) => [Math.round(mix("x", i / long)), Math.round(mix("y", i / long))]);
  for (const [x, y] of spots) shade(x + 3, y + 3);
  for (const [x, y] of spots) box(x - 1, y - 1, 3, 3, INK);
  for (const [x, y] of spots) put(x, y - 1, 110);
  const [x, y] = [Math.round(to.x), Math.round(to.y)];
  if (!plugged) { box(x - 9, y - 3, 12, 7, INK); box(x - 8, y - 2, 10, 5, 84); box(x - 8, y - 2, 10, 1, 163); box(x - 15, y - 1, 6, 3, INK); box(x - 14, y, 5, 1, 232); return; }
  for (const [r, gray, dx] of [[5, INK, 0], [4, 84, 0], [2, 186, 1]]) for (let b = -r; b <= r; b += 1) for (let a = -r; a <= r; a += 1) if (a * a + b * b <= r * r + r * 0.6) put(x - dx + a, y - dx + b, gray);
  put(x - 2, y - 2, 247);
}

// ---- The birds on the wire ---- They go when they're startled, and come back when it's quiet.
const AWAY = 34, GONE = 130;
let startled = false;
export const startle = () => { startled = true; };
const SITS = ["...###.", "...####", ".#####.", "######.", "#.###..", "..#.#.."], FLAPS = [["#.....#", "##...##", ".#####.", "...#..."], [".......", "..###..", "#######", "#..#..#"]];
function flock(plan, lines, gray) {
  const wires = [0, 1].map((k) => lines.filter(({ n }) => n === k)), birds = [[0, 0.2], [0, 0.29], [0, 0.55], [0, 0.8], [1, 0.45], [1, 0.62]].flatMap(([k, at], i) => (wires[k].length > 6 ? [{ ...wires[k][Math.floor(at * wires[k].length)], i }] : []));
  let left = null;
  const mark = (put, rows, x, y) => rows.forEach((row, j) => [...row].forEach((c, a) => c === "#" && put(x + a - 3, y + j, gray)));
  return (put, n, still, look) => {
    if (left !== null && n - left > GONE + birds.length * 9 + 14) left = null;
    if (left === null && !still && (startled || (look && birds.some(({ x, y }) => Math.hypot(look.x - x, look.y - y) < 14)))) left = n;
    startled = false;
    for (const { x, y, i } of birds) {
      const gone = left === null ? null : n - left - (i % 3), home = left === null ? 0 : left + GONE + i * 9 - n; // moments until it's back
      if (still || gone === null || gone < 0 || home <= -10) { mark(put, SITS, x, y - 6); continue; }
      const side = i % 2 ? 1 : -1;
      if (gone < AWAY) mark(put, FLAPS[(gone + i) % 2], x + side * gone * (1.6 + i * 0.2), y - 4 - gone * (1.5 + (i % 3) * 0.4));
      else if (home <= 12) mark(put, FLAPS[(n + i) % 2], x + side * (home + 10) * 2, y - 4 - (home + 10) * 1.4);
    }
  };
}

let kept = null;
/** `lit` says which of SOCKETS have somebody in, and `papers` whether anything's in the drawer. `bell` runs down after a page is asked for, and it comes in along the wires. */
export function drawLine(plan, part, lit, papers = false) {
  if (kept?.plan !== plan || kept.part !== part) { kept = { plan, part, ...drawStill(plan, part) }; kept.birds = flock(plan, kept.lines, part === "night" ? 122 : INK); }
  const { p, back, title, weather, lines, birds } = kept, own = new PixelBuffer(plan.w, plan.h), { drawer } = plan;
  own.pixels.set(p.pixels); own.open.set(p.open);
  plan.sockets.forEach((s, i) => { if (plan.shape === "narrow") lamp(own, s.x + 10, s.y + 13, lit[i]); else lamp(own, s.x + (plan.shape === "low" ? 8 : 13), s.y + (s.h >> 1), lit[i]); });
  if (drawer && papers) for (const [x, w, up, gray] of [[14, 46, 3, 204], [40, 58, 4, 247], [78, 40, 2, 226]]) if (x + w < drawer.w - 6) { own.rect(drawer.x + x, drawer.y + 1 - up, w, up + 1, INK); own.rect(drawer.x + x + 1, drawer.y + 2 - up, w - 2, up, gray); }
  const base = Uint32Array.from(own.pixels, opaque);
  return {
    width: plan.w, height: plan.h, back, title, display: plan.display, pixels: own, steady: !weather,
    frame(target, n, { still, bell, look }) {
      target.set(base);
      if (!weather) return;
      const put = (x, y, gray) => { const [a, b] = [Math.round(x), Math.round(y)]; if (a >= 0 && b >= 0 && a < plan.w && b < plan.h) target[b * plan.w + a] = opaque(gray); };
      const outside = (x, y, gray) => { const [a, b] = [Math.round(x), Math.round(y)]; if (a >= 0 && b >= 0 && a < plan.w && b < plan.h && own.open[b * plan.w + a]) put(a, b, gray); };
      weather(put, still ? 0 : n);
      birds(outside, n, still, look);
      const gone = 26 - bell; // what was asked for, coming in from pole to pole
      if (!still && bell && gone < 9) { const spot = Math.floor(((gone + 1) / 9) * (lines.length - 1)); for (let i = Math.max(0, spot - 7); i <= spot; i += 1) { put(lines[i].x, lines[i].y, 247); put(lines[i].x, lines[i].y + 1, 247); } }
    },
  };
}
