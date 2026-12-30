// Someone's page on Bulletin is a wall of their own: a picture in its frame, a plate with their name, lights if they like them,
// and a shelf for what they keep. Everything here can be chosen. A pixel of 0 is clear and 1 is a shadow. No React.
import { cloud, hash } from "./bulletin-paper.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { lay, tint } from "./wood.js";

const [SHADOW, INK] = [1, 13];
const named = (all) => all.map(([id, name]) => ({ id, name }));
// The first of each is what a page has until something is chosen. An id is kept with every page, so none is ever renamed.
export const FRAMES = named([["oak", "Oak"], ["black", "Black"], ["gilt", "Carved"], ["porthole", "Porthole"], ["snapshot", "Snapshot"], ["window", "Window"]]);
export const PLATES = named([["brass", "Brass"], ["enamel", "Enamel"], ["wood", "Wood"], ["slate", "Slate"], ["label", "Paper label"]]);
export const LIGHTS = named([["none", "None"], ["lamp", "Picture lamp"], ["string", "String lights"], ["stars", "Paper stars"]]);
export const KEEPSAKES = named([["mug", "Mug"], ["plant", "Fern"], ["books", "Books"], ["candle", "Candle"], ["clock", "Clock"], ["globe", "Globe"], ["cat", "Sleeping cat"], ["bottle", "Ship in a bottle"], ["camera", "Camera"], ["shell", "Shell"], ["teapot", "Teapot"], ["lantern", "Lantern"], ["jar", "Moth jar"], ["car", "Little car"], ["gloves", "Boxing gloves"], ["feather", "Feather and ink"], ["ball", "Baseball"], ["house", "Little house"]]);
export const SHELF_ROOM = 5;

const poly = (p, points, gray) => {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y += 1) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x += 1) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) { const [a, b] = points[i], [c, d] = points[j]; if (b > y + 0.5 !== d > y + 0.5 && x + 0.5 < ((c - a) * (y + 0.5 - b)) / (d - b) + a) inside = !inside; }
    if (inside) p.set(x, y, typeof gray === "function" ? gray(x, y) : gray);
  }
};
/** A round thing lit from the upper left. */
const ball = (p, cx, cy, rx, ry, dark, light) => { for (let y = Math.ceil(cy - ry); y <= cy + ry; y += 1) for (let x = Math.ceil(cx - rx); x <= cx + rx; x += 1) { const a = (x - cx) / rx, b = (y - cy) / ry, d = a * a + b * b; if (d > 1.02) continue; const lit = Math.max(0, Math.min(1, 0.5 - a * 0.42 - b * 0.5 + Math.sqrt(Math.max(0, 1 - d)) * 0.24 + ((x + y) & 1 ? 0.035 : -0.035))); p.set(x, y, Math.round((dark + (light - dark) * lit) / 9) * 9); } };
/** An upright thing with round sides. */
const drum = (p, x, y, w, h, dark, light) => { for (let i = 0; i < w; i += 1) { const lit = Math.max(0, 1 - Math.abs(i / Math.max(1, w - 1) - 0.3) * 1.5); p.rect(x + i, y, 1, h, Math.round((dark + (light - dark) * lit) / 9) * 9); } };

const LIP = { morning: 214, day: 222, evening: 188, night: 172 };
export const SHELF = { things: 36, lip: 24, under: 7 };
/** The shelf, right across the wall, with what's kept on it, leaving `clear` at its end. Its front edge is deep enough to cut words into. */
export function drawShelf(w, things, part, clear = 0) {
  const h = SHELF.things + SHELF.lip + SHELF.under, p = new PixelBuffer(w, h), y = SHELF.things, each = (w - clear) / Math.max(1, things.length);
  p.rect(0, y - 2, w, 2, 40); lay(p, 0, y - 2, w, 3, LIP[part] + 14, 91);
  p.rect(0, y, w, SHELF.lip, INK); lay(p, 0, y + 1, w, SHELF.lip - 2, LIP[part] - 14, 97, { knots: Math.max(1, Math.round(w / 190)), strength: 0.8 });
  tint(p, 0, y + 1, w, 1, 40); tint(p, 0, y + SHELF.lip - 3, w, 2, -46);
  for (let i = 0; i < SHELF.under; i += 1) for (let x = 0; x < w; x += 1) if (((x + i) & 1 || i < 3) && i < SHELF.under - (x & 1)) p.set(x, y + SHELF.lip + i, SHADOW);
  things.forEach((id, i) => {
    if (!THING[id]) return;
    const one = drawKeepsake(id), at = Math.round(each * (i + 0.5) - 19);
    for (let j = 0; j < 37; j += 1) for (let k = 0; k < 38; k += 1) { const gray = one.pixels[j * 38 + k]; if (gray) p.set(at + k, y - 36 + j, gray); }
    tint(p, at + 5, y - 1, 30, 1, -60);
  });
  return p;
}

