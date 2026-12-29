// The Garage: a brick workshop with its door open on the night, and your car in the middle of it. Every wall, shelf and
// tool has a place in metres, so it can be looked at from anywhere. No React.
import { drawBody } from "./night-drive-body.js";
import { toneLevel } from "./night-drive-light.js";
import { airOf } from "./night-drive-sky.js";

const speck = (n) => {
  const h = Math.imul((n | 0) ^ ((n | 0) >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const two = (a, b) => speck(a * 7919 + b * 104729 + 17);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const Z = 7.4; // the car, metres from the usual camera
const [W, B, H] = [4.7, 11.6, 3.75]; // half its width, its back wall, its ceiling
const DOOR = [-1.75, 1.55, 2.55]; // left, right, height
const WINDOW = [8.3, 10.7, 1.35, 2.75]; // on the left wall: from, to, low, high
/** The lamps, and how much each gives, for the three ways of lighting it. */
const LIGHTS = {
  soft: { fill: 0.2, lamps: [[-2.05, 2.95, 8.5, 6.6], [2.05, 2.95, 8.5, 6.6]], bench: 1 },
  one: { fill: 0.045, lamps: [[-1.5, 2.95, 7.4, 7.5]], bench: 0 },
  own: { fill: 0.085, lamps: [], bench: 0.55 },
};
/** Where the camera is: `up` metres high, `near` times as close as usual, the car standing `aside` of the middle and `low` down the picture. */
export const eyeOf = (width, height, { up = 1.55, near = 1, aside = 0, low = 0.82 } = {}) => {
  const reach = 262 * Math.min(width / 246, height / 150) * near;
  return { middle: width * (0.5 + aside), horizon: height * low - (up * reach) / Z, reach, up };
};

/** The room with nothing in the middle. `light` is which lamps are on: "soft", "one" or "own" (the car's, which stands turned `turn`).
 * `paper` hangs a roll of it behind the car, "light" or "dark". `prints` are photographs for the wall, { width, height, tones }. */
function drawRoom(p, eye, { air, light = "soft", paper = null, turn = 0, prints = [] } = {}) {
  const { width, height, level } = p;
  const { middle, horizon, reach, up } = eye;
  const set = LIGHTS[light];
  const at = (x, y, z) => [middle + (x * reach) / z, horizon - ((y - up) * reach) / z];
  const lampAt = (x, y, z, nx, ny, nz) => {
    let sum = set.fill + air.dark * 0.12;
    for (const [lx, ly, lz, much] of set.lamps) {
      const [dx, dy, dz] = [lx - x, ly - y, lz - z];
      if (dy < 0.05) { sum += 0.012; continue; }
      const far = dx * dx + dy * dy + dz * dz;
      const d = Math.sqrt(far);
      sum += (much * Math.max(0, (dx * nx + dy * ny + dz * nz) / d) * Math.min(1, (dy / d) * 1.5)) / (far + 0.9);
    }
    if (set.bench) {
      const [dx, dy, dz] = [3.55 - x, 1.42 - y, 11.15 - z];
      const far = dx * dx + dy * dy + dz * dz;
      sum += (set.bench * 0.3 * Math.max(0.15, (dx * nx + dy * ny + dz * nz) / Math.sqrt(far))) / (far * 1.6 + 0.16);
    }
    if (light === "own") {
      // Only the car's own lamps, out along the way it points.
      const [ox, oz] = [x, z - Z];
      const [ahead, side] = [ox * Math.sin(turn) + oz * Math.cos(turn), ox * Math.cos(turn) - oz * Math.sin(turn)];
      if (ahead > 1.6) for (const s of [-0.6, 0.6]) sum += 1.5 * Math.exp(-(((side - s) / (0.5 + ahead * 0.3)) ** 2) - ((y - 0.55) / (0.5 + ahead * 0.24)) ** 2) * Math.exp(-ahead / 5) * (ny ? 0.55 : 1);
    }
    return sum;
  };
  const block = (row, u, wide, tall) => [Math.floor(row / tall), Math.floor(u / wide + (Math.floor(row / tall) % 2) * 0.5)];
  // Painted brick: darker up to the rail, and rubbed where people pass.
  const brick = (u, y, px) => {
    const [r, c] = block(y, u, 0.46, 0.2);
    const fy = y / 0.2 - r;
    const fu = u / 0.46 + (r % 2) * 0.5 - c;
    const joint = fy * 0.2 * px < 1 || fu * 0.46 * px < 1;
    const edge = !joint && (1 - fy) * 0.2 * px < 1.2;
    const dado = y < 1.12;
    if (Math.abs(y - 1.14) * px < 1.2) return 0.3;
    return (dado ? 0.36 : 0.62) * (joint ? 0.62 : edge ? 1.12 : 1) + (two(r, c) - 0.5) * 0.1 + (two(Math.floor(u * 14), Math.floor(y * 18)) - 0.5) * 0.04 - (speck(c * 31 + r * 7) > 0.94 ? 0.09 : 0);
  };
  const night = (x, y, col, row) => {
    const sky = air.top + (air.low - air.top) * clamp(1 - (row - horizon + 90) / -90, 0, 1) * 0.8;
    const hill = 0.42 + Math.sin(x * 1.1 + 2) * 0.16 + Math.sin(x * 3.1) * 0.05;
    return y < up + hill ? air.dark * 0.5 + 0.02 + (speck(Math.floor(x * 22) * 13 + Math.floor(y * 22) * 71) > 0.997 ? 0.6 : 0) : sky + (air.stars > 0.1 && two(col, row) > 0.996 ? air.stars * 0.7 : 0);
  };
  if (paper) {
    // A roll of paper hung from the beam and run out under the car, so there's no corner anywhere.
    const tone = paper === "light" ? 0.74 : 0.17;
    const turnUp = Z + 2.4;
    for (let row = 0, i = 0; row < height; row += 1) for (let col = 0; col < width; col += 1, i += 1) {
      const dy = (horizon - row) / reach;
      const z = dy < 0 ? Math.min(turnUp, up / -dy) : turnUp;
      const [x, y] = [((col - middle) / reach) * z, up + dy * z];
      const lift = clamp(y / 1.4);
      const lit = light === "own" ? lampAt(x, Math.max(0, y), z, 0, 1 - lift, -lift) * 0.8 : light === "one" ? 0.06 + 1.05 * Math.exp(-(((x + 1.3) / 2.5) ** 2) - ((y - 0.8) / 1.7) ** 2 - ((z - Z) / 4) ** 2) : 0.36 + 0.68 * Math.exp(-((x / 4.2) ** 2) - ((y - 0.9) / 2.5) ** 2);
      level[i] = tone * lit + (two(col >> 1, row) - 0.5) * 0.012;
    }
    return null;
  }
  const [dl, dr] = [at(DOOR[0], 0, B)[0], at(DOOR[1], 0, B)[0]];
  for (let row = 0, i = 0; row < height; row += 1) {
    const dy = (horizon - row) / reach;
    for (let col = 0; col < width; col += 1, i += 1) {
      const dx = (col - middle) / reach;
      const side = Math.abs(dx) > 1e-6 ? W / Math.abs(dx) : 1e9;
      const flat = dy < 0 ? up / -dy : dy > 0 ? (H - up) / dy : 1e9;
      const z = Math.min(side, flat, B);
      const px = reach / z;
      let tone;
      if (z === B) {
        const [x, y] = [dx * B, up + dy * B];
        if (x > DOOR[0] && x < DOOR[1] && y < DOOR[2]) {
          // Out of the door: the yard, the hill, and whatever the night is doing.
          tone = dy < 0 ? (air.dark * 0.6 + air.snow * 0.35 + 0.24 * Math.exp(-(up / -dy - B) / 2.2)) * (0.8 + two(col >> 1, row) * 0.4) : night(x, y, col, row);
          if (air.clear < 90) tone = mix(tone, air.haze, 0.6);
          if (y > DOOR[2] - 0.34) tone = 0.2 - (((y * 14) % 1) > 0.55 ? 0.1 : 0) + lampAt(x, y, B, 0, 0, -1) * 0.2; // the shutter, rolled up
        } else tone = brick(x + 40, y, px) * lampAt(x, y, B, 0, 0, -1);
        if (dy > 0 && H - y < 0.3) tone *= 0.72;
      } else if (z === side) {
        const y = up + dy * z;
        const s = Math.sign(dx);
        if (s < 0 && z > WINDOW[0] && z < WINDOW[1] && y > WINDOW[2] && y < WINDOW[3]) {
          const [a, b] = [((z - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * 4, ((y - WINDOW[2]) / (WINDOW[3] - WINDOW[2])) * 3];
          const bar = Math.min(a % 1, 1 - (a % 1)) < 0.055 || Math.min(b % 1, 1 - (b % 1)) < 0.05;
          tone = bar ? 0.07 : air.top * 0.9 + (air.low - air.top) * 0.5 * (1 - b / 3) + (b < 0.9 + Math.sin(a * 2) * 0.2 ? -0.04 : 0) + ((Math.floor(a * 5 + b * 4) % 9) === 0 ? 0.07 : 0);
        } else {
          tone = brick(z + 20, y, px) * lampAt(s * W, y, z, -s, 0, 0);
          if (s < 0 && z > WINDOW[0] - 0.1 && z < WINDOW[1] + 0.1 && y > WINDOW[2] - 0.12 && y < WINDOW[3] + 0.1) tone = y < WINDOW[2] ? 0.62 * lampAt(-W, y, z, 0.5, 0.8, 0) : 0.12;
        }
      } else if (dy < 0) {
        const x = dx * z;
        // Concrete, poured in squares, worn pale down the middle and stained where cars have stood.
        const [gx, gz] = [Math.floor((x + 40) / 1.55), Math.floor((z + 0.3) / 1.55)];
        const [fx, fz] = [((x + 40) / 1.55) - gx, (z + 0.3) / 1.55 - gz];
        const joint = fx * 1.55 * px < 1.3 || fz * 1.55 * ((px * up) / z) < 1.1;
        const stain = Math.exp(-(((x - 0.7) / 0.5) ** 2) - ((z - 8.4) / 0.35) ** 2) * 0.12 + Math.exp(-(((x + 1.9) / 0.35) ** 2) - ((z - 6.3) / 0.2) ** 2) * 0.12;
        tone = (0.56 + (two(gx, gz) - 0.5) * 0.09 + (two(Math.floor(x * 26), Math.floor(z * 14)) - 0.5) * 0.09 + (two(Math.floor(x * 5), Math.floor(z * 4)) - 0.5) * 0.05 - stain) * (joint ? 0.5 : 1) * lampAt(x, 0, z, 0, 1, 0);
        // The night lies in at the door.
        if (z > 9.6 && x > DOOR[0] && x < DOOR[1]) tone += air.low * 0.1 * (z - 9.6);
      } else {
        const [x, zz] = [dx * z, z];
        const plank = ((zz * 2.6) % 1) < 0.05;
        tone = (0.17 - (plank ? 0.08 : 0) + (speck(Math.floor(zz * 2.6) * 5) - 0.5) * 0.05) * (0.7 + Math.min(1, lampAt(x, 2.6, z, 0, 0.3, 0)) * 0.7);
      }
      level[i] = tone;
    }
  }
  const face = (points, value) => p.shape(points.map(([x, y, z]) => at(x, y, z)), value);
  /** A box with the light falling on it. */
  const box = (x0, x1, y0, y1, z0, z1, tone, edge = true) => {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, mz = (z0 + z1) / 2;
    if (x0 > 0) face([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], tone * 0.9 * lampAt(x0, my, mz, -1, 0, 0) + 0.01);
    if (x1 < 0) face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], tone * 0.9 * lampAt(x1, my, mz, 1, 0, 0) + 0.01);
    if (y1 < up) face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], tone * 1.15 * lampAt(mx, y1, mz, 0, 1, 0) + 0.02);
    if (y0 > up) face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], tone * 0.12);
    const front = tone * lampAt(mx, my, z0, 0, 0.25, -0.97) + 0.012;
    face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], front);
    if (edge) p.line(...at(x0, y1, z0), ...at(x1, y1, z0), front * 1.35 + 0.05);
    return front;
  };
  const shade = (x0, x1, z0, z1, much = 0.5) => { // where something stands on the floor
    const [[ax, ay], [bx], [, cy]] = [at(x0, 0, z0), at(x1, 0, z0), at(x0, 0, z1)];
    p.rect(ax - 3, cy, bx - ax + 6, ay - cy + 3, (c, r) => level[r * width + c] * (1 - much));
  };
  const m = reach / B;
  const thick = Math.max(1, Math.round(m * 0.022));

  // The rail the shutter runs in, and the lintel.
  for (const x of [DOOR[0] - 0.12, DOOR[1]]) box(x, x + 0.12, 0, DOOR[2] + 0.05, B - 0.08, B, 0.32, false);
  box(DOOR[0] - 0.2, DOOR[1] + 0.2, DOOR[2], DOOR[2] + 0.26, B - 0.16, B, 0.42);
  if (set.lamps.length) p.glow((dl + dr) / 2 - (dr - dl) * 0.2, horizon - m * 0.36, m * 0.5, 0.35);
  p.rect((dl + dr) / 2 - (dr - dl) * 0.2 - thick / 2, horizon - m * 0.38, thick * 1.5, thick * 1.5, 1); // the lamp at the end of the lane

  // Shelves of boxes and tins, left of the door.
  const shelf = (left, right, heights, seed) => {
    shade(left, right, B - 0.6, B, 0.45);
    p.shape([at(left, 0, B - 0.05), at(right, 0, B - 0.05), at(right, heights.at(-1), B - 0.05), at(left, heights.at(-1), B - 0.05)], (c, r) => level[r * width + c] * 0.42);
    heights.forEach((y, n) => {
      let x = left + 0.08;
      for (let k = 0; x < right - 0.2; k += 1) {
        const r = speck(seed + n * 41 + k * 7);
        const long = 0.16 + r * 0.38;
        const tall = 0.14 + speck(seed + n * 13 + k * 29) * 0.22;
        if (x + long > right - 0.05) break;
        if (speck(seed + k * 3 + n * 77) > 0.14) {
          const tone = 0.35 + speck(seed + k * 17 + n * 5) * 0.4;
          const lit = box(x, x + long, y, y + tall, B - 0.42, B - 0.08, tone);
          const [[ax, ay], [bx, by]] = [at(x, y + tall, B - 0.42), at(x + long, y, B - 0.42)];
          if (bx - ax > 7 && r > 0.45) p.rect(ax + (bx - ax) * 0.3, ay + (by - ay) * 0.4, (bx - ax) * 0.4, Math.max(1, (by - ay) * 0.28), lit * 1.6 + 0.05); // its label
          else if (bx - ax > 5 && r < 0.2) p.rect((ax + bx) / 2, ay, 1, by - ay, lit * 0.5);
        }
        x += long + 0.03 + r * 0.05;
      }
      box(left, right, y - 0.045, y, B - 0.48, B - 0.02, 0.62);
    });
    for (const x of [left, right - 0.06]) box(x, x + 0.06, 0, heights.at(-1) + 0.32, B - 0.5, B - 0.44, 0.5, false);
  };
  shelf(-4.1, -2.12, [0.35, 0.95, 1.55, 2.15], 11);

  // The tool board, with an outline painted round every tool so it goes back in the same place.
  const [bl, br, bb, bt] = [1.95, 4.35, 1.36, 2.42];
  box(bl, br, bb, bt, B - 0.05, B, 0.48);
  const boardLight = (x, y) => lampAt(x, y, B, 0, 0, -1);
  if (m > 26) for (let x = bl + 0.08; x < br; x += 0.13) for (let y = bb + 0.08; y < bt - 0.02; y += 0.13) { const [a, b] = at(x, y, B - 0.05); p.set(a, b, 0.48 * boardLight(x, y) * 0.55); }
  const tool = (kind, x, y, s) => {
    const lit = 0.95 * boardLight(x, y) + 0.1;
    const bar = (x0, x1, y0, y1, t = lit) => { const [a, b] = at(x + x0 * s, y + y1 * s, B - 0.06); const [c, d] = at(x + x1 * s, y + y0 * s, B - 0.06); p.rect(a, b, Math.max(1, c - a), Math.max(1, d - b), t); };
    const ring = (dx, dy, r, hole) => { const [a, b] = at(x + dx * s, y + dy * s, B - 0.06); p.disc(a, b, r * s * m, lit); if (hole) p.disc(a, b, hole * s * m, 0.06); };
    if (kind === "spanner") { bar(-0.02, 0.02, -0.34, 0); ring(0, 0.02, 0.055, 0.025); ring(0, -0.36, 0.055, 0); bar(-0.018, 0.018, -0.44, -0.37, 0.08); }
    if (kind === "hammer") { bar(-0.018, 0.018, -0.4, 0.02, lit * 0.62); bar(-0.1, 0.1, 0, 0.075); }
    if (kind === "driver") { bar(-0.035, 0.035, -0.14, 0.04, lit * 0.45); bar(-0.01, 0.01, -0.36, -0.14); }
    if (kind === "saw") { bar(-0.2, 0.2, 0.0, 0.03); bar(-0.2, 0.2, -0.13, -0.11, lit * 0.7); bar(-0.2, -0.17, -0.12, 0.02); bar(0.17, 0.25, -0.15, 0.04, lit * 0.5); }
    if (kind === "pliers") { bar(-0.045, -0.02, -0.26, -0.06, lit * 0.5); bar(0.02, 0.045, -0.26, -0.06, lit * 0.5); bar(-0.03, 0.03, -0.07, 0.03); }
    if (kind === "hoop") ring(0, -0.1, 0.12, 0.085);
  };
  ["spanner", "spanner", "spanner", "spanner", "hammer", "hammer", "driver", "driver", "driver"].forEach((kind, i) => tool(kind, bl + 0.18 + i * 0.255, 2.26, 1.05 - (i < 4 ? i * 0.13 : 0)));
  [["pliers", 0.2], ["pliers", 0.42], ["saw", 0.86], ["hoop", 1.36], ["hoop", 1.66], ["pliers", 2.0], ["pliers", 2.2]].forEach(([kind, x]) => tool(kind, bl + x, 1.74, 0.95));

  // The bench under it: drawers, a vice, a wireless, and the lamp that's always left on.
  shade(1.95, 4.4, B - 0.75, B, 0.6);
  p.shape([at(2.0, 0, B - 0.6), at(4.4, 0, B - 0.6), at(4.4, 0.85, B - 0.6), at(2.0, 0.85, B - 0.6)], 0.03);
  box(2.0, 2.72, 0.06, 0.86, B - 0.72, B - 0.1, 0.5);
  for (let k = 0; k < 4; k += 1) { const [a, b] = at(2.05, 0.8 - k * 0.19, B - 0.72); const [c] = at(2.67, 0, B - 0.72); const lit = 0.5 * lampAt(2.4, 0.7 - k * 0.19, B - 0.72, 0, 0.2, -1); p.rect(a, b, c - a, Math.max(1, thick * 0.7), lit * 0.35); p.rect((a + c) / 2 - m * 0.06, b + m * 0.07, m * 0.12, Math.max(1, thick), lit * 2 + 0.06); }
  box(4.28, 4.4, 0, 0.86, B - 0.72, B - 0.1, 0.42);
  box(1.92, 4.46, 0.86, 0.94, B - 0.78, B - 0.02, 0.74);
  box(2.1, 2.24, 0.94, 1.08, B - 0.66, B - 0.5, 0.4); box(2.03, 2.32, 1.08, 1.16, B - 0.66, B - 0.54, 0.55); // the vice
  box(2.62, 3.06, 0.94, 1.2, B - 0.5, B - 0.3, 0.55); // the wireless
  { const [a, b] = at(2.66, 1.17, B - 0.5); for (let k = 0; k < 4; k += 1) p.rect(a + (k * m) * 0.05, b, Math.max(1, m * 0.025), m * 0.17, 0.05); p.rect(a + m * 0.23, b + m * 0.02, m * 0.12, Math.max(1, m * 0.05), set.bench ? 0.9 : 0.3); }
  for (const [x, t] of [[3.78, 0.12], [3.92, 0.17], [4.06, 0.1]]) box(x, x + 0.1, 0.94, 0.94 + t, B - 0.4, B - 0.3, 0.6);
  { // the bench lamp
    const [a, b] = at(3.3, 0.95, B - 0.4), [c, d] = at(3.2, 1.3, B - 0.4), [e, f] = at(3.48, 1.46, B - 0.4);
    p.rect(a - m * 0.07, b - thick, m * 0.14, thick + 1, 0.3);
    for (let k = 0; k < thick; k += 1) { p.line(a + k, b, c + k, d, 0.34); p.line(c + k, d, e + k, f, 0.34); }
    p.shape([[e - m * 0.03, f - m * 0.05], [e + m * 0.07, f - m * 0.03], [e + m * 0.13, f + m * 0.1], [e - m * 0.09, f + m * 0.06]], 0.3);
    if (set.bench) { p.shape([[e - m * 0.09, f + m * 0.06], [e + m * 0.13, f + m * 0.1], [e + m * 0.12, f + m * 0.14], [e - m * 0.08, f + m * 0.1]], 1.2); p.glow(e, f + m * 0.16, m * 0.75, 0.34); }
  }
  // Prints, pinned up beside the board.
  prints.slice(0, 3).forEach((print, k) => {
    const z = 8.2 + k * 0.95;
    const lit = lampAt(W, 1.9, z, -1, 0, 0);
    face([[W - 0.01, 1.62, z], [W - 0.01, 1.62, z + 0.72], [W - 0.01, 2.1, z + 0.72], [W - 0.01, 2.1, z]], 0.85 * lit + 0.12);
    face([[W - 0.02, 1.66, z + 0.04], [W - 0.02, 1.66, z + 0.68], [W - 0.02, 2.06, z + 0.68], [W - 0.02, 2.06, z + 0.04]], (col, row) => {
      const deep = (W * reach) / Math.max(1, col - middle);
      const [along, down] = [clamp((deep - z - 0.04) / 0.64, 0, 0.999), clamp((2.06 - up - ((horizon - row) * deep) / reach) / 0.4, 0, 0.999)];
      return toneLevel(print.tones[Math.floor(down * print.height) * print.width + Math.floor(along * print.width)]) * (0.45 + lit * 0.5);
    });
  });
  // A stool, half under the bench.
  shade(3.05, 3.45, B - 1.05, B - 0.7, 0.4);
  for (const [x, z] of [[3.08, B - 1.05], [3.4, B - 1.05], [3.14, B - 0.8], [3.36, B - 0.8]]) box(x, x + 0.045, 0, 0.6, z, z + 0.04, 0.5, false);
  box(3.03, 3.47, 0.6, 0.67, B - 1.08, B - 0.74, 0.7);

  // The locker against the right wall.
  shade(4.05, W, 9.7, 10.5, 0.4);
  face([[4.05, 0.05, 9.7], [4.05, 0.05, 10.5], [4.05, 2.05, 10.5], [4.05, 2.05, 9.7]], (c, r) => 0.5 * lampAt(4.05, up + ((horizon - r) / reach) * 10, 10, -1, 0, 0) + 0.02);
  box(4.05, W, 0.05, 2.05, 9.7, 10.5, 0.36);
  for (const y of [1.78, 1.7, 1.62]) { const [a, b] = at(4.05, y, 9.85), [c, d] = at(4.05, y, 10.35); p.line(a, b, c, d, 0.03); }

  // The tool chest on its castors, under the window, and a can beside it.
  shade(-4.5, -3.5, 8.9, 9.6, 0.55);
  for (const x of [-4.4, -3.66]) { const [a, b] = at(x, 0.05, 8.95); p.disc(a, b, reach / 9 * 0.055, 0.03); }
  box(-4.5, -3.55, 0.11, 0.98, 8.95, 9.5, 0.33);
  { const k = reach / 8.95; for (let n = 0; n < 5; n += 1) { const y = 0.94 - n * 0.165; const [a, b] = at(-4.45, y, 8.95); const lit = lampAt(-4, y, 8.95, 0, 0.2, -1); p.rect(a, b, 0.85 * k, 0.135 * k, 0.4 * lit + 0.015); p.rect(a, b, 0.85 * k, Math.max(1, k * 0.012), 0.75 * lit + 0.03); p.rect(a + 0.08 * k, b + 0.045 * k, 0.69 * k, Math.max(1, 0.028 * k), 1.1 * lit + 0.06); } }
  box(-4.3, -4.0, 0.98, 1.12, 9.1, 9.35, 0.6); box(-3.92, -3.68, 0.98, 1.05, 9.1, 9.35, 0.5);

  // Tyres and a crate by the right wall.
  shade(3.45, 4.35, 8.7, 9.4, 0.55);
  for (let n = 0; n < 3; n += 1) {
    const [x, y, z, r, k] = [3.9, 0.02 + n * 0.21, 9.05, 0.37, reach / 9.05];
    const oval = (yy, rr) => Array.from({ length: 22 }, (_, i) => at(x + Math.cos(i * 0.2856) * rr, yy, z + Math.sin(i * 0.2856) * rr));
    const lit = lampAt(x, y + 0.2, z - r, 0, 0.3, -1);
    for (let q = 0; q < 8; q += 1) p.shape(oval(y + q * 0.025, r * (q === 0 || q === 7 ? 0.95 : 1)), 0.06 + lit * (q % 7 === 0 ? 0.05 : 0.1));
    const [a, b] = at(x - r, y + 0.16, z); for (let q = 0; q < 15; q += 1) p.rect(a + (q / 15) * 2 * r * k, b + Math.sin((q / 15) * Math.PI) * r * k * 0.1, Math.max(1, 0.018 * k), 0.1 * k, 0.03);
    if (n === 2) { p.shape(oval(y + 0.19, r * 0.93), 0.1 + lit * 0.16); p.shape(oval(y + 0.19, r * 0.55), 0.02); }
  }

  // A drain in the floor, in front of the car.
  { const z0 = 5.05, z1 = 5.5; face([[-0.55, 0, z0], [0.55, 0, z0], [0.55, 0, z1], [-0.55, 0, z1]], 0.2 * lampAt(0, 0, 5.2, 0, 1, 0) + 0.02); for (let k = 0; k < 10; k += 1) face([[-0.5 + k * 0.103, 0, z0 + 0.05], [-0.44 + k * 0.103, 0, z0 + 0.05], [-0.44 + k * 0.103, 0, z1 - 0.05], [-0.5 + k * 0.103, 0, z1 - 0.05]], 0.02); }

  // Beams, a pipe, and the lamps hung from them.
  for (const z of [6.1, 8.4, 10.7]) { face([[-W, H - 0.28, z], [W, H - 0.28, z], [W, H, z], [-W, H, z]], (c) => 0.26 * (0.6 + Math.min(0.9, lampAt(((c - middle) / reach) * z, 2.6, z, 0, 0.4, -0.6))) + 0.02); const [a, b] = at(-W, H - 0.28, z), [c] = at(W, 0, z); p.rect(a, b - 1, c - a, 1, 0.2); p.rect(a, b, c - a, 1, 0.02); }
  for (const x of [-2.05, 0, 2.05]) face([[x - 0.07, H - 0.12, 5], [x + 0.07, H - 0.12, 5], [x + 0.07, H - 0.12, B], [x - 0.07, H - 0.12, B]], 0.13);
  for (const [x, y, z] of LIGHTS.soft.lamps.concat(light === "one" ? [LIGHTS.one.lamps[0]] : [])) {
    const on = set.lamps.some(([a, , c]) => a === x && c === z);
    if (light === "one" && !on) continue;
    const k = reach / z;
    const [a, b] = at(x, y, z), [, top] = at(x, H, z);
    p.rect(a, Math.min(top, b), Math.max(1, k * 0.012), b - Math.min(top, b), 0.05);
    p.shape([[a - 0.07 * k, b - 0.02 * k], [a + 0.07 * k, b - 0.02 * k], [a + 0.31 * k, b + 0.17 * k], [a - 0.31 * k, b + 0.17 * k]], (c) => 0.1 + 0.2 * Math.max(0, 1 - Math.abs(c - a + 0.1 * k) / (0.16 * k)));
    p.rect(a - 0.31 * k, b + 0.17 * k, 0.62 * k, Math.max(1, 0.022 * k), 0.36);
    if (on) { p.rect(a - 0.26 * k, b + 0.19 * k, 0.52 * k, Math.max(2, 0.05 * k), 1.3); p.glow(a, b + 0.24 * k, 1.05 * k, 0.42); }
  }
  return [dl + 1, at(0, DOOR[2] - 0.34, B)[1], dr - 1, at(0, 0, B)[1]];
}

