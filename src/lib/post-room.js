// Where everything goes in Night Post: the sorting room with a sack for each night, the desk under the lamp beside its wall of
// pigeonholes, and the lane by morning. The letters, the sacks and the lane draw themselves. No React.
import { slab } from "./hearth-room.js";
import { SILL, hollow, opaque, shader, wall, windowOn } from "./joinery.js";
import { drawHome, heightOf, homeOf } from "./lamp-homes.js";
import { HEAD, lintel, shapeOf } from "./making-room.js";
import { Light, toneGray } from "./night-drive-light.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13, KEY = 22, hour = HOUR.lamp;
const share = (x, w, count, gap) => { const each = Math.floor((w - gap * (count - 1)) / count); return Array.from({ length: count }, (_, i) => ({ x: x + i * (each + gap), w: i === count - 1 ? w - i * (each + gap) : each })); };

/** The sorting room: ten sacks on their shelves, and the words and one key along the foot. */
export function planOffice(W, H) {
  const base = shapeOf(W, H, { wide: 300, low: 187, narrow: 284 }), { w, h, shape } = base, wide = shape === "wide", low = shape === "low";
  const footTall = wide ? 46 : low ? 32 : h < 300 ? 50 : 68, top = h - footTall, cols = wide || low ? 5 : 2, rows = 10 / cols, lip = wide ? 23 : low ? 20 : 14;
  const strip = wide || low ? 0 : Math.max(0, Math.min(92, top - HEAD - 5 * 45 - 4)), rackX = wide ? Math.max(134, Math.round(w * 0.32)) : 4;
  const rack = { x: rackX, y: HEAD + (wide ? 9 : strip > 30 ? strip : 4), w: w - rackX - (wide ? 9 : 4) }; rack.h = top - rack.y - (wide ? 6 : 3);
  const cells = share(rack.x + 3, rack.w - 6, cols, 3), row = Math.floor((rack.h - 5) / rows);
  const sacks = Array.from({ length: 10 }, (_, i) => { const { x, w: across } = cells[i % cols], y = rack.y + 4 + Math.floor(i / cols) * row; return { x, y, w: across, h: row - 1, bag: { x, y, w: across, h: row - 1 - lip }, plate: { x, y: y + row - 1 - lip, w: across, h: lip } }; });
  const counter = wide ? { y: top - Math.min(74, Math.round((top - HEAD) * 0.27)) } : strip > 44 ? { y: rack.y - 9 } : null;
  const left = wide ? rack.x - 10 : w, view = wide ? { x: 13, y: HEAD + 17, w: Math.min(118, left - 26), h: Math.min(116, counter.y - HEAD - 66) } : counter ? { x: 8, y: HEAD + 6, w: Math.round(w * 0.42), h: counter.y - HEAD - 15 } : null;
  const lamp = wide ? { x: Math.min(left - 24, view.x + view.w + 20), y: HEAD + 40 } : counter ? { x: Math.round(w * 0.6), y: HEAD + 14 } : null;
  const cat = counter ? { x: wide ? Math.round(left * 0.5) - 22 : w - 56, y: counter.y - 27, w: 50, h: 28 } : null;
  const pad = wide ? 9 : 5, inner = { x: pad, y: top + pad, w: w - pad * 2, h: footTall - pad * 2 }, keyW = wide ? 128 : low ? 104 : inner.w, keyH = wide ? 26 : KEY;
  return { ...base, screen: "office", scene: { x: 0, y: HEAD, w, h: top - HEAD }, foot: { x: 0, y: top, w, h: footTall }, rack, row, cols, sacks, counter, view, lamp, cat, left, says: { x: inner.x + 2, y: inner.y, w: (wide || low ? inner.w - keyW - 8 : inner.w) - 2, h: wide || low ? inner.h : inner.h - keyH - 4 }, key: { x: inner.x + inner.w - keyW, y: wide || low ? inner.y + Math.floor((inner.h - keyH) / 2) : inner.y + inner.h - keyH - 1, w: keyW, h: keyH } };
}

