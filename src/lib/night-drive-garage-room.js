// The Garage as a room: the workshop fills it, a bench runs along the front with a thing on it for each part of the car, and under the bench is one
// open drawer. No React.
import { spell } from "./home-lettering.js";
import { HEAD, PLINTH, opaque, plinth } from "./joinery.js";
import { Light } from "./night-drive-light.js";
import { drawSide } from "./night-drive-parked.js";
import { BAND, LAMP, beamOver, drawer, edge, keyhole, standing } from "./night-drive-room.js";
import { Z, eyeOf, halfLong } from "./night-drive-workshop.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { lay, tint } from "./wood.js";

/** What stands on the bench: [which part of the car, the name cut under it]. The camera is for photographs. */
export const THINGS = [["body", "Body"], ["engine", "Engine"], ["wheels", "Wheels"], ["lights", "Lights"], ["paint", "Paint"], ["extras", "Extras"], ["camera", "Photo"]];
const NAME = [1, 2].map((gap) => spell("Garage", gap));

/**
 * Where everything goes. `open` is what the drawer's turned to, or null while it's parts of the car: "cars", "shoot" or "photographs", and "empty"
 * before there's a car. The bench is cleared then unless there's room for both, and the drawer takes what it leaves.
 */
export function planGarage(W, H, open = null) {
  const scale = W >= 1600 && H >= 1035 ? 3 : 2;
  const [w, low] = [Math.ceil(W / scale), Math.ceil(H / scale)];
  const wide = w >= 470 || w > low * 1.6;
  const h = Math.max(wide ? 195 : 262, low);
  const [tight, small, foot] = [w < 230, h < 290, h - PLINTH];
  const back = { x: 5, y: 4, w: tight ? 24 : 45, h: 24 };
  const left = back.x + back.w;
  const tag = open ? null : { w: w < 188 ? 24 : tight ? 51 : 92, h: 24, y: 4 };
  if (tag) tag.x = w - tag.w - 5;
  const name = NAME[tight ? 0 : 1];
  const end = tag?.x ?? w;
  const base = { scale, w, h, wide, tight, small, foot, back, tag, kind: wide ? "wide" : "tall", deep: 0, things: [], hung: null, slate: null, open, name: { ...name, x: wide ? left + 12 : left + Math.max(2, Math.round((end - left - name.wide) / 2)), y: 5 } };

  // A small window with the drawer turned to something: the picture on one side, and the drawer on the other.
  if (open && wide && small) {
    const x = Math.round(w * 0.46);
    const pane = { x: x + 8, y: HEAD + 5, w: w - x - 15, h: foot - HEAD - 40 };
    return { ...base, beside: true, view: { x: 0, y: HEAD, w: x, h: foot - HEAD }, pane, keys: keysIn({ x: pane.x, y: foot - 30, w: pane.w, h: 25 }, open) };
  }
  const deep = open && !wide ? 0 : small ? 36 : 46;
  const list = !deep || open === "empty" ? [] : wide ? THINGS : THINGS.slice(0, 6); // where it's narrow the camera hangs from the beam
  const slots = (box) => list.map(([id, words], i) => {
    const [a, b] = [i, i + 1].map((n) => Math.round((n * box.w) / list.length));
    return { id, words, x: box.x + a, w: b - a, cx: box.x + ((a + b) >> 1), y: box.y - deep, h: deep + BAND };
  });
  if (wide) {
    const tray = small ? 62 : open === "cars" ? Math.min(168, Math.round(h * 0.34)) : Math.min(open ? 124 : 112, Math.max(92, Math.round(h * 0.25)));
    const shelf = { x: 0, y: foot - tray - BAND - 12, w };
    const side = Math.min(188, Math.round(w * 0.3));
    const [top, x] = [shelf.y + BAND + 5, w - side - 7];
    const things = slots({ x: Math.round(w * 0.04), y: shelf.y, w: Math.round(w * 0.92) }).map((thing, i) => {
      if (!small) return thing;
      const one = Math.min(50, Math.floor((w - 122) / 7)); // the car stands between them
      const at = i < 4 ? 2 + i * one : w - 2 - (7 - i) * one;
      return { ...thing, x: at, w: one, cx: at + (one >> 1) };
    });
    return {
      ...base, deep, shelf, things, view: { x: 0, y: HEAD, w, h: shelf.y - HEAD }, pane: { x: 7, y: top, w: x - 17, h: foot - top - 6 },
      slate: small || (open && open !== "cars") ? null : { x: Math.round(w * 0.018) + 6, y: HEAD + 26, w: 112, h: 62 },
      keys: keysIn({ x, y: top, w: side, h: foot - 6 - top }, open, small ? 25 : 28),
    };
  }
  const tray = open === "cars" ? Math.round((h - HEAD) * 0.5) : open ? Math.min(Math.round((h - HEAD) * 0.42), 160) : h >= 380 ? 122 : small ? 70 : 98;
  const row = { x: 7, y: foot - 30, w: w - 14, h: 25 };
  const shelf = { x: 0, y: row.y - 8 - tray - BAND, w };
  const top = shelf.y + BAND + 3;
  return {
    ...base, deep, shelf, things: slots({ x: 1, y: shelf.y, w: w - 2 }), view: { x: 0, y: HEAD, w, h: shelf.y - HEAD }, pane: { x: 7, y: top, w: w - 14, h: row.y - 6 - top },
    hung: open ? null : { x: w - 45, y: HEAD, w: 40, h: 58 }, slate: h >= 380 && !open ? { x: 9, y: HEAD + 20, w: 82, h: 52 } : null, keys: keysIn(row, open),
  };
}
/** The keys, in a box: along it where it's one key high, and in two rows where it's more. `one` is how high a row is. */
function keysIn({ x, y, w, h }, open, one = h) {
  const names = { shoot: ["all", "go"], photographs: ["go"], empty: ["save", "go"] }[open] ?? ["undo", "redo", "save", "go"];
  const gap = 4;
  if (h < one * 2) {
    const small = names.includes("undo") ? 24 : 0;
    const rest = w - names.filter((id) => id === "undo" || id === "redo").length * (small + gap) - (names.length > 1 ? gap : 0);
    const first = names.length > 1 ? Math.round(rest * (small ? 0.4 : 0.5)) : 0;
    const wide = { undo: small, redo: small, save: first, all: first, go: rest - first };
    let at = x;
    return Object.fromEntries(names.map((id) => { const key = { x: at, y, w: wide[id], h }; at += wide[id] + gap; return [id, key]; }));
  }
  const over = names.slice(0, -1);
  const third = Math.floor((w - gap * 2) / 3);
  const top = over.map((id, i) => [id, over.length === 1 ? { x, y, w, h: one } : { x: x + i * (third + gap), y, w: i === 2 ? w - 2 * (third + gap) : third, h: one }]);
  if (over.length === 2) { top[0][1].w = (w - gap) >> 1; top[1][1] = { x: x + ((w - gap) >> 1) + gap, y, w: w - gap - ((w - gap) >> 1), h: one }; }
  return { ...Object.fromEntries(top), go: over.length ? { x, y: y + one + 5, w, h: h - one - 5 } : { x, y: y + Math.max(0, h - 52), w, h: Math.min(52, h) } };
}

