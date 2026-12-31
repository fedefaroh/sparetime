// What's handled in Night Post: a letter from its front, its back and against the lamp, a small one to stand on the desk or in a
// pigeonhole, a night's sack, and the cat who sleeps on the counter. Drawn in light, each on a piece of its own. No React.
import { HOLLOWS, SHAPES } from "./night-post-draw.js";
import { seeded } from "./pixel-buffer.js";

const blocks = (text) => (text ?? "").split(",").filter(Boolean).map((one) => one.split(" ").map(Number));
const STAMPS = ["4 12 8 1,7 3 2 9,5 9 6 1", "4 5 3 5,9 5 3 5,7 6 2 6", "3 10 10 2,7 3 1 7,8 4 3 4", "6 3 4 1,5 4 6 5,7 9 2 4"];

/** A letter `w` by `h`. The words on it are the page's own; everything else is drawn. */
export function drawEnvelope(p, w, h, { side, seed, from, shape }) {
  const random = seeded(seed * 31 + 5), lamp = side === "lamp", cx = w * 0.5, cy = h * 0.42;
  p.rect(1, 0, w - 2, h, 0.03); p.rect(0, 1, w, h - 2, 0.03);
  p.rect(1, 1, w - 2, h - 2, (x, y) => (lamp ? 0.99 - Math.min(0.42, (Math.hypot((x - cx) / w, (y - cy) / h) * 1.05) ** 2) : 0.955 - ((x * 7 + y * 13 + ((x * y) % 17)) % 41 === 0 ? 0.06 : 0)));
  p.rect(1, h - 2, w - 2, 1, lamp ? 0.4 : 0.66); p.rect(w - 2, 1, 1, h - 2, lamp ? 0.44 : 0.74);
  for (let i = 0; i < 5; i += 1) { const x = 6 + random() * (w - 12), y = 6 + random() * (h - 12); if (!lamp) for (let n = 0; n < 5; n += 1) p.set(x + random() * 5, y + random() * 3, 0.82); } // where the rain got at it
  if (side === "front" && h < 56) {
    // A small one has a small stamp, and where it was posted along the top, clear of the address.
    const sx = w - 21, words = from.toUpperCase(), wx = sx - 5 - words.length * 4; p.rect(sx, 3, 16, 18, 0.1); for (let i = 0; i < 18; i += 2) { p.set(sx, 3 + i, 0.95); p.set(sx + 15, 3 + i, 0.95); if (i < 16) { p.set(sx + i, 3, 0.95); p.set(sx + i, 20, 0.95); } }
    p.rect(sx + 2, 5, 12, 14, 0.95); p.rect(sx + 3, 6, 10, 12, 0.42); for (const [a, b, c, d] of blocks(STAMPS[seed % 4])) p.rect(sx + 2 + Math.round(a * 0.7), 6 + Math.round(b * 0.7), Math.max(1, Math.round(c * 0.7)), Math.max(1, Math.round(d * 0.7)), 0.97);
    p.text(wx, 6, words, 0.2); for (const y of [4, 12]) for (let i = 0; i < words.length * 4 + 12; i += 1) p.set(wx + i - 1, y + Math.round(Math.sin(i * 0.55) * 0.7), 0.36);
  } else if (side === "front") {
    const sx = w - 32, r = Math.min(18, Math.max(16, Math.round(h * 0.18))), mx = sx - r + 3, my = 7 + r;
    // The stamp, with its teeth, and the postmark over it.
    p.rect(sx, 6, 21, 25, 0.1); for (let i = 0; i < 25; i += 2) { p.set(sx, 6 + i, 0.95); p.set(sx + 20, 6 + i, 0.95); if (i < 21) { p.set(sx + i, 6, 0.95); p.set(sx + i, 30, 0.95); } }
    p.rect(sx + 2, 8, 17, 21, 0.95); p.rect(sx + 3, 9, 15, 19, 0.42); for (const [a, b, c, d] of blocks(STAMPS[seed % 4])) p.rect(sx + 3 + a, 10 + b, c, d, 0.97);
    for (let i = 0; i < 90; i += 1) { const a = (i / 90) * Math.PI * 2; p.set(mx + Math.cos(a) * r, my + Math.sin(a) * r, 0.36); if (i % 2) p.set(mx + Math.cos(a) * (r - 2), my + Math.sin(a) * (r - 2), 0.55); }
    for (let j = 0; j < 3; j += 1) for (let i = 0; i < 28; i += 1) p.set(mx + r + i - 1, my - 6 + j * 6 + Math.round(Math.sin(i * 0.55) * 1.4), 0.3);
    const words = from.toUpperCase().split(" "); words.forEach((word, i) => p.text(Math.round(mx - (word.length * 4 - 1) / 2), Math.round(my - (words.length * 7 - 2) / 2) + i * 7, word, 0.2));
  } else {
    const flap = Math.round(h * 0.56), v = lamp ? 0.74 : 0.76; for (const o of lamp ? [0] : [0, 1]) { p.line(1, 1 + o, w >> 1, flap + o, v + o * 0.1); p.line(w - 2, 1 + o, w >> 1, flap + o, v + o * 0.1); p.line(1, h - 2 - o, Math.round(w * 0.36), Math.round(h * 0.45), v + o * 0.1); p.line(w - 2, h - 2 - o, Math.round(w * 0.64), Math.round(h * 0.45), v + o * 0.1); }
  }
  if (lamp) {
    // What's inside is only a shadow, soft at its edges.
    const k = Math.max(2, Math.floor(Math.min((w * 0.62) / 28, (h * 0.6) / 16))), x0 = Math.round((w - 28 * k) / 2), y0 = Math.round(h * 0.39 - 8 * k), put = (list, grow, v) => { for (const [a, b, c, d] of list) p.rect(x0 + a * k - grow, y0 + b * k - grow, c * k + grow * 2, d * k + grow * 2, v); };
    put(blocks(SHAPES[shape]), 2, 0.74); put(blocks(SHAPES[shape]), 1, 0.58); put(blocks(SHAPES[shape]), 0, 0.4); put(blocks(HOLLOWS[shape]), 0, 0.8);
  }
}