/** How tall the words under a pigeonhole `w` across stand, when all of it is written there. */
const written = (w) => 25 + Math.ceil((84 * 3.75) / w) * 9;

/** The desk, for a night with `count` letters and `holes` houses. `reads` is whether there's room under each pigeonhole for all that's known of who lives there; without it they're looked at one by one. */
export function planDesk(W, H, { count, holes }) {
  const base = shapeOf(W, H, { wide: 300, low: 190, narrow: holes > 6 ? 318 : 284 }), { w, h, shape } = base, wide = shape === "wide", low = shape === "low", many = holes > 6;
  const made = { ...base, screen: "desk" }, frame = wide ? 5 : 3;
  const holesIn = (box, cols, gap = 3) => { const rows = holes / cols, across = share(box.x + frame, box.w - frame * 2, cols, 3), tall = Math.floor((box.h - frame * 2 - gap * (rows - 1)) / rows); return Array.from({ length: holes }, (_, i) => ({ ...across[i % cols], y: box.y + frame + Math.floor(i / cols) * (tall + gap), h: tall })); };
  const split = (all, lipTall) => all.map((one) => ({ ...one, pit: { x: one.x, y: one.y, w: one.w, h: one.h - lipTall }, lip: { x: one.x, y: one.y + one.h - lipTall, w: one.w, h: lipTall } }));
  const letterOf = (across, tall) => { const eh = Math.min(tall, Math.round(across * 0.52)), ew = Math.min(across, Math.round(eh / 0.48)); return [ew, eh]; };
  const four = (x, inner, y, tall) => { const keys = share(x, inner, 4, 4).map((one) => ({ ...one, y, h: tall })); return { keys, put: { x: keys[2].x, y, w: keys[3].x + keys[3].w - keys[2].x, h: tall }, send: { x, y, w: inner, h: tall } }; };
  if (wide) {
    const left = Math.max(206, Math.min(300, Math.round(w * 0.4))), rack = { x: left, y: HEAD + 7, w: w - left - 8, h: h - HEAD - 15 }, cells = holesIn(rack, many ? 3 : 2), textTall = written(cells[0].w - 10), reads = cells[0].h - textTall >= 17;
    const lip = reads ? Math.min(textTall + (many ? 0 : 6), cells[0].h - 17) : 25, pad = 9, panelTall = Math.min(126, Math.max(104, Math.round(h * 0.3))), panel = { x: 8, y: h - 8 - panelTall, w: left - 15, h: panelTall }, x = panel.x + pad, inner = panel.w - pad * 2;
    const desk = { x: 0, y: panel.y - 13, w: left - 2, h: 13 }, tray = share(panel.x + 3, panel.w - 6, count, 3).map((one) => ({ ...one, y: desk.y - 17, h: 23 })), room = desk.y - 20 - (HEAD + 30), [ew, eh] = letterOf(Math.min(left - 26, 250), room - 6);
    const cx = Math.round((left - 4) / 2), envelope = { x: cx - (ew >> 1), y: HEAD + 30 + Math.max(4, Math.round((room - eh) * 0.62)), w: ew, h: eh }, gap = envelope.y - HEAD - 14;
    const lamp = { x: Math.round(left * 0.62), y: Math.min(envelope.y - 15, HEAD + 40), r: 17 }, view = gap > 46 ? { x: 14, y: HEAD + 12, w: Math.min(100, lamp.x - 40), h: Math.min(78, gap - 8) } : null, last = panel.y + panel.h - pad - 26;
    return { ...made, count, reads, brief: many && !reads, rack, holes: split(cells, lip), panel, desk, tray, envelope, lamp, view, says: { x, y: panel.y + pad - 1, w: inner, h: last - 6 - panel.y - pad }, ...four(x, inner, last, 26) };
  }
  if (low) {
    const left = Math.round(w * 0.45), pad = 5, last = h - KEY - 6, tray = share(6, left - 10, count, 3).map((one) => ({ ...one, y: last - 29, h: 20 })), desk = { x: 0, y: last - 14, w: left, h: 9 }, room = tray[0].y - HEAD - 13, [ew, eh] = letterOf(left - 14, room);
    const envelope = { x: Math.round((left - ew) / 2), y: tray[0].y - 3 - eh, w: ew, h: eh }, panel = { x: left + 2, y: HEAD + 4, w: w - left - 6, h: 50 }, rack = { x: left + 2, y: panel.y + 54, w: w - left - 6, h: h - panel.y - 57 }, cells = holesIn(rack, many ? 4 : 3);
    return { ...made, count, reads: false, brief: many, rack, holes: split(cells, Math.min(24, cells[0].h - 6)), panel, desk, tray, envelope, lamp: { x: Math.round(left * 0.7), y: HEAD + 6, r: 11 }, view: null, says: { x: panel.x + pad + 1, y: panel.y + pad, w: panel.w - pad * 2 - 2, h: panel.h - pad * 2 }, ...four(5, left - 9, last, KEY) };
  }
  const room = h - HEAD, short = h < (many ? 335 : 310), [ew, eh] = letterOf(Math.min(w - 14, 210), Math.max(short ? 49 : 60, Math.min(100, Math.round(room * (short ? 0.17 : 0.235))))), envelope = { x: Math.round((w - ew) / 2), y: HEAD + (short ? 15 : 17), w: ew, h: eh };
  const tight = count > 6 && w < 176, tray = share(tight ? 1 : 4, w - (tight ? 2 : 8), count, 2).map((one) => ({ ...one, y: envelope.y + eh + 3, h: 21 })), desk = { x: 0, y: tray[0].y + 16, w, h: 8 }, pad = 5, panel = { x: 3, y: desk.y + 10, w: w - 6, h: 42 + Math.min(12, Math.max(0, Math.round((h - 360) / 4))) + KEY + 15 }, x = panel.x + pad, inner = panel.w - pad * 2, last = panel.y + panel.h - pad - KEY;
  const rack = { x: 3, y: panel.y + panel.h + 4, w: w - 6 }; rack.h = h - (short ? 1 : 3) - rack.y; const cells = holesIn(rack, many || short ? 3 : 2, short ? 2 : 3);
  return { ...made, count, reads: false, brief: many || short, rack, holes: split(cells, Math.min(17, cells[0].h - 8)), panel, desk, tray, envelope, lamp: { x: Math.round(w * 0.72), y: HEAD + 8, r: 12 }, view: null, says: { x: x + 1, y: panel.y + pad, w: inner - 2, h: last - 4 - panel.y - pad }, ...four(x, inner, last, KEY) };
}