/** How the workshop is seen while you build: from the beam to the bench, with the car clear of what's standing on it, and far enough back that all of it shows. */
export function lookIn({ view: { w, h }, deep, wide, small }, car = null) {
  const floor = h - (wide && small ? 7 : Math.max(14, deep * (wide ? 0.62 : 0.86))); // on a small one it stands between the things
  const usual = wide ? Math.max(1.02, Math.min(small ? 1.75 : 1.5, (w / h) * 0.55)) : 1.02;
  const look = { up: 1.75, near: usual, low: floor / h, aside: wide ? 0.02 : 0 };
  if (!car) return look;
  const metre = eyeOf(w, h, look).reach / Z;
  return { ...look, near: usual * Math.min(1, (floor - 7) / ((car.tall + OVER) * metre), (w - 8) / ((halfLong(car) * 2 + 0.6) * metre)) };
}
const OVER = 0.45; // an aerial, or what's on the roof
/** Which of the real things in the room is at a place in the workshop's picture, seen like `look`, or null: the tins, the engine on its stand, the tyres. */
export function thingAt({ w, h }, look, x, y) {
  const eye = eyeOf(w, h, look), at = (x, y, z) => [eye.middle + (x * eye.reach) / z, eye.horizon - ((y - eye.up) * eye.reach) / z];
  const box = (id, x0, x1, y0, y1, z) => { const [a, b] = at(x0, y1, z), [c, d] = at(x1, y0, z); return [id, a, b, c - a, d - b]; };
  return [box("paint", -4.1, -2.1, 0.3, 2.5, 11.2), box("engine", -4.5, -3.5, 0.05, 1.15, 8.95), box("wheels", 3.5, 4.3, 0, 0.75, 9.05), box("extras", 1.95, 4.35, 1.36, 2.42, 11.5), box("lights", -2.45, -1.65, 2.7, 3.2, 8.5), box("lights", 1.65, 2.45, 2.7, 3.2, 8.5)].find(([, left, top, wide, high]) => x >= left && x < left + wide && y >= top && y < top + high)?.[0] ?? null;
}

