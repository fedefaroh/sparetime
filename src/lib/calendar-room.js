// Calendar's place: the kitchen wall. A calendar with a picture for the month hangs from a nail, and beside it, or under it,
// the chosen day hangs on a leaf of its own. Everything's place is worked out here, in drawn pixels. No React.
import { cloud, hash } from "./bulletin-paper.js";
import { drawMonth } from "./calendar-pictures.js";
import { figures, spell } from "./home-lettering.js";
import { HEAD, beam, brushes, glow, hollow, ledge, opaque, wall } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const NAME = [spell("Calendar", 3), spell("Calendar", 1)];
const PAPER = { morning: 212, day: 217, evening: 204, night: 194 };
const [CLEAR, SHADOW, INK] = [0, 1, 13];
const COIL = 8; // the wire the pages turn on
const ROW = 25; // a square tall enough for its number and a line of writing
export const LINE = 14; // from one ruled line of the day's leaf to the next

/** `page` is the paper under the picture: the month's name, the days of the week, then `grid`. `words` says whether a square has room for what's written on it. */
export function planCalendar(W, H) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), tallest = Math.ceil(H / scale);
  const shape = w >= 470 && tallest >= 260 ? "wide" : w >= 380 && tallest < 260 ? "low" : "narrow", wide = shape === "wide", low = shape === "low", narrow = shape === "narrow";
  const head = wide ? 28 : 23, days = wide ? 12 : 10, foot = wide ? 11 : 4;
  let h = Math.max(tallest, low ? 195 : 0), cal, leaf, picture = 0;
  if (narrow) {
    const roomy = w >= 300, least = roomy ? 128 : 118, row = roomy ? 27 : 21, body = COIL + head + days + row * 6 + 8;
    h = Math.max(tallest, HEAD + 4 + body + 5 + least + foot);
    const spare = h - HEAD - 4 - body - 5 - least - foot;
    picture = spare >= 40 ? Math.min(Math.round(w * 0.42), Math.round(spare * (roomy ? 0.7 : 0.94))) : 0;
    cal = { x: 3, y: HEAD + 4, w: w - 7, h: body + picture }; leaf = { x: 3, y: cal.y + cal.h + 5, w: w - 7 }; leaf.h = h - foot - leaf.y;
  } else {
    const gap = wide ? Math.min(30, Math.round(w * 0.035)) : 8, room = w - (wide ? 26 : 9), long = wide ? Math.min(368, Math.round(room * 0.585)) : Math.round(room * 0.56), other = Math.min(256, room - long - gap), x = Math.round((w - long - gap - other) / 2);
    const y = HEAD + (wide ? 13 : 4), tall = Math.min(420, h - foot - y - (wide ? 6 : 2)); const left = tall - COIL - 7 - head - days - ROW * 6; picture = wide ? Math.round(Math.min(150, tall * 0.37, left >= 84 ? left : tall)) : 0;
    cal = { x, y, w: long, h: tall }; leaf = { x: x + long + gap, y: y + (wide ? 5 : 0), w: other, h: tall - (wide ? 16 : 0) };
  }
  const page = { x: cal.x + 4, y: cal.y + picture + COIL, w: cal.w - 8, h: cal.h - picture - COIL - 7 };
  const grid = { x: page.x, y: page.y + head + days, w: page.w, h: page.h - head - days };
  const seat = w >= 290 ? (w >= 470 ? { x: w - 114, y: 7, w: 108, h: 16 } : { x: w - 63, y: 7, w: 57, h: 16 }) : null, tight = w < 180;
  const inside = { x: leaf.x + 7, y: leaf.y + 11, w: leaf.w - 14, h: leaf.h - 20 };
  return {
    kind: wide ? "wide" : "narrow", shape, tight, scale, w, h, wide: w >= 470, cal, leaf, page, grid, ground: h - foot, foot, display: seat,
    picture: picture ? { x: cal.x + 5, y: cal.y + 5, w: cal.w - 10, h: picture - 8 } : null,
    title: { x: page.x, y: page.y, w: page.w, h: head }, days: { x: page.x, y: page.y + head, w: page.w, h: days }, words: grid.w / 7 >= 36 && grid.h / 6 >= ROW,
    day: inside, find: narrow ? { x: 3, y: HEAD + 4, w: w - 7, h: h - foot - HEAD - 4 } : null,
    look: seat ? { x: seat.x - (w >= 470 ? 80 : 46), y: 4, w: w >= 470 ? 72 : 38, h: 23 } : null, // or, with no room beside the name, in the month's own line
    docks: w >= 640 ? { x: 214, y: 5, w: w - 114 - 80 - 222, h: 20 } : null,
  };
}

