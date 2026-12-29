// The entrance: Sparetime as a little wooden computer that fills your own screen. One casing goes all the way round it, and
// everything in it is hung on the window's lines: each pane above has its opening in the front below, the bar between the
// panes runs on down through it, and the words, the key and what stands on the lip keep one margin. The words and the key
// are cut from a single board, so its grain runs from one to the other. Home's wood, pixels and light, so coming in is one
// place becoming another. No React.
import { drawMug, drawPlant, drawRadio } from "./home-scene.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const TOP = 11; // how deep the lip is, seen from above
const FACE = 8; // and its front edge
export const LIP = TOP + FACE;
const STANDS = 6; // how far onto the lip things stand
export const FRONT = 4; // the key's own front edge, seen below its face
/** How thick the bars of the window are, and so what carries them on below. */
export const barOf = (small) => (small ? 5 : 7);

/** Where everything is, in drawn pixels, the same size as home's. */
export function machineOf(cssWidth, cssHeight) {
  const small = cssWidth < 700;
  const short = !small && cssHeight < 480; // a phone on its side
  const scale = cssWidth >= 1600 && cssHeight >= 1035 ? 3 : 2;
  const w = Math.ceil(cssWidth / scale);
  const h = Math.ceil(cssHeight / scale);
  const side = small || short ? 9 : 16; // the casing, as thick on every side
  const under = small ? 7 : short ? 4 : 9; // the rail showing under the lip
  const cut = small ? { words: 30, rail: 6, key: 38 } : { key: short ? 29 : 48 };
  const front = small ? cut.words + cut.rail + cut.key : cut.key;
  const open = { x: side, y: side, w: w - side * 2, h: h - side * 2 - LIP - under - front };
  const sill = open.y + open.h;
  const top = sill + LIP + under;
  const right = open.x + open.w;
  const middle = open.x + Math.round((open.w - barOf(small)) / 2) + (barOf(small) >> 1); // the middle of the bar between the panes
  const stile = short ? 7 : 9; // half the upright under it
  // The two openings in the front: beside each other under their panes, or one over the other.
  const panel = small ? { x: open.x, y: top, w: open.w, h: cut.words } : { x: open.x, y: top, w: middle - stile - open.x, h: front };
  const well = small ? { x: open.x, y: top + cut.words + cut.rail, w: open.w, h: cut.key } : { x: middle + stile + 1, y: top, w: right - middle - stile - 1, h: front };
  const key = { x: well.x, y: well.y + 1, w: well.w, h: well.h - 1 }; // it fills its opening, but for a saw's width
  const margin = small ? 9 : short ? 10 : 16;
  const lamp = small ? { x: right - margin - 5, y: panel.y + (panel.h >> 1) } : { x: middle, y: top + (front >> 1) };
  const words = { x: panel.x + margin, y: panel.y + 1, w: (small ? lamp.x - 11 : panel.x + panel.w - 8) - panel.x - margin, h: panel.h - 2 };
  const plant = right - margin - 27;
  return { small, short, scale, w, h, side, open, sill, panel, well, key, lamp, words, stand: { base: sill + STANDS, radio: open.x + margin, plant, mug: plant - (small ? 22 : 34) } };
}

/** The one board the front is cut from, lying where it does on the whole. */
function board({ panel, well, w, h }, part) {
  const p = new PixelBuffer(w, h);
  lay(p, panel.x, panel.y, well.x + well.w - panel.x, well.y + well.h - panel.y, HOUR[part].wood + 16, 83, { knots: w > 400 ? 3 : 1, strength: 0.95 });
  return p;
}
/** An opening cut through the casing, its edges worn round: they slope in, dark from above and lit from below. */
function cutOut(p, { x, y, w, h }, deep) {
  for (let k = 0; k < deep; k += 1) {
    const [a, b, d] = [x - deep + k, y - deep + k, (deep - k) * 2];
    tint(p, a, b, w + d, 1, -30 - k * 16); tint(p, a, b + 1, 1, h + d - 1, -22 - k * 12);
    tint(p, a + 1, b + h + d - 1, w + d - 1, 1, 34 - k * 8); tint(p, a + w + d - 1, b + 1, 1, h + d - 2, 20 - k * 4);
  }
  p.rect(x - 1, y - 1, w + 2, h + 2, 13);
}
const CORNER = { small: [6, 4, 3, 2, 1, 1], wide: [9, 7, 5, 4, 3, 2, 2, 1, 1] };

