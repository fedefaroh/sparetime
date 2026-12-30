// The well in the lookout table that dice are thrown into, seen from the bench: felt with a wooden rim, a ledge for the dice
// that are kept, and dice that are solid, with their sides and shadows. How they move is in dice-table.js. No React.
import { HALF, TABLE, sidesOf } from "./dice-table.js";
import { opaque } from "./joinery.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13;
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const APART = 0.52, PIP = 0.215;
/** How far the eye looks down: a step away along the table is FLAT as long on the screen, and a step up is TALL. */
export const FLAT = 0.86, TALL = 0.51;
const BACK = 10; // the far rim stands this much higher than the felt, so a die against it is still seen whole
const SUN = [-0.42, 0.34, 0.84]; // where the light is
const FELT = { morning: 0.34, day: 0.38, evening: 0.24, night: 0.18 };

/** The table inside a well `w` by `h`, and how big it's drawn: `k` pixels to a step. `many` dice have to have room, with a ledge if there's a `tray`. */
export function wellFor({ w, h }, many, tray) {
  const k = Math.max(0.4, Math.min(1.45, w / (many > 2 ? 204 : 150), h / (BACK + FLAT * (tray ? (many > 3 ? 150 : 124) : 86))));
  return { width: w / k, height: (h / k - BACK) / FLAT, k };
}
/** Where something on the table is on the screen, `z` up from the felt. */
export const seenAt = ({ k }, x, y, z = 0) => ({ x: x * k, y: (BACK + y * FLAT - z * TALL) * k });
export const under = ({ k }, x, y) => ({ x: x / k, y: (y / k - BACK) / FLAT });

function drawFelt(w, h, table, tray, part) {
  const p = new PixelBuffer(w, h), base = FELT[part], random = seeded(53);
  p.wash(0, 0, w, h, (x, y) => base + 0.05 - Math.hypot((x - w * 0.42) / w, (y - h * 0.45) / h) * 0.14 + (random() - 0.5) * 0.07);
  for (let i = 0; i < (w * h) / 260; i += 1) { const x = random() * w, y = random() * h; tint(p, x | 0, y | 0, 1 + ((random() * 2) | 0), 1, random() > 0.5 ? 16 : -14); } // where dice have worn it
  const ledge = tray ? Math.round((BACK + (table.height - TABLE.tray) * FLAT) * table.k) : h;
  tint(p, 0, 0, w, 3, -60); tint(p, 0, 3, w, 3, -26); tint(p, 0, 0, 2, h, -48); tint(p, w - 2, 0, 2, h, 14);
  if (tray) {
    p.rect(0, ledge - 1, w, 1, INK); lay(p, 0, ledge, w, h - ledge, HOUR[part].lip - 18, 1013, { knots: 1, strength: 0.8 });
    tint(p, 0, ledge, w, 1, 40); tint(p, 0, h - 1, w, 1, -40); tint(p, 0, ledge, 2, h - ledge, -40);
  }
  return p;
}

/** Paints the well with `dice` in it. `near` is the die a hand is over, which lifts to meet it. */
export function createWell(w, h, table, tray, part) {
  const felt = drawFelt(w, h, table, tray, part), { k } = table, out = new Uint8Array(w * h), sheen = part === "night" ? 0.86 : part === "evening" ? 0.93 : 1;
  const tone = new PixelBuffer(Math.ceil(HALF * 5 * k), Math.ceil(HALF * 5 * k)), filled = new Uint8Array(tone.width * tone.height);
  const shadow = (die, z) => {
    const cos = Math.cos(die.yaw), sin = Math.sin(die.yaw), round = Math.abs(die.tilt) > 0.05, reach = HALF * 2 + z, at = seenAt(table, die.x, die.y), wide = (HALF * 2.6 + reach * 0.5) * k;
    for (let py = Math.max(0, Math.floor(at.y - wide)); py < Math.min(h, at.y + wide * 0.8); py += 1) for (let px = Math.max(0, Math.floor(at.x - wide * 0.7)); px < Math.min(w, at.x + wide); px += 1) {
      const gx = (px + 0.5) / k - die.x, gy = ((py + 0.5) / k - BACK) / FLAT - die.y;
      for (let t = 0; t <= 1; t += 0.2) {
        const up = z + t * HALF * 2, dx = gx - up * 0.5, dy = gy + up * 0.36;
        if (round ? dx * dx + dy * dy < HALF * HALF * 1.3 : Math.abs(dx * cos + dy * sin) < HALF && Math.abs(dy * cos - dx * sin) < HALF) { const i = py * w + px; out[i] = Math.max(INK, felt.pixels[i] * (z > 5 ? 0.62 : 0.42)); break; }
      }
    }
  };
  const solid = (die, z) => {
    const size = tone.width, middle = size / 2, at = seenAt(table, die.x, die.y, HALF + z), ox = Math.round(at.x - middle), oy = Math.round(at.y - middle), fx = at.x - ox, fy = at.y - oy, H = HALF * k;
    filled.fill(0);
    for (const { side, n, u, v } of sidesOf(die)) {
      if (n[1] * TALL + n[2] * FLAT <= 0.02) continue;
      const flat = ([x, y, z]) => [x * H, (y * FLAT - z * TALL) * H], [mx, my] = flat(n), [ux, uy] = flat(u), [vx, vy] = flat(v), area = ux * vy - uy * vx;
      if (Math.abs(area) < 0.6) continue;
      const light = (0.4 + 0.6 * Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]) * 1.17) * sheen, wide = Math.abs(ux) + Math.abs(vx), tall = Math.abs(uy) + Math.abs(vy);
      for (let y = Math.max(0, Math.floor(fy + my - tall)); y <= Math.min(size - 1, fy + my + tall); y += 1) for (let x = Math.max(0, Math.floor(fx + mx - wide)); x <= Math.min(size - 1, fx + mx + wide); x += 1) {
        const dx = x + 0.5 - fx - mx, dy = y + 0.5 - fy - my, a = (dx * vy - dy * vx) / area, b = (dy * ux - dx * uy) / area, across = Math.abs(a), down = Math.abs(b);
        if (across > 1.02 || down > 1.02 || across + down > 1.86) continue;
        const pip = die.face !== null && PIPS[side].some(([i, j]) => (a - i * APART) ** 2 + (b - j * APART) ** 2 < PIP * PIP);
        filled[y * size + x] = 1;
        if (pip) tone.set(x, y, INK); else tone.shade(x, y, across > 0.9 || down > 0.9 ? Math.min(0.97, light + 0.1) : light);
      }
    }
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
      const i = y * size + x, px = ox + x, py = oy + y;
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      if (filled[i]) out[py * w + px] = tone.pixels[i];
      else if ((x && filled[i - 1]) || (x < size - 1 && filled[i + 1]) || (y && filled[i - size]) || (y < size - 1 && filled[i + size])) out[py * w + px] = INK;
    }
  };
  return {
    paint(target, dice, near = -1) {
      out.set(felt.pixels);
      const order = dice.map((die, i) => ({ die, z: Math.max(0, die.z) + (i === near ? 3 : 0) })).sort((a, b) => a.die.y * TALL + a.z * FLAT - b.die.y * TALL - b.z * FLAT);
      for (const { die, z } of order) shadow(die, z);
      for (const { die, z } of order) solid(die, z);
      for (let i = 0; i < out.length; i += 1) target[i] = opaque(out[i]);
    },
  };
}
