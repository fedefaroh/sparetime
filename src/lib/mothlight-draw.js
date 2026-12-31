// Mothlight's flight, drawn as light: the valley at night going by, a lamp to land on for each light of the route, bats, moving
// air, rain and the moth. Everything that counts is drawn where the rules have it (mothlight-engine.js), `k` pixels to a unit. No React.
import { GROUND, batY, isMiddle, lightY } from "./mothlight-engine.js";
import { ENDLESS, NIGHTS, START } from "./mothlight-nights.js";
import { drawHome } from "./lamp-homes.js";
import { drawTree } from "./lamp-lane.js";
import { Light } from "./night-drive-light.js";
import { seeded } from "./pixel-buffer.js";

// The fixed light palette that the radio's pictures and the older penalties are drawn in. It never follows the system appearance.
const ARTWORK = { ink: "#12110f", soft: "#55514a", faint: "#8b857a", paper: "#f3efe4", surface: "#fbf8f0" };
export const readPalette = () => ({ ...ARTWORK });

const TALL = 97; // units from the top of the flight to the bottom of the ground
export const DAWN = 40; // how many lights an endless night takes to grow as light as it gets

/** A moth seen from above, both wings out, its feet at (x, y). `flap` is how wide its wings are, from 1 (open) to -1 (nearly shut), and `tilt` how far it leans the way it's going. */
export function drawMoth(p, x, y, u, { flap = 1, tilt = 0 } = {}) {
  const open = 0.66 + flap * 0.34, lift = (1 - open) * 1.6, [c, s] = [Math.cos(tilt), Math.sin(tilt)], at = ([a, b]) => { const up = b - 3; return [x + (a * c + up * s) * u, y - (3 + up * c - a * s) * u]; };
  const shape = (points, v) => p.shape(points.map(at), v), wing = (points, side, grow) => { const mx = 2.3, my = 3.2; return points.map(([a, b]) => [(mx + (a - mx) * grow) * open * side, my + (b - my) * grow + (a / 4.6) * lift]); };
  const fore = [[0.3, 3.7], [2.3, 5.5], [4.3, 6], [5, 5.2], [4.3, 3.5], [1.7, 2.7]], hind = [[0.3, 3], [2.4, 3.1], [3.7, 2.5], [3.4, 1], [2.2, 0.2], [0.8, 1.2]], edge = 1 + 1.15 / (2.2 * Math.max(1, u));
  for (const side of [-1, 1]) { shape(wing(hind, side, edge), 0.03); shape(wing(fore, side, edge), 0.03); }
  for (const side of [-1, 1]) { shape(wing(hind, side, 1), 0.7); shape(wing(fore, side, 1), side < 0 ? 0.98 : 0.9); if (u > 1.5) { const [ex, ey] = at(wing([[3.3, 4.7]], side, 1)[0]); p.disc(ex, ey, u * 0.42, 0.12); if (u > 2.6) p.disc(ex, ey, u * 0.16, 0.95); const [hx, hy] = at(wing([[2.4, 1.7]], side, 1)[0]); p.disc(hx, hy, u * 0.26, 0.3); } }
  shape([[-0.6, 4.3], [0.6, 4.3], [0.75, 2.8], [0.35, 0.6], [-0.35, 0.6], [-0.75, 2.8]], 0.16); if (u > 2) shape([[-0.25, 3.9], [0.35, 3.9], [0.3, 2.6], [-0.2, 2.6]], 0.5);
  for (const side of [-1, 1]) { p.line(...at([side * 0.3, 4.4]), ...at([side * 1.3, 6.3]), 0.9); if (u > 2.4) p.set(...at([side * 1.5, 6.4]), 0.9); }
}
function drawBat(p, x, y, u, up) {
  const f = up ? 1 : -0.7; for (const s of [-1, 1]) { const wing = [[0, 0.8], [2.2, 1 + 1.7 * f], [4.8, 0.3 + 2.2 * f], [4, -0.6 + 0.9 * f], [3, -0.2 + 0.5 * f], [2, -1 + 0.4 * f], [0, -1]]; p.shape(wing.map(([a, b]) => [x + a * 1.12 * s * u, y - b * 1.12 * u - 0.4]), 0.62); p.shape(wing.map(([a, b]) => [x + a * s * u, y - b * u]), 0.24); }
  p.disc(x, y, 1.25 * u, 0.02); for (const s of [-1, 1]) { p.shape([[x + s * 0.2 * u, y - u], [x + s * 1.1 * u, y - 2.3 * u], [x + s * 1.2 * u, y - 0.6 * u]], 0.02); p.rect(x + s * 0.55 * u - 0.5, y - 0.4 * u, Math.max(1, u * 0.3), Math.max(1, u * 0.3), 0.95); }
}