/** Paper that has hung in a kitchen: a little uneven, darker at its edges. */
function paper(p, x, y, w, h, base, seed) {
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
    const near = Math.min(i, j, w - 1 - i, h - 1 - j);
    let gray = base + (cloud(i / 19, j / 15, seed) - 0.5) * 9 + (hash(i + seed, j) - 0.5) * 4; if (near < 5) gray -= (5 - near) * 1.8; if (hash((i >> 1) + seed, j * 3) > 0.99) gray -= 12;
    p.set(x + i, y + j, Math.max(13, Math.min(247, Math.round(gray / 3) * 3)));
  }
}
/** Something hanging: its shadow on the wall, down and to the right. */
const shade = (p, { x, y, w, h }, by = 5) => { for (let i = 0; i < by; i += 1) { tint(p, x + w + i, y + 4 + i, 1, h - 3, -52 + i * 8); tint(p, x + 4 + i, y + h + i, w - 4, 1, -52 + i * 8); } };
const nail = (p, x, y) => { p.rect(x - 1, y - 1, 4, 4, INK); p.rect(x, y, 2, 1, 204); p.rect(x, y + 1, 2, 1, 122); };

/** The sheet Find is read on where it covers the wall. */
export function drawPage(w, h, part) {
  const p = new PixelBuffer(w, h); p.pixels.fill(CLEAR);
  p.rect(2, 2, w - 2, h - 2, SHADOW); p.rect(0, 0, w - 2, h - 2, INK); paper(p, 1, 1, w - 4, h - 4, PAPER[part], 71);
  return p;
}

