// The pictures for the front of Night Drive, each drawn for its place there: the canal in town, the coast at dusk,
// and the valley under the moon, which waits with With Friends. The first two have their names standing in them. The car in them is the one you last chose. No React.
import { drawBody } from "./night-drive-body.js";
import { drawFar } from "./night-drive-far.js";
import { drawHouse } from "./night-drive-house.js";
import { drawPlace } from "./night-drive-places.js";
import { drawSprite, drawStone, plant } from "./night-drive-scenery.js";
import { banner, roadSign } from "./night-drive-signs.js";
import { airOf } from "./night-drive-sky.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const speck = (x, y = 0) => {
  const h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263, 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const [LANE, HALF, VERGE] = [1.9, 4.3, 6.3]; // metres from the middle of the road

/** Where you stand to look at it: further back in a narrow picture, so everything in it stays in it. `across` moves everything sideways, in shares of the width. */
function standing(p, { up, sky, across = 0 }) {
  const reach = Math.min(Math.max(p.width / 420, p.height / 290) * 240, p.height * 1.13, p.width); // and in a short wide one or a tall thin one, so the names aren’t cut off
  const eye = { middle: p.width * (0.5 + across), horizon: p.height * sky, reach, up, g: reach / 200 };
  const to = (x, y, z) => [eye.middle + (x * reach) / z, eye.horizon + ((up - y) * reach) / z, reach / z];
  return { eye, to };
}

/**
 * A road along the side of a hill, with your car on it: stone and trees to the right, and to the left a rail
 * and a long way down. `bends(z)` and `climbs(z)` are where the road is, z metres off; `floor` is how far down it drops.
 */