// Each stands on y = 33 in a box 34 wide.
const THING = {
  mug(p) { drum(p, 8, 17, 15, 16, 92, 240); p.rect(8, 17, 15, 1, 247); p.rect(9, 18, 13, 1, 40); for (const [x, y, w, h] of [[23, 20, 4, 2], [26, 21, 2, 7], [23, 27, 4, 2]]) p.rect(x, y, w, h, 170); p.rect(8, 24, 15, 2, 52); for (let i = 0; i < 9; i += 1) if (i % 4 < 3) p.set(15 + Math.round(Math.sin(i / 1.7) * 2), 14 - i, 176); },
  plant(p) { for (let i = 0; i < 9; i += 1) { const a = -2.75 + i * 0.29, long = 13 + (i % 3) * 2; for (let t = 0; t < long; t += 1) { const x = 17 + Math.cos(a) * t, y = 22 + Math.sin(a) * t + (t * t) / 46; p.set(Math.round(x), Math.round(y), 74); if (t > 3 && t % 2) { p.set(Math.round(x) - 1, Math.round(y) + 1, 150); p.set(Math.round(x) + 1, Math.round(y) + 1, 112); p.set(Math.round(x), Math.round(y) + 2, 60); } } } poly(p, [[10, 23], [25, 23], [23, 34], [12, 34]], (x) => 214 - Math.abs(x - 14) * 9); p.rect(9, 22, 17, 3, 200); p.rect(9, 22, 17, 1, 240); p.rect(9, 25, 17, 1, 60); },
  books(p) { [[4, 14, 6, 19, 60], [10, 11, 5, 22, 176], [15, 16, 7, 17, 100]].forEach(([x, y, w, h, gray], i) => { p.rect(x, y, w, h, gray); p.rect(x, y, 1, h, gray + 46); p.rect(x + w - 1, y, 1, h, INK + 12); p.rect(x + 1, y + 3, w - 2, 1, i === 1 ? 40 : 226); p.rect(x + 1, y + h - 5, w - 2, 1, i === 1 ? 40 : 226); }); poly(p, [[22, 33.5], [28, 14], [32, 15.5], [26.5, 34]], 214); p.line(22, 33, 28, 14, 247); p.line(24, 27, 28, 28, 60); },
  candle(p) { p.rect(14, 15, 6, 14, 214); p.rect(14, 15, 2, 14, 247); p.rect(19, 15, 1, 14, 140); p.rect(20, 17, 1, 5, 232); p.rect(16, 12, 1, 3, INK); poly(p, [[17, 3], [20, 9], [18.5, 13], [15.5, 13], [14, 9]], 247); p.rect(16, 9, 2, 3, 190); p.rect(9, 29, 16, 2, 122); p.rect(9, 29, 16, 1, 214); p.rect(11, 31, 12, 3, 70); p.rect(25, 28, 3, 2, 122); },
  clock(p) { ball(p, 17, 20, 12, 12, 40, 190); p.disc(17, 20, 9, 244); p.disc(9, 8, 3, 120); p.disc(25, 8, 3, 120); p.rect(16, 5, 3, 4, 60); for (const [x, y] of [[17, 12], [25, 20], [17, 28], [9, 20]]) p.rect(x, y, 1, 1, INK); p.line(17, 20, 17, 14, INK); p.line(17, 20, 21, 22, INK); p.line(9, 30, 7, 33, INK); p.line(25, 30, 27, 33, INK); },
  globe(p) { p.line(6, 8, 6, 22, 60); ball(p, 17, 15, 11, 11, 50, 226); poly(p, [[12, 7], [19, 8], [17, 14], [13, 16], [10, 11]], 74); poly(p, [[18, 15], [25, 16], [22, 23], [18, 20]], 74); for (let a = 0; a < 20; a += 1) { const t = 2 + a * 0.16; p.set(Math.round(17 + Math.cos(t) * 13), Math.round(15 + Math.sin(t) * 13), 176); } p.rect(16, 27, 3, 4, 104); p.rect(10, 31, 15, 3, 60); p.rect(10, 31, 15, 1, 190); },
  cat(p) { ball(p, 18, 26, 14, 8, 22, 96); ball(p, 8, 25, 6, 5.5, 26, 104); poly(p, [[3, 23], [4, 16], [8, 21]], 46); poly(p, [[9, 21], [12, 16], [13, 23]], 46); p.rect(5, 26, 2, 1, 200); p.rect(10, 26, 2, 1, 200); p.set(8, 28, 176); for (let i = 0; i < 17; i += 1) p.rect(12 + i, 32 - Math.round(Math.sin(i / 17 * 2.4) * 3), 2, 2, 84); },
  bottle(p) { for (let y = 17; y < 32; y += 1) for (let x = 2; x < 25; x += 1) if (((x - 13) / 12) ** 4 + ((y - 24) / 7.6) ** 4 < 1) p.set(x, y, y > 27 ? 122 : 200 + ((x + y) & 1) * 8); p.rect(24, 21, 6, 6, 190); p.rect(30, 21, 3, 6, 84); p.rect(5, 18, 14, 1, 250); poly(p, [[7, 26], [19, 26], [17, 29], [9, 29]], 26); p.rect(13, 19, 1, 7, 26); poly(p, [[12, 19], [12, 25], [8, 25]], 250); poly(p, [[15, 20], [18.5, 25], [15, 25]], 250); p.rect(6, 31, 3, 3, 60); p.rect(18, 31, 3, 3, 60); },
  camera(p) { p.rect(4, 16, 27, 17, 40); p.rect(4, 16, 27, 5, 190); p.rect(4, 16, 27, 1, 240); p.rect(11, 12, 12, 4, 150); p.rect(13, 13, 8, 2, 30); p.disc(17, 25, 7, 150); p.disc(17, 25, 5, 24); p.disc(17, 25, 3, 70); p.rect(15, 22, 2, 2, 240); p.rect(26, 14, 3, 2, 190); p.rect(6, 18, 3, 1, 40); },
  shell(p) { for (let y = 9; y < 34; y += 1) for (let x = 3; x < 32; x += 1) { const a = Math.atan2(y - 34, x - 17), d = Math.hypot(x - 17, (y - 34) * 1.05), rim = 21 + Math.cos(a * 18) * 1.1; if (d < rim && a < -0.35 && a > -2.8) p.set(x, y, Math.cos(a * 18) > 0.1 ? 236 - Math.floor(d / 6) % 2 * 34 : 122); } p.rect(12, 31, 11, 3, 176); },
  teapot(p) { ball(p, 16, 24, 11, 10, 60, 240); p.rect(11, 13, 10, 2, 90); p.rect(14, 10, 4, 3, 214); poly(p, [[26, 26], [32, 15], [34, 15], [29, 29]], 176); for (const [x, y, w, h] of [[2, 18, 5, 2], [1, 19, 2, 9], [2, 27, 5, 2]]) p.rect(x, y, w, h, 122); p.rect(8, 24, 17, 1, 60); p.rect(8, 26, 17, 1, 60); p.rect(10, 33, 13, 1, 60); },
  lantern(p) { p.line(11, 9, 17, 3, 84); p.line(17, 3, 23, 9, 84); p.rect(11, 9, 13, 3, 60); p.rect(9, 12, 17, 2, 122); p.rect(10, 14, 15, 15, 236); p.rect(10, 14, 2, 15, 40); p.rect(23, 14, 2, 15, 40); p.rect(17, 14, 1, 15, 150); poly(p, [[17, 17], [20, 23], [17, 27], [14, 23]], 252); p.rect(8, 29, 19, 3, 60); p.rect(8, 29, 19, 1, 176); p.rect(10, 32, 15, 2, 40); },
  jar(p) { p.rect(9, 8, 16, 4, 84); p.rect(9, 8, 16, 1, 200); for (let y = 12; y < 34; y += 1) p.rect(8, y, 18, 1, y > 29 ? 104 : 196 + (y & 1) * 6); p.rect(10, 14, 1, 14, 250); p.rect(25, 13, 1, 20, 104); for (const [x, y] of [[16, 18], [20, 25], [13, 25]]) { p.rect(x - 2, y, 2, 2, 60); p.rect(x + 1, y, 2, 2, 60); p.rect(x, y, 1, 3, INK); } p.line(12, 33, 15, 27, 40); },
  car(p) { poly(p, [[2, 28], [4, 23], [10, 22], [14, 16], [23, 16], [27, 22], [32, 24], [33, 30], [2, 30]], (x, y) => (y < 18 ? 232 : y < 23 ? 200 : y < 27 ? 150 : 104)); poly(p, [[12, 22], [15, 18], [18, 18], [18, 22]], INK + 12); p.rect(19, 18, 4, 4, INK + 12); p.rect(2, 26, 31, 1, 60); for (const x of [9, 26]) { p.disc(x, 30, 4, INK + 6); p.disc(x, 30, 1, 200); } p.rect(31, 25, 2, 2, 250); },
  gloves(p) { for (const [x, y, k] of [[21, 3, 0], [10, 6, 1]]) { ball(p, x, y + 16, 7.5, 8, 34 + k * 26, 170 + k * 40); ball(p, x + (k ? -6 : 6), y + 17, 3, 5, 34 + k * 26, 150 + k * 40); p.rect(x - 5, y + 22, 11, 5, 226); p.rect(x - 5, y + 22, 11, 1, 60); p.line(x - 3, y + 24, x + 3, y + 26, 60); } p.line(12, 9, 16, 2, 200); p.line(21, 9, 17, 2, 200); },
  feather(p) { drum(p, 8, 23, 15, 11, 14, 104); p.rect(11, 20, 9, 3, 60); p.rect(11, 20, 9, 1, 200); for (let i = 0; i < 24; i += 1) { const x = 16 + i * 0.55, y = 21 - i * 0.82, wide = i > 6 ? Math.sin(((i - 6) / 18) * Math.PI) * 4.4 : 0; for (let a = -wide; a <= wide * 0.7; a += 1) p.set(Math.round(x + a * 0.9), Math.round(y + a * 0.55), (i + Math.round(a)) % 5 ? 226 : 150); p.set(Math.round(x), Math.round(y), 74); } },
  ball(p) { ball(p, 17, 23, 10.5, 10.5, 120, 250); for (const s of [-1, 1]) for (let i = -7; i <= 7; i += 1) { const x = 17 + s * (10.5 - Math.sqrt(Math.max(0, 81 - i * i)) * 0.55); p.set(Math.round(x), 23 + i, 40); if (i % 3 === 0) { p.set(Math.round(x) - 1, 23 + i, 70); p.set(Math.round(x) + 1, 23 + i, 70); } } },
  house(p) { p.rect(6, 19, 22, 15, 214); p.rect(22, 19, 6, 15, 150); poly(p, [[2, 20], [11, 8], [25, 8], [32, 20]], (x, y) => 60 + (y % 3 === 0 ? -26 : 0) + ((x + (y % 2) * 2) % 4 === 0 ? 14 : 0)); p.rect(23, 5, 4, 7, 104); p.rect(23, 5, 4, 1, 190); p.rect(9, 23, 5, 5, 250); p.rect(11, 23, 1, 5, 60); p.rect(9, 25, 5, 1, 60); p.rect(16, 24, 5, 10, 50); p.set(19, 29, 230); p.rect(24, 23, 3, 5, 247); },
  radio(p) { p.line(8, 14, 25, 3, 176); p.rect(2, 14, 30, 19, 60); lay(p, 3, 15, 28, 17, 130, 44, { strength: 0.8 }); p.rect(3, 15, 28, 1, 200); p.rect(5, 18, 13, 11, 40); for (let x = 6; x < 18; x += 2) p.rect(x, 19, 1, 9, 150); p.rect(20, 18, 9, 4, 240); p.rect(24, 18, 1, 4, INK); p.disc(22, 27, 2, 230); p.disc(28, 27, 2, 230); p.rect(5, 33, 3, 1, INK); p.rect(26, 33, 3, 1, INK); },
};
export const THING_IDS = Object.keys(THING);
/** One thing, with a dark line round it so it stands clear of any wallpaper. */
export function drawKeepsake(id) {
  const p = new PixelBuffer(38, 37), art = new PixelBuffer(38, 37), on = (x, y) => x >= 0 && y >= 0 && x < 38 && y < 37 && art.pixels[y * 38 + x] > SHADOW;
  const set = art.set.bind(art);
  art.set = (x, y, gray) => set(x + 1, y + 2, gray);
  THING[id](art);
  for (let y = 0; y < 37; y += 1) for (let x = 0; x < 38; x += 1) p.pixels[y * 38 + x] = on(x, y) ? art.pixels[y * 38 + x] : on(x - 1, y) || on(x + 1, y) || on(x, y + 1) || on(x, y - 1) ? INK : 0;
  return p;
}
export const FRAME = { side: 14, top: 26 }; // how far in the picture is, and how far down, with room above for a nail or a lamp
/** A frame for a picture 64 square. The opening is left clear; `lamp` hangs a light over it. */
export function drawFrame(kind, lamp) {
  const { side, top } = FRAME, w = 64 + side * 2, h = 64 + top + 24, p = new PixelBuffer(w + 4, h), [l, t, r, b] = [side, top, side + 64, top + 64];
  const outer = kind === "snapshot" ? 7 : kind === "black" ? 8 : 11, round = kind === "porthole", foot = kind === "snapshot" ? 18 : outer;
  const [x0, y0, x1, y1] = [l - outer, t - outer, r + outer, b + foot];
  const at = (x, y) => (round ? Math.hypot(x - 45.5, y - top - 31.5) < 43.6 : x >= x0 && x < x1 && y >= y0 && y < y1), hole = (x, y) => (round ? Math.hypot(x - 45.5, y - top - 31.5) < 31.6 : x >= l && x < r && y >= t && y < b);
  if (!round && kind !== "snapshot" && kind !== "window") { p.line(46, y0 - 9, l + 8, y0, 60); p.line(46, y0 - 9, r - 9, y0, 60); p.disc(46, y0 - 9, 1, INK); p.set(46, y0 - 10, 230); }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (at(x, y)) for (const [a, c] of [[2, 3], [3, 4]]) if (!at(x + a, y + c)) p.set(x + a, y + c, SHADOW);
  const wood = new PixelBuffer(w + 4, h);
  if (["oak", "window"].includes(kind)) { lay(wood, 0, 0, w, h, kind === "oak" ? 156 : 214, 131, { strength: 1.1 }); for (const x of [x0, r]) lay(wood, x, y0, outer, y1 - y0, kind === "oak" ? 148 : 206, 137 + x, { upright: true, strength: 1.1 }); }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    if (!at(x, y) || hole(x, y)) continue;
    const near = round ? 43.6 - Math.hypot(x - 45.5, y - top - 31.5) : Math.min(x - x0, y - y0, x1 - 1 - x, y1 - 1 - y), low = round ? x - 45 + (y - top - 31) > 0 : y1 - 1 - y === near || x1 - 1 - x === near;
    const tone = {
      oak: () => wood.pixels[y * (w + 4) + x] + (near === 1 ? (low ? -30 : 50) : near === 5 ? -40 : near === 6 ? 30 : near === outer - 2 ? (low ? 40 : -44) : 0),
      black: () => (near === 1 ? (low ? 30 : 150) : near === outer - 2 ? (low ? 104 : 22) : 34 + (hash(x, y) > 0.9 ? 12 : 0)),
      gilt: () => { const along = y - y0 === near || y1 - 1 - y === near ? x : y, curl = Math.sin(along * 0.62 + (near & 4 ? 1.6 : 0)) * 32 * Math.sin(((near + 1) / 12) * Math.PI); return (low ? 128 : 172) + curl + (near === 1 ? 44 : 0) + (near === 9 ? -70 : near === 10 ? 60 : 0); },
      porthole: () => { const a = Math.atan2(y - top - 31.5, x - 45.5), bolt = Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) > 0.44 && near > 3.5 && near < 8.5; return bolt ? (near < 5 ? 236 : 60) : (low ? 104 : 178) + (near < 2 ? (low ? -30 : 50) : 0) + (near > 10 ? (low ? 90 : -70) : 0) + (cloud(x / 4, y / 4, 3) - 0.5) * 20; },
      snapshot: () => 232 - (hash(x, y) > 0.94 ? 12 : 0) - (near === 1 && low ? 30 : 0),
      window: () => wood.pixels[y * (w + 4) + x] + (near === 1 ? (low ? -30 : 26) : near === outer - 2 ? (low ? 30 : -50) : 0),
    }[kind]();
    p.set(x, y, near < 1 || (!round && near === outer - 1 && kind !== "snapshot") ? INK : Math.max(INK, Math.min(247, Math.round(tone))));
  }
  if (["oak", "gilt"].includes(kind)) for (let i = 0; i < outer; i += 1) for (const [x, y] of [[x0 + i, y0 + i], [x1 - 1 - i, y0 + i], [x0 + i, y1 - 1 - i], [x1 - 1 - i, y1 - 1 - i]]) p.set(x, y, kind === "gilt" && i > 2 && i < 8 ? 240 : 52); // mitred corners
  if (kind === "window") { lay(p, 0, y1 - 1, w, 7, 224, 144); p.rect(0, y1 - 2, w, 1, INK); p.rect(0, y1 + 6, w, 1, INK); p.rect(3, y1 + 7, w, 2, SHADOW); }
  if (kind === "snapshot") for (const [x, y, s] of [[l - 10, t - 9, 1], [r - 6, t - 9, -1]]) for (let j = 0; j < 14; j += 1) for (let i = 0; i < 16; i += 1) { const d = s > 0 ? i + j : i + 13 - j; if (d > 9 && d < 18) p.set(x + i, y + j, d === 10 || d === 17 ? 190 : 206); }
  if (lamp) { const y = 1; p.rect(45, y + 5, 3, y0 - y - 2, INK); p.rect(46, y + 5, 1, y0 - y - 3, 190); p.rect(25, y, 42, 7, INK); for (let i = 0; i < 40; i += 1) p.rect(26 + i, y + 1, 1, 5, [122, 226, 190, 150, 104][0] + (i < 12 ? 90 - i * 3 : 34)); p.rect(26, y + 1, 40, 1, 240); p.rect(28, y + 7, 36, 1, 252); }
  return p;
}

