// Mothlight's place: a back porch after dark. A lantern hangs from its beam for each night, over the valley, and the wood along
// the foot of the screen holds the words and the keys. The flight takes the porch's place on the same screen. No React.
import { opaque } from "./joinery.js";
import { HEAD, along, lintel, shapeOf } from "./making-room.js";
import { drawMoth } from "./mothlight-draw.js";
import { Light, MOST_TONES, toneGray } from "./night-drive-light.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { drawValley } from "./valley-view.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13, KEY = 22, hour = HOUR.lamp;
export const LANTERNS = 7; // six nights, and the one that never ends
const BEAM = 11;
const CORDS = [0.1, 0.62, 0.3, 0.86, 0.18, 0.7, 0.4];

/** One plan for both screens, so nothing along the foot moves when a flight begins. */
export function planPorch(W, H) {
  let base = shapeOf(W, H, { wide: 300, low: 180, narrow: 284 }); const tallest = Math.ceil(H / base.scale);
  if (base.shape === "narrow" && base.w >= 320 && tallest < 250) base = { ...base, shape: "low", h: Math.max(tallest, 180) }; // a small phone on its side: a flight can't be scrolled
  const { w, h, shape } = base, wide = shape === "wide", low = shape === "low";
  const side = low ? Math.min(150, Math.max(126, Math.round(w * 0.31))) : 0, short = !wide && !low && h < 330, footTall = wide ? 58 : low ? 0 : short ? 98 : 124;
  const scene = { x: 0, y: HEAD, w: w - side, h: h - HEAD - footTall }, foot = low ? { x: scene.w, y: HEAD, w: side, h: h - HEAD } : { x: 0, y: h - footTall, w, h: footTall };
  const pad = wide ? 10 : 5, x = foot.x + pad, y = foot.y + pad, inner = foot.w - pad * 2, end = foot.y + foot.h - pad - 1;
  let says, row, hold, pause;
  if (wide) {
    const keysW = Math.min(280, Math.round(w * 0.4)), lampsW = Math.min(150, Math.round(w * 0.22)), kx = x + inner - keysW, tall = end - y;
    pause = { x: kx + keysW - Math.round(keysW * 0.36), y, w: Math.round(keysW * 0.36), h: tall }; hold = { x: kx, y, w: pause.x - 4 - kx, h: tall };
    row = { x: kx - lampsW - 10, y: y + ((tall - 26) >> 1), w: lampsW, h: 26 }; says = { x: x + 2, y, w: row.x - x - 12, h: tall };
  } else if (low) {
    pause = { x, y: end - KEY, w: inner, h: KEY }; hold = { x, y: pause.y - 5 - 36, w: inner, h: 36 };
    row = { x, y: hold.y - 23, w: inner, h: 20 }; says = { x: x + 2, y, w: inner - 4, h: row.y - 2 - y };
  } else {
    const tall = short ? 34 : 46, wideKey = Math.round(inner * 0.68); hold = { x, y: end - tall, w: wideKey - 4, h: tall }; pause = { x: x + wideKey, y: end - tall, w: inner - wideKey, h: tall };
    row = { x, y: hold.y - (short ? 19 : 24), w: inner, h: short ? 17 : 20 }; says = { x: x + 2, y, w: inner - 4, h: row.y - 1 - y };
  }
  // The lanterns: one row, or on a tall screen three hanging lower between four.
  const rows = !wide && !low ? 2 : 1, chime = wide && w >= 560 ? { x: scene.w - 52, y: HEAD + BEAM, w: 38, h: Math.min(96, Math.round(scene.h * 0.42)) } : null;
  const from = wide ? 14 : 3, across = (chime ? chime.x - 6 : scene.w - from) - from, tagTall = wide ? 22 : low ? 19 : 18, body = rows === 2 ? Math.max(34, Math.min(50, Math.round((scene.h - BEAM - 14) / 2 - tagTall - 12))) : Math.max(40, Math.min(78, Math.round(scene.h * 0.3)));
  const four = along(4, from, across), seven = along(7, from, across), room = scene.h - BEAM - body - tagTall - (low ? 14 : 44);
  const lanterns = Array.from({ length: LANTERNS }, (_, i) => {
    const second = rows === 2 && i > 3, cell = rows === 2 ? { x: second ? Math.round((four[i - 4].x + four[i - 3].x) / 2) : four[i].x, w: four[0].w - 2 } : { x: seven[i].x + 1, w: seven[i].w - 3 };
    const top = scene.y + BEAM + (rows === 2 ? 6 + (second ? body + tagTall + 9 : 0) : 8 + Math.round(CORDS[i] * Math.max(0, Math.min(room, wide ? 74 : 26))));
    return { x: cell.x, y: top, w: cell.w, h: body + tagTall, body, cx: cell.x + (cell.w >> 1), tag: { x: cell.x, y: top + body, w: cell.w, h: tagTall } };
  });
  return { ...base, scene, foot, says, row, hold, pause, about: wide ? { ...says, w: row.x + row.w - says.x } : { ...says, h: row.y + row.h - says.y }, fly: low ? { x, y: hold.y, w: inner, h: end - hold.y } : { x: hold.x, y: hold.y, w: pause.x + pause.w - hold.x, h: hold.h }, lanterns, chime };
}