function hillRoad(p, { eye, to }, { bends, climbs, floor, car, carAt, dark, haze, far, woods }) {
  const steps = [];
  for (let z = 2.4; z < far; z += Math.max(2.2, z * 0.07)) steps.push(z);
  const nose = carAt + 1.6;
  const carX = bends(carAt) + LANE;
  const aim = (bends(carAt + 14) - bends(carAt)) / 14;
  const lamps = (x, z) => {
    const away = z - nose;
    return away <= 0 ? 0 : 1.25 * Math.exp(-away / 30) * Math.min(1, away / 6) * Math.exp(-(((x - carX - aim * away) / (2.6 + away * 0.3)) ** 2));
  };
  const air = (z) => 1 - Math.exp(-z / 260);
  const quad = (a, b, c, d, tone) => p.shape([a, b, c, d].map(([x, y]) => [x, y]), tone);
  let driven = false;
  for (let i = steps.length - 2; i >= 0; i -= 1) {
    const [z, on] = [steps[i], steps[i + 1]];
    const [x, nx, y, ny] = [bends(z), bends(on), climbs(z), climbs(on)];
    const fog = air(z);
    const side = (out, up = 0) => [to(x + out, y + up, z), to(nx + out, ny + up, on)];
    const lit = (out) => dark * 1.5 + 0.07 + lamps(x + out, z) * 0.95;
    // Down to the water or the valley: scrub and broken rock.
    const [[ex, ey], [fx, fy]] = side(-VERGE);
    const [lowNear, lowFar] = [to(x - VERGE - 7, floor, z), to(nx - VERGE - 7, floor, on)];
    quad([ex, ey], lowNear, lowFar, [fx, fy], (cx, cy) => mix((dark * 0.55 + 0.03) * (0.6 + speck((cx * 0.6) | 0, (cy * 0.8) | 0) * 0.9), haze, fog));
    if (i % 2) drawSprite(p, plant("bush", i), ...to(x - VERGE - 2.4 - speck(i, 1) * 3, y - 1.8 - speck(i, 2) * 3, z).slice(0, 2), (2.6 + speck(i, 3)) * eye.reach / z, dark * 1.5 + 0.12, haze, fog);
    // The hill on the other side, and what grows on it.
    const tall = 2.6 + Math.sin(z * 0.06) * 0.7;
    const next = 2.6 + Math.sin(on * 0.06) * 0.7;
    const [a, b] = side(VERGE - 0.4);
    const [c, d] = [to(x + VERGE + 45, y + 26, z), to(nx + VERGE + 45, ny + 26, on)];
    quad([a[0], a[1] - tall * a[2]], c, d, [b[0], b[1] - next * b[2]], (cx, cy) => mix((dark * 0.45 + 0.02) * (0.6 + speck((cx * 0.5) | 0, (cy * 0.7) | 0) * 0.8), haze, fog));
    drawStone(p, "rock", a, b, tall, next, z, on - z, [lit(VERGE) * 1.05, lit(VERGE) * 1.05], [haze, fog], Infinity);
    const grows = (kind, out, up, size, k, dim = 1) => {
      const [tx, ty, s] = to(x + out, y + up, z);
      drawSprite(p, plant(kind, i * 3 + k), tx, ty, size * s, (dark * 1.6 + 0.12 + lamps(x + out * 0.8, z) * 0.75) * dim, haze, fog, Infinity, (i + k) % 2 === 1);
    };
    if (z > carAt + 2) {
      if (speck(i, 7) < woods) grows("conifer", VERGE + 10 + speck(i, 8) * 9, 6 + speck(i, 8) * 3, 10 + speck(i, 9) * 5, 1, 0.6);
      if (speck(i, 10) < 0.5) grows("broadleaf", VERGE + 3.4 + speck(i, 11) * 3, tall + 0.4, 6 + speck(i, 12) * 2, 2, 0.85);
      grows("bush", VERGE + 2.2, tall, 2.1 + speck(i, 13), 3, 0.7);
      grows(speck(i, 14) > 0.7 ? "flowers" : "bush", VERGE + 0.5, tall - 0.4, 1.6 + speck(i, 15), 4);
    }
    // Grass either side, then the road itself.
    const grass = (out) => (cx, cy) => mix(lit(out) * 0.45 * (0.55 + speck((cx * 0.7) | 0, cy | 0) * 0.8), haze, fog);
    quad(...side(-VERGE), ...side(-HALF).reverse(), grass(-5));
    quad(...side(HALF), ...side(VERGE - 0.4).reverse(), grass(5));
    const [[lx, ly], [mx, my]] = side(-HALF);
    const [[rx], [sx]] = side(HALF);
    const thin = 0.6 / (eye.reach / z);
    quad([lx, ly], [rx, ly], [sx, my], [mx, my], (cx, cy) => {
      const share = clamp((cy - my) / (ly - my || 1));
      const m = ((cx - mix(mx, lx, share)) / (mix(sx, rx, share) - mix(mx, lx, share)) - 0.5) * HALF * 2;
      const metres = 1 / mix(1 / on, 1 / z, share);
      const light = lamps(mix(nx, x, share) + m, metres);
      if (Math.abs(Math.abs(m) - 4.02) < 0.1 + thin) return mix(0.42 + light * 0.6, haze, fog);
      if (Math.abs(m) < 0.09 + thin && metres % 9 < 4.4) return mix(0.4 + light * 0.6, haze, fog);
      const grain = 0.34 + speck((m * 16) | 0, (metres * 9) | 0) * 0.09;
      return mix(grain * (dark * 1.7 + 0.2 + light * 1.5), haze, fog);
    });
    if (i % 2) for (const out of [-HALF - 0.9, HALF + 1]) drawSprite(p, plant("grass", i), ...to(x + out - 0.4, y, z).slice(0, 2), 0.6 * eye.reach / z, lit(out), haze, fog);
    // A two-rail fence, and white posts that catch the lamps.
    const rail = mix(Math.min(0.85, 0.22 + lit(-VERGE) * 0.75), haze, fog);
    for (const up of [0.45, 0.85]) {
      const [[ax, ay], [bx, by]] = [side(-VERGE + 0.2, up)[0], side(-VERGE + 0.2, up)[1]];
      const thick = [0.17 * eye.reach / z, 0.17 * eye.reach / on];
      quad([ax, ay], [bx, by], [bx, by - Math.max(1, thick[1])], [ax, ay - Math.max(1, thick[0])], rail * (up > 0.5 ? 1 : 0.7));
    }
    const [px, py, s] = to(x - VERGE + 0.2, y, z);
    p.rect(px - 0.09 * s, py - 1.05 * s, Math.max(1, 0.18 * s), 1.05 * s, rail * 0.8);
    if (i % 3 === 0) for (const out of [-HALF - 0.8, HALF + 0.7]) {
      const [wx, wy] = to(x + out, y, z);
      const white = mix(Math.min(0.97, 0.5 + lamps(x + out, z)), haze, fog);
      p.rect(wx - 0.11 * s, wy - 1.05 * s, Math.max(1, 0.22 * s), 1.05 * s, white);
      p.rect(wx - 0.11 * s, wy - 0.82 * s, Math.max(1, 0.22 * s), Math.max(1, 0.2 * s), 0.05);
    }
    if (!driven && z <= carAt) {
      driven = true;
      drawBody(p, car, eye, { x: carX, z: carAt, ground: climbs(carAt), yaw: Math.atan(aim) * 0.9, roll: 0, pitch: 0, steer: 0.08, light: 0.42 + dark * 0.5, braking: false, reversing: false, lamps: [true, true] });
    }
  }
}