const METAL = { brass: 168, enamel: 240, wood: 176, slate: 46, label: 224 };
/** The plate a name goes on. */
export function drawPlate(w, h, kind) {
  const p = new PixelBuffer(w, h), [b, r] = [h - 2, w - 2];
  if (kind === "wood") { const q = new PixelBuffer(w, h); lay(q, 0, 0, w, h, METAL.wood, 163, { knots: 1 }); p.pixels.set(q.pixels); }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const corner = Math.min(x, r - 1 - x) + Math.min(y, b - 1 - y), cut = kind === "wood" ? 1 : kind === "slate" ? 0 : 3;
    if (x >= r || y >= b || corner < cut) { p.pixels[y * w + x] = x > 2 && y > 2 ? SHADOW : 0; continue; }
    const near = Math.min(x, y, r - 1 - x, b - 1 - y), low = b - 1 - y === near || r - 1 - x === near;
    let gray = kind === "wood" ? p.pixels[y * w + x] : METAL[kind];
    if (kind === "brass") gray += Math.round(Math.sin(y * 2.1) * 3 + (cloud(x / 22, y / 1.4, 8) - 0.5) * 34 + Math.max(0, 1 - Math.abs(x - y * 0.8 - w * 0.24) / 16) * 40);
    if (kind === "slate") gray += Math.round((cloud(x / 13, y / 4, 5) - 0.5) * 34 + (hash(x, y) > 0.96 ? 20 : 0));
    if (kind === "enamel") gray -= near === 3 || near === 4 ? 214 : hash(x, y) > 0.985 ? 14 : 0;
    if (kind === "label") gray += (cloud(x / 9, y / 9, 7) - 0.5) * 12 - (near === 3 ? 80 : 0);
    if (near === 1) gray += low ? -46 : 44;
    p.set(x, y, near === 0 || corner === cut ? INK : Math.max(INK, Math.min(247, gray)));
  }
  if (kind === "enamel") for (const [x, y, s] of [[r - 9, b - 6, 5], [5, 2, 4]]) for (let i = 0; i < s * 3; i += 1) if (hash(i, s) > 0.3) p.set(x + (i % s), y + Math.floor(i / s), 74); // chips
  if (kind !== "label" && kind !== "slate") for (const [x, y] of [[5, 5], [r - 8, 5], [5, b - 8], [r - 8, b - 8]]) if (h > 24) { p.rect(x, y, 3, 3, INK); p.rect(x, y, 2, 2, kind === "enamel" ? 150 : 214); }
  return p;
}

