// Where everything goes in Lamplight: the lane at night, with its six houses to choose from, and a house with its front taken off,
// beside the lamplighter's cart. The houses themselves are drawn by lamp-homes.js and lamp-house.js. No React.
import { heightOf } from "./lamp-homes.js";
import { slab } from "./hearth-room.js";
import { opaque, shader } from "./joinery.js";
import { HEAD, lintel, shapeOf } from "./making-room.js";
import { toneGray } from "./night-drive-light.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const LEAST = { wide: 300, low: 187, narrow: 284 };
const INK = 13, KEY = 22;
const share = (x, w, count, gap) => { const each = Math.floor((w - gap * (count - 1)) / count); return Array.from({ length: count }, (_, i) => ({ x: x + i * (each + gap), w: i === count - 1 ? w - i * (each + gap) : each })); };

/** The lane: `rows` of houses, the way between them, and the words and five places along the foot. `ids` are the six houses, `hotel` when they're the floors of one. */
export function planLane(W, H, { ids, hotel }) {
  const base = shapeOf(W, H, LEAST), { w, h, shape } = base, wide = shape === "wide", low = shape === "low";
  const footTall = wide ? 46 : low ? 32 : 66, top = h - footTall, scene = { x: 0, y: HEAD, w, h: top - HEAD };
  const cols = hotel ? (low ? 2 : 1) : wide ? 3 : low ? 6 : 2, rows = 6 / cols, sky = hotel ? (wide ? 34 : low ? 8 : 22) : wide ? 12 : 2;
  const row = Math.floor((scene.h - sky) / rows), band = wide ? (hotel ? 15 : 19) : row < 30 ? 11 : 14, tallest = hotel ? 23.4 : Math.max(...ids.map(heightOf)) + 5;
  const k = Math.min((row - band - (hotel ? 1 : 3)) / tallest, hotel ? 9 : (w / cols) / (wide ? 58 : low ? 45 : 50)), tiles = hotel ? Math.max(1, Math.min(wide ? 4 : low ? 3 : 4, Math.floor((w / cols - 26) / (40 * k)))) : 1;
  const block = Math.round(40 * k * tiles), left = hotel ? Math.min(Math.round((w - block * cols) / 2), w - block * cols - 24) : 0, wayX = hotel ? left + block * cols + 7 : Math.round(w / cols);
  const homes = ids.map((id, i) => {
    const line = hotel ? rows - 1 - (i % rows) : Math.floor(i / cols), col = hotel ? Math.floor(i / rows) : i % cols;
    const x = hotel ? left + col * block : Math.round((col * w) / cols), across = hotel ? block : Math.round(((col + 1) * w) / cols) - x, y = scene.h - (rows - line) * row, foot = y + row - band, inset = hotel ? 0 : wide ? 26 : 3;
    return { id, x, y: y + HEAD, w: across, h: row, line, cx: x + across / 2, foot, plate: { x: x + inset, y: foot + (hotel ? 1 : wide ? 3 : 1), w: across - inset * 2, h: band - (hotel ? 1 : wide ? 5 : 2) }, stand: hotel ? wayX : x + across / 2 };
  });
  const pad = wide ? 9 : 5, inner = { x: pad, y: top + pad, w: w - pad * 2, h: footTall - pad * 2 }, saysW = wide ? Math.min(290, Math.round(w * 0.42)) : low ? Math.round(w * 0.34) : inner.w;
  const keysX = wide || low ? inner.x + saysW + 6 : inner.x, keysY = wide || low ? inner.y + Math.floor((inner.h - (wide ? 26 : KEY)) / 2) : h - pad - KEY - 1, places = share(keysX, inner.x + inner.w - keysX, 5, wide ? 5 : 3).map((one) => ({ ...one, y: keysY, h: wide ? 26 : KEY }));
  return { ...base, lane: true, hotel, scene, row, band, k, tiles, homes, way: wayX, rows, cols, block: hotel ? { x: left, w: block * cols } : null, foot: { x: 0, y: top, w, h: footTall }, says: { x: inner.x + 2, y: inner.y, w: saysW - 2, h: wide || low ? inner.h : keysY - 3 - inner.y }, places };
}