/** The lane by morning: the round goes along the top, and what came of each letter is told under it. */
export function planRound(W, H, { count }) {
  const base = shapeOf(W, H, { wide: 300, low: 187, narrow: 284 }), { w, h, shape } = base, wide = shape === "wide", low = shape === "low", pad = wide ? 10 : 5, keyTall = wide ? 26 : KEY;
  const footTall = wide ? 104 : low ? 64 : Math.min(172, Math.max(140, Math.round(h * 0.42))), top = h - footTall, scene = { x: 0, y: HEAD, w, h: top - HEAD }, x = pad, inner = w - pad * 2, side = wide || low;
  const keysW = side ? Math.min(wide ? 216 : 190, Math.round(w * 0.45)) : inner, kx = x + inner - keysW, last = h - pad - keyTall - 1, tight = !side && count > 6 && w < 184, stops = share(tight ? 2 : kx, tight ? w - 4 : keysW, count, tight ? 1 : 3).map((one) => ({ ...one, y: side ? top + pad : last - KEY - 28, h: wide ? 30 : 23 }));
  const pair = side ? share(kx, keysW, 2, 4).map((one) => ({ ...one, y: last, h: keyTall })) : share(x, inner, 2, 4).map((one) => ({ ...one, y: last, h: keyTall }));
  return { ...base, screen: "round", scene, foot: { x: 0, y: top, w, h: footTall }, stops, keys: pair, says: { x: x + 2, y: top + pad, w: (side ? inner - keysW - 12 : inner) - 2, h: side ? footTall - pad * 2 : stops[0].y - 4 - top - pad } };
}

