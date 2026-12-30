// Notes is a desk seen from above, in the light of the hour: the rail along its back with the way home and the name cut into
// it, a pencil in its groove, a cup of tea, and room for journals. Everything's place is worked out here, in drawn pixels.
// No React.
import { spell } from "./home-lettering.js";
import { HEAD, beam, glow, hollow, opaque } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const NAME = [spell("Notes", 3), spell("Notes", 1)];
const EDGE = 6; // the front of the desk
const CUP = 96; // the right of a wide desk, where the cup is

export function planDesk(W, H) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), h = Math.max(150, Math.ceil(H / scale));
  const two = w >= 440, wide = w >= 470, cup = w >= 540 && h >= 210;
  const top = HEAD + 1, tall = h - EDGE - top;
  // Journals: as many across as fit, never fewer than two.
  const book = w >= 184 && tall >= 150 ? { w: 78, h: 104 } : { w: 66, h: 88 };
  const area = { x: 6, y: top, w: w - 12 - (cup ? CUP - 6 : 0), h: tall };
  const columns = Math.max(2, Math.floor((area.w - 4) / (book.w + (two ? 18 : 10))));
  // An open one.
  const long = Math.min(two ? 640 : 320, area.w - (two ? 10 : 0)), open = { w: long, h: Math.min(460, tall - (two ? 14 : 8)) };
  open.x = Math.round(area.x + (area.w - long) / 2) + 2;
  open.y = top + Math.max(3, Math.round((tall - open.h) / 2));
  // Making one: the journal and its key stay where they are, and the choices go beside or under it.
  const roomy = two && tall >= 210;
  const large = roomy && tall >= 290 && w >= 600 ? { w: 168, h: 222 } : roomy ? { w: 142, h: 188 } : two ? { w: 102, h: 136 } : book;
  const at = two ? { x: 20, y: top + (roomy ? 22 : 6) } : { x: 8, y: top + 9 };
  const maker = two
    ? { book: { ...at, ...large }, key: { x: at.x, y: at.y + large.h + 4, w: large.w - 5, h: 25 }, choices: { x: at.x + large.w + 18, y: top, w: Math.min(360, area.w - large.w - 32), h: tall } }
    : { book: { ...at, ...large }, key: { x: at.x + large.w + 7, y: at.y + large.h - 31, w: w - large.w - 25, h: 25 }, choices: { x: 0, y: at.y + large.h + 3, w, h: h - EDGE - at.y - large.h - 3 } };
  return {
    kind: wide ? "wide" : "narrow", scale, w, h, wide, two, cup, top, book, area, columns, open, maker,
    display: w >= 290 ? (wide ? { x: w - 114, y: 7, w: 108, h: 16 } : { x: w - 63, y: 7, w: 57, h: 16 }) : null,
    find: wide ? { x: w - 114 - 132, y: 7, w: 122, h: 16 } : null,
    docks: w >= 560 ? { x: 160, y: 5, w: w - 114 - 132 - 170, h: 20 } : null,
  };
}