/** Open water from the horizon down, with the light of whatever is low in the sky lying across it. */
function openSea(p, { eye }, { low, shine }) {
  const from = Math.ceil(eye.horizon);
  for (let y = from; y < p.height; y += 1) {
    const down = (y - eye.horizon) / eye.g + 1;
    const line = Math.floor(Math.log(down + 3) * 17);
    const wide = 5 + down * 0.34;
    for (let x = 0; x < p.width; x += 1) {
      const place = x / eye.g / wide + speck(line, 91) * 9;
      const swell = speck(Math.floor(place), line * 5);
      const crest = Math.abs((place % 1) * 2 - 1) < 0.8;
      const path = shine === null ? 0 : Math.exp(-(((x - shine) / eye.g / (6 + down * 0.3)) ** 2)) * (swell > 0.3 && crest ? 0.72 : 0.14);
      p.level[y * p.width + x] = low * Math.exp(-down / 46) + 0.07 + path + (crest ? (swell > 0.66 ? 0.09 : swell < 0.2 ? -0.03 : 0) : 0);
    }
  }
}

/** The valley floor: fields in long strips, dark hedges, and a village with a church. */
function valley(p, { eye, to }, dark) {
  for (let y = Math.ceil(eye.horizon); y < p.height; y += 1) {
    const z = (eye.reach * (eye.up + 12)) / Math.max(1, y - eye.horizon);
    for (let x = 0; x < p.width; x += 1) {
      const across = ((x - eye.middle) * z) / eye.reach;
      const field = speck(Math.floor((across + z * 0.3) / 46), Math.floor(z / 60));
      const hedge = ((across + z * 0.3) / 46) % 1;
      p.level[y * p.width + x] = Math.abs(hedge) < 0.07 || (z / 60) % 1 < 0.08 ? 0.07 : (dark * 0.4 + 0.05) * (0.7 + field * 0.6) * (0.85 + speck(x, y) * 0.3) + Math.exp(-(y - eye.horizon) / (9 * eye.g)) * 0.05;
    }
  }
  for (let k = 0; k < 26; k += 1) drawSprite(p, plant(k % 3 ? "broadleaf" : "conifer", k), ...to(-150 + speck(k, 21) * 230, -12, 190 + speck(k, 22) * 150).slice(0, 2), 15 * eye.g * (0.7 + speck(k, 23) * 0.5), 0.25 + dark, 0.1, 0.25);
  const homes = Array.from({ length: 18 }, (_, k) => [-88 + speck(k, 31) * 74, 165 + speck(k, 32) * 75, k]).sort((a, b) => b[1] - a[1]);
  for (const [x, z, k] of homes) {
    const [hx, hy, s] = to(x, -12, z);
    const w = 11 * s;
    p.rect(hx, hy - 6 * s, w, 6 * s, 0.36);
    p.shape([[hx - s, hy - 6 * s], [hx + 2 * s, hy - 11 * s], [hx + w - 2 * s, hy - 11 * s], [hx + w + s, hy - 6 * s]], 0.17);
    for (const at of [0.18, 0.62]) if (speck(k, at * 100) > 0.25) p.rect(hx + w * at, hy - 4.4 * s, Math.max(1.4, 2 * s), Math.max(1.6, 2.4 * s), 0.92);
  }
  const [cx, cy, s] = to(-44, -12, 185);
  p.rect(cx, cy - 15 * s, 6 * s, 15 * s, 0.46);
  p.shape([[cx - s, cy - 15 * s], [cx + 3 * s, cy - 31 * s], [cx + 7 * s, cy - 15 * s]], 0.24);
  p.rect(cx + 2 * s, cy - 11 * s, Math.max(1, 2 * s), Math.max(2, 3 * s), 0.9);
}