const finish = (p, plan, more = {}) => { const { back, title } = lintel(p, plan, hour, ["Night Post"]), base = Uint32Array.from(p.pixels, opaque); return { width: plan.w, height: plan.h, back, title, display: plan.display, pixels: p, steady: true, frame(target) { target.set(base); }, ...more }; };
const rail = (p, { x, y, w, h }, seed) => { p.rect(x, y - 1, w, 1, INK); lay(p, x, y, w, h, hour.lip - 8, seed, { knots: 3, strength: 0.8 }); tint(p, x, y, w, 1, 46); tint(p, x, y + h - 2, w, 2, -50); };

/** The lamp on its cord, `r` half its shade across, with its bulb at `y`. */
function hangLamp(p, { x, y, r }) {
  const tall = Math.round(r * 0.62); p.rect(x, HEAD, 1, Math.max(0, y - tall - HEAD), INK);
  for (let j = 0; j < tall; j += 1) { const half = Math.round(2 + ((j + 1) / tall) ** 0.8 * (r - 2)); p.rect(x - half, y - tall + j, half * 2 + 1, 1, INK); p.set(x - half + 1, y - tall + j, 74); }
  p.rect(x - r, y, r * 2 + 1, 1, 204); p.disc(x, y + 2, r > 13 ? 3 : 2, 247);
}
/** A window on the valley in the rain, or in the snow on the night that has it. */
function outlook(p, view, shade, snow) {
  const rain = windowOn(p, view, "night", shade); lay(p, view.x - 4, view.y + view.h, view.w + 8, SILL - 2, hour.lip - 26, 511, { strength: 0.8 }); tint(p, view.x - 4, view.y + view.h, view.w + 8, 1, 40); p.rect(view.x - 4, view.y + view.h + SILL - 2, view.w + 8, 1, INK);
  if (!snow) return rain;
  const random = seeded(23), flakes = Array.from({ length: Math.round((view.w * view.h) / 90) }, () => ({ x: random() * view.w, y: random() * view.h, v: 0.35 + random() * 0.5, turn: random() * 6 }));
  return (put, n) => { for (const { x, y, v, turn } of flakes) { const a = view.x + Math.round((x + Math.sin(n * 0.05 + turn) * 4 + view.w) % view.w), b = view.y + Math.floor((y + n * v) % view.h); if (p.open[b * p.width + a]) put(a, b, 232); } };
}
/** Makes the picture's one moving part, what's outside the window, and leaves the rest as it's drawn. */
function finishLive(p, plan, weather) {
  if (!weather) return finish(p, plan);
  const made = finish(p, plan), still = Uint32Array.from(p.pixels, opaque), { w, h } = plan;
  return { ...made, steady: false, frame(target, n) { target.set(still); weather((x, y, gray) => { if (x >= 0 && y >= 0 && x < w && y < h) target[y * w + x] = opaque(gray); }, n); } };
}
function rackOf(p, { x, y, w, h }, seed, shade) { shade(x + 3, y + 3, w, h); p.rect(x - 1, y - 1, w + 2, h + 2, INK); lay(p, x, y, w, h, hour.wood - 16, seed, { upright: true, strength: 0.7 }); tint(p, x, y, w, 1, 50); tint(p, x, y, 1, h, 26); tint(p, x + w - 1, y, 1, h, -44); }
/** The inside of a hole: nearly dark, and a little lighter where the lamp gets in from the left. */
function pit(p, { x, y, w, h }, near) { hollow(p, x, y, w, h, 30, hour); p.wash(x + 1, y + 3, w - 1, h - 3, (a, b) => 0.07 + near * (0.1 * (1 - a / w) + (b / h) * 0.12)); p.rect(x, y + h - 2, w, 2, 92); }