/** What hangs along the top of the wall. */
export function drawLights(w, kind, part) {
  const p = new PixelBuffer(w, 25), dark = part === "evening" || part === "night";
  if (kind !== "string" && kind !== "stars") return p;
  const span = w / Math.max(1, Math.round(w / 110)), dip = (x) => 2 + Math.round(Math.sin(((x % span) / span) * Math.PI) * 8);
  for (let x = 0; x < w; x += 1) { p.set(x, dip(x) + 1, SHADOW); p.set(x, dip(x), INK); }
  for (let x = 7; x < w - 3; x += kind === "string" ? 13 : 21) {
    const y = dip(x) + 1;
    if (kind === "string") { p.rect(x - 1, y, 3, 3, INK); p.disc(x, y + 6, 3, INK); p.disc(x, y + 6, 2, dark ? 252 : 200); p.rect(x - 1, y + 4, 1, 2, 252); } else {
      const at = (r, i) => [x + 0.5 + Math.sin((i * Math.PI) / 5) * r, y + 10.5 - Math.cos((i * Math.PI) / 5) * r];
      p.line(x, y, x, y + 4, INK); poly(p, Array.from({ length: 10 }, (_, i) => at(i % 2 ? 4 : 8.6, i)), INK); poly(p, Array.from({ length: 10 }, (_, i) => at(i % 2 ? 2.9 : 6.8, i)), (a) => (a < x ? 247 : 204));
    }
  }
  return p;
}
/** Bare plaster, for a wall with no paper on it. A square, to repeat. */
export function drawPlaster(size = 96) {
  const p = new PixelBuffer(size, size), wrap = (x, y, s, n) => { const u = x / size, v = y / size, at = (a, b) => cloud((x + a * size) / s, (y + b * size) / s, n); return (at(0, 0) * (1 - u) + at(-1, 0) * u) * (1 - v) + (at(0, -1) * (1 - u) + at(-1, -1) * u) * v; };
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) p.set(x, y, Math.round((176 + (wrap(x, y, 15, 5) - 0.5) * 30 + (wrap(x, y, 4, 6) - 0.5) * 16 + (hash(x, y) > 0.985 ? -22 : 0)) / 4) * 4);
  return p;
}