/** What moves: whatever is falling, seen through the door. */
function drawWeather(p, door, { air, tick }) {
  if (!door || air.rain + air.snow < 0.1) return;
  const [left, top, right, bottom] = door;
  const [wide, tall] = [right - left, bottom - top - 2];
  for (let i = 0; i < (wide / 3) * Math.min(2, air.rain + air.snow); i += 1) {
    const y = top + ((speck(i * 53) * tall * 3 + tick * (air.snow > 0.1 ? 0.4 : 3) * (1 + speck(i * 17) * 0.4)) % tall);
    p.rect(left + speck(i * 71) * wide, y, 1, air.snow > 0.1 ? 1 : Math.min(5, bottom - y), air.snow > 0.1 ? 0.8 : 0.34);
  }
}

/** The shadow under a car, soft at its edges and darkest where the tyres are. */
export function drawUnder(p, eye, { half, long, turn, much = 0.92, z: carZ = Z, x: carX = 0, ground = 0 }) {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const rise = eye.up - ground;
  for (let row = Math.max(0, Math.ceil(eye.horizon + 2)); row < p.height; row += 1) {
    const z = (rise * eye.reach) / (row - eye.horizon);
    if (Math.abs(z - carZ) > long + 1.6) continue;
    for (let col = 0; col < p.width; col += 1) {
      const x = ((col - eye.middle) / eye.reach) * z - carX;
      const [a, s] = [Math.abs(x * sin + (z - carZ) * cos) - long + 0.1, Math.abs(x * cos - (z - carZ) * sin) - half + 0.05];
      const out = Math.hypot(Math.max(0, a), Math.max(0, s));
      if (out < 0.7) p.level[row * p.width + col] *= 1 - much * (out <= 0 ? 1 : (1 - out / 0.7) ** 2);
    }
  }
}