/** The house a hole is for, painted on the back of it, off to the right of where a letter stands. */
function painted(p, { x, y, w, h }, id) {
  const { wide } = homeOf(id), k = Math.min((h - 9) / (heightOf(id) + 1), 1.5, (w * 0.72 - 24) / (wide + 10)), cx = Math.round(w - (wide / 2 + 11) * k - 4), l = new Light(w, h); l.level.fill(-1); drawHome(l, id, cx, h - 3, k, { near: 0.2, far: k < 0.75 });
  const drawn = l.level.map((v) => (v < 0 ? 0 : 1)), tones = l.tones(); for (let i = 0; i < tones.length; i += 1) if (drawn[i] && i % w > w * 0.28 + 17) p.set(x + (i % w), y + Math.floor(i / w), toneGray(tones[i]));
}

export function drawOffice(plan) {
  const { w, h, foot, rack, sacks, counter, view, lamp, left, key, shape } = plan, p = new PixelBuffer(w, h), shade = shader(p, w, foot.y), wide = shape === "wide"; let weather = null;
  wall(p, w, foot.y, 40, lamp ? [[lamp.x, lamp.y + 16, 128, wide ? 92 : 58]] : [[w / 2, HEAD, 60, 160]]);
  if (view && view.h > 24) weather = outlook(p, view, shade, false);
  if (counter) {
    const { y } = counter, end = wide ? left + 4 : w;
    lay(p, 0, y, end, 8, hour.lip, 601, { strength: 0.9 }); tint(p, 0, y, end, 1, 46); p.rect(0, y - 1, end, 1, INK); p.rect(0, y + 7, end, 1, INK);
    if (wide) { lay(p, 0, y + 8, end, foot.y - y - 8, hour.wood - 34, 603, { strength: 0.8 }); tint(p, 0, y + 8, end, 4, -40); const each = Math.floor((end - 12) / 2); for (const x of [6, 6 + each]) { p.rect(x, y + 17, each - 5, foot.y - y - 24, INK); lay(p, x + 1, y + 18, each - 7, foot.y - y - 26, hour.wood - 24, 607 + x, { knots: 1, strength: 0.8 }); tint(p, x + 1, y + 18, each - 7, 1, 40); tint(p, x + 1, foot.y - 9, each - 7, 1, -44); p.rect(x + (each >> 1) - 12, y + 18 + ((foot.y - y - 30) >> 1), 20, 4, INK); p.rect(x + (each >> 1) - 11, y + 19 + ((foot.y - y - 30) >> 1), 18, 1, 163); } }
    pile(p, wide ? 12 : Math.round(w * 0.5), y - 1, wide ? 34 : 24, wide ? 8 : 5); stamper(p, wide ? left - 24 : Math.round(w * 0.5) + 36, y - 1, wide ? 1.4 : 1); if (wide && left > 170) mug(p, left - 50, y - 1);
  }
  if (lamp) hangLamp(p, { ...lamp, r: wide ? 17 : 11 });
  rackOf(p, rack, 621, shade);
  sacks.forEach(({ bag, plate }, i) => { pit(p, bag, lamp ? 1.2 - Math.min(1, (bag.x - rack.x) / rack.w) * 0.7 : 0.8); p.rect(plate.x, plate.y, plate.w, plate.h, INK); lay(p, plate.x, plate.y, plate.w, plate.h - 1, hour.lip - 6, 640 + i * 3, { strength: 0.7 }); tint(p, plate.x, plate.y, plate.w, 1, 46); tint(p, plate.x, plate.y + plate.h - 3, plate.w, 2, -40); });
  rail(p, foot, 661); tint(p, key.x, key.y + key.h, key.w, 2, -40);
  return finishLive(p, plan, weather);
}
/** Letters that have been looked at, tied round with string. */
function pile(p, x, foot, across, many) { for (let n = 0; n < many; n += 1) { const dx = (n * 5) % 3; p.rect(x + dx - 1, foot - 3 - n * 3, across + 2, 4, INK); p.rect(x + dx, foot - 2 - n * 3, across, 1, 163); p.rect(x + dx, foot - 3 - n * 3, across, 1, 238); } p.rect(x + (across >> 1), foot - many * 3, 2, many * 3, 84); }
function stamper(p, x, foot, k) { const box = (a, b, w, h, gray) => p.rect(Math.round(x + a * k), Math.round(foot - (b + h) * k), Math.round(w * k), Math.round(h * k), gray); box(-7, 0, 14, 5, INK); box(-6, 3, 12, 1, 122); box(-2, 5, 4, 7, INK); p.disc(Math.round(x), Math.round(foot - 14 * k), Math.round(3.4 * k), INK); p.set(Math.round(x - 1), Math.round(foot - 15 * k), 163); }
/** A mug of tea, gone cold hours ago. */
function mug(p, x, foot) { p.rect(x, foot - 10, 11, 10, INK); p.rect(x + 1, foot - 9, 9, 9, 204); p.rect(x + 2, foot - 9, 7, 1, 84); p.rect(x + 11, foot - 8, 3, 1, INK); p.rect(x + 13, foot - 7, 1, 3, INK); p.rect(x + 11, foot - 4, 2, 1, INK); p.rect(x + 1, foot - 5, 9, 1, 122); }