/** The beam and the wood along the foot. What's over the porch or the flight is drawn by whichever is on. */
export function drawPorchRoom(plan) {
  const { w, h, scene, foot, hold, pause, shape } = plan, p = new PixelBuffer(w, h);
  p.rect(0, HEAD, w, h - HEAD, INK); lay(p, foot.x, foot.y, foot.w, foot.h, hour.lip - 10, 881, { knots: 3, strength: 0.8 });
  if (shape === "low") { p.rect(foot.x, foot.y, 1, foot.h, INK); tint(p, foot.x + 1, foot.y, 1, foot.h, 46); } else { p.rect(0, foot.y, w, 1, INK); tint(p, 0, foot.y + 1, w, 1, 50); tint(p, 0, h - 2, w, 2, -46); }
  for (const key of [hold, pause]) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  const { back, title } = lintel(p, plan, hour, ["Mothlight"]), base = Uint32Array.from(p.pixels, opaque);
  return { width: w, height: h, back, title, display: plan.display, pixels: p, steady: true, scene, frame(target) { target.set(base); } };
}

const GRAYS = Array.from({ length: MOST_TONES }, (_, i) => toneGray(i));
/** How light, from 0 to 1, each of the wood's grays is, so what's drawn in wood can stand in a picture made of light. */
export const LEVEL = Float32Array.from({ length: 256 }, (_, gray) => { let i = GRAYS.findLastIndex((one) => one <= gray); if (i < 0) return 0; if (i >= MOST_TONES - 1) return 0.999; return (i + (gray - GRAYS[i]) / (GRAYS[i + 1] - GRAYS[i])) / (MOST_TONES - 1) + 0.0005; });

