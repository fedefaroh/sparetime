// The lane at night: six houses of one place, the rest of the valley far off behind them, and the lamplighter who walks to whichever is pointed at. No React.
import { drawHome, drawLantern, homeOf } from "./lamp-homes.js";
import { Light } from "./night-drive-light.js";
import { seeded } from "./pixel-buffer.js";

/** Stars, a moon, and hills one behind another, up to `ground`. `lights` are the lit houses far away on them. */
export function drawNight(p, w, ground, { moon = [0.86, 0.2, 9], lights = [], seed = 5, from = 0 } = {}) {
  const tall = ground - from; p.rect(0, 0, w, ground, (_, y) => 0.05 + Math.max(0, (y - from) / tall) * 0.17);
  const [mx, my, r] = [w * moon[0], from + tall * moon[1], moon[2]]; p.glow(mx, my, r * 5, 0.12); p.disc(mx, my, r, 0.92);
  for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) if (Math.hypot(x, y) <= r + 0.2 && Math.hypot(x + r * 0.55, y + r * 0.2) < r) p.set(mx + x, my + y, 0.13);
  const ridge = (at, high, rough, gray, n) => { for (let x = 0; x < w; x += 1) { const y = Math.round(ground - tall * at - Math.sin(x / (74 * rough) + n) * high - Math.sin(x / (31 * rough) + n * 2.3) * high * 0.45); p.rect(x, y, 1, ground - y, gray); } };
  ridge(0.44, tall * 0.07, 1.4, 0.17, seed); ridge(0.27, tall * 0.05, 1, 0.12, seed + 2.4);
  const random = seeded(seed + 40); lights.forEach((lit) => { const x = Math.round(random() * w), y = Math.round(ground - tall * (0.14 + random() * 0.26)); p.rect(x - 1, y - 1, 4, 3, 0.05); if (lit) { p.set(x, y, 0.99); p.set(x + 1, y, 0.99); p.glow(x, y, 7, 0.16); } });
}
export const starsOf = (w, tall, seed) => { const random = seeded(seed); return Array.from({ length: Math.round((w * tall) / 520) }, () => ({ x: Math.floor(random() * w), y: Math.floor(random() ** 1.4 * tall), v: 0.4 + random() * 0.59, turn: random() * 7 })); };
export function twinkle(p, stars, time) { for (const { x, y, v, turn } of stars) if (p.level[y * p.width + x] < 0.2) p.set(x, y, v * (Math.sin(time * 1.1 + turn * 5) > -0.75 ? 1 : 0.4)); }
export function drawTree(p, x, foot, tall, v = 0.05) { for (let i = 0; i < tall; i += 1) { const out = Math.round(((i % Math.max(4, Math.round(tall / 4))) / tall + (i / tall) * 0.75) * tall * 0.3); p.rect(x - out, foot - tall + i, out * 2 + 1, 1, v); } p.rect(x - 1, foot, 2, 2, v); }

/** Somebody in a long coat and a cap with a lantern held out, `s` high. `step` goes round as they walk. */
export function drawLighter(p, x, foot, s, left, step, moving) {
  const side = left ? -1 : 1, u = s / 16, box = (a, b, w, h, v = 0.02) => p.rect(Math.round(side > 0 ? x + a * u : x - (a + w) * u), Math.round(foot - (b + h) * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(h * u)), v), swing = moving ? Math.sin(step) * 1.5 : 0;
  box(-1.8 + swing, 0, 1.5, 4); box(0.4 - swing, 0, 1.5, 4); box(-2.4, 3, 4.8, 7.6); box(-2, 10, 4, 1.2); box(-1.6, 11, 3.4, 3); box(-2.2, 13.4, 4.2, 1.6); box(1.6, 13.2, 1.6, 0.8); box(-2.4, 9.6, 4.2, 1, 0.5); box(1.4, 8.6, 5, 1.3);
  const [lx, ly] = [x + side * 6.4 * u, foot - 3.4 * u + (moving ? Math.sin(step * 2) * 0.5 : 0)]; drawLantern(p, lx, ly, Math.max(7, Math.round(6.6 * u)), 1); return { x: lx, y: ly - 3 * u };
}
/** Light from a lantern, on whatever's there. */
export function lanternLight(p, x, y, radius, much = 1.5) {
  for (let b = Math.max(0, Math.floor(y - radius)); b < Math.min(p.height, y + radius); b += 1) for (let a = Math.max(0, Math.floor(x - radius)); a < Math.min(p.width, x + radius); a += 1) { const d = Math.hypot(a - x, b - y) / radius; if (d < 1) { const f = (1 - d) ** 2, at = b * p.width + a; if (p.level[at] < 0.7) p.level[at] = Math.min(0.8, p.level[at] * (1 + f * much) + f * 0.12); } }
}