/** The things themselves, each standing in the middle of its place at `x`, on the floor `f`. */
const DRAW = {
  body(p, x, f, room, car) { // a model of yours
    if (!car) return;
    const w = Math.min(70, Math.max(24, room - 3)), h = Math.round(w * 0.56), l = new Light(w, h), a = x - (w >> 1), half = Math.round(w * 0.46); drawSide(l, car); standing(p, x - half, half * 2, f); p.rect(x - half - 1, f - 7, half * 2 + 2, 5, 13); lay(p, x - half, f - 6, half * 2, 3, LAMP.wood - 26, 141); tint(p, x - half, f - 6, half * 2, 1, 44); for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const v = l.level[j * w + i], y = f - 7 - (h - 4) + j; if (Math.abs(v - 0.52) < 1e-4 || Math.abs(v - 0.3) < 1e-4 || y >= f - 6) continue; p.shade(a + i, y, Math.min(0.99, v * 1.25 + 0.06)); } },
  engine(p, x, f) { // a block on two blocks of wood, with its pulley and four leads
    standing(p, x - 15, 30, f); for (const a of [-13, 6]) { p.rect(x + a - 1, f - 5, 9, 4, 13); lay(p, x + a, f - 4, 7, 2, LAMP.wood, 9 + a); }
    p.rect(x - 14, f - 22, 28, 18, 13); p.rect(x - 13, f - 21, 26, 16, 104); p.rect(x - 13, f - 21, 26, 1, 184); p.rect(x - 13, f - 8, 26, 3, 68); for (let k = 0; k < 6; k += 1) p.rect(x - 11 + k * 4, f - 18, 2, 8, 68);
    p.rect(x - 12, f - 29, 24, 8, 13); p.rect(x - 11, f - 28, 22, 6, 163); p.rect(x - 11, f - 28, 22, 1, 232); for (let k = 0; k < 4; k += 1) { p.rect(x - 9 + k * 5, f - 32, 3, 4, 13); p.rect(x - 8 + k * 5, f - 31, 1, 3, 232); p.line(x - 8 + k * 5, f - 33, x - 4 + k * 3, f - 36, 52); }
    p.disc(x + 14, f - 13, 6, 13); p.disc(x + 14, f - 13, 5, 143); p.disc(x + 14, f - 13, 2, 30); p.line(x + 10, f - 17, x + 13, f - 27, 30); p.disc(x + 13, f - 27, 2, 122);
  },
  wheels(p, x, f) { // one wheel, leaning on nothing
    const y = f - 18; standing(p, x - 13, 27, f); p.disc(x, y, 17, 13); p.disc(x, y, 16, 40); for (let k = 0; k < 26; k += 1) { const t = k * 0.2417; p.set(Math.round(x + Math.cos(t) * 15), Math.round(y + Math.sin(t) * 15), 84); } p.disc(x, y, 11, 13); p.disc(x, y, 10, 204);
    for (let k = 0; k < 8; k += 1) { const t = k * 0.785 + 0.2; p.disc(Math.round(x + Math.cos(t) * 7), Math.round(y + Math.sin(t) * 7), 1, 40); } p.disc(x, y, 4, 13); p.disc(x, y, 3, 232); p.set(x, y, 52); for (let k = 0; k < 7; k += 1) p.set(x - 6 + k, y - 9 + (k > 3 ? 0 : 3 - k), 247);
  },
  lights(p, x, f) { // a headlamp in its bowl, lit
    standing(p, x - 12, 24, f); p.rect(x - 8, f - 5, 16, 4, 13); p.rect(x - 7, f - 4, 14, 2, 122); p.rect(x - 2, f - 10, 4, 6, 52); const y = f - 21; p.disc(x, y, 14, 13); p.disc(x, y, 13, 184); p.disc(x, y, 11, 13); p.disc(x, y, 10, 247); for (let k = -8; k <= 8; k += 4) p.rect(x + k, y - Math.round(Math.sqrt(100 - k * k)) + 1, 1, Math.round(Math.sqrt(100 - k * k)) * 2 - 1, 204); p.rect(x - 9, y, 19, 1, 204); p.disc(x, y, 3, 250);
  },
  paint(p, x, f) { // a tin, run down one side, and its brush across it
    standing(p, x - 13, 26, f); p.rect(x - 12, f - 25, 24, 24, 13); for (let i = 0; i < 22; i += 1) p.rect(x - 11 + i, f - 24, 1, 21, i < 3 ? 122 : i < 6 ? 204 : i > 17 ? 68 : 143); p.rect(x - 11, f - 24, 22, 2, 232); p.rect(x - 10, f - 17, 20, 9, 232); p.rect(x - 7, f - 14, 14, 3, 40); p.rect(x + 4, f - 24, 3, 13, 40); p.rect(x + 5, f - 12, 1, 4, 40);
    for (let k = 0; k < 24; k += 1) p.rect(x - 15 + k, f - 26 - Math.round(k * 0.42), 2, 3, k < 7 ? 30 : k < 10 ? 204 : 143); p.rect(x - 15, f - 25, 5, 3, 13);
  },
  extras(p, x, f) { // a box of the rest: an aerial, a horn, and the dice hung over the front
    standing(p, x - 15, 30, f); p.line(x + 9, f - 18, x + 13, f - 42, 204); p.disc(x + 13, f - 42, 1, 247); p.disc(x - 5, f - 22, 6, 13); p.disc(x - 5, f - 22, 5, 204); p.disc(x - 5, f - 22, 2, 30); p.rect(x + 1, f - 27, 8, 10, 13); p.rect(x + 2, f - 26, 6, 9, 232); p.rect(x + 2, f - 23, 6, 1, 84);
    p.rect(x - 15, f - 18, 30, 17, 13); lay(p, x - 14, f - 17, 28, 14, LAMP.wood - 14, 181, { strength: 0.8 }); tint(p, x - 14, f - 17, 28, 1, 56); tint(p, x - 14, f - 10, 28, 1, -50);
    for (const [a, b] of [[-9, 12], [-1, 9]]) { p.line(x + a + 3, f - 17, x + a + 3, f - b, 232); p.rect(x + a - 1, f - b - 1, 9, 9, 13); p.rect(x + a, f - b, 7, 7, 247); p.rect(x + a + 1, f - b + 1, 2, 2, 13); p.rect(x + a + 4, f - b + 4, 2, 2, 13); }
  },
  camera(p, x, f) { standing(p, x - 13, 27, f); p.rect(x - 14, f - 21, 28, 20, 13); p.rect(x - 13, f - 20, 26, 5, 184); p.rect(x - 13, f - 15, 26, 12, 40); p.rect(x - 13, f - 4, 26, 2, 143); p.rect(x - 6, f - 26, 12, 6, 13); p.rect(x - 5, f - 25, 10, 5, 163); p.rect(x - 3, f - 24, 6, 3, 30); p.rect(x + 8, f - 23, 4, 3, 232); p.disc(x, f - 10, 7, 13); p.disc(x, f - 10, 6, 163); p.disc(x, f - 10, 4, 13); p.disc(x - 1, f - 11, 1, 232); },
};
/** The wood round the workshop, over a flat `gray` where the workshop is. */
function drawWood(plan, car, gray) {
  const { w, h, view, shelf, pane, keys, things, tag, slate, open } = plan, p = new PixelBuffer(w, h);
  p.rect(0, HEAD, w, h - HEAD, gray);
  const dark = (x, y, a, b, by) => tint(p, x, y, a, b, by);
  dark(0, HEAD, w, 3, -34); dark(0, HEAD + 3, w, 3, -16);
  if (slate) { // the slate, hung on two chains from the beam overhead
    for (const x of [slate.x + 8, slate.x + slate.w - 9]) for (let y = HEAD; y < slate.y; y += 1) { p.set(x, y, y % 3 ? 13 : 143); p.set(x + 1, y, y % 3 === 1 ? 143 : 13); }
    dark(slate.x + 3, slate.y + 3, slate.w, slate.h, -26); p.rect(slate.x - 1, slate.y - 1, slate.w + 2, slate.h + 2, 13); lay(p, slate.x, slate.y, slate.w, slate.h, LAMP.wood - 26, 301); tint(p, slate.x, slate.y, slate.w, 1, 44);
    p.rect(slate.x + 4, slate.y + 4, slate.w - 8, slate.h - 8, 13); for (let y = 0; y < slate.h - 10; y += 1) for (let x = 0; x < slate.w - 10; x += 1) p.set(slate.x + 5 + x, slate.y + 5 + y, 30 + (((x * 7 + y * 13) % 11) === 0 ? 8 : 0) + Math.round(5 * Math.sin((x + y * 2.4) * 0.09))); tint(p, slate.x + 4, slate.y + slate.h - 4, slate.w - 8, 1, 40);
  }
  if (plan.hung) { const { x, y, w: a } = plan.hung, m = x + (a >> 1); p.line(m - 12, y + 22, m, y, 13); p.line(m - 11, y + 22, m + 1, y, 143); p.line(m + 12, y + 22, m, y, 13); p.line(m + 11, y + 22, m + 1, y, 122); DRAW.camera(p, m, y + 42); for (let i = -14; i < 14; i += 1) p.set(m + i, y + 40, 13); p.rect(x - 1, y + 41, a + 2, 17, 13); lay(p, x, y + 42, a, 15, LAMP.lip, 88); tint(p, x, y + 42, a, 1, 40); tint(p, x, y + 56, a, 1, -50); }
  if (plan.beside) {
    lay(p, view.w, HEAD, w - view.w, h - HEAD, LAMP.wood, 51, { strength: 0.9, upright: true }); p.rect(view.w, HEAD, 1, h, 13); tint(p, view.w + 1, HEAD, 1, h, 40); tint(p, view.w + 1, HEAD, w, 3, -34);
  } else {
    if (open !== "shoot" && open !== "photographs") { dark(0, shelf.y - 9, w, 9, -14); dark(0, shelf.y - 4, w, 4, -20); }
    lay(p, 0, shelf.y + BAND, w, h - shelf.y - BAND, LAMP.wood, 51, { strength: 0.9 }); tint(p, 0, shelf.y + BAND, w, 2, -52);
    edge(p, 0, shelf.y, w, BAND, 24);
    for (const { id, cx, w: slot } of things) DRAW[id](p, cx, shelf.y, slot, car);
  }
  drawer(p, pane); for (const key of Object.values(keys)) keyhole(p, key);
  plinth(p, w, h, LAMP);
  beamOver(p, plan); if (tag) keyhole(p, tag);
  return p;
}

/**
 * The room for one car, or for none. `frame(target)` is all of it but the workshop, as every room gives, and `front(target)` is what stands in front of
 * the workshop, `view` in size, with nothing where there's nothing and a shade where a shadow falls on it.
 */
export function createGarage(plan, car) {
  const { w, h, view } = plan;
  // Drawn over two flat grays: where they agree it's solid, and where they don't it's only a shade on whatever's behind it.
  const [one, two] = [100, 140].map((gray) => drawWood(plan, car, gray).pixels);
  return {
    width: w, height: h, steady: true, back: plan.back, display: null,
    frame(target) { for (let i = 0; i < one.length; i += 1) target[i] = opaque(one[i] === two[i] ? one[i] : 13); },
    front(target) {
      for (let y = 0; y < view.h; y += 1) for (let x = 0; x < view.w; x += 1) {
        const at = (y + view.y) * w + x + view.x;
        const by = one[at] - 100;
        target[y * view.w + x] = one[at] === two[at] ? opaque(one[at]) : by < 0 ? (Math.min(255, Math.round(-by * 2.2)) << 24) >>> 0 : 0;
      }
    },
  };
}