/** A lantern `s` high under its cord. `flame` from 0, shuttered, to 1, and `rays` when every light of its night was made bright. */
export function drawLantern(p, cx, top, s, { flame = 0, rays = false, time = 0 } = {}) {
  const u = s / 40, half = 10 * u, y = top + 10 * u, tall = 23 * u, R = Math.round, box = (a, b, w, h, v) => p.rect(R(a), R(b), Math.max(1, R(w)), Math.max(1, R(h)), v), live = flame ? flame * (1 + Math.sin(time * 5 + cx) * 0.03) : 0;
  if (rays) for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2 + 0.13; for (let r = 18 * u; r < (i % 2 ? 21 : 24) * u; r += 1) p.add(cx + Math.cos(a) * r, y + tall / 2 + Math.sin(a) * r, 0.34); }
  for (let i = 0; i < 40; i += 1) { const a = (i / 40) * Math.PI * 2; p.set(R(cx + Math.cos(a) * 3 * u), R(top + 3 * u + Math.sin(a) * 3 * u), 0.02); }
  p.shape([[cx - 3 * u, top + 5 * u], [cx + 3 * u, top + 5 * u], [cx + half * 1.35, y], [cx - half * 1.35, y]], 0.12); box(cx - half * 1.4, y - 1, half * 2.8, 2 * u, 0.03); box(cx - half * 1.2, y - 1, half * 2.4, 1, 0.42);
  box(cx - half, y + u, half * 2, tall, 0.02);
  p.rect(R(cx - half + 1.5 * u), R(y + 2 * u), R(half * 2 - 3 * u), R(tall - 2 * u), (a, b) => (live ? Math.min(0.999, 0.16 + live * (0.98 - Math.hypot(a - cx, (b - y - tall * 0.56) * 0.62) / (half * 2.4))) : 0.1 + ((b - R(y)) % Math.max(3, R(3 * u)) === 0 ? 0.12 : 0)));
  if (live) { const f = 0.5 + flame * 0.5, b = y + tall * 0.78; p.shape([[cx, b - 11 * u * f], [cx + 3.2 * u * f, b - 4 * u * f], [cx + 1.6 * u, b], [cx - 1.6 * u, b], [cx - 3.2 * u * f, b - 4 * u * f]], 0.999); box(cx - 1.6 * u, b, 3.2 * u, tall * 0.2, 0.2); }
  for (const a of [-half, half - 1.4 * u]) box(cx + a, y + u, 1.4 * u, tall, 0.03);
  box(cx - half * 1.2, y + tall, half * 2.4, 3 * u, 0.03); box(cx - half * 1.2, y + tall, half * 2.4, 1, 0.36);
}

/**
 * The porch as a moving picture. `lit(i)` gives each lantern's { flame, rays }, and the moth flies to whichever `go(i)` names.
 * `ring()` sets the chimes swinging.
 */