/** The desk itself, as one still picture. */
export function drawDesk(plan, part) {
  const { w, h, wide, display, find, cup } = plan, hour = HOUR[part], day = part === "morning" || part === "day", p = new PixelBuffer(w, h);
  // Three boards, glued edge to edge, a shade darker than the rail so that paper stands out on them.
  const tall = h - HEAD, each = Math.ceil(tall / Math.max(2, Math.round(tall / 120)));
  for (let y = HEAD, n = 0; y < h; y += each, n += 1) {
    lay(p, 0, y, w, Math.min(each, h - y), hour.wood - 20 + ((n * 5) % 9) - 4, 211 + n * 13, { knots: Math.max(1, Math.round(w / 230)), strength: 0.85 });
    if (n) { tint(p, 0, y, w, 1, -46); tint(p, 0, y + 1, w, 1, 20); }
  }
  // Years of use: rings from cups, a few scratches, and ink that was never quite got out.
  const ring = (cx, cy, r, from, to) => { for (let a = from; a < to; a += 0.02) for (const d of [0, 1]) tint(p, Math.round(cx + Math.cos(a) * (r + d)), Math.round(cy + Math.sin(a) * (r + d)), 1, 1, d ? -13 : -22); };
  ring(w * 0.61, HEAD + tall * 0.62, 16, 0.6, 5.7); ring(w * 0.24, HEAD + tall * 0.9, 15, 2.2, 6.6);
  for (const [x, y, long, lean] of [[0.12, 0.3, 26, 0.3], [0.47, 0.17, 18, -0.5], [0.71, 0.86, 30, 0.2], [0.36, 0.7, 14, 0.8]]) for (let i = 0; i < long; i += 1) tint(p, Math.round(w * x + i), Math.round(HEAD + tall * y + i * lean), 1, 1, i % 7 === 5 ? 0 : 24);
  for (const [x, y, r] of [[0.83, 0.33, 3], [0.845, 0.36, 1], [0.81, 0.35, 1]]) for (let b = -r; b <= r; b += 1) for (let a = -r; a <= r; a += 1) if (a * a + b * b <= r * r) tint(p, Math.round(w * x + a), Math.round(HEAD + tall * y + b), 1, 1, -58);
  // The light: panes of a window lying across it by day, a lamp's pool after dark.
  if (day) {
    const px = Math.round(w * 0.5), pw = Math.round(Math.min(120, w * 0.3)), ph = Math.round(Math.min(110, tall * 0.4));
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let y = 0; y < ph; y += 1) { const by = HEAD + 14 + j * (ph + 7) + y; tint(p, px + i * (pw + 7) - Math.round((by - HEAD) * 0.42), by, pw, 1, part === "morning" ? 26 : 20); }
  } else {
    tint(p, 0, HEAD, w, h - HEAD, part === "night" ? -26 : -14);
    glow(p, { x: 0, y: HEAD, w, h: h - HEAD }, w * (wide ? 0.42 : 0.5), HEAD + tall * 0.36, part === "night" ? 62 : 46, Math.max(150, w * 0.42));
  }
  // The rail's shadow falls on the desk; its front edge is rounded.
  for (let i = 0; i < 6; i += 1) tint(p, 0, HEAD + i, w, 1, -44 + i * 7);
  lay(p, 0, h - EDGE, w, EDGE, hour.wood + 8, 97, { strength: 0.9 }); p.rect(0, h - EDGE - 1, w, 1, 13); tint(p, 0, h - EDGE, w, 1, 50); tint(p, 0, h - EDGE + 1, w, 1, 20); tint(p, 0, h - 2, w, 1, -48); p.rect(0, h - 1, w, 1, 13);
  const { back, title } = beam(p, w, hour, !wide, 0, NAME);
  if (display) hollow(p, display.x, display.y, display.w, display.h, 23, hour);
  if (find) hollow(p, find.x, find.y, find.w, find.h, 23, hour);
  if (cup) {
    const cx = w - 50, cy = HEAD + 54, inside = (x, y, r) => x * x + y * y <= r * r + r * 0.6;
    for (let y = -26; y <= 26; y += 1) for (let x = -26; x <= 26; x += 1) if (inside(x, y, 24)) tint(p, cx + x + 5, cy + y + 6, 1, 1, -40);
    for (let y = -4; y <= 4; y += 1) for (let x = 0; x < 14; x += 1) if (!(x < 10 && Math.abs(y) < 2)) p.set(cx + 20 + x, cy + 8 + y, Math.abs(y) === 4 || x === 13 ? 13 : 196);
    for (let y = -24; y <= 24; y += 1) for (let x = -24; x <= 24; x += 1) {
      const d = Math.hypot(x, y); if (d > 24.4) continue;
      p.set(cx + x, cy + y, d > 23.2 ? 13 : d > 20 ? (x + y < 0 ? 240 : 206) : d > 18.8 ? 13 : d > 16.5 && x + y < 0 ? 34 : 62 + (Math.hypot(x - 6, y - 7) < 6 && Math.hypot(x - 4, y - 5) > 6 ? 70 : 0));
    }
    // A pencil put down beside it, and what it was rubbed out with.
    const px = w - 84, py = HEAD + 104, long = Math.min(96, h - EDGE - py - 14);
    if (long > 50) {
      for (let i = 0; i < long; i += 1) {
        const x = px + Math.round(i * 0.42), y = py + i, tip = long - i;
        for (let a = -1; a < 9; a += 1) tint(p, x + a + 3, y + 3, 1, 1, -34);
        if (tip > 9) { p.rect(x - 1, y, 9, 1, 13); for (let a = 0; a < 7; a += 1) p.set(x + a, y, i < 7 ? [204, 232, 232, 210, 190, 176, 150][a] : i < 11 ? (i & 1 ? 90 : 190) : [150, 214, 214, 122, 122, 74, 60][a]); }
        else { const half = Math.ceil(tip / 2.4); p.rect(x + 3 - half, y, half * 2 + 1, 1, 13); if (half > 1) p.rect(x + 4 - half, y, half * 2 - 1, 1, tip < 5 ? 26 : 220); }
      }
    }
  }
  const base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display, steady: true, open: p.open, pixels: p, frame: (target) => target.set(base) };
}