/** A lamp under a wide flat cap. The moth lands on the cap, and light comes up through the middle of it: as wide as a landing in the middle is. */
export function drawLamp(p, light, x, y, k, { state, ground, time = 0 }) {
  const R = Math.round, half = (light.w * k) / 2, left = R(x - half), wide = R(light.w * k), top = R(y), thick = Math.max(2, R(1.5 * k)), body = Math.min(light.w * 0.46, 9) * k, tall = 8.5 * k, next = state === "next", shine = { ahead: 0.34, next: 0.78, lit: 0.86, bright: 1 }[state];
  const flicker = 1 + Math.sin(time * 4 + light.x) * 0.025; p.glow(x, y + tall * 0.6, (state === "bright" ? 34 : next ? 28 : state === "lit" ? 22 : 13) * k, (state === "bright" ? 0.62 : next ? 0.5 : state === "lit" ? 0.36 : 0.16) * flicker, ground);
  let vent = 2.5; while (isMiddle(light, light.x + vent + 0.1)) vent += 0.1; vent *= k;
  if (next || state === "bright") for (let j = 1; j < 15 * k; j += 1) { const reach = vent * (1 + (j / (15 * k)) * 0.35), much = (next ? 0.34 : 0.46) * (1 - j / (15 * k)); for (let i = -Math.floor(reach); i <= reach; i += 1) p.add(R(x) + i, top - j, much); }
  if (light.sway) { for (const a of [left + 1, left + wide - 2]) p.rect(a, 0, 1, top, 0.36); }
  else { p.rect(x - 1.1 * k, y + thick + tall, 2.2 * k, ground - y - thick - tall + 1, 0.03); p.rect(x - 1.1 * k, y + thick + tall, 1, ground - y - thick - tall + 1, 0.34); p.rect(x - 2.4 * k, ground - 1.6 * k, 4.8 * k, 1.8 * k, 0.03); }
  p.rect(x - body / 2 - 1, top + thick, body + 2, tall + 1, 0.02); p.rect(x - body / 2, top + thick, body, tall, (a, b) => Math.min(0.999, shine * flicker * (1.12 - Math.hypot(a - x, (b - y - thick - tall * 0.5) * 0.7) / (body * 1.25)))); p.rect(R(x), top + thick, 1, tall, 0.2); p.rect(x - body * 0.64, y + thick + tall, body * 1.28, Math.max(2, 1.4 * k), 0.03); p.rect(x - body * 0.64, y + thick + tall, body * 1.28, 1, 0.5);
  p.rect(left - 1, top - 1, wide + 2, thick + 2, 0.02); p.rect(left, top, wide, thick, state === "ahead" ? 0.3 : 0.42); p.rect(left, top, wide, 1, state === "ahead" ? 0.56 : 0.78); p.rect(x - vent, top, vent * 2, thick, state === "ahead" ? 0.62 : 0.999);
  for (const a of [left, left + wide - 1]) p.rect(a, top, 1, thick + R(k), 0.4);
}

// What each night has along it: houses, how many trees, and what else there is.
const ALONG = {
  porch: { homes: 8, trees: 9 }, lane: { homes: 4, trees: 7, poles: true }, breeze: { homes: 2, trees: 4, grass: 2.6 }, bats: { homes: 1, trees: 26 },
  lanterns: { homes: 3, trees: 15, boughs: true }, storm: { homes: 3, trees: 14, clouds: true, grass: 1.7 }, [ENDLESS]: { homes: 5, trees: 12 },
};
const HOMES = ["cottages-1", "street-1", "hill-2", "cottages-2", "hill-1", "street-2", "cottages-3", "street-3"];

const PUFFS = [[0, 11], [13, 9], [-13, 8], [24, 7]]; // a cloud's heads: where, and how big

/** Lays a strip that repeats over the picture, `off` pixels along. Whatever is below 0 in it is clear. */
function over(p, strip, off, from) {
  const { width: w, height: h } = p, long = strip.width, start = ((Math.round(off) % long) + long) % long;
  for (let y = from; y < h; y += 1) { const row = y * w; for (let x = 0, a = start; x < w; x += 1) { const v = strip.level[y * long + a]; if (v >= 0) p.level[row + x] = v; a += 1; if (a === long) a = 0; } }
}

