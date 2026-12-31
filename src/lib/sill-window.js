// The living picture on Windowsill: the valley outside in the visitor's hour and weather, the window that opens, the lamp, who
// comes by, and the five pots with whatever is being done to them. No React.
import { drawHome } from "./lamp-homes.js";
import { drawTree } from "./lamp-lane.js";
import { LEVEL } from "./moth-porch.js";
import { drawMoth } from "./mothlight-draw.js";
import { Light } from "./night-drive-light.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { INKS, POT, drawPot, growPlant, outlined } from "./sill-plants.js";
import { drawTool } from "./sill-things.js";
import { daylight, weatherOn } from "./windowsill-draw.js";
import { HOUR, lay, tint } from "./wood.js";

const { round, floor, max, min, sin, cos, PI, abs } = Math;
const STREET = ["hill-2", "cottages-1", "street-1", "cottages-3", "street-3", "hill-1", "farm-6", "street-2", "cottages-5", "farm-2", "farm-1", "street-5"];
const LONG = { water: 1.5, sow: 0.7, pick: 0.8, turn: 0.55, gone: 0.8 }; // seconds each takes to see
const hourOf = (date) => date.getHours() + date.getMinutes() / 60;
/** Whether it's dark enough outside for the lamp to be worth having. */
export const isDusk = (date) => daylight(hourOf(date)) < 0.6;
/** Who's at the window: a snail in the rain, a robin by day, and after dark a moth, if there's a lamp to come to. */
export const visitorAt = (date, lampOn) => (daylight(hourOf(date)) < 0.25 ? (lampOn ? "moth" : null) : weatherOn(date) === "rain" ? "snail" : "robin");

function overlay(p, strip, dx = 0, dy = 0) { const { width: w, height: h } = p, sw = strip.width; for (let y = max(0, dy); y < min(h, strip.height + dy); y += 1) for (let x = max(0, dx); x < min(w, sw + dx); x += 1) { const v = strip.level[(y - dy) * sw + x - dx]; if (v >= 0) p.level[y * w + x] = v; } }
const clear = (w, h) => { const p = new Light(w, h); p.level.fill(-1); return p; };