function drawStill(plan, part, month) {
  const { w, h, cal, leaf, page, title, picture, ground, foot, display, shape } = plan, hour = HOUR[part], dark = part === "night" || part === "evening", p = new PixelBuffer(w, h), base = PAPER[part];
  wall(p, w, h, hour.wall - (dark ? 0 : 14), dark ? [[cal.x + cal.w * 0.5, cal.y + cal.h * 0.3, 44, w * 0.36]] : [[w * 0.3, h * 0.2, 12, w * 0.4]]);
  // Boards up to the height of a chair, with a rail along the top.
  if (shape === "wide") {
    const top = Math.round(HEAD + (h - HEAD) * 0.62); lay(p, 0, top, w, ground - top, hour.back - (dark ? 26 : 12), 401, { strength: 0.6 });
    for (let x = 5; x < w; x += 15) { tint(p, x, top + 6, 1, ground - top - 6, -56); tint(p, x + 1, top + 6, 1, ground - top - 6, 26); }
    lay(p, 0, top, w, 6, hour.lip - 8, 409, { strength: 0.7 }); tint(p, 0, top, w, 1, 40); tint(p, 0, top + 5, w, 1, -76); tint(p, 0, top + 6, w, 2, -40); tint(p, 0, top - 1, w, 1, -30);
  }
  // By day the window opposite lies across the wall.
  if (!dark) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let y = 0; y < h * 0.24; y += 1) { const by = Math.round(HEAD + 12 + j * (h * 0.24 + 6) + y); if (by < ground) tint(p, Math.round(w * (part === "day" ? 0.6 : 0.36) + i * (w * 0.14 + 6) - by * 0.3), by, Math.round(w * 0.14), 1, 13); }
  ledge(p, w, ground, hour, Math.max(6, foot));

  // The calendar: the picture's page over the back card, the wire, and the month's page with the rest of the year under it.
  shade(p, cal); const cx = Math.round(cal.x + cal.w / 2);
  if (shape === "wide") { for (const s of [-1, 1]) p.line(cx, cal.y - 8, cx + s * 22, cal.y, INK); nail(p, cx - 1, cal.y - 10); }
  p.rect(cal.x, cal.y, cal.w, cal.h, INK); if (picture) { paper(p, cal.x + 1, cal.y + 1, cal.w - 2, page.y - COIL - cal.y - 1, base, 31); }
  if (picture) { p.rect(picture.x - 1, picture.y - 1, picture.w + 2, picture.h + 2, INK); const print = drawMonth(month, picture.w, picture.h); for (let y = 0; y < picture.h; y += 1) for (let x = 0; x < picture.w; x += 1) p.set(picture.x + x, picture.y + y, Math.round(print.pixels[y * picture.w + x] * (dark ? 0.9 : 1))); }
  const from = page.y - COIL + (picture ? 3 : 1);
  paper(p, cal.x + 1, from, cal.w - 2, cal.y + cal.h - from - 1, base, 47 + month);
  p.rect(cal.x + 1, from, cal.w - 2, 1, picture ? INK : base);
  for (let i = 0; i < 3; i += 1) { p.rect(cal.x + 1, cal.y + cal.h - 2 - i * 2, cal.w - 2, 1, i ? 122 : 84); } // the months under this one
  for (let x = cal.x + 9; x < cal.x + cal.w - 9; x += 8) { const y = page.y - COIL + (picture ? -3 : -4); p.rect(x, y + 1, 3, 3, INK); p.rect(x, y + 7, 3, 3, INK); p.rect(x, y + 2, 1, 7, dark ? 204 : 232); p.rect(x + 1, y + 1, 1, 8, 104); p.rect(x + 2, y + 3, 1, 4, INK); }
  // The month's name is printed on a band across the page.
  p.rect(title.x + 1, title.y + title.h - 1, title.w - 2, 1, INK);

  // The day's own leaf, off a block that hangs from a clip.
  shade(p, leaf); p.rect(leaf.x, leaf.y, leaf.w, leaf.h, INK); paper(p, leaf.x + 1, leaf.y + 1, leaf.w - 2, leaf.h - 2, base + 3, 83);
  for (let i = 0; i < 4; i += 1) p.rect(leaf.x + 1, leaf.y + leaf.h - 2 - i * 2, leaf.w - 2, 1, i ? 140 : 84);
  p.rect(leaf.x - 2, leaf.y - 2, leaf.w + 4, 11, INK); p.rect(leaf.x - 1, leaf.y - 1, leaf.w + 2, 9, 74); p.rect(leaf.x - 1, leaf.y - 1, leaf.w + 2, 1, 163); p.rect(leaf.x - 1, leaf.y + 6, leaf.w + 2, 2, 46); for (const x of [leaf.x + 5, leaf.x + leaf.w - 9]) { p.disc(x + 1, leaf.y + 3, 2, INK); p.rect(x, leaf.y + 3, 3, 1, 178); }
  tint(p, leaf.x + 1, leaf.y + 9, leaf.w - 2, 2, -34);
  if (shape === "wide") { const x = Math.round(leaf.x + leaf.w / 2); p.rect(x - 7, leaf.y - 8, 15, 7, INK); p.rect(x - 6, leaf.y - 7, 13, 6, 122); p.rect(x - 6, leaf.y - 7, 13, 1, 204); nail(p, x - 1, leaf.y - 6); }
  if (dark) glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, w * 0.45, HEAD + (h - HEAD) * 0.3, 14, w * 0.4);
  const { back, title: name } = beam(p, w, hour, plan.kind === "narrow", 0, NAME);
  if (display) hollow(p, display.x, display.y, display.w, display.h, 23, hour);
  return { p, back, name };
}