/** The flight `w` by `h`, as a moving picture of a run. `still` holds back the rain and everything that only drifts. */
export function createFlight({ w, h }, nightId) {
  const k = h / TALL > w / 104 ? w / 104 : h / TALL, view = w / k, lead = Math.min(46, view * 0.235), ground = Math.round(h - Math.min(h * 0.09, 14 * k)), yOf = (y) => ground - (GROUND - y) * k, number = NIGHTS.findIndex(({ id }) => id === nightId), about = ALONG[nightId], random = seeded(number * 13 + 41), p = new Light(w, h);
  const blank = (long) => { const strip = new Light(long, h); strip.level.fill(-1); return strip; }, wrapped = (strip, x, draw) => { for (const by of [0, -strip.width, strip.width]) draw(x + by); };
  const sky = new Light(w, h), storm = nightId === "storm"; sky.rect(0, 0, w, h, (_, y) => 0.055 + (y / ground) ** 2 * (storm ? 0.09 : 0.16));
  for (let i = 0; i < (storm ? 14 : Math.round((w * h) / 620)); i += 1) sky.set(random() * w, random() ** 1.3 * ground * 0.8, 0.3 + random() * 0.65);
  // The moon, a little fuller each night.
  const moon = { x: Math.round(w * 0.82), y: Math.round(Math.max(h * 0.15, 12)), r: Math.max(6, Math.min(17, h * 0.05)) }, full = number < 0 ? 1 : (number + 1) / NIGHTS.length; if (!storm) sky.glow(moon.x, moon.y, moon.r * 5, 0.1 + full * 0.16);
  for (let j = -moon.r; j <= moon.r; j += 1) for (let i = -moon.r; i <= moon.r; i += 1) if (i * i + j * j <= moon.r ** 2) { const edge = Math.sqrt(moon.r ** 2 - j * j) * (1 - full * 2), lit = i > edge; sky.set(moon.x + i, moon.y + j, lit ? (storm ? 0.42 : 0.9) - ((i * 3 + j * 5) % 11 === 0 ? 0.14 : 0) : 0.13); }
  const wave = (x, long, turns) => Math.sin((x / long) * Math.PI * 2 * turns), far = blank(Math.max(w, Math.round(150 * k))), near = blank(Math.max(Math.round(w * 1.6), Math.round(330 * k)));
  const farTop = (x) => ground - 21 * k - wave(x, far.width, 2) * 5 * k - wave(x + 40, far.width, 5) * 2 * k, nearTop = (x) => ground - 7 * k - wave(x, near.width, 3) * 2.6 * k - wave(x + 90, near.width, 7) * 1.1 * k;
  const beacon = { x: Math.round(far.width * 0.63) }; beacon.y = farTop(beacon.x) - 19 * k; for (let j = 0; j < 19 * k; j += 1) { const half = (j / (19 * k)) * 2.6 * k; for (const s of [-1, 1]) far.set(beacon.x + half * s, beacon.y + j, 0.05); if (j % Math.max(3, Math.round(2.6 * k)) === 0) far.rect(beacon.x - half, beacon.y + j, half * 2, 1, 0.05); }
  for (let x = 0; x < far.width; x += 1) { const y = Math.round(farTop(x)); far.rect(x, y, 1, h - y, 0.095); if (random() < 0.03) far.rect(x, y + 4 * k + random() * 8 * k, Math.max(1, k * 0.5), Math.max(1, k * 0.5), 0.5); }
  for (let i = 0; i < about.trees; i += 1) { const x = Math.round(((i + random() * 0.8) / about.trees) * near.width), tall = Math.round((11 + random() * 13) * k); wrapped(near, x, (a) => drawTree(near, a, Math.round(nearTop(x)) + 2, tall, 0.035)); }
  for (let i = 0; i < about.homes; i += 1) { const x = Math.round(((i + 0.3 + random() * 0.4) / about.homes) * near.width), id = HOMES[(i * 3 + number + 1) % HOMES.length]; const home = blank(Math.round(70 * k)); drawHome(home, id, Math.round(35 * k), Math.round(nearTop(x)) + 2, k * 0.44, { far: true, on: 1 + (i % 2) }); home.level.forEach((v, at) => { if (v >= 0) { const a = (((at % home.width) - Math.round(35 * k) + x) % near.width + near.width) % near.width; near.level[Math.floor(at / home.width) * near.width + a] = v * (v > 0.8 ? 0.62 : 0.5); } }); }
  if (about.poles) for (let i = 0, n = Math.round(near.width / (46 * k)), gap = near.width / n; i < n; i += 1) { const x = Math.round(i * gap), y = ground - 38 * k; near.rect(x, y, Math.max(1, k * 0.6), 34 * k, 0.03); near.rect(x - 3 * k, y + 2 * k, 6.6 * k, Math.max(1, k * 0.5), 0.03); for (let a = 0; a < gap; a += 1) near.set((x + a) % near.width, y + 2 * k + Math.sin((a / gap) * Math.PI) * 4 * k, 0.035); }
  for (let x = 0; x < near.width; x += 1) { const y = Math.round(nearTop(x)); near.rect(x, y, 1, h - y, 0.055); }
  const farFrom = Math.max(0, Math.floor(beacon.y) - 2), nearFrom = Math.max(0, near.level.findIndex((v) => v >= 0) / near.width | 0);
  const drops = Array.from({ length: Math.round((w * h) / 900) }, () => [random() * w, random() * h, 150 + random() * 90, 3 + Math.floor(random() * 4)]), dust = [];
  let turn = 0;

  return {
    k, lead,
    paint(target, run, still) {
      const time = run.time, idle = still ? 0 : time, x0 = run.x + run.slide - lead, cam = x0 * k, X = (x) => x * k - cam, seen = (x, reach) => x + reach > x0 && x - reach < x0 + view, { lights, breezes, bats, rain } = run.route;
      p.level.set(sky.level);
      if (run.night === ENDLESS && run.score) { const day = Math.min(1, run.score / DAWN); for (let y = 0; y < ground; y += 1) { const add = day * (0.08 + (y / ground) ** 2 * 0.4); for (let i = y * w; i < (y + 1) * w; i += 1) p.level[i] += add; } }
      if (about.clouds) for (let i = 0; i < 9; i += 1) { const cx = ((((i * 0.137 * w * 1.7 - cam * 0.06 - idle * 5) % (w * 1.5)) + w * 1.5) % (w * 1.5)) - w * 0.25, cy = h * (0.03 + ((i * 7) % 5) * 0.035); for (let a = -21 * k; a < 32 * k; a += 1) { let high = 0; for (const [at, r] of PUFFS) { const off = a / k - at; if (Math.abs(off) < r) high = Math.max(high, Math.sqrt(r * r - off * off)); } p.rect(cx + a, cy - high * k, 1, high * k + (1.6 + Math.sin(a / (3 * k) + i)) * k, (_, y) => 0.115 + (i % 3) * 0.02 + Math.max(0, cy - y) / k * 0.006); } }
      over(p, far, cam * 0.12, farFrom); if (still || Math.floor(time * 0.9) % 2) { const bx = (((beacon.x - Math.round(cam * 0.12)) % far.width) + far.width) % far.width; if (bx < w) p.disc(bx, beacon.y, Math.max(1, k * 0.4), 0.9); }
      over(p, near, cam * 0.42, nearFrom);
      // The ground, with grass that leans when there's wind about.
      p.rect(0, ground, w, h - ground, 0.03); const tall = (about.grass ?? 1) * 1.5 * k; for (let i = Math.floor(cam / 3); i < (cam + w) / 3 + 2; i += 1) { const n = (Math.imul(i, 2654435761) >>> 0) / 4294967296, high = tall * (0.4 + n), lean = Math.sin(idle * 1.6 + i * 0.21) * (about.grass ? high * 0.42 : high * 0.12); p.line(i * 3 - cam + n * 2, ground, i * 3 - cam + n * 2 + lean, ground - high, n > 0.7 ? 0.24 : 0.03); }
      p.rect(0, ground, w, 1, 0.16);
      for (const { x, w: across, push } of breezes) if (seen(x + across / 2, across)) air(X(x), across * k, push, idle);
      // The porch the moth sets out from: the wall of the house, its window, and the rail.
      if (seen(-20, 64)) { const top = yOf(START.y), wall = X(-9), left = X(START.x - START.w / 2), wide = START.w * k; p.rect(X(-90), 0, wall - X(-90), ground + 1, (a, b) => 0.13 + ((b - ground + 9000) % Math.max(4, Math.round(4 * k)) === 0 ? -0.07 : 0)); p.rect(wall - 1, 0, Math.max(2, 1.4 * k), ground + 1, 0.03); const [gx, gy, gw, gh] = [X(-28), yOf(44), 13 * k, 19 * k]; p.glow(X(-21), yOf(54), 30 * k, 0.2); p.rect(gx - k, gy - k, gw + 2 * k, gh + 2 * k, 0.03); p.rect(gx, gy, gw, gh, 0.9); p.rect(gx + gw / 2 - 1, gy, 2, gh, 0.1); p.rect(gx, gy + gh * 0.45, gw, 2, 0.1); for (let a = START.x - START.w / 2 + 1; a < START.x + START.w / 2; a += 4.1) p.rect(X(a), top + 2 * k, 1.5 * k, ground - top - 2 * k + 1, (b) => (b === Math.floor(X(a)) ? 0.4 : 0.22)); p.rect(left - 1, top - 1, wide + 2, 2.4 * k + 2, 0.02); p.rect(left, top, wide, 2.4 * k, 0.46); p.rect(left, top, wide, 1, 0.8); p.rect(left, ground - 3 * k, wide, 1.6 * k, 0.3); }
      lights.forEach((light, i) => { if (seen(light.x, light.w / 2 + 36)) drawLamp(p, light, X(light.x), yOf(lightY(light, time)), k, { state: i > run.score ? "ahead" : i === run.score ? "next" : run.bright.includes(i) ? "bright" : "lit", ground, time: idle }); });
      for (const bat of bats) if (seen(bat.x, 8)) drawBat(p, X(bat.x), yOf(batY(bat, time)), k, Math.floor(time * 7) % 2 === 0);
      // The moth, and the dust that comes off its wings.
      const mx = X(run.x + run.slide), my = yOf(run.y), flying = run.phase === "flying"; turn += flying ? (run.held ? 0.62 : 0.2) : 0.03; p.glow(mx, my - 2.4 * k, 8 * k, 0.16);
      if (flying && !still && run.held && Math.floor(turn * 3) % 2 === 0) dust.push([run.x - 2, run.y - 2, time]); while (dust.length && (time - dust[0][2] > 1.1 || dust.length > 60)) dust.shift(); for (const [a, b, when] of dust) { const old = time - when; if (old >= 0) p.rect(X(a) + Math.sin(old * 5 + a) * k * 0.5, yOf(b) + old * 7 * k, Math.max(1, k * 0.35), Math.max(1, k * 0.35), 0.7 - old * 0.5); }
      drawMoth(p, mx, my, k, { flap: flying ? (still ? (run.held ? 0.3 : 1) : run.held ? Math.sin(turn) : 0.7 + Math.sin(turn) * 0.3) : run.phase === "over" ? -0.8 : still ? 0.8 : 0.5 + Math.sin(turn) * 0.5, tilt: flying ? 0.5 - run.vy * 0.008 : run.phase === "over" ? 1.5 : 0 });
      if (about.boughs) for (let i = Math.floor(cam * 1.25 / (24 * k)) - 1; i < (cam * 1.25 + w) / (24 * k) + 1; i += 1) { const n = (Math.imul(i + 77, 2654435761) >>> 0) / 4294967296, bx = i * 24 * k - cam * 1.25, sway = Math.sin(idle * 0.7 + i) * k * 0.4; for (let j = 0; j < 5; j += 1) p.disc(bx + j * 5.4 * k + sway, (n * 2 + (j % 2) * 1.6 - 2) * k, (3.2 + ((j * 7 + i * 3) % 3)) * k * 0.8, 0.025); }
      if (rain) for (const [a, b, speed, long] of drops) { const fall = still ? b : (b + time * speed) % h, x = (((a - cam * 0.5 - fall * 0.2) % w) + w) % w; for (let j = 0; j < long; j += 1) p.set(x - j * 0.2, fall + j, 0.34); }
      p.onto(target);
    },
  };

  /** Moving air: streaks going the way it pushes, brightest at the front, with an arrowhead there. */
  function air(left, wide, push, time) {
    const down = push > 0 ? 1 : -1, gap = 7 * k, high = ground, long = 13 * k; p.rect(left, 0, wide, ground, (x, y) => p.level[y * w + x] + 0.05 * Math.min(1, (Math.min(x - left, left + wide - x) + 1) / (5 * k)));
    for (let i = 0; i * gap < wide - 2 * k; i += 1) for (let j = 0; j < 4; j += 1) { const head = ((((j * 25 + i * 11) * k + time * push * 2 * k) % high) + high) % high, x = left + i * gap + 2.6 * k; for (let a = 0; a < long; a += 1) { const y = head - a * down; if (y > 0 && y < ground) p.rect(x + Math.sin(y / (6 * k)) * k * 0.5, y, Math.max(1, Math.round(k * 0.4)), 1, 0.12 + 0.5 * (1 - a / long)); } for (let a = 0; a < 2 * k; a += 1) for (const s of [-1, 1]) { const y = head - a * down; if (y > 0 && y < ground) p.rect(x + Math.sin(y / (6 * k)) * k * 0.5 + a * s, y, Math.max(1, Math.round(k * 0.4)), 1, 0.62); } }
  }
}