/** The casing with nothing on it. Where `open` is 1 there's a hole: the screen, and past its rounded corners. */
export function drawCase(plan, part) {
  const { small, short, w, h, side, open, sill, panel, well, lamp, stand } = plan;
  const hour = HOUR[part];
  const p = new PixelBuffer(w, h);
  const right = open.x + open.w;
  const day = part === "day" || part === "morning";

  // Four lengths of wood, mitred where they meet, with the front's own rails between the uprights.
  const wood = hour.wood - 14;
  lay(p, 0, sill, w, h - sill, wood, 51, { strength: 0.9 });
  lay(p, 0, 0, side, h, wood - 2, 17, { upright: true, knots: 2 });
  lay(p, right, 0, side, h, wood - 6, 19, { upright: true, knots: 2 });
  for (const [y, gray, seed] of [[0, wood + 8, 11], [h - side, wood - 8, 13]]) {
    const rail = new PixelBuffer(w, side);
    lay(rail, 0, 0, w, side, gray, seed, { knots: Math.max(1, Math.round(w / 210)) });
    for (let j = 0; j < side; j += 1) {
      const from = y ? side - 1 - j : j; // the slant of the mitre
      for (let x = from; x < w - from; x += 1) p.set(x, y + j, rail.pixels[j * w + x]);
      for (const [x, by] of [[from, -56], [from + 1, 18], [w - 1 - from, -56], [w - 2 - from, 12]]) tint(p, x, y + j, 1, 1, by);
    }
  }
  if (!small) { // the upright that carries the window's bar on down
    const x = panel.x + panel.w;
    lay(p, x, sill, well.x - x, h - side - sill, wood + 4, 35, { upright: true });
    tint(p, x, h - side, well.x - x, 1, -44);
  }
  // One line cut round the whole of it, and its outer edge.
  const bead = small || short ? 3 : 6;
  for (const [k, dark, light] of [[bead, -46, 34], [0, -30, 44]]) {
    tint(p, k, k, w - k * 2, 1, k ? dark : light); tint(p, k, k + 1, 1, h - k * 2 - 2, k ? dark : 26);
    tint(p, k, h - 1 - k, w - k * 2, 1, k ? light : -52); tint(p, w - 1 - k, k + 1, 1, h - k * 2 - 2, k ? light - 10 : -40);
    if (k) { tint(p, k + 1, k + 1, w - k * 2 - 2, 1, light); tint(p, k + 1, k + 2, 1, h - k * 2 - 4, light - 10); tint(p, k + 1, h - 2 - k, w - k * 2 - 2, 1, dark); tint(p, w - 2 - k, k + 2, 1, h - k * 2 - 4, dark + 6); }
  }

  // The openings: the glass, the words, and the key's.
  const deep = small || short ? 3 : 5;
  cutOut(p, open, deep);
  cutOut(p, panel, small ? 2 : 3); cutOut(p, well, small ? 2 : 3);
  const cut = board(plan, part);
  for (let y = panel.y; y < panel.y + panel.h; y += 1) for (let x = panel.x; x < panel.x + panel.w; x += 1) p.set(x, y, cut.pixels[y * w + x]);
  tint(p, panel.x, panel.y, panel.w, 1, -84); tint(p, panel.x, panel.y + 1, panel.w, 1, -46); tint(p, panel.x, panel.y + 2, panel.w, 1, -18);
  tint(p, panel.x, panel.y + 1, 1, panel.h - 1, -50); tint(p, panel.x + 1, panel.y + 2, 1, panel.h - 2, -20);
  tint(p, panel.x, panel.y + panel.h - 1, panel.w, 1, 26);
  // The lamp, a bead of glass let into a turned ring.
  p.disc(lamp.x, lamp.y, 5, 13); p.disc(lamp.x, lamp.y, 4, hour.wood - 40); p.disc(lamp.x, lamp.y, 3, 13); p.disc(lamp.x, lamp.y, 2, 66);
  p.set(lamp.x - 1, lamp.y - 1, 150);
  tint(p, lamp.x - 2, lamp.y + 6, 5, 1, 44);

  // The lip: one thick board right across, over the casing, worn round along its front.
  lay(p, 0, sill, w, LIP, hour.lip, 23, { strength: 0.9, knots: small ? 1 : 2 });
  tint(p, 0, sill, w, 1, -100); tint(p, 0, sill + 1, w, 1, -34);
  // What light there is comes in at the panes and lies along it; the bars and the casing leave their shadows there.
  const [much, bar] = [day ? 9 : 8, barOf(small)];
  const middle = open.x + Math.round((open.w - bar) / 2);
  for (let j = 1; j < TOP - 1; j += 1) {
    const by = Math.round(j * 0.7);
    tint(p, open.x + by, sill + j, middle - open.x, 1, much); tint(p, middle + bar + by, sill + j, right - middle - bar, 1, much);
    tint(p, middle + by, sill + j, bar, 1, -much - 8); tint(p, 0, sill + j, open.x + by, 1, -much - 4);
  }
  [44, 16, -8, -18, -32, -50, -78].forEach((by, j) => tint(p, 0, sill + TOP - 1 + j, w, 1, by));
  p.rect(0, sill + LIP - 2, w, 1, 30); p.rect(0, sill + LIP - 1, w, 1, 13);
  [-88, -60, -34, -14].forEach((by, j) => tint(p, 0, sill + LIP + j, w, 1, by)); // and its own shadow on the front
  // Where a mug has stood before, and what years of moving the radio have done.
  const ring = { x: stand.mug - (small ? 13 : 26), y: stand.base };
  for (let a = 0; a < 40; a += 1) if (a % 13 > 2) { const t = (a / 40) * Math.PI * 2; const [x, y] = [Math.round(ring.x + Math.cos(t) * 6), Math.round(ring.y + Math.sin(t) * 2.4)]; if (y < sill + TOP - 1) tint(p, x, y, 1, 1, -26); }
  for (const [x, y, long] of [[56, 7, 9], [60, 8, 5], [-3, 8, 6]]) tint(p, stand.radio + x, sill + y, long, 1, -22);
  // What stands there presses its own shadow into the wood, longer on the side away from the light.
  const beneath = (x, wide, long) => { for (let j = 0; j < 4; j += 1) tint(p, x - (j >> 1), stand.base - 1 + j, wide + long + (j < 3 ? j : -2), 1, [-120, -96, -56, -26][j]); };
  beneath(stand.radio + 1, 44, 3); beneath(stand.plant + 2, 11, 3); beneath(stand.mug, 11, 3);

  p.open.fill(0);
  p.outdoors(open.x, open.y, open.w, open.h, true);
  // Its corners are rounded, like the thing you're looking at it on.
  CORNER[small || short ? "small" : "wide"].forEach((gone, j) => {
    for (const [y, by] of [[j, 40], [h - 1 - j, -40]]) { p.outdoors(0, y, gone, 1, true); p.outdoors(w - gone, y, gone, 1, true); tint(p, gone, y, 1, 1, by); tint(p, w - 1 - gone, y, 1, 1, by - 20); }
  });
  return p;
}