function coast(p, car) {
  const view = standing(p, { up: 3.5, sky: 0.44, across: 0.04 });
  const { eye, to } = view;
  const air = airOf("dusk", "clear");
  const sun = 0.09; // to the left of the way you're looking
  drawFar(p, eye, 0, { ticks: 0, road: "mast" }, true, { ...air, lit: 0, sun: 0.16 }, Math.PI * 2 - sun);
  const [sunX, sunY] = [eye.middle - Math.tan(sun) * eye.reach, eye.horizon - 23 * eye.g];
  p.glow(sunX, sunY, 30 * eye.g, 0.22);
  p.disc(sunX, sunY, 8 * eye.g, 0.98);
  openSea(p, view, { low: 0.4, shine: sunX });
  for (const [x, z, kind] of [[-52, 120, "rocks"], [-24, 90, "stack"], [-15, 74, "rocks"]]) drawPlace(p, kind, to(x, -13, z), 0.3, Infinity);
  // The headland, with the light at the end of it.
  const head = [[-13, -14], [-11, -5], [-6, 0], [0, 8], [5, 11.5], [28, 12], [70, 17], [70, -14]].map(([x, y]) => to(x, y, 128).slice(0, 2));
  p.shape(head, (cx, cy) => 0.1 + speck((cx * 0.6) | 0, (cy * 0.5) | 0) * 0.13);
  drawPlace(p, "lighthouse", to(5, 15, 126), 0.62, to(5, 11.4, 126)[1]);
  for (let k = 0; k < 9; k += 1) drawSprite(p, plant("bush", k), ...to(-10 + k * 2.2, -5 + Math.min(12, k * 1.8) - speck(k, 4) * 4, 124).slice(0, 2), 4 * eye.reach / 124, 0.34 + speck(k, 5) * 0.14, 0.2, 0.2);
  hillRoad(p, view, { bends: (z) => Math.sin(z / 27 - 0.2) * 5.2 * clamp(z / 30) + z * 0.05, climbs: (z) => clamp((z - 14) / 80) ** 1.3 * 7.5, floor: -13, car, carAt: 10.4, dark: 0.2, haze: air.haze, far: 104, woods: 0.35 });
  roadSign(p, to);
}

function moonlit(p, car) {
  const view = standing(p, { up: 3.5, sky: 0.42, across: -0.02 });
  const air = airOf("night", "clear");
  drawFar(p, view.eye, 3.18, { ticks: 0, road: "mast" }, true, { ...air, low: 0.34, dark: 0.24 }, 0);
  valley(p, view, 0.34);
  hillRoad(p, view, { bends: (z) => (z / 34) ** 2 * 3.4 - 0.6, climbs: (z) => clamp((z - 12) / 70) * 1.4, floor: -20, car, carAt: 10.4, dark: 0.25, haze: air.haze, far: 74, woods: 0.8 });
  // You're looking out from under the trees.
  const { width, height } = p;
  drawSprite(p, plant("conifer", 2), width * 0.01, height * 0.88, height * 0.78, 0.4, 0, 0);
  drawSprite(p, plant("conifer", 1), width * 0.09, height * 0.82, height * 0.44, 0.5, 0, 0);
}