/** A floor that gives a little of it back. */
function drawGleam(p, eye, much, ground = 0) {
  const { width, height, level } = p;
  const line = Math.round(eye.horizon + ((eye.up - ground) * eye.reach) / (Z - 0.75));
  for (let y = Math.max(0, line); y < height; y += 1) {
    const from = 2 * line - y;
    if (from < 0) break;
    const fade = much * (1 - (y - line) / Math.max(1, height - line)) * (0.75 + speck(y * 31) * 0.4);
    for (let x = 0; x < width; x += 1) level[y * width + x] += Math.max(0, Math.min(1, level[from * width + x]) - 0.12) * fade;
  }
}

/** Half as long as it is, for its shadow. */
export const halfLong = ({ body }) => (Math.max(...body.lower.map(([forward]) => forward)) - Math.min(...body.lower.map(([forward]) => forward))) / 2;
const SHINE = { soft: 0.78, one: 0.5, own: 0.14 }; // what falls on the car

/** The car in the room, or the room without one. `turn` is how far round it stands: a quarter turn shows its side, a half turn its face. `up`, `near`, `aside` and `low` place the
 * camera: see eyeOf. The room itself takes longest, so what's returned can be handed back as `kept` for as long as only the car or the weather changes. */
export function drawWorkshop(p, car, { turn = 2.35, tick = 0, still = false, air = airOf(), light = "soft", paper = null, prints = [], up, near, aside, low, kept = null } = {}) {
  const eye = eyeOf(p.width, p.height, { up, near, aside, low });
  let room = kept;
  if (room?.level.length === p.level.length) p.level.set(room.level);
  else {
    const door = drawRoom(p, eye, { air, light, paper, turn, prints });
    room = { level: Float32Array.from(p.level), door };
  }
  if (!still) drawWeather(p, room.door, { air, tick });
  if (!car) return room;
  drawUnder(p, eye, { half: car.body.half, long: halfLong(car), turn, much: paper ? 0.86 : 0.92 });
  const lamps = [light === "own", light === "own"];
  drawBody(p, car, eye, { x: 0, z: Z, ground: 0, yaw: turn, roll: 0, pitch: 0, steer: 0.16, light: SHINE[light], braking: false, reversing: false, lamps, tick: null, fine: true, empty: true, soft: true });
  drawGleam(p, eye, paper ? 0.05 : 0.2);
  return room;
}

