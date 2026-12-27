// The car standing under the lamp by the last houses: the front of Night Drive, and where you choose
// what to take out. No React.
import { drawBody } from "./night-drive-body.js";
import { airOf } from "./night-drive-sky.js";

const speck = (n) => {
  const h = Math.imul((n | 0) ^ ((n | 0) >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Draws it into `p`. `turn` is how far round it stands: 0 shows its back, a half turn its face. */
export function drawParked(p, car, { turn = 2.55, tick = 0, still = false, lamps = [true, true], air = airOf() } = {}) {
  const { width, height, level } = p;
  const wide = Math.min(width / 320, height / 130);
  const [middle, ground] = [width * 0.5, height * 0.6];
  const lampX = Math.min(width - 14, middle + 104 * wide);
  const lampY = Math.max(9, height * 0.1);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pool = Math.exp(-(((x - lampX + 40 * wide) / (120 * wide)) ** 2) - ((y - height * 0.76) / (height * 0.3)) ** 2);
      level[y * width + x] = y < ground ? air.top + 0.02 + (air.low - air.top) * 0.8 * (y / ground) ** 2 : (air.dark * 0.55 + pool * 0.32) * (1 + air.snow * 0.9) + (speck((x >> 1) * 7919 + y * 104729) - 0.5) * 0.05 * (0.4 + pool);
    }
  }
  if (air.stars > 0.1) for (let i = 0; i < 60; i += 1) p.add(speck(i * 91) * width, speck(i * 37) * ground * 0.8, air.stars * (0.25 + speck(i * 19) * 0.6));
  if (air.moon > 0.1) {
    p.glow(width * 0.2, height * 0.13, 26 * wide, 0.25);
    p.disc(width * 0.2, height * 0.13, 5 * wide, 0.9);
  }
  // The hill behind, and the last house with somebody still up.
  for (let x = 0; x < width; x += 1) {
    const top = ground - (12 + Math.sin(x / width * 5 + 1) * 9 + Math.sin(x / 17) * 1.5) * Math.max(0.7, wide) - 6;
    p.rect(x, top, 1, ground - top, air.clear < 90 ? air.haze * 0.8 : air.dark * 0.4 + 0.012);
  }
  const s = 9 * wide;
  const house = middle - 128 * wide;
  p.shape([[house - 0.5 * s, ground - 4.4 * s], [house + 1.6 * s, ground - 7 * s], [house + 8.4 * s, ground - 7 * s], [house + 10.5 * s, ground - 4.4 * s]], air.snow > 0.5 ? 0.6 : 0.03 + air.dark * 0.5);
  p.rect(house, ground - 4.4 * s, 10 * s, 4.4 * s, 0.1 + air.dark * 0.6);
  p.rect(house + 7 * s, ground - 8 * s, s, 1.8 * s, 0.13);
  for (const [at, on] of [[1.2, true], [6.8, false]]) {
    p.rect(house + at * s, ground - 3.5 * s, 2 * s, 1.8 * s, on ? 0.92 : 0.05);
    p.rect(house + (at + 0.93) * s, ground - 3.5 * s, Math.max(1, 0.14 * s), 1.8 * s, 0.12);
  }
  p.rect(house + 4.4 * s, ground - 2.8 * s, 1.4 * s, 2.8 * s, 0.05);
  p.rect(0, ground - 1, width, 3 * Math.max(1, wide), 0.3); // the kerb
  p.rect(0, ground + 2 * Math.max(1, wide), width, 1, 0.03);

  p.rect(lampX, lampY, Math.max(1, 2 * wide), ground - lampY, 0.2);
  p.rect(lampX - 18 * wide, lampY, 18 * wide, Math.max(1, wide), 0.2);
  p.glow(lampX - 18 * wide, lampY + 2, 46 * wide, 0.62);
  p.rect(lampX - 22 * wide, lampY, 8 * wide, Math.max(2, 2 * wide), 1.2);
  for (let j = 0; j < height - ground; j += 1) {
    const w = (2 + speck(j + (still ? 0 : tick >> 3) * 31) * 6) * wide;
    for (let k = -w; k < w; k += 1) p.add(lampX - 18 * wide + k, ground + j, 0.16 * Math.min(1, air.wet) * (1 - j / (height - ground)));
  }

  // The car, and under it the wet road giving it back.
  const reach = 285 * wide;
  const z = 7.6;
  const eye = { middle, horizon: height * 0.8 - (1.5 * reach) / z, reach, up: 1.5 };
  const pose = { x: 0, z, ground: 0, yaw: turn, roll: 0, pitch: 0, steer: 0.3, light: 0.55 + air.dark * 0.55, braking: false, reversing: false, lamps, fine: true };
  drawBody(p, car.built ? car : car.id, eye, pose);
  const line = Math.round(height * 0.8 + 6 * wide);
  for (let y = line; y < height; y += 1) {
    const from = 2 * line - y;
    const shake = still ? 0 : Math.round((speck(y * 13 + (tick >> 3)) - 0.5) * 2);
    for (let x = 0; x < width; x += 1) {
      const above = level[from * width + Math.max(0, Math.min(width - 1, x + shake))];
      level[y * width + x] += Math.min(1, above) * 0.3 * Math.min(1, air.wet) * (1 - (y - line) / (height - line)) * (0.6 + speck(y * 31) * 0.5);
    }
  }
  if (air.clear < 90) for (let i = 0; i < level.length; i += 1) level[i] += (air.haze - level[i]) * 0.34;
  if (still) return;
  if (air.snow > 0.1) for (let i = 0; i < 90 * wide; i += 1) {
    const y = (speck(i * 53) * height + tick * (0.25 + speck(i * 17) * 0.4)) % height;
    p.rect((speck(i * 71) * width + Math.sin(tick * 0.02 + i) * 5 + width) % width, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, 0.75);
  }
  for (let i = 0; i < 70 * wide * air.rain; i += 1) {
    const x = speck(i * 71) * (width + 30);
    const y = (speck(i * 53) * height + tick * (2.2 + speck(i * 17) * 1.4)) % height;
    const near = Math.exp(-(((x - lampX + 18 * wide) / (60 * wide)) ** 2));
    for (let k = 0; k < 4; k += 1) p.add(x - (y + k) * 0.12, y + k, 0.05 + near * 0.22);
  }
}

/** The car alone, side on, for choosing from a row of them. */
export function drawSide(p, car) {
  p.level.fill(0.52);
  p.rect(0, p.height - 5, p.width, 5, 0.3);
  const z = 9;
  const reach = Math.min(p.width * 1.68, ((p.height - 8) * z) / car.tall);
  drawBody(p, car.built ? car : car.id, { middle: p.width / 2, horizon: p.height - 5 - (0.7 * reach) / z, reach, up: 0.7 }, { x: 0, z, ground: 0, yaw: Math.PI / 2, roll: 0, pitch: 0, steer: 0, light: 0.7, braking: false, lamps: [true, true], dark: true, fine: true });
}