/** The lane as a moving picture. `state(id)` is "lit", "begun" or nothing, `lights` the houses elsewhere, `at` who the lamplighter starts by. */
export function createLane(plan, { state, lights, at }) {
  const { scene, homes, k, hotel, tiles, band, way, row, block, shape } = plan, { w, h } = scene, ground = new Light(w, h), p = new Light(w, h), wide = shape === "wide", s = hotel ? Math.min(row - 4, 17 * Math.max(1, k * 0.8)) : Math.min(row - band - 4, 15 * k);
  const first = homes[0], skyTall = hotel ? h : Math.min(h, Math.max(40, homes[0].foot + 4)), stars = starsOf(w, hotel ? homes[0].foot - row : skyTall, 71).filter(({ x }) => !block || x < block.x - 1 || x > block.x + block.w + 1), random = seeded(17);
  drawNight(ground, w, skyTall, { lights, moon: hotel ? [wide ? 0.9 : 0.92, wide ? 0.16 : 0.05, wide ? 11 : 6] : [wide ? 0.655 : 0.5, wide ? 0.17 : 0.13, wide ? 9 : 5], seed: homes[0].id.length + homes[0].id.charCodeAt(1) });
  if (!hotel) {
    for (let line = 0; line < plan.rows; line += 1) {
      const foot = homes[line * plan.cols].foot, to = Math.min(h, foot + row), wallTall = band;
      if (line) ground.rect(0, foot - row + band, w, row - band, (x, y) => 0.115 + ((x * 7 + y * 13 + ((x * y) % 13)) % 23 === 0 ? 0.09 : 0) - ((y - foot + row) / row) * 0.03);
      // The terrace: turf on top, then the wall the name plates are screwed to.
      ground.rect(0, foot, w, to - foot, 0.115); for (let x = 0; x < w; x += 1) { ground.set(x, foot, 0.26); if ((x * 7 + line * 3) % 5 < 2) ground.set(x, foot - 1, 0.2); if ((x * 11 + line) % 13 === 0) ground.set(x, foot - 2, 0.18); }
      ground.rect(0, foot + 1, w, wallTall - 1, (x, y) => { const j = Math.floor((y - foot) / 5), long = 13 + ((j * 5) % 4), i = Math.floor((x + j * 6) / long); return (y - foot) % 5 === 0 || (x + j * 6) % long === 0 ? 0.05 : 0.15 + ((i * 7 + j * 3) % 5) * 0.012; });
    }
    for (let line = 1; line < plan.rows; line += 1) { const y0 = homes[(line - 1) * plan.cols].foot, y1 = homes[line * plan.cols].foot, half = Math.max(5, Math.round(k * 3.4)); for (let y = y0; y < y1; y += 1) { const stair = (y - y0) % Math.max(3, Math.round(k * 1.6)); ground.rect(way - half, y, half * 2, 1, stair === 0 ? 0.34 : 0.2); ground.set(way - half - 1, y, 0.04); ground.set(way + half, y, 0.04); } }
    for (const { x, w: across, foot, line } of homes) for (const a of [x + 6 * k, x + across - 5 * k]) if (random() > 0.45 && (Math.abs(a - way) > 10 * k || !line)) drawTree(ground, Math.round(a), foot - 2, Math.round((13 + random() * 9) * k), 0.06);
  } else {
    // One tall hotel. Its cellar is in the ground, and an iron stair goes up the side.
    const top = Math.min(...homes.map(({ y }) => y - scene.y)), turf = first.foot - (row - band) + Math.round(k * 6); ground.rect(0, turf, w, h - turf, (x, y) => (y === turf ? 0.28 : 0.09 + ((x * 7 + y * 13 + ((x * y) % 11)) % 31 === 0 ? 0.1 : 0)));
    for (let x = 4; x < w; x += 13 + ((x * 7) % 9)) if (x < block.x - 9 || x > way + 14) drawTree(ground, x, turf - 1, Math.round((wide ? 26 : 13) * (0.7 + random() * 0.7)), 0.05);
    ground.rect(block.x - 2, top + row - band, block.w + 4, h - top - row + band, 0.05);
    for (const a of [way - 5, way + 7]) ground.rect(a, top + (row - band), 1, h - top - row, 0.36); for (const { foot } of homes) { ground.rect(way - 6, foot, 15, 1, 0.5); for (let i = 0; i < row; i += 3) ground.set(way - 5 + Math.round((i / row) * 12), foot + i, 0.36); }
  }
  for (const { id, plate: { x, y, w: a, h: b } } of homes) { const lit = state(id) === "lit"; ground.rect(x - 1, y - 1, a + 2, b + 2, 0.02); ground.rect(x, y, a, b, lit ? 0.93 : 0.1); if (!hotel) { ground.rect(x, y, a, 1, lit ? 0.99 : 0.4); ground.rect(x, y + b - 1, a, 1, lit ? 0.6 : 0.24); for (const c of [x + 2, x + a - 3]) ground.set(c, y + (b >> 1), lit ? 0.1 : 0.6); } }
  const paintHomes = (into, time) => { for (const { id, x, cx, foot, w: across } of homes) { const on = state(id) === "lit" ? true : state(id) === "begun" ? 1 : 0; if (!hotel) drawHome(into, id, cx - (homeOf(id).about === "gate" ? 6 * k : 0), foot, k, { on, time, far: k < 0.8 }); else { const n = tiles; for (let i = 0; i < n; i += 1) drawHome(into, id, x + ((i + 0.5) * across) / n, foot, k, { on: on === 1 ? (i ? 0 : 1) : on, time, far: k < 0.8, plain: i !== n >> 1 }); } } };
  const spot = (id) => homes.find((one) => one.id === id) ?? first, start = spot(at), standOf = (home) => (hotel ? way + 1 : home.cx + ((homeOf(home.id).door ?? 20) - homeOf(home.id).wide / 2 - 8) * k - (homeOf(home.id).about === "gate" ? 6 * k : 0));
  const who = { x: standOf(start), line: start.line, y: start.foot, left: false, step: 0, moving: false }, aim = { home: start }; let last = 0, homesAt = -1;
  const still = new Light(w, h);
  return {
    who,
    go(id) { aim.home = spot(id); },
    /** Draws it at `time`, in seconds. Returns whether the lamplighter is on the way somewhere. */
    paint(target, time, quiet) {
      const pass = Math.min(0.1, Math.max(0, time - last)); last = time;
      if (homesAt < 0 || (!quiet && time - homesAt > 0.12)) { homesAt = time; still.level.set(ground.level); twinkle(still, stars, quiet ? 1 : time); paintHomes(still, quiet ? 1 : time); }
      const goal = { x: standOf(aim.home), y: aim.home.foot };
      if (quiet) Object.assign(who, goal, { moving: false });
      else {
        let left = pass * (wide ? 560 : 320); who.moving = false;
        while (left > 0.01) {
          const to = who.y !== goal.y ? (Math.abs(who.x - (way + (hotel ? 1 : 0))) > 0.5 ? { x: way + (hotel ? 1 : 0), y: who.y } : { x: who.x, y: goal.y }) : goal, away = Math.hypot(to.x - who.x, to.y - who.y); if (away < 0.5) { Object.assign(who, to); if (who.x === goal.x && who.y === goal.y) break; continue; }
          const go = Math.min(left, away); if (Math.abs(to.x - who.x) > 0.5) who.left = to.x < who.x; who.x += ((to.x - who.x) / away) * go; who.y += ((to.y - who.y) / away) * go; left -= go; who.step += go / (s * 0.16); who.moving = true;
        }
        if (!who.moving) who.left = false;
      }
      p.level.set(still.level);
      if (hotel) for (const home of homes) { const near = 1 - Math.abs(who.y - home.foot) / row; if (near <= 0 || (plan.cols > 1 && home !== aim.home)) continue; for (let b = home.foot - (row - band); b < home.foot; b += 1) for (let a = home.x; a < home.x + home.w; a += 1) { const i = b * w + a; if (b >= 0 && p.level[i] < 0.7) p.level[i] = Math.min(0.75, p.level[i] * (1 + near * 0.95) + near * 0.03); } }
      const side = who.left ? -1 : 1; lanternLight(p, who.x + side * s * 0.4, who.y - s * 0.4, s * (hotel ? 2.2 : 3), 1.5);
      drawLighter(p, who.x, who.y, s, who.left, who.step, who.moving); p.onto(target); return who.moving;
    },
  };
}