export function createPorch(plan, { lit, at = 0 }) {
  const { scene, lanterns, chime, shape } = plan, { w, h } = scene, wide = shape === "wide", still = new PixelBuffer(w, h), X = (x) => x - scene.x, Y = (y) => y - scene.y;
  const beacon = drawValley(still, w, h, "night");
  // The porch itself: its beam, a post at each side, and the rail along the bottom.
  lay(still, 0, 0, w, BEAM, 62, 901, { knots: 2, strength: 0.7 }); tint(still, 0, BEAM - 2, w, 1, 26); still.rect(0, BEAM - 1, w, 2, INK);
  const railY = h - (wide ? 34 : shape === "low" ? 14 : 24), post = wide ? 9 : 0;
  for (let x = wide ? 15 : 6; x < w; x += wide ? 15 : 11) { still.rect(x, railY + 5, wide ? 5 : 4, h, INK); still.rect(x + 1, railY + 6, 1, h, 52); }
  still.rect(0, railY - 1, w, 7, INK); lay(still, 0, railY, w, 5, 84, 905, { strength: 0.6 }); tint(still, 0, railY, w, 1, 40);
  if (post) for (const x of [0, w - post]) { still.rect(x, BEAM, post, h, INK); lay(still, x + 1, BEAM, post - 2, h - BEAM, 66, 907 + x, { upright: true, strength: 0.7 }); }
  for (const { cx, y } of lanterns) { still.rect(X(cx), BEAM, 1, Y(y) - BEAM + 2, 104); still.rect(X(cx) - 1, BEAM, 3, 2, 122); }
  const base = Float32Array.from(still.pixels, (gray) => LEVEL[gray]), p = new Light(w, h), perch = (i) => { const { cx, y, body } = lanterns[i]; return { x: X(cx) + body * 0.3, y: Y(y) + body * 0.56 }; };
  const who = { ...perch(at), aim: at, moving: false }; let last = 0, swung = -99;
  return {
    who, go(i) { who.aim = i; }, ring(time) { swung = time; },
    paint(target, time, quiet) {
      const pass = Math.min(0.1, Math.max(0, time - last)), to = perch(who.aim), away = Math.hypot(to.x - who.x, to.y - who.y); last = time;
      if (quiet || away < 1) { Object.assign(who, to); who.moving = false; }
      else { const step = Math.min(away, Math.max(26, away * 2.4) * pass); who.left = to.x < who.x - 1; who.x += ((to.x - who.x) / away) * step; who.y += ((to.y - who.y) / away) * step + Math.sin(time * 11) * Math.min(0.9, away / 40); who.moving = true; }
      p.level.set(base); if (quiet || Math.floor(time * 0.9) % 2) p.disc(beacon.x, beacon.y, 1, 0.98);
      const states = lanterns.map((_, i) => lit(i)); lanterns.forEach(({ cx, y, body }, i) => { const { flame } = states[i]; if (flame) p.glow(X(cx), Y(y) + body * 0.55, body * (0.8 + flame * 0.9), 0.16 + flame * 0.4); });
      lanterns.forEach(({ cx, y, body, tag }, i) => { drawLantern(p, X(cx), Y(y), body, { ...states[i], time: quiet ? 0 : time }); p.rect(X(tag.x), Y(tag.y), tag.w, tag.h, 0.02); p.rect(X(tag.x) + 1, Y(tag.y) + 1, tag.w - 2, tag.h - 2, (a, b) => (states[i].flame ? 0.74 : 0.5) + (b === Y(tag.y) + 1 ? 0.12 : 0) - ((a * 3 + b * 17) % 23 === 0 ? 0.07 : 0)); });
      if (chime) { const swing = quiet ? 0 : Math.sin((time - swung) * 6) * 5 * Math.exp(-(time - swung) * 0.8) + Math.sin(time * 0.9) * 0.6, cx = X(chime.x) + chime.w / 2, top = Y(chime.y) + 12; p.line(cx, BEAM, cx, top, 0.03); p.rect(cx - 13, top, 27, 3, 0.03); p.rect(cx - 13, top, 27, 1, 0.5); [-10, -4, 3, 9].forEach((a, i) => { const long = (chime.h - 34) * (0.62 + i * 0.12), lean = swing * (1 + (i % 2) * 0.35); for (let j = 0; j < long; j += 1) { const x = Math.round(cx + a + lean * (j / long)); p.rect(x - 1, top + 6 + j, 4, 1, 0.02); p.set(x, top + 6 + j, 0.72); p.set(x + 1, top + 6 + j, 0.44); } p.line(cx + a + 1, top + 3, cx + a + 1, top + 6, 0.4); }); }
      drawMoth(p, who.x, who.y, Math.max(1.6, lanterns[0].body / 20), { flap: who.moving ? Math.sin(time * 34) : quiet ? 0.8 : 0.5 + Math.sin(time * 1.4) * 0.5, tilt: who.moving ? (who.left ? -0.5 : 0.5) : -0.3 });
      p.onto(target); return who.moving;
    },
  };
}

/** One lamp of the row let into the wood, `w` by `h`: ahead, next, lit or bright. */
export function drawBulb(p, w, h, state) {
  const c = w / 2, on = state === "lit" || state === "bright", tall = h - 7; p.rect(0, 0, w, h, 0.02); p.rect(1, 1, w - 2, h - 2, 0.1); if (on) p.glow(c, h / 2, h * 0.8, state === "bright" ? 0.8 : 0.34);
  p.rect(c - 3.5, 3, 7, tall, 0.02); p.rect(c - 2.5, 4, 5, tall - 2, state === "bright" ? 0.999 : state === "lit" ? 0.78 : state === "next" ? 0.42 : 0.16); p.rect(c - 4.5, 2, 9, 2, state === "ahead" ? 0.34 : 0.56); p.rect(c - 4.5, tall + 2, 9, 1, 0.34);
  if (state === "bright") for (const s of [-1, 1]) for (const y of [0.3, 0.5, 0.7]) p.rect(c + s * (y === 0.5 ? 7 : 6) - 0.5, Math.round(h * y), 2, 1, 0.999);
}