/** The key, sawn from the board the words are cut in: the same grain, its edges eased and its middle paler from being pressed. */
export function drawKey(plan, part) {
  const { key: { x, y, w, h } } = plan;
  const cut = board(plan, part);
  const k = new PixelBuffer(w, h);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) k.set(i, j, cut.pixels[Math.min(y + j, y + h - FRONT - 1) * cut.width + x + i]);
  const face = h - FRONT;
  tint(k, 0, 0, w, face, 10);
  const [cx, cy, wide, tall] = [w / 2, face / 2, Math.min(w * 0.42, 70), face * 0.44];
  for (let j = 3; j < face - 3; j += 1) for (let i = 3; i < w - 3; i += 1) {
    const away = Math.hypot((i - cx) / wide, (j - cy) / tall) + (((i * 7 + j * 13) % 8) - 4) * 0.025;
    if (away < 1) tint(k, i, j, 1, 1, away < 0.62 ? 12 : 6);
  }
  tint(k, 0, 0, w, 1, 40); tint(k, 1, 1, w - 2, 1, 20); tint(k, 0, 1, 1, face - 1, 28); tint(k, 1, 2, 1, face - 3, 12);
  tint(k, w - 1, 1, 1, face - 1, -44); tint(k, w - 2, 2, 1, face - 3, -20); tint(k, 1, face - 2, w - 2, 1, -14); tint(k, 0, face - 1, w, 1, -34);
  for (let j = 0; j < FRONT; j += 1) tint(k, 0, face + j, w, 1, -66 - j * 14);
  [2, 1].forEach((gone, j) => { for (const row of [j, h - 1 - j]) { k.rect(0, row, gone, 1, 13); k.rect(w - gone, row, gone, 1, 13); } });
  return k;
}