export function drawDesk(plan, { snow = false, ids = [] } = {}) {
  const { w, h, shape, rack, holes, panel, desk, lamp, view, keys, tray } = plan, p = new PixelBuffer(w, h), shade = shader(p, w, h), wide = shape === "wide", under = wide || shape === "low"; let weather = null;
  wall(p, w, h, 38, [[lamp.x, lamp.y + 16, 128, wide ? 104 : 70]]);
  if (view) weather = outlook(p, view, shade, snow);
  if (under) { const y = desk.y + desk.h; lay(p, 0, y, desk.w, h - y, hour.wood - 46, 701, { strength: 0.8 }); tint(p, 0, y, desk.w, 4, -40); p.rect(desk.w, desk.y, 1, h - desk.y, INK); }
  p.rect(desk.x, desk.y - 1, desk.w, 1, INK); lay(p, desk.x, desk.y, desk.w, desk.h, hour.lip - 2, 703, { strength: 0.9, knots: 1 }); tint(p, desk.x, desk.y, desk.w, 1, 46); tint(p, desk.x, desk.y + desk.h - 2, desk.w, 1, -60); p.rect(desk.x, desk.y + desk.h - 1, desk.w, 1, INK);
  for (const one of tray) tint(p, one.x + 1, one.y + one.h, one.w - 1, 2, -56);
  hangLamp(p, lamp);
  slab(p, panel, hour.lip - 4, 711, shade);
  rackOf(p, rack, 721, shade);
  holes.forEach(({ pit: inside, lip }, i) => { pit(p, inside, 1.1 - ((inside.x - rack.x) / rack.w) * 0.6); if (wide && ids[i] && inside.h >= 24) painted(p, inside, ids[i]); p.rect(lip.x - 1, lip.y, lip.w + 2, lip.h, INK); lay(p, lip.x, lip.y, lip.w, lip.h, hour.lip - 4, 730 + i * 3, { strength: 0.6 }); tint(p, lip.x, lip.y, lip.w, 1, 44); tint(p, lip.x, lip.y + lip.h - 2, lip.w, 2, -44); });
  for (const key of keys) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  return finishLive(p, plan, weather);
}

export function drawRoundRoom(plan) {
  const { w, h, foot, keys } = plan, p = new PixelBuffer(w, h); p.rect(0, 0, w, h, INK); rail(p, foot, 801);
  for (const key of keys) tint(p, key.x, key.y + key.h, key.w, 2, -40);
  return finish(p, plan);
}
