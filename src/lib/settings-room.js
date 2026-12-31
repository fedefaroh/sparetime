// Settings as a room: seven things on a shelf, each showing how it's set, over one open drawer that holds the controls.
// Artwork, so it keeps its own grays in Light and Dark. No React.
import { capitals } from "./home-lettering.js";
import { HEAD, PLINTH, beam, brushes, glow, hollow, opaque, plinth, shader, wall, windowOn } from "./joinery.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, peg, tint } from "./wood.js";

export const THINGS = ["you", "appearance", "sound", "programs", "privacy", "work", "about"]; // from the left
export const BAND = 20; // the shelf's front edge, where the names are
/** Where everything is, in drawn pixels. */
export function planSettings(W, H) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2, w = Math.ceil(W / scale), h = Math.max(300, Math.ceil(H / scale)), wide = w >= 470, lines = w >= 340 ? [7] : [3, 4];
  const deep = lines.length > 1 ? (h >= 400 ? 52 : 44) : h >= 395 ? 124 : h >= 350 ? 74 : 58, rows = lines.length, row = deep + BAND, foot = HEAD + rows * row;
  const places = lines.flatMap((count, r) => Array.from({ length: count }, (_, i) => {
    const [x, to] = [i, i + 1].map((n) => Math.round((n * w) / count)), y = HEAD + r * row;
    return { x, y, w: to - x, h: row, floor: y + deep, cx: Math.round(((i + 0.5) * w) / count) };
  }));
  const pane = { x: 7, y: foot + 7, w: w - 14, h: h - PLINTH - 7 - foot - 7 };
  const glass = deep > 100 ? { x: wide ? 60 : 24, y: HEAD + 11, w: w - (wide ? 120 : 48), h: 56 } : null;
  return { kind: wide ? "wide" : "narrow", scale, w, h, wide, glass, deep, rows, row, places, pane, display: wide ? { x: w - 114, y: 7, w: 108, h: 16 } : w >= 290 ? { x: w - 63, y: 7, w: 57, h: 16 } : null };
}
let kept = { key: "", bare: null }; // the room with nothing on its shelf, which only the hour and the size change
function bareRoom(plan, part) {
  const key = [plan.w, plan.h, plan.scale, part].join();
  if (kept.key === key) return kept.bare;
  const { w, h, row, rows, deep, pane, glass } = plan;
  const hour = HOUR[part];
  const day = part === "day" || part === "morning";
  const p = new PixelBuffer(w, h);
  const foot = HEAD + rows * row;
  const shade = shader(p, w, foot);
  wall(p, w, foot, hour.wall + (day ? 0 : 6), plan.wide ? [[w * 0.62, HEAD, day ? 10 : 34, 170]] : []);
  const { back } = beam(p, w, hour, !plan.wide);
  if (plan.display) hollow(p, plan.display.x, plan.display.y, plan.display.w, plan.display.h, 23, hour);
  shade(0, HEAD, w, 3, 40);
  shade(0, HEAD + 3, w, 3, 18);
  let weather = null;
  if (glass) {
    weather = windowOn(p, glass, part, shade);
    shade(glass.x - 2, glass.y + glass.h + 4, glass.w + 8, 3, 30);
    p.rect(glass.x - 5, glass.y + glass.h, glass.w + 10, 5, 13);
    lay(p, glass.x - 4, glass.y + glass.h, glass.w + 8, 4, hour.lip, 27, { strength: 0.7 });
    tint(p, glass.x - 4, glass.y + glass.h, glass.w + 8, 1, 40);
  }
  for (let r = 0; r < rows; r += 1) {
    const y = HEAD + r * row + deep;
    lay(p, 0, y - 2, w, 4, hour.light - 6, 24 + r, { strength: 0.6 });
    tint(p, 0, y - 2, w, 1, 20);
    lay(p, 0, y + 2, w, BAND - 2, hour.lip, 33 + r, { knots: 2, strength: 0.85 });
    tint(p, 0, y + 2, w, 1, 34);
    tint(p, 0, y + BAND - 2, w, 1, -60);
    p.rect(0, y + BAND - 1, w, 1, 13);
    if (r < rows - 1) {
      shade(0, y + BAND, w, 3, 46);
      shade(0, y + BAND + 3, w, 3, 20);
    }
  }
  lay(p, 0, foot, w, h - PLINTH - foot, hour.wood, 51, { strength: 0.9 });
  tint(p, 0, foot, w, 2, -52);
  tint(p, 0, foot + 2, w, 1, -20);
  for (const x of [2, w - 5]) for (const y of [foot + 8, h - PLINTH - 11]) peg(p, x, y);
  // The drawer: a floor of paler boards, deep under its front edge.
  p.rect(pane.x - 1, pane.y - 1, pane.w + 2, pane.h + 2, 13);
  lay(p, pane.x, pane.y, pane.w, pane.h, hour.back - 2, 71, { knots: 2, strength: 0.75 });
  tint(p, pane.x, pane.y, pane.w, 2, -90);
  tint(p, pane.x, pane.y + 2, pane.w, 3, -44);
  tint(p, pane.x, pane.y + 5, 2, pane.h - 5, -40);
  tint(p, pane.x + pane.w - 1, pane.y + 5, 1, pane.h - 5, -24);
  tint(p, pane.x - 1, pane.y + pane.h + 1, pane.w + 3, 1, 48);
  plinth(p, w, h, hour);
  kept = { key, bare: { p, back, weather } };
  return kept.bare;
}