// The things on the lip, each a small picture of its own so it can travel. Nought is see-through; [x, y] is where a
// thing's own corner is from the picture's, and the picture's last row is what it stands on.
export const THINGS = { radio: { w: 52, h: 46, x: 2 }, mug: { w: 18, h: 26, x: 2 }, plant: { w: 60, h: 48, x: 24 } };
const blank = ({ w, h }) => new PixelBuffer(w, h);

/** `set` is what the radio is doing, as home has it: { on, place, level }. */
export function radioPicture(part, n = 0, set = null) {
  const p = blank(THINGS.radio);
  const { x, h: base } = THINGS.radio;
  const night = part === "night";
  const day = part === "day" || part === "morning";
  drawRadio(p, x, base, 13, night ? 122 : 104, night ? 190 : 204);
  if (!day) p.line(x + 38, base - 27, x + 48, base - 42, 150);
  const on = Boolean(set?.on);
  const needle = 1 + Math.round((set?.place ?? 0) * 11);
  for (let j = 0; j < 5; j += 1) for (let i = 0; i < 14; i += 1) p.set(x + 27 + i, base - 21 + j, i === needle ? (on ? 13 : 23) : on ? (j === 4 && i % 3 === 1 ? 122 : 247) : 74);
  if (on) {
    const reach = 0.45 + (set.level ?? 0) * 0.5;
    for (let j = 0; j < 16; j += 2) for (let i = (j & 2) / 2; i < 18; i += 2) p.set(x + 4 + i, base - 22 + j, Math.sin(n * 0.55 - Math.hypot(i - 8.5, j - 7.5) * 0.8) * 0.5 + 0.5 > 1 - reach ? 247 : 30);
  }
  return p;
}
export function mugPicture(part, n = 0, small = false, misted = true) {
  const p = blank(THINGS.mug);
  const day = part === "day" || part === "morning";
  const steam = drawMug(p, THINGS.mug.x, THINGS.mug.h, small ? 204 : part === "night" ? 190 : 240);
  for (let j = 0; j < 9; j += 1) if ((j + (n >> 2)) % 3) p.set(Math.round(steam.x + Math.sin((j + n * 0.35) * 0.8) * 1.6), steam.y - j, day && misted ? 84 : 232);
  return p;
}
/** `lean` is how far its top has been brushed aside, in drawn pixels. */
export function plantPicture(part, lean = 0) {
  const p = blank(THINGS.plant);
  const { w, h: base, x } = THINGS.plant;
  const day = part === "day" || part === "morning";
  drawPlant(p, x, base, day ? 74 : 122, day ? 23 : part === "night" ? 74 : 84);
  if (!lean) return p;
  const still = p.pixels.slice();
  for (let y = 0; y < base - 12; y += 1) {
    const by = Math.round(lean * ((base - 12 - y) / 30) ** 1.4);
    for (let i = 0; i < w; i += 1) p.pixels[y * w + i] = i - by >= 0 && i - by < w ? still[y * w + i - by] : 0;
  }
  return p;
}
export const PICTURES = { radio: radioPicture, mug: mugPicture, plant: plantPicture };

/** Puts a picture on a canvas, leaving out whatever `hole` says is see-through. */
export function show(canvas, picture, hole = (i) => picture.pixels[i] === 0) {
  const { width, height, pixels } = picture;
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  const context = canvas.getContext("2d");
  if (!context) return;
  const image = context.createImageData(width, height);
  const out = new Uint32Array(image.data.buffer);
  for (let i = 0; i < pixels.length; i += 1) if (!hole(i)) out[i] = (255 << 24) | (pixels[i] << 16) | (pixels[i] << 8) | pixels[i];
  context.putImageData(image, 0, 0);
}