function canal(p, car) {
  const view = standing(p, { up: 3.5, sky: 0.4, across: -0.08 });
  const { eye, to } = view;
  const { width, height, level } = p;
  const air = airOf("night", "clear");
  const [left, right, front, water, bridge] = [-4.4, 2.4, 7.4, -1.7, 38];
  drawFar(p, eye, 2.36, { ticks: 0, road: "mast" }, true, { ...air, low: 0.26, dark: 0.2, moon: 0 }, 0);
  // The far end of town, up the hill, with its church.
  const uphill = Array.from({ length: 40 }, (_, k) => [-34 + speck(k, 41) * 52, 1 + speck(k, 42) * 17, 88 + speck(k, 42) * 30, k]).sort((a, b) => b[2] - a[2]);
  p.shape([[-70, 0], [-40, 9], [-8, 20], [14, 21], [44, 12], [80, 0]].map(([x, y]) => to(x, y, 122).slice(0, 2)), (cx, cy) => 0.13 + speck((cx * 0.6) | 0, (cy * 0.6) | 0) * 0.1);
  const [tx, ty, ts] = to(-3, 17, 120);
  p.rect(tx, ty - 9 * ts, 3.4 * ts, 9 * ts, 0.34);
  p.shape([[tx - 0.5 * ts, ty - 9 * ts], [tx + 1.7 * ts, ty - 19 * ts], [tx + 3.9 * ts, ty - 9 * ts]], 0.2);
  p.rect(tx + 1.1 * ts, ty - 7 * ts, Math.max(1, 1.2 * ts), Math.max(2, 2 * ts), 0.9);
  for (const [x, y, z, k] of uphill) {
    const [hx, hy, s] = to(x, Math.min(y, 19 - Math.abs(x) * 0.3), z);
    if (k % 3 === 0) drawSprite(p, plant("broadleaf", k), hx, hy + 2 * s, 9 * s, 0.42, 0.1, 0.1);
    p.rect(hx, hy - 4 * s, 6 * s, 5 * s, 0.3 + speck(k, 43) * 0.16);
    p.shape([[hx - 0.6 * s, hy - 4 * s], [hx + s, hy - 6.8 * s], [hx + 5 * s, hy - 6.8 * s], [hx + 6.6 * s, hy - 4 * s]], 0.17);
    for (const at of [1, 3.6]) if (speck(k, at * 9) > 0.35) p.rect(hx + at * s, hy - 2.9 * s, Math.max(1, 1.2 * s), Math.max(1, 1.5 * s), 0.9);
  }
  // The ground on both sides, cobbled on the right.
  for (let y = Math.ceil(eye.horizon); y < height; y += 1) {
    const z = (eye.reach * eye.up) / (y - eye.horizon + 0.01);
    for (let x = 0; x < width; x += 1) {
      const across = ((x - eye.middle) * z) / eye.reach;
      if (z > 95) { level[y * width + x] = 0.09; continue; }
      const row = Math.floor(z / 0.42);
      const [u, v] = [(across / 0.5 + (row % 2) * 0.5) % 1, (z / 0.42) % 1];
      let light = 0.2;
      for (const lamp of [9.5, 19, 30, 44]) light += 0.95 * Math.exp(-(((across - 3.3) / 2.9) ** 2) - ((z - lamp) / 3.6) ** 2);
      const cobble = 0.42 + speck(Math.floor(across / 0.5 + (row % 2) * 0.5) + 60, row) * 0.3;
      level[y * width + x] = across > 0 ? cobble * light * (z < 34 && (Math.abs(u) < 0.13 || v < 0.16) ? 0.5 : 1) : 0.1 + speck(x, y) * 0.07;
    }
  }
  const houses = (side, starts) => {
    for (const from of starts) for (let bay = 2; bay >= 0; bay -= 1) {
      const [z, on] = [from + bay * 4, from + bay * 4 + 4];
      if (z < 2) continue;
      const m = side * (side > 0 ? front : 9);
      const lights = [0, 1, 2].map((k) => speck(from, k + 60) > 0.3);
      drawHouse(p, { near: to(m, 0, z), far: to(m, 0, on), back: to(m + side * 6.4, 0, z), ridge: to(m + side * 3.2, 0, z), farRidge: to(m + side * 3.2, 0, on), bay, which: from + (side > 0 ? 0 : 9), light: 0.62 + (z < 40 ? 0.2 : 0), dim: 0.4, lights, snow: 0, haze: 0.12, fog: 1 - Math.exp(-z / 240) }, Infinity);
    }
  };
  houses(-1, [74, 58, 44]);
  houses(1, [77, 63]);
  // The bridge, with somebody's lamps on it.
  const [bl, br] = [left - 2.5, right + 1.6];
  const hump = (x) => 1.5 + 1.1 * (1 - (((x - (bl + br) / 2) / ((br - bl) / 2)) ** 2));
  const [middle, radius] = [(left + right) / 2, 2.6];
  const across = Array.from({ length: 25 }, (_, i) => bl + ((br - bl) * i) / 24);
  const outline = [...across.map((x) => to(x, hump(x), bridge).slice(0, 2)), to(br, water, bridge).slice(0, 2), to(bl, water, bridge).slice(0, 2)];
  const [mx, my, ms] = to(middle, water, bridge);
  p.shape(outline, (cx, cy) => {
    const out = Math.hypot((cx - mx) / ms, (cy - my) / ms);
    if (out < radius) return 0.05;
    const row = Math.floor((my - cy) / ms / 0.34);
    const block = (cx - mx) / ms / 0.7 + (row % 2) * 0.5;
    return out < radius + 0.4 ? 0.62 : (0.34 + speck(Math.floor(block), row) * 0.2) * (((my - cy) / ms / 0.34) % 1 < 0.2 ? 0.7 : 1);
  });
  for (let i = 0; i < 24; i += 1) p.line(...to(across[i], hump(across[i]) + 0.1, bridge).slice(0, 2), ...to(across[i + 1], hump(across[i + 1]) + 0.1, bridge).slice(0, 2), 0.72);
  const lantern = (x, y, z, size = 1) => {
    const [lx, ly, s] = to(x, y, z);
    const t = s * size;
    const iron = 0.07;
    p.glow(lx, ly - 3.75 * t, Math.min(70 * eye.g, 2.9 * t), 0.5);
    p.rect(lx - 0.2 * t, ly - 0.5 * t, 0.4 * t, 0.5 * t, iron);
    p.rect(lx - 0.06 * t, ly - 3.3 * t, Math.max(1, 0.12 * t), 3.3 * t, iron);
    p.rect(lx - 0.03 * t, ly - 3.3 * t, Math.max(0.5, 0.03 * t), 3.3 * t, 0.34);
    p.rect(lx - 0.32 * t, ly - 3.02 * t, Math.max(1, 0.64 * t), Math.max(1, 0.07 * t), iron);
    p.shape([[lx - 0.17 * t, ly - 3.35 * t], [lx - 0.3 * t, ly - 4 * t], [lx + 0.3 * t, ly - 4 * t], [lx + 0.17 * t, ly - 3.35 * t]], 1.1);
    p.rect(lx - 0.02 * t, ly - 4 * t, Math.max(0.6, 0.04 * t), 0.65 * t, 0.3);
    p.shape([[lx - 0.38 * t, ly - 4 * t], [lx - 0.1 * t, ly - 4.34 * t], [lx + 0.1 * t, ly - 4.34 * t], [lx + 0.38 * t, ly - 4 * t]], iron);
    p.rect(lx - 0.03 * t, ly - 4.52 * t, Math.max(1, 0.06 * t), 0.2 * t, iron);
  };
  for (const x of [bl + 1.2, br - 1.2]) lantern(x, hump(x), bridge, 0.7);

  houses(1, [49, 35, 21, 7]);
  banner(p, to, eye.g, false);
  // The water, giving everything back broken into lines.
  const far = to(0, water, bridge)[1];
  const above = level.slice();
  const lamps = [19, 30, 44].map((z) => [to(3.1, 0, z)[0], z]);
  for (let y = Math.ceil(far); y < height; y += 1) {
    const z = (eye.reach * (eye.up - water)) / (y - eye.horizon);
    const [from, until] = [to(left, water, z)[0], to(right, water, z)[0]];
    const wave = Math.floor(Math.log(y - eye.horizon) * 40);
    const shift = (speck(wave, 5) - 0.5) * 7 * eye.g;
    for (let x = Math.max(0, Math.ceil(from)); x < Math.min(width, until); x += 1) {
      const source = Math.round(2 * far - y - 1);
      const seen = source > 0 ? above[source * width + clamp(Math.round(x + shift), 0, width - 1)] : 0.12;
      let tone = 0.04 + Math.min(1, seen) * 0.42 + (speck(wave, Math.floor(x / eye.g / 9)) > 0.86 ? 0.07 : 0);
      for (const [lx, away] of lamps) if (y > to(0, water, away)[1]) tone += 0.5 * Math.exp(-(((x - lx + shift * 0.8 + 9 * eye.g) / ((1.4 + speck(wave, 8) * 2.6) * eye.g)) ** 2)) * (speck(wave, 9) > 0.35 ? 1 : 0.15);
      level[y * width + x] = tone;
    }
  }
  // Its walls. The near side of one you can only see the top of.
  for (let k = 26; k >= 0; k -= 1) {
    const [z, on] = [3 + k * 1.35, 4.35 + k * 1.35];
    drawStone(p, "wall", to(left, water, z), to(left, water, on), -water, -water, z, on - z, [0.42, 0.42], [0.1, 0], Infinity);
    drawStone(p, "wall", to(right, water, z), to(right, water, on), -water + 0.35, -water + 0.35, z, on - z, [0.62, 0.62], [0.1, 0], Infinity);
    p.shape([to(right, 0.35, z), to(right + 0.5, 0.35, z), to(right + 0.5, 0.35, on), to(right, 0.35, on)].map(([x, y]) => [x, y]), 0.5 + speck(k, 3) * 0.16);
  }
  const trees = [[30, 7.5], [22, 8], [15, 9]];
  for (const [z, tall] of trees) drawSprite(p, plant("broadleaf", z), ...to(left - 3.4, 0, z).slice(0, 2), tall * eye.reach / z, 0.62, 0.1, 0.06);
  for (const z of [44, 30, 19]) lantern(3.3, 0, z);
  drawBody(p, car, eye, { x: 5.4, z: 14.5, ground: 0, yaw: Math.PI + 0.12, roll: 0, pitch: 0, steer: 0, light: 0.62, braking: false, reversing: false, lamps: [true, true], dark: true });
  banner(p, to, eye.g, true);
  lantern(3.3, 0, 9.5);
  // And in front of you, a hedge in flower and a branch hanging over.
  const tall = height * 0.4;
  for (const [x, foot, size, which] of [[0.2, 1.06, 0.8, 1], [0.02, 1.05, 1.1, 2], [0.12, 1.16, 1, 3]]) drawSprite(p, plant("flowers", which), width * x, height * foot, tall * size, 0.95, 0, 0);
  drawSprite(p, plant("broadleaf", 2), width * 0.5 - eye.reach * 0.93, height * 0.8, height * 0.86, 0.5, 0, 0);
}

const SCENES = { town: canal, coast, valley: moonlit };
export const COVERS = Object.keys(SCENES);
/** Draws one of them, filling `p`. `car` is one of the six by its id, or one from the Garage. */
export const drawCover = (p, which, car) => SCENES[which](p, car);