/** A small letter with its number: on the desk, in a hole, or only the place it was taken from. */
export function drawSmall(p, w, h, { n, state = "", back = false }) {
  const tall = Math.min(h - 1, 20), y = h - tall, x = 1, across = w - 2;
  if (state === "hand") { for (let i = 0; i < across; i += 1) if (i % 3) { p.set(x + i, y + 2, 0.45); p.set(x + i, h - 1, 0.45); } for (let j = 2; j < tall; j += 1) if (j % 3) { p.set(x, y + j, 0.45); p.set(x + across - 1, y + j, 0.45); } p.text(Math.round(w / 2) - 3, y + Math.round((tall - 10) / 2) + 1, String(n), 0.5, 2); return; }
  p.rect(x, y, across, tall, 0.03); p.rect(x + 1, y + 1, across - 2, tall - 2, (a, b) => (b === h - 2 ? 0.66 : 0.95)); const big = tall > 12 ? 2 : 1;
  for (const o of [0, 1]) if (tall > 15) { p.line(x + 1, y + 1 + o, x + (across >> 1), y + 5 + o, o ? 0.86 : 0.7); p.line(x + across - 2, y + 1 + o, x + (across >> 1), y + 5 + o, o ? 0.86 : 0.7); }
  p.text(Math.round(w / 2) - (big === 2 ? 3 : 1) - (state === "sent" && w < 40 ? 5 : 0), y + Math.round((tall - 5 * big) / 2) + (big === 2 ? 2 : 0), String(n), 0.03, big);
  if (state === "sent") { const r = tall > 12 ? 5 : 3, mx = x + across - r - 2, my = y + (tall > 12 ? r + 1 : tall >> 1); for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2; p.set(Math.round(mx + Math.cos(a) * r), Math.round(my + Math.sin(a) * r), 0.15); } p.rect(mx - r + 2, my, r * 2 - 3, 1, 0.2); }
  if (back) { p.rect(x + 2, y + tall - 5, Math.min(11, across - 4), 3, 0.15); }
}