let kept = null;
export function drawCalendarRoom(plan, part, month) {
  if (kept?.plan !== plan || kept.part !== part || kept.month !== month) kept = { plan, part, month, ...drawStill(plan, part, month) };
  const { p, back, name } = kept, { w, h, cal, leaf } = plan, base = Uint32Array.from(p.pixels, opaque);
  const swings = plan.shape === "wide" && leaf.x - cal.x - cal.w >= 15, at = { x: Math.round((cal.x + cal.w + leaf.x + 4) / 2), y: cal.y + 14 };
  return {
    width: w, height: h, back, title: name, display: plan.display, pixels: p, steady: !swings,
    /** Only the pencil on its string moves, as much as a pencil does. */
    frame(target, n, { still } = {}) {
      target.set(base);
      if (!swings) return;
      const { put, box } = brushes(target, w, h), sway = still ? 0 : Math.sin(n * 0.06) * 0.018, long = Math.round(cal.h * 0.36);
      const spot = (d, a = 0) => [at.x + Math.sin(sway) * d + a, at.y + d];
      box(at.x - 1, at.y - 2, 3, 3, INK); put(at.x, at.y - 2, 204);
      for (let d = 1; d < long; d += 1) put(...spot(d), d % 3 ? 60 : 163);
      for (let d = 0; d < 44; d += 1) { const [x, y] = spot(long + d); if (d < 5) box(x - 2, y, 5, 1, d < 2 ? 122 : 178); else if (d < 37) { put(x - 2, y, INK); put(x - 1, y, 204); put(x, y, 232); put(x + 1, y, 122); put(x + 2, y, INK); } else { const half = Math.max(0, 2 - Math.floor((d - 37) / 2.4)); for (let a = -half; a <= half; a += 1) put(x + a, y, d > 41 || Math.abs(a) === half ? INK : 232); } }
    },
  };
}

// ---- Small things printed or pencilled on the paper. 0 is clear. ----
const blank = (w, h) => { const p = new PixelBuffer(w, h); p.pixels.fill(CLEAR); return p; };
/** A day's number, as large as the leaf allows. */
export const drawFigure = (day, k) => { const p = blank(String(day).length * 12 * k - 2 * k, 14 * k); figures(p, p.width / 2, 0, day, INK, k); return p; };
/** Round today, drawn by hand: it doesn't quite meet. */
export function drawRing(w = 23, h = 18) {
  const p = blank(w, h);
  for (let a = -0.5; a < 6.1; a += 0.02) { const r = 1 - a * 0.022, x = w / 2 + Math.cos(a) * (w / 2 - 1.5) * r, y = h / 2 + Math.sin(a) * (h / 2 - 1.5) * r; p.set(x, y, 40); if (a > 1 && a < 4) p.set(x, y + 1, 40); }
  return p;
}
/** A day that's gone. */
export function drawStroke(w = 15, h = 10) { const p = blank(w, h); for (let i = 0; i < w; i += 1) { const y = h - 1 - (i / w) * (h - 2) + Math.sin(i * 0.5) * 0.4; p.set(i, y, 122); } return p; }
export function drawMoon(phase, r = 4) {
  const p = blank(r * 2 + 1, r * 2 + 1);
  for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const away = Math.hypot(x, y); if (away > r + 0.4) continue; const lit = phase === "full" || (phase === "first" && x > 0) || (phase === "last" && x < 0); p.set(x + r, y + r, away > r - 0.6 ? INK : lit ? 247 : INK); }
  return p;
}
export const drawRule = () => { const p = blank(LINE, LINE); p.rect(0, LINE - 1, LINE, 1, 163); return p; };
