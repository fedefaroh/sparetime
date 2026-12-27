// The road at night, as it's seen from behind the car or from the seat. Light comes from the
// headlamps, the lamps by the houses, and very little else. No React.
import { drawBody } from "./night-drive-body.js";
import { drawDash } from "./night-drive-dash.js";
import { CARS, KNOCK, milesAnHour, speedOf } from "./night-drive.js";
import { HALF_ROAD, SEG, VERGE, along, findRoad, slopeAt } from "./night-drive-roads.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const NOISE = Float32Array.from({ length: 4096 }, (_, i) => {
  let h = Math.imul(i + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
});
const speck = (a, b = 0) => NOISE[(a * 157 + b * 2713) & 4095];

const DARK = 0.062; // what can be seen with no light at all
const HAZE = 0.075; // what the rain makes of the distance
const CLEAR = 185; // metres before the rain has taken most of it
const SEEN = 120; // readings of road drawn
const BACK = 6.3; // metres from the camera to the car
const EDGE = HALF_ROAD + VERGE;
const TOWN = 2.5; // which way each is, in radians
const MAST = 5.1;

export const createCamera = () => ({ across: null, yaw: 0, slope: 0, roll: 0, pitch: 0, shake: 0, before: 0 });

/** Moves the camera a sixtieth of a second after the car. `still` keeps it level and steady. */
export function follow(camera, drive, still) {
  const road = findRoad(drive.road);
  const travel = Math.atan2(drive.side, Math.max(3, Math.abs(drive.ahead)));
  const ahead = along(road, road.bend, drive.at + 18) * 11;
  const yaw = clamp((drive.facing + travel) * 0.75 + drive.facing * 0.12 + ahead * 0.35, -0.6, 0.6);
  if (camera.across === null) Object.assign(camera, { across: drive.across * 0.94, yaw, slope: slopeAt(road, drive.at) });
  camera.across += (drive.across * 0.94 - camera.across) * 0.16;
  camera.yaw += (yaw - camera.yaw) * 0.09;
  camera.slope += (slopeAt(road, drive.at + 4) - camera.slope) * 0.08;
  const [pull, push] = [drive.turning * drive.ahead, drive.ahead - camera.before];
  camera.before = drive.ahead;
  camera.roll += ((still ? 0 : clamp(-pull * 0.0075, -0.1, 0.1)) - camera.roll) * 0.12;
  camera.pitch += ((still ? 0 : clamp(push * 0.18, -0.04, 0.03)) - camera.pitch) * 0.1;
  const rough = drive.surface === "grass" ? speedOf(drive) * 0.03 : 0;
  camera.shake = still ? 0 : Math.max(camera.shake * 0.86, rough, drive.knock > KNOCK ? Math.min(5, drive.knock * 0.5) : 0);
}

const HILLS = [[14, 3, 7, 0.5, 0.05], [9, 5, 13, 0.28, 0.1]];
const LIGHTS = Array.from({ length: 46 }, (_, i) => [TOWN + (speck(i, 1) - 0.5) * 0.55, 1 + speck(i, 2) * 8]);