/** A night's sack, on a shelf `w` by `h`: full and tied, open with some of it out, or empty and folded. */
export function drawSack(p, w, h, { n, state, words = String(n) }) {
  const random = seeded(n * 13), cx = w / 2, foot = h - 2;
  const cloth = (x0, x1, light) => (x, y) => { const t = (x - x0) / (x1 - x0), fold = Math.sin(t * 13 + n) * 0.05; return light - Math.abs(t - 0.36) * 0.42 + fold + ((x + y * 3) % 5 === 0 ? -0.05 : 0); };
  if (state === "done") {
    const across = Math.min(w - 10, h * 2), tall = Math.max(7, Math.min(15, Math.round(h * 0.26))); p.rect(cx - across / 2 - 1, foot - tall - 1, across + 2, tall + 2, 0.02); p.rect(cx - across / 2, foot - tall, across, tall, (x, y) => ((y - foot + 90) % 4 === 0 ? 0.2 : 0.5 - Math.abs((x - cx) / across) * 0.3)); p.rect(cx - 3, foot - tall - 1, 5, tall + 1, 0.2);
    // A card stands on it: every letter found its house.
    const cw = Math.min(26, Math.round(h * 0.62)), ch = Math.round(cw * 0.7), y = foot - tall - ch; if (y > 2) { p.rect(cx - cw / 2 - 1, y - 1, cw + 2, ch + 1, 0.02); p.rect(cx - cw / 2, y, cw, ch, 0.96); const s = ch > 11 ? 2 : 1; p.text(Math.round(cx - (words.length * 4 - 1) * s / 2), y + Math.round((ch - 5 * s) / 2), words, 0.05, s); }
    return;
  }
  const across = Math.min(w - 8, h * 1.16), tall = Math.min(h - 6, across * 1.1), neck = state === "begun" ? 0.9 : 0.42, lean = (random() - 0.5) * 3, top = foot - tall;
  if (state === "begun") for (let i = 0; i < 5; i += 1) { const x = cx - across * 0.3 + i * across * 0.13, up = 5 + ((i * 7) % 4) * 2, y = top + 3 - up + (h < 40 ? 3 : 0); p.rect(x - 1, y - 1, across * 0.16 + 2, up + 9, 0.02); p.rect(x, y, across * 0.16, up + 8, i % 2 ? 0.94 : 0.7); }
  const halfAt = (t) => { const belly = 0.43 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) * 0.1; return state === "begun" ? across * Math.min(belly, 0.4 + t * 0.4) : across * (t < 0.12 ? 0.2 - t * 0.5 : t < 0.2 ? 0.14 + (t - 0.12) * 1.6 : Math.min(0.5, 0.27 + ((t - 0.2) * 1.5) ** 0.75 * 0.24)) * (t > 0.94 ? 0.96 : 1); };
  for (let pass = 0; pass < 2; pass += 1) for (let j = 0; j <= tall; j += 1) { const t = j / tall, half = halfAt(t), x = cx + lean * (1 - t); if (!pass) p.rect(x - half - 1, top + j - 1, half * 2 + 2, 3, 0.02); else p.rect(x - half, top + j, half * 2, 1, cloth(cx - across / 2, cx + across / 2, 0.66 - t * 0.1)); }
  if (state === "begun") p.rect(cx - across * 0.4, top, across * 0.8, 2, 0.8); else { const y = Math.round(top + tall * 0.13); p.rect(cx + lean - across * 0.16, y, across * 0.32, 2, 0.06); p.line(cx + lean + across * 0.14, y + 1, cx + lean + across * 0.2, y + 5, 0.06); }
  // Its number, stencilled on.
  const s = Math.max(2, words.length > 2 ? Math.floor((across * 0.62) / (words.length * 4 - 1)) : Math.round(tall / (words.length > 1 ? 15 : 13))), x = Math.round(cx - ((words.length * 4 - 1) * s) / 2), y = Math.round(top + tall * (neck > 0.5 ? 0.34 : 0.45)); p.text(x, y, words, 0.05, s); if (s > 3) for (let i = 0; i < words.length; i += 1) p.rect(x + i * 4 * s + Math.floor(1.5 * s), y, 1, 5 * s, 0.5);
}

/** The post office cat, asleep with its nose in its tail. Stroked, it lifts its head and shuts its eyes at you. */
export function drawCat(p, time, up) {
  const breath = Math.sin(time * 1.5) > 0 ? 1 : 0, dark = 0.03; for (let x = -20; x <= 20; x += 1) { const tall = Math.round(Math.sqrt(Math.max(0, 1 - (x / 20) ** 2)) * (11 + breath)); p.rect(25 + x, 28 - tall, 1, tall, dark); if (tall > 4 && x > -10 && x < 15) p.set(25 + x, 28 - tall, 0.4); }
  const hx = 9, hy = up ? 12 : 20; p.disc(hx, hy, 6, dark); for (const a of [-5, 3]) { p.rect(hx + a, hy - 8, 3, 4, dark); p.set(hx + a + 1, hy - 9, dark); } if (up) p.rect(hx - 3, hy + 4, 9, 10, dark);
  for (const a of [-3, 2]) { p.rect(hx + a, hy + (up ? 0 : 1), 2, 1, 0.55); if (up) p.set(hx + a + (a < 0 ? -1 : 2), hy - 1, 0.55); } p.set(hx, hy + 3, 0.5); p.disc(hx - 1, hy - 5, 1, dark);
  const flick = Math.sin(time * 0.9) > 0.93 || up ? Math.round(Math.sin(time * 9) * 2) : 0; for (let i = 0; i < 17; i += 1) p.rect(12 + i, 26 - (i < 4 ? Math.round((4 - i) * 0.6 * (flick ? 1 : 0)) : 0), 1, 2, i % 5 === 4 ? 0.3 : dark);
}