/** A house `n` rooms wide with its front off, and the cart. `rules` is where they're written out, in fewer words where it's `brief`; without it there's a key that says them one at a time. */
export function planOpen(W, H, { n, n10 = n >= 9 }) {
  let base = shapeOf(W, H, LEAST);
  if (base.shape === "low") base = shapeOf(W, H, { ...LEAST, low: Math.max(LEAST.low, HEAD + n * 15 + 9) });
  const { w, h, shape } = base, wide = shape === "wide", low = shape === "low", thick = wide ? 6 : 3, ground = h - (wide ? 12 : low ? 3 : 0);
  let cell, board, panel, wheels = null, things = null;
  if (wide) {
    const P = Math.min(260, Math.round(w * 0.37)), room = w - P - 14;
    cell = Math.min(48, Math.floor((ground - HEAD - thick * 2 - (n10 ? 26 : 34)) / n), Math.floor((room - thick * 2 - 30) / n));
    const long = cell * n; board = { x: Math.round((room - long) / 2) + 3, y: ground - thick - long, w: long, h: long };
    const wheel = h > 330 ? 19 : 11, tall = Math.min(ground - HEAD - 8, 306), top = ground - tall; wheels = { r: wheel, y: ground - wheel, at: [w - P - 6 + 38, w - 12 - 38] };
    things = { x: w - P - 6, y: top, w: P - 6, h: 52 }; panel = { x: w - P - 6, y: top + 52, w: P - 6, h: tall - 52 - Math.round(wheel * 0.8) };
  } else if (low) {
    cell = Math.min(48, Math.floor((ground - HEAD - thick - 3) / n)); const long = cell * n;
    panel = { w: Math.min(260, w - long - thick * 2 - 14), h: 0 }; const gap = Math.floor((w - long - thick * 2 - panel.w) / 3);
    board = { x: gap + thick, y: ground - thick - long, w: long, h: long }; panel = { x: board.x + long + thick + gap, y: HEAD + 4, w: panel.w, h: h - HEAD - 7 };
  } else {
    const least = 73; cell = Math.min(48, Math.floor((w - thick * 2) / n), Math.floor((h - HEAD - least - thick - 6) / n)); const long = cell * n, spare = h - HEAD - long - least - thick, two = spare > 62;
    const tall = least + (two ? KEY + 5 + Math.min(20, Math.max(0, spare - 110)) : 0); panel = { x: 3, y: h - tall - 3, w: w - 6, h: tall, two }; board = { x: Math.round((w - long) / 2), y: panel.y - thick - 3 - long, w: long, h: long };
  }
  const roof = { y: board.y - thick, h: Math.max(0, Math.min(board.y - thick - HEAD - (wide ? 3 : 2), Math.round(board.w * 0.3))) };
  const pad = wide ? 10 : 5, x = panel.x + pad, inner = panel.w - pad * 2, last = panel.y + panel.h - pad - (wide ? 26 : KEY), made = { ...base, n, cell, thick, ground, board, roof, panel, wheels, things };
  if (wide) {
    const saysTall = 64, rules = { x, y: panel.y + pad + saysTall + 5, w: inner, h: last - 7 - (panel.y + pad + saysTall + 5) }, full = rules.h * inner > 19500, roomy = rules.h * inner > 13000, half = share(things.x + 6, things.w - 12, 2, 6);
    return { ...made, says: { x, y: panel.y + pad, w: inner, h: roomy ? saysTall : last - 7 - panel.y - pad }, rules: roomy ? rules : null, brief: !full, holds: half.map((one) => ({ ...one, y: things.y, h: things.h })), keys: share(x, inner, roomy ? 3 : 4, 4).map((one) => ({ ...one, y: last, h: 26 })), pair: share(x, inner, 2, 4).map((one) => ({ ...one, y: last, h: 26 })) };
  }
  const two = low || panel.two, upper = last - KEY - 5, first = two ? upper : last, six = share(x, inner, 6, 3), holds = low || !two ? (low ? share(x, inner, 2, 4) : six.slice(0, 2)) : share(x, inner, 2, 4);
  const words = first - 4 - panel.y - pad, written = low && inner > 200 && words > 88, saysTall = written ? 37 : words;
  return { ...made, says: { x: x + 1, y: panel.y + pad, w: inner - 2, h: saysTall }, rules: written ? { x: x + 1, y: panel.y + pad + saysTall + 4, w: inner - 2, h: words - saysTall - 5 } : null, brief: true, holds: holds.map((one) => ({ ...one, y: first, h: KEY })), keys: (two ? share(x, inner, written ? 3 : 4, 4) : six.slice(2)).map((one) => ({ ...one, y: last, h: KEY })), pair: two ? [first, last].map((y) => ({ x, y, w: inner, h: KEY })) : share(x, inner, 2, 4).map((one) => ({ ...one, y: last, h: KEY })) };
}