/** Which part of the car is at a place in the picture, or null. `x` and `y` are in the picture's own pixels, and the rest is as it was drawn. */
export function partAt(car, { width, height, turn, up, near, aside, low }, x, y) {
  const { body } = car;
  const eye = eyeOf(width, height, { up, near, aside, low });
  const forwards = body.lower.map(([forward]) => forward);
  const [tail, nose, sill] = [Math.min(...forwards), Math.max(...forwards), body.lower[0][1]];
  const [face, rear] = [Math.cos(turn) < 0.2, Math.cos(turn) > -0.2]; // which end can be seen
  const spots = [];
  const spot = (part, right, high, forward, wide) => {
    const z = Z + forward * Math.cos(turn) - right * Math.sin(turn);
    const metre = eye.reach / z;
    const away = Math.hypot(eye.middle + (right * Math.cos(turn) + forward * Math.sin(turn)) * metre - x, eye.horizon - (high - eye.up) * metre - y) / metre;
    if (away < wide) spots.push({ part, order: away / wide + z * 0.45 }); // what's on the far side is hidden by what's on the near one
  };
  for (const side of [-1, 1]) {
    for (const axle of body.axles) spot("tyres", side * body.half, body.tyre, axle, 0.42);
    for (const forward of [-0.7, 0, 0.7]) spot("shade", side * body.half, (sill + body.lower[2][1]) / 2, forward, 0.45);
    if (face) spot("lights", side * (body.half - body.lamp.out), body.lamp.up, nose, 0.26);
    if (rear) spot("tails", side * (body.half - body.back.out), body.back.high - 0.1, tail, 0.26);
  }
  spot("engine", 0, body.lower[2][1] + 0.04, nose - 0.7, 0.62);
  if (face) spot("bumper", 0, sill + 0.08, nose, 0.42);
  if (rear) {
    spot("pipes", 0.4, sill, tail, 0.3);
    spot("behind", 0, sill + 0.7, tail, 0.35);
  }
  const roof = Math.max(...body.cabin.map(([, high]) => high));
  const middle = (body.cabin[0][0] + body.cabin.at(-1)[0]) / 2;
  if (car.tall > roof + 0.05) spot("top", 0, (car.tall + roof) / 2, middle, 0.6);
  else spot("shape", 0, roof - 0.1, middle, 0.55);
  return spots.sort((a, b) => a.order - b.order)[0]?.part ?? null;
}