/** The sky, the hills behind and what shines on them, turned the way the camera faces. */
function drawFar(p, { middle, horizon, reach }, facing, drive, still) {
  const { width, level } = p;
  const foot = Math.min(p.height, Math.ceil(horizon + 3));
  for (let y = 0; y < p.height; y += 1) {
    const tone = y < foot ? mix(0.035, 0.15, clamp(y / (horizon + 4)) ** 1.4) : 0.02;
    level.fill(tone, y * width, (y + 1) * width);
  }
  const across = (bearing) => {
    const turn = ((((bearing - facing + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    return Math.abs(turn) < 1.2 ? middle + Math.tan(turn) * reach : null;
  };
  for (let i = 0; i < 9; i += 1) {
    const x = across(i * 0.7 + speck(i, 5) * 0.4 + (still ? 0 : drive.ticks * 0.00006));
    if (x === null) continue;
    const y = horizon * (0.1 + speck(i, 6) * 0.45);
    const size = 9 + speck(i, 7) * 12;
    for (let k = 0; k < 4; k += 1) p.disc(x + k * size * 0.7, y + Math.abs(k - 1.5) * 2, size * (k % 3 ? 0.62 : 0.42), 0.075);
  }
  for (const [tall, slow, quick, share, tone] of HILLS) {
    for (let x = 0; x < width; x += 1) {
      const bearing = facing + Math.atan((x - middle) / reach);
      const top = horizon + 2 - tall * (0.75 + Math.sin(bearing * slow + share * 9) * 0.45 + Math.sin(bearing * quick) * 0.2);
      for (let y = Math.max(0, Math.floor(top)); y < foot; y += 1) level[y * width + x] = tone * 0.5 + 0.012;
    }
  }
  for (const [bearing, up] of LIGHTS) {
    const x = across(bearing);
    if (x !== null) p.set(x, horizon - up, 0.62);
  }
  const x = across(MAST);
  if (x === null) return;
  for (let j = 0; j < 34; j += 1) for (const side of [-1, 1]) p.set(x + side * j * 0.11, horizon - 44 + j, 0.13);
  if (still || drive.ticks % 100 < 60) {
    p.glow(x, horizon - 45, 6, 0.5);
    p.set(x, horizon - 45, 1);
  }
}

/** Draws one frame into `p`. `look`: { inside, still, radio }. */
export function drawDrive(p, drive, camera, { inside = false, still = false, radio = null } = {}) {
  const { width, height, level } = p;
  const road = findRoad(drive.road);
  const speed = speedOf(drive);
  const tick = still ? 0 : drive.ticks;
  const car = CARS[drive.car];
  const wide = Math.min(1.25, Math.sqrt(width / 320), (height / 180) * 1.05);
  const reach = (inside ? 186 : 174 - (still ? 0 : Math.min(26, speed * 0.55))) * wide;
  const jolt = camera.shake * (speck(drive.ticks) - 0.5);
  const horizon = height * (inside ? 0.385 : 0.36) + clamp(camera.slope * reach * 0.8, -26, 26) + (inside ? camera.pitch * reach : 0) + jolt;
  const yaw = inside ? drive.facing : camera.yaw;
  // Behind the car, the way the camera looks, and never on the far side of a wall.
  const from = drive.at - (inside ? 0 : BACK * Math.cos(yaw));
  const across = inside ? drive.across - 0.3 : clamp(camera.across - BACK * Math.sin(yaw), 0.4 - EDGE, EDGE - 0.4);
  const base = along(road, road.height, from);
  const up = Math.max(base, inside ? 0 : along(road, road.height, drive.at) - 0.3) + (inside ? 1.16 : 2.85);
  const eye = { middle: width / 2, horizon, reach, up };
  const start = ((from % road.length) + road.length) % road.length;
  drawFar(p, eye, along(road, road.heading, Math.floor(start / SEG) * SEG) + yaw, drive, still);

  // Where the car is from here, and where its lamps point.
  const carAngle = inside ? 0 : drive.facing - yaw;
  const gap = drive.at - from;
  const offset = inside ? 0 : drive.across - across;
  const carX = inside ? 0.3 : offset * Math.cos(yaw) - gap * Math.sin(yaw);
  const carZ = inside ? 0 : gap * Math.cos(yaw) + offset * Math.sin(yaw);
  const aim = Math.tan(clamp(carAngle, -1.1, 1.1));
  const lampZ = carZ + 1.6;
  const beams = drive.lamps.map((works, i) => (works ? 1.35 : 0) * (inside ? 0.85 : 1) && [carX + (i ? 0.55 : -0.55), i ? 0.022 : -0.022]);
  /** How much of the headlamps falls at a depth and distance across. */
  const lampsAt = (z, x) => {
    const away = z - lampZ;
    if (away < 0) return 0;
    const spread = 2.5 + away * 0.27;
    const fall = 1.4 * Math.exp(-away / 34) * Math.min(1, away / 3 + 0.22);
    let sum = 0;
    for (const beam of beams) if (beam) sum += Math.exp(-(((x - beam[0] - (aim + beam[1]) * away) / spread) ** 2));
    return sum * fall;
  };

  // The road itself, near to far, each reading a little further off and turned a little more.
  let clip = height;
  let angle = -yaw;
  let x = -across * Math.cos(yaw);
  let z = -across * Math.sin(yaw);
  let metres = start;
  let before = null;
  const posts = [];
  // A little of what's behind too, so a wall beside you doesn't stop short.
  for (let n = 3; n > 0; n -= 1) {
    const i = (Math.floor(start / SEG) - n + road.count) % road.count;
    posts.push({ x: x - Math.sin(angle) * SEG * n, z: z - Math.cos(angle) * SEG * n, angle, i, y: road.height[i], clip: height });
  }
  for (let n = 0; n < SEEN; n += 1) {
    const i = Math.floor(metres / SEG) % road.count;
    const cos = Math.cos(angle);
    const depth = Math.max(z, 0.55);
    const now = { x, z, angle, i, metres, y: road.height[i] + (n ? 0 : (base - road.height[i])), clip };
    now.row = horizon + ((up - now.y) * reach) / depth;
    now.column = eye.middle + (x * reach) / depth;
    now.near = 1 / depth;
    if (before && z > 0.55 && now.row < before.row && now.row < clip) {
      const top = Math.max(0, Math.ceil(now.row));
      const slant = Math.max(0.2, Math.cos((angle + before.angle) / 2));
      const lean = Math.sin(angle);
      const pool = road.puddles.find(({ at, long }) => Math.abs(((metres - at + road.length * 1.5) % road.length) - road.length / 2) < long + SEG);
      const trees = road.beside[i] === "wood";
      const paved = road.beside[i] === "houses";
      for (let row = top; row < Math.min(clip, Math.ceil(before.row)); row += 1) {
        const share = clamp((row - now.row) / (before.row - now.row));
        const near = mix(now.near, before.near, share);
        const far = 1 / near;
        const centre = mix(now.column, before.column, share);
        const metre = reach * near;
        const place = mix(metres, before.metres + (metres < before.metres ? -road.length : 0), share);
        const fog = 1 - Math.exp(-far / CLEAR);
        const away = far - lampZ;
        const spread = 1 / (2.5 + away * 0.27);
        const fall = away > 0 ? 1.4 * Math.exp(-away / 34) * Math.min(1, away / 3 + 0.22) : 0;
        const [left, right] = beams.map((beam) => (beam ? beam[0] + (aim + beam[1]) * away : null));
        const ripple = 0.82 + 0.3 * Math.sin(place * 2.1 + tick * 0.2) * speck(row, tick >> 1);
        // Street lamps stand every forty metres, turn about on each side.
        const under = paved ? [0, 20].map((lamp) => Math.exp(-(((((place + lamp) % 40) - 20) / 7) ** 2))) : null;
        for (let column = 0, at = row * width; column < width; column += 1, at += 1) {
          const over = (column - centre) / metre;
          const m = over / slant;
          const side = Math.abs(m);
          const spot = place + over * lean;
          let light = 0;
          if (fall) {
            const here = (column - eye.middle) / metre;
            if (left !== null) light += Math.exp(-(((here - left) * spread) ** 2));
            if (right !== null) light += Math.exp(-(((here - right) * spread) ** 2));
            light *= fall;
          }
          let tone;
          if (side < HALF_ROAD) {
            tone = 0.27 + speck(Math.floor(m * 9), Math.floor(spot * 3)) * 0.06;
            light *= ripple * 1.05;
            if (side < 0.1 && ((spot % 9) + 9) % 9 < 4.2) tone = 0.95;
            else if (side > 3.98 && side < 4.13) tone = 0.88;
            if (pool) {
              const [a, b] = [(((spot - pool.at + road.length * 1.5) % road.length) - road.length / 2) / pool.long, (m - pool.across) / pool.wide];
              const wet = a * a + b * b;
              if (wet < 1) tone = wet > 0.8 ? 0.6 : 0.82 - speck(Math.floor(m * 5), (tick >> 2) + row) * 0.4;
            }
            if (spot > 0 && spot < 2) tone = (Math.floor(m + 20) + Math.floor(spot)) % 2 ? 0.95 : 0.08;
          } else if (paved && side < 6.2) tone = side < 4.55 ? 0.6 : 0.36 + (Math.floor(spot) % 3 ? 0 : 0.05);
          else tone = (trees ? 0.13 : 0.16) + speck(Math.floor(m * 2.4), Math.floor(spot * 1.5)) * 0.17;
          let shown = tone * (DARK + light);
          if (under) shown += tone * 0.65 * under[m > 0 ? 1 : 0] * Math.exp(-(((side - 4.6) / 3) ** 2));
          level[at] = mix(shown, HAZE + light * 0.05, fog);
        }
      }
      clip = Math.min(clip, top);
    }
    now.clip = clip;
    posts.push(now);
    before = now;
    // On to the next reading. The first is only part of the way.
    const on = n ? SEG : SEG - (start % SEG);
    x += Math.sin(angle) * on;
    z += cos * on;
    angle += road.bend[i] * on;
    metres = (metres + on) % road.length;
    if (Math.cos(angle) < 0.12) break;
  }

  drawBeside(p, road, eye, posts, { lampsAt, still, tick });
  if (!still) drawRain(p, eye, speed, tick, inside);
  if (inside) drawDash(p, drive, { radio, still, jolt });
  else {
    const ground = along(road, road.height, drive.at);
    const pose = { x: carX, z: carZ, ground, yaw: carAngle, roll: camera.roll, pitch: camera.pitch, steer: drive.wheel, light: 0.3, braking: drive.braking && drive.moved, lamps: drive.lamps };
    drawSpray(p, eye, pose, drive, tick);
    drawBody(p, car.id, eye, pose);
    const miles = String(milesAnHour(drive));
    p.text(width - 7 - miles.length * 12, height - 21, miles, 0.02, 3);
    p.text(width - 8 - miles.length * 12, height - 22, miles, 1, 3);
  }
}

const NEAREST = 0.6; // metres; nothing closer is drawn
const BARRIER = { wall: [0.95, 0.42], bridge: [1.05, 0.6], houses: [0.6, 0.45], wood: [0.55, 0.16] };

/** Everything that stands up, far to near: walls, fences, trees, posts, arrow boards and houses. */
function drawBeside(p, road, eye, posts, { lampsAt }) {
  const seen = (post, m, up) => {
    const [x, z] = [post.x + m * Math.cos(post.angle), post.z - m * Math.sin(post.angle)];
    if (z < NEAREST) return [-9999, 0, 0, x, z]; // behind you
    return [eye.middle + (x * eye.reach) / z, eye.horizon + ((eye.up - post.y - up) * eye.reach) / z, eye.reach / z, x, z];
  };
  // A stretch of wall or rail, cut off where it passes you: both ends, seen.
  const stretch = (post, next, m) => {
    const ends = [post, next].map(({ x, y, z, angle }) => [x + m * Math.cos(angle), y, z - m * Math.sin(angle)]);
    if (ends[0][2] < NEAREST && ends[1][2] < NEAREST) return null;
    return ends.map((end, i) => {
      const other = ends[1 - i];
      const share = end[2] < NEAREST ? (NEAREST - end[2]) / (other[2] - end[2]) : 0;
      const [x, y, z] = end.map((part, axis) => part + (other[axis] - part) * share);
      return [eye.middle + (x * eye.reach) / z, eye.horizon + ((eye.up - y) * eye.reach) / z, eye.reach / z, x, z];
    });
  };
  const lit = (x, z, tone, extra = 0) => mix(tone * (DARK + 0.05 + lampsAt(z, x) * 1.2 + extra), HAZE, 1 - Math.exp(-z / CLEAR));

  for (let n = posts.length - 1; n >= 0; n -= 1) {
    const post = posts[n];
    const next = posts[n + 1];
    const { i, clip } = post;
    const floor = clip + 1;
    const kind = road.beside[i];
    for (const side of [-1, 1]) {
      const chance = speck(i, side + 5);

      // Behind the barrier: trees, or the last houses.
      if (kind === "houses" && i % 9 === (side > 0 ? 2 : 6)) {
        const [hx, hy, hs, wx, wz] = seen(post, side * 13, 0);
        const [w, h] = [9 * hs, 3.2 * hs];
        const left = hx - w / 2;
        const tone = lit(wx, wz, 0.42, 0.16);
        p.shape([[left - 0.4 * hs, hy - h], [left + 1.6 * hs, hy - h - 2.4 * hs], [left + w - 1.6 * hs, hy - h - 2.4 * hs], [left + w + 0.4 * hs, hy - h]], tone * 0.55, floor);
        p.rect(left, hy - h, w, h, tone, floor);
        p.rect(left + w * 0.72, hy - h - 3.4 * hs, 0.8 * hs, 1.6 * hs, tone * 0.8, floor);
        for (const [at, on] of [[0.12, chance > 0.3], [0.68, chance < 0.75]]) {
          p.rect(left + w * at, hy - h * 0.78, 1.5 * hs, 1.3 * hs, on ? 0.92 : 0.05, floor);
          p.rect(left + w * at + 0.7 * hs, hy - h * 0.78, Math.max(1, 0.1 * hs), 1.3 * hs, 0.1, floor);
        }
        p.rect(left + w * 0.44, hy - 2.1 * hs, hs, 2.1 * hs, 0.05, floor);
      } else {
        const thick = kind === "wood" ? 0.94 : kind === "open" ? 0.32 : kind === "wall" ? 0.24 : 0;
        for (let k = 0; k < (kind === "wood" ? 2 : 1); k += 1) {
          if (speck(i * 2 + k, side + 9) > thick) continue;
          const [tx, ty, ts, wx, wz] = seen(post, side * (EDGE + 1.6 + k * 4 + speck(i, side + k + 12) * (kind === "wood" ? 3 : 12)), 0);
          drawTree(p, tx, ty, (6 + speck(i + k * 7, side + 2) * 6) * ts, lit(wx, wz, 0.3), floor);
        }
      }

      // What stops you.
      const ends = next && stretch(post, next, side * EDGE);
      if (ends && ends[0][2] > 1.2) {
        const [[x, y, scale, atX, atZ], [nx, ny, ns, nextX, nextZ]] = ends;
        // Lit at each end, and evenly from one to the other.
        const span = Math.abs(nx - x) > 1 ? 1 / (nx - x) : 0;
        if (BARRIER[kind]) {
          const [tall, tone] = BARRIER[kind];
          const [shade, other] = [lit(atX, atZ, tone), lit(nextX, nextZ, tone)];
          const rough = kind === "wood" ? 0.2 : 0.5;
          p.shape([[x, y], [x, y - tall * scale], [nx, ny - tall * ns], [nx, ny]], (cx, cy) => mix(shade, other, clamp((cx - x) * span)) * (1 - rough / 2 + speck(cx >> 2, (cy >> 1) + i) * rough), floor);
          if (kind !== "wood") p.line(x, Math.min(y - tall * scale, floor), nx, Math.min(ny - tall * ns, floor), (shade + other) * 0.85);
        } else {
          const shade = lit(atX, atZ, 0.55);
          for (const rail of [0.5, 0.95]) p.shape([[x, y - rail * scale], [x, y - (rail + 0.12) * scale], [nx, ny - (rail + 0.12) * ns], [nx, ny - rail * ns]], shade, floor);
          p.rect(x - 0.08 * scale, y - 1.15 * scale, Math.max(1, 0.17 * scale), 1.15 * scale, shade * 0.85, floor);
        }
      }

      if (kind === "houses" && i % 10 === (side > 0 ? 0 : 5)) drawLamp(p, seen(post, side * 5.7, 0), side, floor);
      const [px, py, ps, wx, wz] = seen(post, side * (EDGE - 0.35), 0);
      const shine = clamp(lampsAt(wz, wx) * 4 + 0.12);
      if (road.boards[i] === side) {
        const [w, h] = [1.7 * ps, 0.9 * ps];
        const bright = mix(0.1 + shine * 0.95, HAZE, 1 - Math.exp(-wz / 260));
        p.rect(px - 0.06 * ps, py - 1.2 * ps, Math.max(1, 0.12 * ps), 1.2 * ps, bright * 0.4, floor);
        p.rect(px - w / 2, py - 2 * ps, w, h, bright, floor);
        // The arrow points the way round, away from the side it stands on.
        if (w > 5) for (let a = 0; a < h; a += 1) {
          const tip = (1 - Math.abs((a / h) * 2 - 1)) * w * 0.34;
          p.rect(px - side * (tip - w * 0.12) - (side > 0 ? w * 0.24 : 0), py - 2 * ps + a, w * 0.24, 1, 0.03, floor);
        }
      } else if (i % 5 === 0 && kind !== "houses" && kind !== "bridge") {
        p.rect(px - 0.07 * ps, py - ps, Math.max(1, 0.15 * ps), ps, lit(wx, wz, 0.85), floor);
        p.rect(px - 0.07 * ps, py - 0.92 * ps, Math.max(1, 0.15 * ps), Math.max(1, 0.2 * ps), mix(shine * 1.1, HAZE, 1 - Math.exp(-wz / 260)), floor);
      }
    }
  }
}

function drawTree(p, x, y, tall, tone, floor) {
  if (tall < 2 || x + tall * 0.3 < 0 || x - tall * 0.3 > p.width) return;
  p.rect(x - tall * 0.02, y - tall * 0.16, Math.max(1, tall * 0.04), tall * 0.17, tone * 0.5, floor);
  const rows = tall * 0.9;
  for (let j = 0; j < rows; j += 1) {
    const row = Math.floor(y - tall + j);
    if (row < 0) continue;
    if (row >= Math.min(floor, p.height)) break;
    const share = j / rows;
    const half = (0.12 + share * 0.75 + ((share * 4) % 1) * 0.25) * tall * 0.21;
    p.rect(x - half, row, half, 1, tone, floor);
    p.rect(x, row, half, 1, tone * 0.62, floor);
  }
}

function drawLamp(p, [x, y, scale, , z], side, floor) {
  const fog = Math.exp(-z / 150);
  const reach = side * 1.3 * scale;
  p.rect(x, y - 5.6 * scale, Math.max(1, 0.13 * scale), 5.6 * scale, 0.16, floor);
  p.rect(Math.min(x, x - reach), y - 5.6 * scale, Math.abs(reach), Math.max(1, 0.1 * scale), 0.16, floor);
  p.glow(x - reach, y - 5.5 * scale, Math.min(60, Math.max(3, 2.2 * scale)), 0.6 * fog, floor);
  p.rect(x - reach - 0.22 * scale, y - 5.55 * scale, Math.max(1, 0.45 * scale), Math.max(1, 0.16 * scale), 1.1, floor);
}

/** Rain meets the glass faster the faster you go. */
function drawRain(p, { middle, horizon }, speed, tick, inside) {
  const size = p.width / 320;
  for (let i = 0; i < 110 * Math.min(1.4, (p.width * p.height) / 57600); i += 1) {
    const angle = speck(i, 21) * Math.PI * 2;
    const near = (speck(i, 22) + tick * (0.02 + speed / 900) * (0.6 + speck(i, 23) * 0.5)) % 1;
    const out = 8 + near * near * 215 * Math.max(0.7, size);
    const [x, y] = [middle + Math.cos(angle) * out * 1.15, horizon + 4 + Math.sin(angle) * out * 0.8 + near * 18];
    const lamp = Math.exp(-(((y - horizon - 40) / 60) ** 2));
    const long = 2 + near * (5 + speed * 0.12);
    for (let k = 0; k < long; k += 1) p.add(x + Math.cos(angle) * k, y + Math.sin(angle) * k * 0.7 + k * 0.55, (0.08 + lamp * (inside ? 0.3 : 0.4)) * near);
  }
}

/** Water off the back wheels, and a good deal more of it when they slide. */
function drawSpray(p, eye, pose, drive, tick) {
  const [sin, cos] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
  const put = (right, up, forward, size, value) => {
    const z = pose.z + forward * cos - right * sin;
    if (z < 3) return;
    const x = eye.middle + ((pose.x + right * cos + forward * sin) * eye.reach) / z;
    const y = eye.horizon + ((eye.up - pose.ground - up) * eye.reach) / z;
    if (size > 1) p.glow(x, y, (size * eye.reach) / z / 10, value);
    else p.add(x, y, value);
  };
  const fine = Math.round(drive.spray * 44);
  const thick = Math.round(drive.slide * 30 + (drive.surface === "puddle" ? 14 : 0));
  for (let i = 0; i < fine + thick; i += 1) {
    const age = speck(i, tick);
    const right = (i % 2 ? 0.66 : -0.66) + (speck(i, tick + 3) - 0.5) * (0.4 + age * 0.9);
    put(right, age * (i < fine ? 0.5 : 0.8) * speck(i, tick + 9), -1.2 - age * 1.9, i < fine ? 1 : 2 + age * 4, i < fine ? 0.5 : 0.13);
  }
}