const finish = (p, plan, more = {}) => { const { back, title } = lintel(p, plan, HOUR.lamp, ["Lamplight"]), base = Uint32Array.from(p.pixels, opaque); return { width: plan.w, height: plan.h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); }, ...more }; };

/** The beam over the lane, and the rail at the foot of it. The lane draws itself. */
export function drawLaneRoom(plan) {
  const { w, h, foot, places } = plan, p = new PixelBuffer(w, h); p.rect(0, 0, w, h, INK);
  p.rect(0, foot.y - 1, w, 1, INK); lay(p, 0, foot.y, w, foot.h, HOUR.lamp.lip - 8, 4021, { knots: 3, strength: 0.8 }); tint(p, 0, foot.y, w, 1, 46); tint(p, 0, h - 2, w, 2, -50);
  for (const key of places) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  return finish(p, plan);
}

/** Outdoors at night (`out`, a Light the size of the room), and in front of it the cart. */
export function drawOpenRoom(plan, out) {
  const { w, h, panel, things, wheels, rules, keys, holds } = plan, p = new PixelBuffer(w, h), shade = shader(p, w, h), tones = out.tones();
  for (let i = 0; i < tones.length; i += 1) p.pixels[i] = toneGray(tones[i]);
  if (wheels) for (const x of wheels.at) wheel(p, x, wheels.y, wheels.r);
  if (things) {
    // The top of the cart: two uprights and a rail, with the lamps and the chalk standing on its boards.
    for (const x of [things.x + 2, things.x + things.w - 6]) { p.rect(x - 1, things.y + 5, 6, things.h, INK); lay(p, x, things.y + 6, 4, things.h, HOUR.lamp.wood, 4031, { upright: true }); }
    p.rect(things.x, things.y + 9, things.w, 5, INK); lay(p, things.x, things.y + 10, things.w, 3, HOUR.lamp.lip, 4032);
    for (const x of [things.x + 14, things.x + things.w - 18]) { p.rect(x, things.y + 14, 1, 6, 163); }
  }
  slab(p, panel, HOUR.lamp.lip - 4, 4041, shade);
  if (wheels) for (const x of [panel.x + 3, panel.x + panel.w - 6]) for (const y of [panel.y + 4, panel.y + panel.h - 8]) { p.rect(x, y, 3, 3, INK); p.set(x + 1, y + 1, 204); }
  if (rules) { tint(p, rules.x, rules.y - 3, rules.w, 1, -80); tint(p, rules.x, rules.y - 2, rules.w, 1, 40); }
  for (const key of [...keys, ...(things ? [] : holds)]) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  return finish(p, plan, { out });
}
function wheel(p, cx, cy, r) {
  for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const d = Math.hypot(x, y); if (d <= r + 0.4 && d > r - 4) p.set(cx + x, cy + y, d > r - 0.8 || d < r - 3.2 ? INK : 122 + (x + y < 0 ? 30 : -20)); }
  for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4 + 0.2; for (const [o, gray] of [[-1, INK], [1, INK], [0, 150]]) p.line(Math.round(cx - Math.sin(a) * o), Math.round(cy + Math.cos(a) * o), Math.round(cx + Math.cos(a) * (r - 3) - Math.sin(a) * o), Math.round(cy + Math.sin(a) * (r - 3) + Math.cos(a) * o), gray); }
  p.disc(cx, cy, 3, INK); p.disc(cx, cy, 2, 163);
}