export function createWindow(plan) {
  const { scene, sill, stand, k, cells, rail, lamp, perch, shape } = plan, { w, h } = scene, wide = shape === "wide", low = shape === "low", p = new Light(w, h), sillY = sill.y - scene.y, edgeY = sillY + sill.deep, Y = (v) => v * sillY;
  const posts = [cells[1].x, cells[4].x].map((x) => round(x)), bar = wide ? 6 : 3, frame = wide ? 9 : 4, lampAt = { x: lamp.x + lamp.w / 2, y: wide ? 27 : 19 };
  const sprites = plan.pots.map(() => ({})), sway = plan.pots.map(() => ({ at: 0, by: 0 })), acts = []; let bulb = false, sky = null, land = null, front = null, sash = null, key = "", light = 0, weather = "clear", lit = false, open = 0, last = 0, held = null, away = -99, robin = 0;
  const random = seeded(19), drops = Array.from({ length: round((w * sillY) / 420) }, () => [random() * w, random() * sillY, 130 + random() * 80, 3 + floor(random() * 4)]), beads = Array.from({ length: round((w * sillY) / 1500) }, () => [random() * w, random() * sillY, 3 + random() * 9]);

  function outside(date, given) {
    const hour = hourOf(date), dull = weather === "clear" ? 0 : weather === "cloud" ? 0.12 : 0.26, sx = light > 0.05 ? (hour - 5.5) / 15 : ((hour + 24 - 20.5) % 24) / 9, luck = seeded(77);
    sky = new Light(w, h); sky.rect(0, 0, w, h, (_, y) => 0.045 + (y / sillY) * 0.08 + (1 - light) * (y / sillY) ** 2 * 0.09 + light * (0.84 - dull - (1 - y / sillY) * 0.13));
    if (light < 0.12 && weather !== "rain") for (let i = 0; i < (weather === "clear" ? (w * sillY) / 420 : (w * sillY) / 1600); i += 1) sky.set(luck() * w, luck() ** 1.4 * sillY * 0.7, 0.3 + luck() * 0.65);
    if (weather === "clear") { const [x, y, r] = [w * (0.08 + sx * 0.84), Y(0.42 - sin(sx * PI) * 0.3), wide ? 13 : 8]; if (light > 0.05) { sky.glow(x, y, r * 6, 0.25); sky.disc(x, y, r, 0.999); } else { sky.glow(x, y, r * 6, 0.2); for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) if (i * i + j * j <= r * r) sky.set(x + i, y + j, (i + r * 0.5) ** 2 + (j + r * 0.35) ** 2 < r * r * 0.72 ? 0.14 : (i * 3 + j * 5) % 11 === 0 ? 0.76 : 0.93); } }
    land = clear(w, h); const hill = (base, high, long, turn, v) => { for (let x = 0; x < w; x += 1) { const top = round(Y(base) + (sin(x / long + turn) + sin(x / long * 2.3 + turn * 2) * 0.35) * high); land.rect(x, top, 1, sillY + 2 - top, (_, y) => v + min(0.05, ((y - top) / sillY) * 0.2)); } }, unit = max(0.5, h / 280);
    const shade = (v) => 0.012 + v * 0.1 + light * (v + 0.04); // the mast first, so it stands behind the far side of the valley
    const mx = round(w * (wide ? 0.6 : 0.66)), mt = round(Y(0.6) - 70 * unit), mv = light > 0.4 ? 0.3 : 0.42; for (let j = 0; j < 90 * unit; j += 1) { const half = (j / unit / 90) * 9.5 * max(0.6, unit); land.set(mx - half, mt + j, mv); land.set(mx + half, mt + j, mv); if (j % max(4, round(7 * unit)) === 0) land.rect(mx - half, mt + j, half * 2, 1, mv); }
    land.mast = [mx, mt - 1]; hill(0.6, 9 * unit, 62 * unit + 14, 1, shade(0.62));
    hill(0.74, 5 * unit, 47 * unit + 10, 2.4, shade(0.5)); const many = wide ? 11 : low ? 7 : 6, size = max(0.42, 0.62 * unit), warm = new Set(given);
    for (let i = 0; i < many; i += 1) { const id = STREET[i % STREET.length], home = clear(round(74 * size), round(66 * size)), cx = round(((i + 0.5) / many) * w + (luck() - 0.5) * 10), foot = round(Y(0.8) + sin(i * 1.7) * 4 * unit); drawHome(home, id, home.width / 2, home.height - 2, size, { far: true, on: light < 0.35 ? (warm.has(id) ? true : i % 3 ? 1 : 0) : 0 }); home.level.forEach((v, at) => { if (v >= 0) land.set(cx - home.width / 2 + (at % home.width), foot - home.height + 2 + floor(at / home.width), v > 0.85 ? 0.95 : light < 0.35 ? v * 0.75 : v * (0.9 + light * 0.9)); }); }
    for (let i = 0; i < w / (13 * unit); i += 1) { const x = luck() * w, tall = round((12 + luck() * 16) * unit); if (abs(x - mx) > 14 || luck() > 0.5) drawTree(land, round(x), round(Y(0.88) + sin(x * 0.05) * 3), tall, shade(0.3)); }
    hill(0.9, 3 * unit, 38 * unit + 8, 0.4, shade(0.36)); for (let x = 0; x < w; x += 2) { const tall = 2 + luck() * 5 * unit; land.line(x, sillY, x + luck() * 3 - 1, sillY - tall, shade(0.22)); }
  }
  /** What's indoors and never moves: the frame, and the board the pots stand on. By the lamp, light falls off to either side of it. */
  function indoors(part, dusk) {
    const hour = HOUR[part], b = new PixelBuffer(w, h), bars = new PixelBuffer(w, 24), fall = (x, y) => (lit ? 0.42 + 0.72 * Math.exp(-(((x - lampAt.x) / (w * 0.55)) ** 2) - ((y - lampAt.y) / (h * 1.1)) ** 2) : dusk ? 0.34 + light * 0.9 : 1), wood = hour.wood + 14;
    front = clear(w, h); const put = (x, y, a, c) => { for (let j = max(0, y); j < min(h, y + c); j += 1) for (let i = max(0, x); i < min(w, x + a); i += 1) front.level[j * w + i] = min(0.999, LEVEL[b.pixels[j * w + i]] * fall(i, j)); };
    const upright = (x, a, seed) => { lay(b, x, 0, a, sillY, wood, seed, { upright: true, strength: 0.7 }); tint(b, x, 0, 1, sillY, 40); tint(b, x + a - 1, 0, 1, sillY, -46); b.rect(x - 1, 0, 1, sillY, 13); b.rect(x + a, 0, 1, sillY, 13); put(x - 1, 0, a + 2, sillY); };
    upright(0, frame, 11); upright(w - frame, frame, 13); posts.forEach((x, i) => upright(x - (bar >> 1), bar, 15 + i));
    for (const [y, a, seed] of [[0, wide ? 7 : 4, 21], [rail - 2, wide ? 5 : 3, 23]]) { lay(b, 0, y, w, a, wood, seed, { strength: 0.7 }); tint(b, 0, y, w, 1, 44); tint(b, 0, y + a - 1, w, 1, -50); b.rect(0, y + a, w, 1, 13); if (y) b.rect(0, y - 1, w, 1, 13); put(0, max(0, y - 1), w, a + 2); }
    b.rect(0, sillY - 1, w, 1, 13); lay(b, 0, sillY, w, sill.deep, hour.lip - 4, 31, { knots: 2, strength: 0.9 }); tint(b, 0, sillY, w, 1, 30); lay(b, 0, edgeY, w, sill.front, hour.wood, 33, { knots: 2 }); tint(b, 0, edgeY, w, 1, 60); b.rect(0, edgeY - 1, w, 1, 60); tint(b, 0, h - 3, w, 3, -52); b.rect(0, h - 1, w, 1, 13); put(0, sillY - 1, w, h - sillY + 1);
    // The plates the names are on, let into the edge.
    for (const { plate } of plan.pots) front.rect(plate.x - 1, plate.y - scene.y - 1, plate.w + 2, plate.h + 2, 0.02);
    const left = posts[0] + bar, wideSash = posts[1] - posts[0] - bar - 1, tall = wide ? 9 : 6; lay(bars, 0, 0, wideSash, tall, wood + 10, 41, { strength: 0.7 }); sash = clear(wideSash, tall + 2); sash.x = left; sash.level.fill(0.02);
    for (let y = 0; y < tall; y += 1) for (let x = 0; x < wideSash; x += 1) sash.level[(y + 1) * wideSash + x] = min(0.999, LEVEL[max(13, min(247, bars.pixels[y * w + x] + (y === 0 ? 40 : y === tall - 1 ? -46 : 0)))] * fall(x + left, sillY));
    for (const x of [round(wideSash * 0.3), round(wideSash * 0.7)]) sash.rect(x - 5, 3, 10, tall - 3, (a, y) => (y === 3 ? 0.85 : 0.12));
  }
  const spriteOf = (i, view, face, swayed) => {
    const mine = sprites[i], ink = INKS[lit ? "lamp" : light > 0.3 ? "day" : "dark"], room = lit ? 0.92 : light > 0.3 ? 1 : 0.4, night = light < 0.25, sig = view ? `${view.kind} ${view.along.toFixed(3)} ${view.lean.toFixed(2)} ${view.dry} ${lit} ${light > 0.3} ${night} ${face}` : `- ${face} ${lit} ${light > 0.3}`, now = `${sig} ${swayed.toFixed(1)}`;
    if (mine.sig !== sig) { mine.sig = sig; mine.pot = clear(round(38 * k), round(26 * k) + 5); drawPot(mine.pot, face, mine.pot.width / 2, 2, k, { dry: view?.dry && !view.full, blank: !view, room, from: lit ? 1 : 0.6 }); }
    if (mine.now !== now) { mine.now = now; mine.plant = null; if (view) { mine.plant = clear(round(66 * k), round(88 * k)); growPlant(mine.plant, view.kind, round(mine.plant.width / 2), mine.plant.height - round(3 * k), k, { along: view.along, lean: view.lean, sway: swayed, ink, night }); outlined(mine.plant, ink.edge); } }
    return mine;
  };
  const stamp = (strip, cx, top, squash = 1, keep = 1) => { const half = strip.width / 2; for (let y = 0; y < strip.height; y += 1) { const row = top + y; if (row < 0 || row >= h) continue; for (let x = -floor(half * abs(squash)); x < half * abs(squash); x += 1) { const from = floor(half + x / squash), v = from >= 0 && from < strip.width ? strip.level[y * strip.width + from] : -1; if (v >= 0 && (keep >= 1 || ((x * 7 + y * 13) & 15) / 16 < keep)) p.set(cx + x, row, v); } } };
  const potTop = stand - round((POT.tall + 1.5) * k), soil = potTop + 1, act = (i, what) => acts.find((one) => one.i === i && one.what === what);

  return {
    stand, soil, potTop,
    /** Tells it that something's been done to a pot, to be seen being done. */
    show(i, what, time, ghost = null) { acts.push({ i, what, time, ghost: ghost ?? (what === "gone" ? { plant: sprites[i].plant } : null) }); },
    push(i, by) { sway[i].by = max(-9, min(9, sway[i].by + by)); },
    hold(i, x) { held = i === null ? null : { i, x }; },
    shoo(time) { away = time; }, robinHere: () => robin > 0,
    paint(target, time, { views, faces, date, part, lampOn, opened, still, given }) {
      const pass = min(0.1, max(0, time - last)), dusk = isDusk(date), sig = [floor(date.getTime() / 60000), lampOn, part, given.length].join(); last = time;
      if (sig !== key) { key = sig; weather = weatherOn(date); bulb = lampOn; lit = lampOn && dusk; light = daylight(hourOf(date)) * (lit ? 0.4 : 1); outside(date, given); indoors(part, dusk); }
      const calm = still ? 0 : time, wanted = opened ? 1 : 0; open = still ? wanted : open + max(-pass * 2.2, min(pass * 2.2, wanted - open)); let moving = open !== wanted || Boolean(held);
      p.level.set(sky.level);
      if (light < 0.12 && !still) for (let i = 0; i < 4; i += 1) { const at = (floor(time * 1.3 + i * 7) * 7919 + i * 104729) % (w * round(sillY * 0.6)); if (p.level[at] > 0.3 && p.level[at] < 0.9) p.level[at] = 0.12; }
      if (weather !== "clear") for (let i = 0; i < 5; i += 1) { const across = w * 1.5, cx = (((i * across * 0.23 + calm * (2 + i * 0.4)) % across) + across) % across - w * 0.25, cy = Y(0.14 + ((i * 3) % 5) * 0.065), s = (wide ? 1 : 0.55) * (1 + (i % 2) * 0.4), v = weather === "rain" ? 0.1 + light * 0.48 : 0.12 + light * 0.84; for (let a = -34 * s; a < 46 * s; a += 1) { let high = 0; for (const [at, r] of [[0, 15], [17, 12], [-17, 11], [32, 9]]) { const off = a / s - at; if (abs(off) < r) high = max(high, Math.sqrt(r * r - off * off)); } p.rect(cx + a, cy - high * s, 1, high * s + 2 + sin(a / 5 + i), (_, y) => v + (cy - y) * 0.004); } }
      overlay(p, land); if (still || floor(time * 0.9) % 2) p.disc(...land.mast, wide ? 1.3 : 0.6, light > 0.4 ? 0.05 : 0.99);
      // The train goes along the far side of the town now and then.
      if (!still) { const ride = (time % 52) - 20, ty = round(Y(0.735)), step = wide ? 9 : 6; if (ride > 0 && ride < 14) for (let i = 0; i < 6; i += 1) { const x = (ride / 14) * (w + step * 7) - i * (step + 1) - step; p.rect(x, ty - (i ? 3 : 4), step, i ? 4 : 5, 0.05); if (i) for (let a = 1; a < step - 1; a += 2) p.set(x + a, ty - 1, light < 0.35 ? 0.98 : 0.5); } }
      const wet = weather === "rain", sashY = round(sillY - 8 - open * (sillY - rail - 12) * 0.96), inOpen = (x, y) => open > 0.02 && y > sashY && x > posts[0] && x < posts[1];
      if (wet) { for (const [a, b, speed, long] of drops) { const y = still ? b : (b + time * speed) % sillY, x = (((a - y * 0.12) % w) + w) % w; for (let j = 0; j < long; j += 1) if (y + j < sillY) p.set(x - j * 0.12, y + j, light > 0.35 ? 0.94 : 0.34); } for (const [a, b, speed] of beads) { const y = still ? b : (b + time * speed) % sillY; if (!inOpen(a, y)) { p.rect(a, y, 1, 2, light > 0.35 ? 0.99 : 0.6); p.set(a, y + 2, 0.08); } } }
      // Glass has the light across it. Where the window's open there isn't any.
      for (const [from, across] of [[0.05, 0.012], [0.075, 0.006], [0.42, 0.016], [0.455, 0.007], [0.86, 0.012]]) for (let y = rail + 4; y < sillY; y += 1) { const x = round(w * from + (sillY - y) * 0.45); for (let i = 0; i < max(1, w * across); i += 1) if (x + i < w && !inOpen(x + i, y)) p.add(x + i, y, light > 0.35 ? 0.05 : 0.035); }
      const who = visitorAt(date, lit); if (who === "snail") snail(calm);
      overlay(p, front); overlay(p, sash, sash.x, sashY); if (who === "robin") moving = bird(calm, still) || moving; else robin = 0;
      if (sig && light > 0.35 && !wet) sunOn(date);
      // The pots, with whatever's being done to them.
      for (let i = acts.length - 1; i >= 0; i -= 1) if (still || time - acts[i].time > LONG[acts[i].what]) acts.splice(i, 1); moving = moving || acts.length > 0;
      const order = plan.pots.map((_, i) => i).sort((a, b) => (held?.i === a) - (held?.i === b));
      for (const i of order) {
        const one = sway[i], breeze = still ? 0 : open * (sin(time * 1.7 + i * 0.9) * 0.16 + sin(time * 0.6 + i * 2) * 0.14); one.by += (-one.at * 60 - one.by * 5) * pass; one.at += one.by * pass; if (still) { one.at = 0; one.by = 0; } if (abs(one.at) + abs(one.by) * 0.1 > 0.04) moving = true; else if (!one.by) one.at = 0;
        const up = held?.i === i, cx = round(up ? held.x - scene.x : plan.pots[i].cx), lift = up ? round(6 * k * 0.6) + 2 : 0, view = views[i], mine = spriteOf(i, view, faces[i], one.at + breeze), turning = act(i, "turn"), squash = turning ? cos(((time - turning.time) / LONG.turn) * PI) || 0.05 : 1, turned = turning ? (abs(squash) < 0.12 ? 0.12 * Math.sign(squash || 1) : squash) : 1;
        // Its shadow falls into the room by day, and away from the lamp after dark.
        const slant = lit ? Math.sign(cx - lampAt.x) * 0.9 : -0.8; for (let j = -2; j < min(sill.deep - 1, round(5 * k)); j += 1) for (let a = -12 * k; a < 12 * k; a += 1) { const [x, y] = [round(cx + a + slant * j * 1.6), stand + j - 1]; if (y < edgeY - 1 && y >= sillY && x >= 0 && x < w) p.level[y * w + x] *= up ? 0.8 : 0.58; }
        if (mine.plant) stamp(mine.plant, cx, soil + round(3 * k) - mine.plant.height - lift, abs(turned)); stamp(mine.pot, cx, potTop - 1 - lift, abs(turned));
      }
      for (const { i, what, time: from, ghost } of acts) doing(i, what, min(1, (time - from) / LONG[what]), ghost, views[i]);
      if (bulb) p.glow(lampAt.x, lampAt.y, wide ? 92 : 46, lit ? 0.42 : 0.2); hanging(dusk); if (who === "moth") moth(calm, still, views);
      p.onto(target); return moving;
    },
  };

  function hanging(dusk) {
    const { x, y } = lampAt, r = lamp.r; p.rect(x, 0, 1, y - r * 0.62, 0.02); for (let j = 0; j < r * 0.62; j += 1) { const half = 3 + (j / (r * 0.62)) ** 0.8 * (r - 3); p.rect(x - half, y - r * 0.62 + j, half * 2, 1, (a) => (abs(a - x) > half - 1 ? 0.02 : 0.2 + (a - x < -half * 0.3 && a - x > -half * 0.55 ? 0.3 : 0))); } p.rect(x - r - 1, y, r * 2 + 2, 2, 0.03); p.rect(x - r, y, r * 2, 1, 0.5);
    p.disc(x, y + 3, wide ? 4 : 2.4, bulb ? 0.999 : dusk ? 0.3 : 0.6); const cord = x + r * 0.55; for (let j = 2; j < (wide ? 20 : 14); j += 2) p.set(cord, y + j, lit || light > 0.4 ? 0.9 : 0.5); p.disc(cord, y + (wide ? 21 : 15), wide ? 1.6 : 1, 0.9);
  }
  /** Sun lies across the board in the shape of the panes, further over as the day goes on. */
  function sunOn(date) { if (weather !== "clear") return; const lean = (13 - hourOf(date)) * 0.9; for (let y = sillY; y < edgeY - 1; y += 1) for (let x = 0; x < w; x += 1) { const from = x - lean * (y - sillY); if (from > frame && from < w - frame && !posts.some((a) => abs(from - a) < bar)) p.level[y * w + x] = min(0.999, p.level[y * w + x] + 0.12); } }
  function snail(time) { const s = wide ? 1.7 : 1, x = posts[1] + (w - posts[1]) * 0.45, y = sillY * 0.62 - (time * 0.5) % (sillY * 0.3), d = (a, b, r, v) => p.disc(x + a * s, y + b * s, r * s, v); d(0, 4, 2, 0.2); d(0, 1, 2, 0.3); d(0, -3.6, 1.9, 0.3); d(0, 7, 1.2, 0.2); for (const a of [-1.5, 1.5]) { p.line(x + a * s * 0.4, y - 5 * s, x + a * s, y - 8 * s, 0.3); p.set(x + a * s, y - 8 * s, 0.05); } d(1, 2, 4, 0.04); d(1, 2, 3.3, 0.62); d(1.4, 2.3, 1.9, 0.16); d(1.6, 2.4, 1.1, 0.7); }
  /** The robin: on the rail for most of a minute, then off somewhere for a bit. Shooed, it goes at once. */
  function bird(time, still) {
    const round_ = time % 58, gone = time - away, u = wide ? 1.5 : 1; let fly = 0;
    if (!still) { if (gone < 0.9) fly = gone / 0.9; else if (gone < 14 || round_ > 44) { robin = 0; return false; } else if (round_ > 43) fly = round_ - 43; else if (round_ < 0.9 || (gone < 14.9 && gone >= 14)) fly = -(1 - min(1, round_ < 0.9 ? round_ / 0.9 : (gone - 14) / 0.9)); }
    robin = 1; const x = perch.x + fly * w * 0.5, y = rail - 3 * u - abs(fly) * rail * 1.4, hop = fly || floor(time / 3.1) % 4 !== 1 ? 0 : abs(sin(time * 9)) * 2, look = floor(time / 1.9) % 3 === 0 ? -1 : 1, d = (a, b, r, v) => p.disc(x + a * u * look, y - (b + hop) * u, r * u, v);
    if (fly) { const f = sin(time * 40) * 5; p.shape([[x, y - 3 * u], [x - 7 * u, y - (4 + f) * u], [x - 3 * u, y - u]], 0.16); p.shape([[x, y - 3 * u], [x + 7 * u, y - (4 + f) * u], [x + 3 * u, y - u]], 0.16); }
    p.line(x - look * 3 * u, y - 3 * u - hop * u, x - look * 8 * u, y - u - hop * u, 0.05); p.line(x - look * 3 * u, y - 2 * u - hop * u, x - look * 8 * u, y - hop * u, 0.16); d(0, 3, 3.9, 0.03); d(0, 3, 3.2, 0.24); d(1.2, 2.8, 2.5, 0.86); d(1.4, 6.4, 2.9, 0.03); d(1.4, 6.4, 2.2, 0.24); d(2.2, 5.8, 1.4, 0.86); d(2, 7, 0.45, 0.02); p.rect(look > 0 ? x + 4 * u : x - 6 * u, y - (6.3 + hop) * u, 2 * u, 1, 0.03); if (!fly) for (const a of [-0.8, 0.8]) p.line(x + a * u, y - 0.4 * u, x + a * u, rail - 2, 0.05);
    return Boolean(fly);
  }
  /** The moth goes to an open moonflower if there is one, and round the lamp if there isn't. */
  function moth(time, still, views) { const i = views.findIndex((view) => view?.kind === "moonflower" && view.full), [x, y] = i >= 0 ? [plan.pots[i].cx, soil - 40 * k] : [lampAt.x - (wide ? 6 : 2), lampAt.y + (wide ? 30 : 20)], r = wide ? 26 : 13; drawMoth(p, still ? x + r : x + cos(time * 1.3) * r + sin(time * 3.1) * r * 0.25, still ? y : y + sin(time * 1.9) * r * 0.55, wide ? 1.7 : 1.1, { flap: still ? 0.8 : sin(time * 26), tilt: sin(time * 1.3) * -0.5 }); }
  /** A thing being done, `t` of the way through. */
  function doing(i, what, t, ghost, view) {
    const { cx } = plan.pots[i], tall = view ? min(44, 12 + view.along * 34) : 14, u = wide ? 1 : 0.62, luck = seeded(round(cx));
    if (what === "water") { const [tw, th] = [round(58 * u), round(46 * u)], side = cx + 15 * k + tw > w ? -1 : 1, x = cx + side * 15 * k, y = max(2, soil - tall * k * 0.75 - th), tip = min(1, t * 5) * (t > 0.85 ? (1 - t) / 0.15 : 1), can = clear(tw, th); if (!ghost?.bare) { drawTool(can, tw, th, "water", { tip }); if (side < 0) for (let row = 0; row < th; row += 1) can.level.subarray(row * tw, (row + 1) * tw).reverse(); overlay(p, can, round(side > 0 ? x - tw * 0.1 : x - tw * 0.9), round(y)); } const [sx, sy] = [x - side * tw * 0.02, y + th * 0.62]; if (t > 0.18 && t < 0.86) for (let n = 0; n < 26; n += 1) { const own = luck(), f = (t * 3.4 + own) % 1, dy = f * f * (soil - sy); p.rect(sx - side * f * 15 * k * (0.55 + (n % 5) * 0.17), sy + dy, 1, 2, 0.99); p.set(sx - side * f * 15 * k * (0.55 + (n % 5) * 0.17), sy + dy + 2, 0.4); } }
    if (what === "sow") for (let n = 0; n < 7; n += 1) { const f = min(1, max(0, t * 1.7 - n * 0.09)); if (f > 0 && f < 1) p.disc(cx + (n - 3) * 2.4 * k, soil - (1 - f * f) * 34 * k, max(0.6, 0.5 * k), n % 2 ? 0.05 : 0.9); }
    if (what === "pick") { const s = round(34 * u), snips = clear(s, s), y = soil - tall * k - s * 0.4; drawTool(snips, s, s, "pick", { shut: t % 0.5 > 0.25 }); overlay(p, snips, round(cx + 4 * k + (1 - min(1, t * 4)) * 14), round(max(2, y))); }
    if (what === "gone" && ghost?.plant) stamp(ghost.plant, cx, soil + round(3 * k) - ghost.plant.height - round(t * 16 * k), 1, 1 - t);
  }
}