const LAMP = { light: 1, dark: 0, system: 0.5 };
/**
 * Settings. What stands on the shelf shows how things are set: `set` is { name, appearance, sound, still, section }. `frame(target, n)`
 * fills a Uint32Array with moment n; the metronome swings with full motion, and is heard, as it were, while sound is on.
 */
export function createSettings(plan, part, set) {
  const { w, h, places, deep, rows, row, glass } = plan;
  const { p: bare, back, weather } = bareRoom(plan, part);
  const hour = HOUR[part];
  const day = part === "day" || part === "morning";
  const p = new PixelBuffer(w, h);
  p.pixels.set(bare.pixels);
  p.open.set(bare.open);
  const shade = shader(p, w, HEAD + rows * row);
  // The lamp lights the wall round it, and no further than its own shelf.
  const lamp = places[THINGS.indexOf("appearance")];
  const much = LAMP[set.appearance] * (day ? 34 : 120);
  if (much) {
    const under = glass ? glass.y + glass.h + 5 : lamp.y;
    glow(p, { x: 0, y: under, w, h: lamp.floor - 2 - under }, lamp.cx, lamp.floor - 30, much, 74);
    if (glass) {
      glow(p, { x: 0, y: HEAD, w: glass.x - 5, h: under - HEAD }, lamp.cx, lamp.floor - 30, much, 74);
      glow(p, { x: glass.x - 5, y: HEAD, w: w - glass.x + 5, h: glass.y - 1 - HEAD }, lamp.cx, lamp.floor - 30, much, 74);
      glow(p, { x: glass.x + glass.w + 6, y: glass.y - 1, w: w - glass.x - glass.w - 6, h: under - glass.y + 1 }, lamp.cx, lamp.floor - 30, much, 74);
    }
  }
  [plate, lampOf, metronome, books, strongbox, chest, globe].forEach((draw, i) => draw(p, places[i].cx, places[i].floor, { set, shade, hour, day }));
  const base = Uint32Array.from(p.pixels, opaque);
  const [beat, snow] = [places[THINGS.indexOf("sound")], places[THINGS.indexOf("about")]];
  const long = Math.min(32, deep - 20);
  return {
    width: w,
    height: h,
    open: p.open,
    display: plan.display,
    back,
    frame(target, moment, { still = false } = {}) {
      target.set(base);
      const { put } = brushes(target, w, h);
      weather?.(put, still ? 0 : moment);
      const swing = still ? 0.32 : Math.sin(moment * 0.32) * 0.42;
      const foot = beat.floor - 13;
      for (let d = 0; d < long; d += 0.5) {
        put(beat.cx + Math.sin(swing) * d, foot - Math.cos(swing) * d, 13);
        put(beat.cx + Math.sin(swing) * d + 1, foot - Math.cos(swing) * d, 236);
      }
      for (let a = -2; a <= 2; a += 1) for (let b = -1; b <= 2; b += 1) put(beat.cx + Math.sin(swing) * long * 0.62 + a, foot - Math.cos(swing) * long * 0.62 + b, Math.abs(a) === 2 || b === -1 || b === 2 ? 13 : 210);
      if (set.sound) for (const side of [-1, 1]) for (let k = 0; k < 2; k += 1) {
        if (!still && Math.abs(swing) <= 0.3 - k * 0.12) continue;
        for (let a = -0.7; a <= 0.7; a += 0.12) put(beat.cx + side * Math.cos(a) * (17 + k * 5), beat.floor - 24 + Math.sin(a) * (13 + k * 5), day ? 40 : 232);
      }
      for (let i = 0; i < 13; i += 1) {
        const at = still ? i * 7 : moment * 0.35 + i * 7;
        const x = Math.sin(i * 2.4 + at * 0.05) * 10;
        const y = (at % 24) - 14;
        if (x * x + y * y < 150 && y < 8) put(snow.cx + x, snow.floor - 23 + y, 247);
      }
    },
  };
}
const ground = (p, shade, x, w, floor) => { shade(x + 2, floor - 8, w + 3, 6, 22); for (let i = 0; i < w; i += 1) p.set(x + i, floor - 2, 40); };
export function plate(p, cx, floor, { set, shade, hour }) { // Their name on a plate, and a pencil in a cup.
  const name = (set.name.normalize("NFD").toUpperCase().replace(/[^A-Z]/g, "") || "YOU").slice(0, 8), w = Math.max(28, name.length * 4 + 9), x = cx - Math.round(w / 2) - 4, y = floor - 18; ground(p, shade, x, w + 12, floor);
  p.rect(x - 1, y - 1, w + 2, 17, 13); lay(p, x, y, w, 12, hour.light - 14, 161, { strength: 0.6 }); tint(p, x, y, w, 1, 30); lay(p, x, y + 12, w, 3, hour.wood - 40, 162); capitals(p, x + w / 2, y + 4, name, 13);
  const c = x + w + 3; p.line(c + 2, floor - 24, c + 4, floor - 12, 13); p.line(c + 3, floor - 24, c + 5, floor - 12, 220); p.line(c + 6, floor - 21, c + 5, floor - 12, 13); p.rect(c, floor - 13, 9, 11, 13); p.rect(c + 1, floor - 12, 7, 9, 110); p.rect(c + 1, floor - 12, 2, 9, 170);
}
export function lampOf(p, x, floor, { set, shade }) {
  const on = set.appearance === "light", half = set.appearance === "system", y = floor - 46; ground(p, shade, x - 9, 19, floor);
  for (let j = 0; j < 17; j += 1) { const a = 9 + (j >> 1); p.rect(x - a - 1, y + j, a * 2 + 3, 1, 13); for (let i = -a; i <= a; i += 1) p.set(x + i, y + j, on || (half && i < 0) ? (j < 2 || j > 14 ? 200 : 243) : j < 2 || j > 14 ? 70 : 100); }
  p.rect(x - 10, y - 1, 21, 1, 13); p.rect(x - 18, y + 17, 37, 1, 13); p.rect(x - 2, y + 18, 5, 22, 13); p.rect(x - 1, y + 18, 3, 22, 104); p.rect(x - 1, y + 18, 1, 22, 190); p.rect(x - 9, floor - 8, 19, 6, 13); p.rect(x - 8, floor - 7, 17, 4, 104); p.rect(x - 8, floor - 7, 17, 1, 190); for (let j = 0; j < 7; j += 2) p.set(x + 8, y + 18 + j, 200); p.rect(x + 7, y + 25, 3, 3, 13); p.set(x + 8, y + 26, 232);
}
function metronome(p, x, floor, { shade, hour }) {
  ground(p, shade, x - 13, 27, floor); const top = floor - 42;
  for (let j = 0; j < 40; j += 1) { const a = Math.round(4 + j * 0.23); p.rect(x - a - 1, top + j, a * 2 + 3, 1, 13); for (let i = -a; i <= a; i += 1) p.set(x + i, top + j, Math.max(40, hour.wood - 34 + (i < -a + 2 ? 44 : i > a - 2 ? -34 : 0) + ((i * 7 + (j >> 3) * 3) % 5) * 3)); }
  for (let j = 5; j < 29; j += 1) { const a = Math.round(2 + j * 0.17); p.rect(x - a, top + j, a * 2 + 1, 1, 26); } for (let j = 8; j < 28; j += 4) p.rect(x - 1, top + j, 3, 1, 122);
  p.rect(x - 14, floor - 13, 29, 11, 13); lay(p, x - 13, floor - 12, 27, 9, hour.wood - 10, 170); tint(p, x - 13, floor - 12, 27, 1, 50); p.rect(x - 2, floor - 9, 5, 4, 13); p.rect(x - 1, floor - 8, 3, 2, 210); p.rect(x - 4, top - 2, 9, 2, 13);
}
function books(p, cx, floor, { shade }) {
  const all = [[7, 30, 60], [6, 34, 190], [9, 27, 104], [6, 31, 36], [8, 35, 150], [5, 29, 84]]; let x = cx - 21; ground(p, shade, x, 42, floor);
  for (const [w, h, tone] of all) { p.rect(x - 1, floor - h - 3, w + 2, h + 1, 13); p.rect(x, floor - h - 2, w, h, tone); p.rect(x, floor - h - 2, 1, h, Math.min(240, tone + 50)); p.rect(x + 1, floor - h + 3, w - 2, 1, tone > 120 ? 40 : 214); p.rect(x + 1, floor - h + 5, w - 2, 1, tone > 120 ? 40 : 214); p.rect(x + 1, floor - 9, w - 2, 1, tone > 120 ? 40 : 214); x += w + 1; }
}
function chest(p, cx, floor, { set, shade, hour }) {
  const x = cx - 20, y = floor - 38; ground(p, shade, x, 40, floor); p.rect(x - 1, y - 1, 42, 37, 13); lay(p, x, y, 40, 35, hour.wood - 18, 181, { strength: 0.8 }); tint(p, x, y, 40, 1, 56); p.rect(x - 2, y - 3, 44, 3, 13); lay(p, x - 1, y - 2, 42, 1, hour.light, 182);
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 2; c += 1) { const a = x + 3 + c * 18, b = y + 3 + r * 11, out = set.section === "work" && r === 1 && c === 0 ? 1 : 0; p.rect(a - 1, b - 1, 18, 11, 13); lay(p, a, b + out, 16, 9, hour.lip - 10 + out * 18, 183 + r * 2 + c, { strength: 0.7 }); tint(p, a, b + out, 16, 1, 34); p.rect(a + 6, b + 3 + out, 4, 3, 13); p.set(a + 7, b + 3 + out, 236); }
}
export function strongbox(p, cx, floor, { shade, hour }) { // A small iron-bound box, shut, with a padlock on its hasp.
  const x = cx - 18, y = floor - 31; ground(p, shade, x, 36, floor);
  p.rect(x + 1, y + 11, 34, 19, 13); lay(p, x + 2, y + 12, 32, 17, hour.wood - 22, 202, { strength: 0.9 }); tint(p, x + 2, y + 20, 32, 1, -50); // its boards
  for (let j = 0; j < 11; j += 1) p.rect(x + ([4, 2, 1][j] ?? 0), y + j, 36 - 2 * ([4, 2, 1][j] ?? 0), 1, 13); // a rounded lid, wider than the box
  for (let j = 1; j < 10; j += 1) { const inset = [0, 4, 2][j] ?? 1; p.rect(x + inset, y + j, 36 - inset * 2, 1, Math.max(40, hour.wood + (j < 3 ? 26 : 2 - j * 4))); }
  for (const a of [x + 4, x + 29]) { p.rect(a - 1, y + 1, 5, 29, 13); p.rect(a, y + 1, 3, 28, 84); p.rect(a, y + 1, 1, 28, 150); for (const b of [4, 15, 25]) p.set(a + 1, y + b, 236); }
  for (const a of [x + 1, x + 32]) p.rect(a, y + 27, 3, 3, 13);
  p.rect(x + 14, y + 7, 8, 7, 13); p.rect(x + 15, y + 8, 6, 5, 150); // the hasp, and what hangs on it
  p.rect(x + 14, y + 11, 8, 1, 13); for (const [a, b, w, h] of [[15, 12, 6, 1], [14, 13, 2, 4], [20, 13, 2, 4]]) p.rect(x + a, y + b, w, h, 236);
  p.rect(x + 11, y + 16, 14, 12, 13); p.rect(x + 12, y + 17, 12, 10, 200); p.rect(x + 12, y + 17, 12, 1, 247); p.rect(x + 12, y + 26, 12, 1, 120); p.rect(x + 17, y + 19, 2, 3, 13); p.rect(x + 17, y + 22, 2, 3, 13);
}
function globe(p, x, floor, { shade, hour, day }) {
  ground(p, shade, x - 13, 27, floor); const y = floor - 23;
  p.disc(x, y, 15, 13); for (let j = -14; j <= 14; j += 1) for (let i = -14; i <= 14; i += 1) if (i * i + j * j <= 200) { const hill = 5 - Math.sin((i + 8) / 6) * 3; p.shade(x + i, y + j, j > hill ? 0.86 : (day ? 0.62 : 0.26) + (i * i + j * j > 165 ? 0.2 : 0)); }
  for (let j = -9; j < 4; j += 1) for (const s of [-1, 1]) p.set(x + 3 + s * Math.round((j + 9) / 5), y + j, day ? 13 : 200); p.rect(x - 8, y, 6, 6, 13); p.rect(x - 9, y - 1, 8, 1, 13); p.rect(x - 7, y - 3, 4, 2, 13); p.rect(x - 6, y + 2, 2, 2, 247);
  for (let i = 0; i < 6; i += 1) p.set(x - 11 + (i >> 1), y - 5 - i, 247); p.rect(x - 13, floor - 11, 27, 9, 13); lay(p, x - 12, floor - 10, 25, 7, hour.wood - 20, 191); tint(p, x - 12, floor - 10, 25, 1, 50);
}
