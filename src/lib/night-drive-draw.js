// The road at night, as it's seen from behind the car or from the seat. Light comes from the
// headlamps, the lamps by the houses, and very little else. No React.
import { drawBody } from "./night-drive-body.js";
import { drawDash } from "./night-drive-dash.js";
import { drawPlace } from "./night-drive-places.js";
import { airOf, lightningAt } from "./night-drive-sky.js";
import { KNOCK, carOf, milesAnHour, speedOf } from "./night-drive.js";
import { HALF_ROAD, SEG, VERGE, along, findRoad, slopeAt } from "./night-drive-roads.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const NOISE = Float32Array.from({ length: 4096 }, (_, i) => {
  let h = Math.imul(i + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
});
const speck = (a, b = 0) => NOISE[(a * 157 + b * 2713) & 4095];

const SEEN = 120; // readings of road drawn
const BACK = 6.3; // metres from the camera to the car
const EDGE = HALF_ROAD + VERGE;
const TOWN = 2.5; // which way each is, in radians
const MAST = 5.1;
const DROP = -0.35; // how far the land has to fall away before you see over the edge
const BANK = 5; // metres, at its highest

/** `air` is how it looks out: see airOf. */
export const createCamera = () => ({ across: null, yaw: 0, slope: 0, roll: 0, pitch: 0, shake: 0, before: 0, tracks: [], air: airOf() });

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
  // What the tyres leave in the wet when they let go.
  if (drive.slide > 0.3 || (drive.braking && drive.ahead > 12)) camera.tracks.push([drive.at, drive.across, drive.facing]);
  while (camera.tracks.length > 120 || (camera.tracks.length && camera.tracks[0][0] < drive.at - 12)) camera.tracks.shift();
  const rough = drive.surface === "grass" ? speedOf(drive) * 0.03 : 0;
  camera.shake = still ? 0 : Math.max(camera.shake * 0.86, rough, drive.knock > KNOCK ? Math.min(5, drive.knock * 0.5) : 0);
}

const HILLS = [[14, 3, 7, 0.5, 0.05], [9, 5, 13, 0.28, 0.1]];
const LIGHTS = Array.from({ length: 46 }, (_, i) => [TOWN + (speck(i, 1) - 0.5) * 0.55, 1 + speck(i, 2) * 8]);

/** The sky, the hills behind and what shines on them, turned the way the camera faces. */
function drawFar(p, { middle, horizon, reach }, facing, drive, still, air) {
  const { width, level } = p;
  const foot = Math.min(p.height, Math.ceil(horizon + 3));
  for (let y = 0; y < p.height; y += 1) {
    const tone = y < foot ? mix(air.top, air.low, clamp(y / (horizon + 4)) ** 1.6) : air.dark * (0.26 + 0.6 * Math.exp((foot - y) / 14)) + air.snow * 0.16; // fields, going dark towards you
    level.fill(tone, y * width, (y + 1) * width);
  }
  const across = (bearing) => {
    const turn = ((((bearing - facing + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    return Math.abs(turn) < 1.2 ? middle + Math.tan(turn) * reach : null;
  };
  if (air.sun > 0.01) {
    const x = across(air.sunAt);
    if (x !== null) p.glow(x, horizon + 6, reach * 0.75, air.sun);
  }
  if (air.stars > 0.1) for (let i = 0; i < 230; i += 1) {
    const x = across(i * 0.02733 * (1 + speck(i, 41)));
    const twinkle = still || i % 7 ? 1 : 0.5 + 0.5 * Math.sin(drive.ticks * 0.05 + i);
    if (x !== null) p.add(x, horizon * (0.02 + speck(i, 42) * 0.86), air.stars * (0.3 + speck(i, 43) ** 2 * 0.8) * twinkle);
  }
  if (air.moon > 0.05) {
    const x = across(3.4);
    if (x !== null) {
      p.glow(x, horizon * 0.34, 46, 0.3 * air.moon);
      p.disc(x, horizon * 0.34, 6, 0.93 * air.moon);
      p.disc(x - 2, horizon * 0.34 - 1, 1, 0.7 * air.moon);
      p.set(x + 2, horizon * 0.34 + 2, 0.7 * air.moon);
    }
  }
  if (air.flash > 0.5 && !still) {
    // Lightning, now and then: the whole sky, and the fork itself.
    const bolt = lightningAt(drive.ticks);
    if (bolt) {
      const { since, place } = bolt;
      const bright = (since < 4 || (since > 7 && since < 10) ? 0.3 : 0.1) * air.flash;
      for (let i = 0; i < foot * width; i += 1) level[i] += bright;
      let x = across(place * Math.PI * 2);
      if (x !== null && since < 10) for (let y = 0; y < horizon; y += 1) {
        x += (speck(y >> 2, Math.floor(place * 999)) - 0.5) * 3;
        p.rect(x, y, 2, 1, 1);
      }
    }
  }
  for (let i = 0; i < 9; i += 1) {
    const x = across(i * 0.7 + speck(i, 5) * 0.4 + (still ? 0 : drive.ticks * 0.00006));
    if (x === null) continue;
    const y = horizon * (0.1 + speck(i, 6) * 0.45);
    const size = 9 + speck(i, 7) * 12;
    for (let k = 0; k < 4; k += 1) p.disc(x + k * size * 0.7, y + Math.abs(k - 1.5) * 2, size * (k % 3 ? 0.62 : 0.42), mix(air.top, air.low, 0.36));
  }
  for (const [tall, slow, quick, share, tone] of HILLS) {
    for (let x = 0; x < width; x += 1) {
      const bearing = facing + Math.atan((x - middle) / reach);
      const top = horizon + 2 - tall * (0.75 + Math.sin(bearing * slow + share * 9) * 0.45 + Math.sin(bearing * quick) * 0.2);
      for (let y = Math.max(0, Math.floor(top)); y < foot; y += 1) level[y * width + x] = mix(tone * 0.6 + 0.035, air.haze, air.clear < 90 ? 0.8 : 0.12 + air.dark * 0.5) + air.snow * 0.08;
    }
  }
  for (const [bearing, up] of LIGHTS) {
    const x = across(bearing);
    if (x !== null && air.clear > 90) p.set(x, horizon - up, 0.62);
  }
  const x = across(MAST);
  if (x === null || air.clear < 90 || drive.road === "mast") return;
  for (let j = 0; j < 34; j += 1) for (const side of [-1, 1]) p.set(x + side * j * 0.11, horizon - 44 + j, air.top + 0.1);
  if (still || drive.ticks % 100 < 60) {
    p.glow(x, horizon - 45, 6, 0.5);
    p.set(x, horizon - 45, 1);
  }
}

/** Draws one frame into `p`. `look`: { inside, still, radio, others: [{ car, at, across, facing, faint, name }] }. `bare` leaves out the numbers. */
export function drawDrive(p, drive, camera, { inside = false, still = false, radio = null, others = [], bare = false } = {}) {
  const { width, height, level } = p;
  const { air } = camera;
  const road = findRoad(drive.road);
  const speed = speedOf(drive);
  const tick = still ? 0 : drive.ticks;
  const car = carOf(drive.car);
  const wide = Math.min(1.25, Math.sqrt(width / 320), (height / 180) * 1.05);
  const reach = (inside ? 186 : 174 - (still ? 0 : Math.min(26, speed * 0.55))) * wide;
  const jolt = camera.shake * (speck(drive.ticks) - 0.5);
  const horizon = height * (inside ? 0.385 : 0.36) + clamp(camera.slope * reach * 0.8, -26, 26) + (inside ? camera.pitch * reach : 0) + jolt;
  const yaw = inside ? drive.facing : camera.yaw;
  // Behind the car, the way the camera looks, and never on the far side of a wall.
  const from = drive.at - (inside ? 0 : BACK * Math.cos(yaw));
  const across = inside ? drive.across - 0.3 : clamp(camera.across - BACK * Math.sin(yaw), 0.4 - EDGE, EDGE - 0.4);
  const base = along(road, road.height, from);
  const up = Math.max(base, inside ? 0 : along(road, road.height, drive.at) - 0.3) + (inside ? car.eye : 2.85 + clamp((car.tall - 1.46) * 1.7, 0, 1.2));
  const eye = { middle: width / 2, horizon, reach, up };
  const start = ((from % road.length) + road.length) % road.length;
  const first = Math.floor(start / SEG);
  const facing = road.heading[first] + road.bend[first] * (start % SEG) + yaw;
  drawFar(p, eye, facing, drive, still, air);
  // Over the edge: the valley floor, with somebody's light on here and there.
  const bearings = Int32Array.from({ length: width }, (_, column) => Math.floor((facing + Math.atan((column - eye.middle) / reach)) * 150));
  const level0 = Math.round(horizon);
  const [near0, far0] = [air.dark * 0.26 + air.snow * 0.12, air.dark * 1.13 + air.snow * 0.1];
  const valley = (row, column) => {
    const down = row - level0;
    return down > 1 && down < 30 && air.clear > 90 && speck(bearings[column], down) > 0.992 ? 0.85 : mix(near0 + far0 * Math.exp(-down / 9), air.haze, air.clear < 90 ? 0.7 : 0);
  };
  const lie = air.dark * 0.45 + 0.01;
  const river = (row, column) => mix(lie + speck(column >> 3, row + (tick >> 3)) * 0.06 + (speck(column >> 2, row * 3 + (tick >> 2)) > 0.985 ? 0.3 : 0), air.haze, air.clear < 90 ? 0.6 : 0);
  // The sea takes whatever light the sky has, in lines that move.
  const moonAt = eye.middle + Math.tan(clamp(((3.4 - facing + Math.PI * 9) % (Math.PI * 2)) - Math.PI, -1.4, 1.4)) * reach;
  const sea = (row, column) => {
    const down = Math.max(1, row - level0);
    const swell = speck((column + (row & 1) * 5) >> 3, row * 5 + (tick >> 4));
    const path = air.moon * 0.55 * Math.exp(-(((column - moonAt) / (5 + down * 0.5)) ** 2)) * (swell > 0.45 ? 1 : 0.2);
    return mix(air.low * 0.5 * Math.exp(-down / 26) + lie + (swell > 0.8 ? 0.05 + air.low * 0.12 : 0) + path, air.haze, air.clear < 90 ? 0.75 : 0.1);
  };

  // Where the car is from here, and where its lamps point.
  const carAngle = inside ? 0 : drive.facing - yaw;
  const gap = drive.at - from;
  const offset = inside ? 0 : drive.across - across;
  const carX = inside ? 0.3 : offset * Math.cos(yaw) - gap * Math.sin(yaw);
  const carZ = inside ? 0 : gap * Math.cos(yaw) + offset * Math.sin(yaw);
  const aim = Math.tan(clamp(carAngle, -1.1, 1.1));
  const lampZ = carZ + 1.6;
  const beams = drive.lamps.map((works, i) => works && [carX + (i ? 0.55 : -0.55), i ? 0.022 : -0.022]);
  /** How much of the headlamps falls at a depth and distance across. */
  const lampsAt = (z, x) => {
    const away = z - lampZ;
    if (away < 0) return 0;
    const spread = (2.5 + away * 0.27) * car.spread;
    const fall = 1.4 * Math.exp(-away / 34) * Math.min(1, away / 3 + 0.22);
    let sum = 0;
    for (const beam of beams) if (beam) sum += Math.exp(-(((x - beam[0] - (aim + beam[1]) * away) / spread) ** 2));
    // Lights on the roof reach much further, and no wall can break them.
    const far = car.row ? car.row * Math.exp(-away / 95) * Math.min(1, away / 14) * Math.exp(-(((x - carX - aim * away) / (2 + away * 0.13)) ** 2)) : 0;
    return sum * fall * car.beam + far;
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
      const paved = road.beside[i] === "houses" || road.beside[i] === "street";
      const flat = road.beside[i] === "field";
      const falls = road.land.map((side) => side[i] < DROP);
      const over = road.sea.map((side) => (side[i] ? sea : road.beside[i] === "bridge" ? river : valley));
      const pooled = air.wet > 0.6 ? pool : null;
      for (let row = top; row < Math.min(clip, Math.ceil(before.row)); row += 1) {
        const share = clamp((row - now.row) / (before.row - now.row));
        const near = mix(now.near, before.near, share);
        const far = 1 / near;
        const centre = mix(now.column, before.column, share);
        const metre = reach * near;
        const place = mix(metres, before.metres + (metres < before.metres ? -road.length : 0), share);
        const fog = 1 - Math.exp(-far / air.clear);
        const away = far - lampZ;
        const spread = 1 / (2.5 + away * 0.27);
        const fall = away > 0 ? 1.4 * Math.exp(-away / 34) * Math.min(1, away / 3 + 0.22) : 0;
        const [left, right] = beams.map((beam) => (beam ? beam[0] + (aim + beam[1]) * away : null));
        const ripple = 0.82 + 0.3 * Math.sin(place * 2.1 + tick * 0.2) * speck(row, tick >> 1);
        // Street lamps stand every forty metres, turn about on each side.
        const under = paved ? [0, 20].map((lamp) => Math.exp(-(((((place + lamp) % 40) - 20) / 7) ** 2))) : null;
        for (let column = 0, at = row * width; column < width; column += 1, at += 1) {
          const aside = (column - centre) / metre;
          const m = aside / slant;
          const side = Math.abs(m);
          if (side > EDGE && falls[m > 0 ? 1 : 0]) {
            level[at] = over[m > 0 ? 1 : 0](row, column);
            continue;
          }
          const spot = place + aside * lean;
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
            light *= mix(1, ripple * 1.05, Math.min(1, air.wet));
            // Two lanes worn smooth, and here and there a square of newer tar.
            const worn = Math.abs(side - 2.1);
            if (worn > 0.6 && worn < 1) tone -= 0.05;
            if (speck(Math.floor(spot / 7), m > 0 ? 3 : 4) > 0.9 && side > 0.7 && side < 3.4) tone *= 0.72;
            if (side < 0.1 && ((spot % 9) + 9) % 9 < 4.2) tone = 0.95;
            else if (side > 3.98 && side < 4.13) tone = 0.88;
            if (air.snow > 0.05) tone = mix(tone, worn < 0.62 ? 0.36 + speck(Math.floor(m * 6), Math.floor(spot * 2)) * 0.1 : 0.66 + speck(Math.floor(m * 7), Math.floor(spot * 3)) * 0.12, air.snow * (tone > 0.8 ? 0.55 : 0.92));
            if (pooled) {
              const [a, b] = [(((spot - pool.at + road.length * 1.5) % road.length) - road.length / 2) / pool.long, (m - pool.across) / pool.wide];
              const wet = a * a + b * b;
              if (wet < 1) tone = wet > 0.8 ? 0.6 : 0.82 - speck(Math.floor(m * 5), (tick >> 2) + row) * 0.4;
            }
            if (spot > 0 && spot < 2) tone = (Math.floor(m + 20) + Math.floor(spot)) % 2 ? 0.95 : 0.08;
          } else if (flat) tone = side < 4.9 ? 0.24 : 0.12 + speck(Math.floor(m * 5), Math.floor(spot * 3)) * 0.12;
          else if (paved && side < 6.2) tone = side < 4.55 ? 0.6 : 0.36 + (Math.floor(spot) % 3 ? 0 : 0.05);
          else tone = (trees ? 0.13 : 0.16) + speck(Math.floor(m * 7), Math.floor(spot * 4)) * 0.1 + speck(Math.floor(m * 1.6), Math.floor(spot * 0.8)) * 0.05;
          if (air.snow > 0.05 && side >= HALF_ROAD) tone = mix(tone, 0.78 + speck(Math.floor(m * 5), Math.floor(spot * 3)) * 0.14, air.snow * 0.92);
          let shown = tone * (air.dark + light * (1 - air.snow * 0.5));
          if (under) shown += tone * 0.65 * under[m > 0 ? 1 : 0] * Math.exp(-(((side - 4.6) / 3) ** 2));
          level[at] = mix(shown, air.haze + light * (air.clear < 90 ? 0.22 : 0.05), fog);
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

  if (!inside) drawTracks(p, eye, camera.tracks, { from, across, yaw, ground: base });
  // The other cars. One that's only remembered can be seen through, and touches nothing.
  const cars = others.flatMap((one) => {
    const lead = one.at - drive.at + gap;
    if (lead < 2.5 || lead > 330) return [];
    const partly = SEG - (start % SEG);
    const n = 3 + (lead < partly ? 0 : 1 + Math.floor((lead - partly) / SEG));
    const post = posts[n];
    if (!post) return [];
    const on = lead < partly ? lead : (lead - partly) % SEG;
    const [sin, cos] = [Math.sin(post.angle), Math.cos(post.angle)];
    const [x, z] = [post.x + sin * on + one.across * cos, post.z + cos * on - one.across * sin];
    if (z < 2.4 || Math.abs(x) > z * 3) return [];
    const there = { x, z, ground: along(road, road.height, one.at), yaw: post.angle + road.bend[post.i] * on + one.facing, roll: 0, pitch: 0, steer: 0, light: 0.35 + lampsAt(z, x) * 0.5 + air.dark * 0.4, braking: Boolean(one.braking), reversing: false };
    return [{ n, lead, draw: () => drawOther(p, one, eye, there, post.clip, Math.exp(-z / (air.clear * 1.6))) }];
  }).sort((a, b) => b.lead - a.lead);
  // Whatever is between you and your own car is drawn after it.
  const beyond = inside ? cars : cars.filter(({ lead }) => lead >= gap - 1);
  drawBeside(p, road, eye, posts, { lampsAt, tick, cars: beyond, air });
  if (!still && air.rain > 0.05) drawRain(p, eye, speed, tick, inside, air.rain);
  if (!still && air.snow > 0.05) drawSnow(p, eye, speed, tick, air.snow);
  // What falls on the car itself from the lamps it passes under.
  const passing = road.beside[Math.floor(drive.at / SEG) % road.count] .match(/houses|street/)
    ? [0, 20].reduce((sum, lamp) => sum + Math.exp(-(((((drive.at + lamp) % 40) - 20) / 8) ** 2)), 0) : 0;
  if (inside) drawDash(p, drive, { radio, still, passing, air });
  else {
    const ground = along(road, road.height, drive.at);
    const pose = { x: carX, z: carZ, ground, yaw: carAngle, roll: camera.roll, pitch: camera.pitch, steer: drive.wheel, light: 0.35 + Math.min(0.6, air.dark * 0.6) + passing * 0.5, braking: drive.braking && drive.moved, reversing: drive.ahead < -0.3, tick: still ? null : drive.ticks };

    drawSpray(p, eye, pose, drive, tick, air);
    drawBody(p, drive.car, eye, pose);
    for (const near of cars) if (!beyond.includes(near)) near.draw();
    if (air.wet > 0.3) drawShine(p, eye, pose, tick, Math.min(1.2, air.wet));
    if (bare) return;
    drawClimb(p, road, drive.at);
    const miles = String(milesAnHour(drive));
    p.text(width - 7 - miles.length * 12, height - 21, miles, 0.02, 3);
    p.text(width - 8 - miles.length * 12, height - 22, miles, 1, 3);
  }
}

const NEAREST = 0.6; // metres; nothing closer is drawn
const BARRIER = { field: [0.5, 0.2], street: [0.14, 0.5], wall: [0.95, 0.42], bridge: [1.05, 0.6], houses: [0.6, 0.45], wood: [0.55, 0.16] };

/** The hill from the side, all the way round, and how far up it you are. It shares the speed's baseline. */
function drawClimb(p, road, at) {
  const [wide, tall, left, foot] = [84, 14, 8, p.height - 8];
  const now = ((((at % road.length) + road.length) % road.length) / road.length) * (wide - 1);
  const top = (x) => foot - ((road.height[Math.floor((x / wide) * road.count)] - road.low) / Math.max(20, road.high - road.low)) * tall;
  for (let x = 0; x < wide; x += 1) {
    const y = Math.round(top(x));
    p.rect(left + x, y - 1, 1, 3, 0.02);
    p.set(left + x, y, x <= now ? 0.95 : 0.42);
  }
  const y = Math.round(top(Math.floor(now)));
  p.rect(left + now - 2, y - 3, 6, 6, 0.02);
  p.rect(left + now - 1, y - 2, 4, 4, 1);
}

/** Another car, hidden below the row `floor` where the road drops away, and dimmer through thick air. */
let under = new Float32Array(0);
function drawOther(p, { car, faint, name }, eye, pose, floor, seen) {
  if (under.length !== p.level.length) under = new Float32Array(p.level.length);
  under.set(p.level);
  drawBody(p, car, eye, pose);
  const share = faint ? 0.5 : 0.25 + seen * 0.75;
  const edge = Math.max(0, Math.min(p.height, Math.ceil(floor) + 1)) * p.width;
  for (let i = 0; i < edge; i += 1) p.level[i] = mix(under[i], Math.min(1, p.level[i]), share);
  p.level.set(under.subarray(edge), edge);
  if (!name) return;
  const words = name.toUpperCase().slice(0, 12);
  const x = eye.middle + (pose.x * eye.reach) / pose.z - words.length * 2;
  const y = eye.horizon + ((eye.up - pose.ground - carOf(car).tall - 0.45) * eye.reach) / pose.z - 5;
  p.rect(x - 2, y - 2, words.length * 4 + 3, 9, 0.02);
  p.text(x, y, words, 0.95);
}

/** Marks in the wet, where the tyres let go. */
function drawTracks(p, eye, tracks, { from, across, yaw, ground }) {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  for (const [at, out, facing] of tracks) {
    for (const wheel of [-0.66, 0.66]) {
      const [on, over] = [at - from - 1.1 * Math.cos(facing) - wheel * Math.sin(facing), out - across - 1.1 * Math.sin(facing) + wheel * Math.cos(facing)];
      const z = on * cos + over * sin;
      if (z < 1.2) continue;
      const x = eye.middle + ((over * cos - on * sin) * eye.reach) / z;
      const y = Math.floor(eye.horizon + ((eye.up - ground) * eye.reach) / z);
      for (let k = -1; k < 3; k += 1) p.add(x + k, y, k < 2 ? 0.05 : 0.02);
    }
  }
}

/** The back lamps on the wet road: two long smears that come and go. */
function drawShine(p, eye, pose, tick, wet) {
  const [sin, cos] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
  for (const side of [-0.56, 0.56]) {
    const z = pose.z - 1.95 * cos - side * sin;
    if (z < 1) continue;
    const x = eye.middle + ((pose.x + side * cos - 1.95 * sin) * eye.reach) / z;
    const y = eye.horizon + ((eye.up - pose.ground) * eye.reach) / z;
    const long = pose.braking ? 34 : 22;
    for (let j = 0; j < long; j += 1) {
      const wide = 3 + speck(j, tick >> 2) * 4;
      for (let k = -wide; k < wide; k += 1) p.add(x + k, y + j, wet * (pose.braking ? 0.42 : 0.17) * (1 - j / long) * (0.4 + speck(j, tick >> 1)));
    }
  }
}

/** Everything that stands up, far to near: banks, walls, fences, trees, wires, posts, arrow boards, houses and landmarks. */
function drawBeside(p, road, eye, posts, { lampsAt, tick, cars, air }) {
  const seen = (post, m, up) => {
    const [x, z] = [post.x + m * Math.cos(post.angle), post.z - m * Math.sin(post.angle)];
    if (z < NEAREST) return [-9999, 0, 0, x, z]; // behind you
    return [eye.middle + (x * eye.reach) / z, eye.horizon + ((eye.up - post.y - up) * eye.reach) / z, eye.reach / z, x, z];
  };
  // A stretch of wall or rail, cut off where it passes you: both ends, seen.
  const stretch = (post, next, m, up = 0, nextUp = up) => {
    const ends = [post, next].map(({ x, y, z, angle }, i) => [x + m * Math.cos(angle), y + (i ? nextUp : up), z - m * Math.sin(angle)]);
    if (ends[0][2] < NEAREST && ends[1][2] < NEAREST) return null;
    return ends.map((end, i) => {
      const other = ends[1 - i];
      const share = end[2] < NEAREST ? (NEAREST - end[2]) / (other[2] - end[2]) : 0;
      const [x, y, z] = end.map((part, axis) => part + (other[axis] - part) * share);
      return [eye.middle + (x * eye.reach) / z, eye.horizon + ((eye.up - y) * eye.reach) / z, eye.reach / z, x, z];
    });
  };
  const lit = (x, z, tone, extra = 0) => {
    const full = tone * (air.dark + 0.06 + lampsAt(z, x) * 1.2 + extra);
    // Close up, a wall is bright but you can still see its stones.
    return mix(full > 0.6 ? 0.6 + (full - 0.6) * 0.25 : full, air.haze, 1 - Math.exp(-z / air.clear));
  };

  let wire = null; // the top of the last telegraph pole
  for (let n = posts.length - 1; n >= 0; n -= 1) {
    const post = posts[n];
    const next = posts[n + 1];
    for (const car of cars) if (car.n === n) car.draw();
    const { i, clip } = post;
    const floor = clip + 1;
    const kind = road.beside[i];
    for (const side of [-1, 1]) {
      const chance = speck(i, side + 5);
      const which = side > 0 ? 1 : 0;
      const land = road.land[which][i];
      const bank = Math.max(0, land) * BANK;

      // Behind the barrier: trees, or the last houses.
      if (kind === "houses" && i % 9 === (side > 0 ? 2 : 6)) {
        const [hx, hy, hs, wx, wz] = seen(post, side * 13, 0);
        const [w, h] = [9 * hs, 3.2 * hs];
        const left = hx - w / 2;
        const tone = lit(wx, wz, 0.42, 0.16);
        p.shape([[left - 0.4 * hs, hy - h], [left + 1.6 * hs, hy - h - 2.4 * hs], [left + w - 1.6 * hs, hy - h - 2.4 * hs], [left + w + 0.4 * hs, hy - h]], tone * 0.55, floor);
        p.rect(left, hy - h, w, h, tone, floor);
        p.rect(left + w * 0.72, hy - h - 3.4 * hs, 0.8 * hs, 1.6 * hs, tone * 0.8, floor);
        for (const [at, on] of [[0.12, chance < air.lit], [0.68, speck(i, side + 6) < air.lit]]) {
          p.rect(left + w * at, hy - h * 0.78, 1.5 * hs, 1.3 * hs, on ? 0.92 : 0.05, floor);
          p.rect(left + w * at + 0.7 * hs, hy - h * 0.78, Math.max(1, 0.1 * hs), 1.3 * hs, 0.1, floor);
        }
        p.rect(left + w * 0.44, hy - 2.1 * hs, hs, 2.1 * hs, 0.05, floor);
      } else if (kind === "street") {
        if (next) drawFront(p, eye, stretch(post, next, side * (EDGE + 1.6)), i, side, lit, floor, air);
      } else if (kind === "field") {
        // Edge lights, and the grass beyond them.
        if (i % 4 === 0) {
          const [lx, ly, ls, , lz] = seen(post, side * (EDGE - 0.5), 0.25);
          if (ls) {
            p.glow(lx, ly, Math.max(2, Math.min(16, 0.6 * ls)), 0.5 * Math.exp(-lz / air.clear), floor);
            p.rect(lx - 0.08 * ls, ly - 0.1 * ls, Math.max(1, 0.18 * ls), Math.max(1, 0.18 * ls), 1, floor);
          }
        }
      } else if (!road.sea[which][i] && (land > DROP || kind !== "bridge")) {
        const thick = kind === "wood" ? 0.94 : kind === "open" ? 0.32 : kind === "wall" ? 0.24 : 0;
        for (let k = 0; k < (kind === "wood" ? 2 : 1); k += 1) {
          if (speck(i * 2 + k, side + 9) > thick) continue;
          const out = EDGE + 1.6 + bank * 0.5 + k * 4 + speck(i, side + k + 12) * (kind === "wood" ? 3 : 12);
          const falls = land < DROP;
          const [tx, ty, ts, wx, wz] = seen(post, side * out, falls ? -5 : bank);
          // Down a drop only the tops show, over the edge of the road.
          const lip = falls ? ty - 5 * ts + (eye.up - post.y) * ts * (out / EDGE - 1) : Infinity;
          drawTree(p, tx, ty, (6 + speck(i + k * 7, side + 2) * 6) * ts, lit(wx, wz, 0.3), Math.min(floor, Math.ceil(lip)));
        }
      }
      if (kind === "wall" && speck(i, side + 31) > 0.84) {
        const spot = seen(post, side * (EDGE + 2.5 + chance * 9), bank);
        drawPlace(p, "sheep", spot, lit(spot[3], spot[4], 0.4), floor, clamp(lampsAt(spot[4], spot[3]) * 7), chance > 0.5 ? 1 : -1, tick);
      }
      for (const { kind: what, out } of road.landmarks[i] ?? []) {
        if (Math.sign(out) !== side) continue;
        const spot = seen(post, out, 0);
        drawPlace(p, what, spot, lit(spot[3], spot[4], 0.42, 0.1), floor, 0, 1, tick);
      }

      // The hill itself, where the road is cut into it.
      if (next && bank > 0.4) {
        const over = Math.max(0, road.land[which][next.i]) * BANK;
        const foot = stretch(post, next, side * EDGE);
        const crest = stretch(post, next, side * (EDGE + 0.6 + bank * 0.35), bank, over);
        if (foot && crest) {
          const [near, far] = foot;
          const span = Math.abs(far[0] - near[0]) > 1 ? 1 / (far[0] - near[0]) : 0;
          const [shade, other] = [lit(near[3], near[4], 0.34), lit(far[3], far[4], 0.34)];
          const grain = Math.max(1, Math.round(near[2] / 7));
          p.shape([near, far, crest[1], crest[0]].map(([cx, cy]) => [cx, cy]), (cx, cy) => mix(shade, other, clamp((cx - near[0]) * span)) * (0.55 + speck(Math.floor((cx + cy * 0.6) / grain / 2), Math.floor(cy / grain) + i) * 0.8), floor);
          p.line(crest[0][0], Math.min(crest[0][1], floor), crest[1][0], Math.min(crest[1][1], floor), (shade + other) * 0.8);
        }
      }

      // What stops you.
      const ends = next && stretch(post, next, side * EDGE);
      if (ends && ends[0][2] > 1.2 && (BARRIER[kind] || bank < 1)) {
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

      // Telegraph poles, on the left, with the wire hanging between them.
      if (side < 0 && i % 10 === 3) {
        const top = land > DROP && kind !== "bridge" && kind !== "wood" && kind !== "street" && kind !== "field" ? seen(post, -(EDGE + 1.2 + bank * 0.4), bank + 6.4) : null;
        if (top && top[2]) {
          const shade = lit(top[3], top[4], 0.26);
          p.rect(top[0], top[1], Math.max(1, 0.16 * top[2]), 6.4 * top[2], shade, floor);
          p.rect(top[0] - 0.6 * top[2], top[1] + 0.3 * top[2], 1.3 * top[2], Math.max(1, 0.1 * top[2]), shade, floor);
          if (wire) for (let k = 0; k < 8; k += 1) {
            const hang = (share) => [mix(wire[0], top[0], share), mix(wire[1], top[1], share) + 0.35 * top[2] + Math.sin(share * Math.PI) * mix(wire[2], top[2], share) * 0.7];
            p.line(...hang(k / 8), ...hang((k + 1) / 8), 0.028);
          }
        }
        wire = top && top[2] ? top : null;
      }

      if ((kind === "houses" || kind === "street") && i % 10 === (side > 0 ? 0 : 5)) drawLamp(p, seen(post, side * 5.7, 0), side, floor, tick, air);
      // Cats' eyes, down the middle, further than the lamps themselves can show you.
      if (side < 0 && i % 2 === 0) {
        const [ex, ey, es, wx, wz] = seen(post, 0, 0.03);
        const shine = clamp(lampsAt(wz, wx) * 9);
        if (es && shine > 0.12) p.rect(ex - 0.06 * es, ey - 1, Math.max(1, 0.12 * es), Math.max(1, 0.06 * es), shine, floor);
      }
      const [px, py, ps, wx, wz] = seen(post, side * (EDGE - 0.35), 0);
      const shine = clamp(lampsAt(wz, wx) * 4 + 0.12);
      if (road.boards[i] === side) {
        const [w, h] = [1.7 * ps, 0.9 * ps];
        const bright = mix(0.1 + shine * 0.95, air.haze, 1 - Math.exp(-wz / 260));
        p.rect(px - 0.06 * ps, py - 1.2 * ps, Math.max(1, 0.12 * ps), 1.2 * ps, bright * 0.4, floor);
        p.rect(px - w / 2, py - 2 * ps, w, h, bright, floor);
        // The arrow points the way round, away from the side it stands on.
        if (w > 5) for (let a = 0; a < h; a += 1) {
          const tip = (1 - Math.abs((a / h) * 2 - 1)) * w * 0.34;
          p.rect(px - side * (tip - w * 0.12) - (side > 0 ? w * 0.24 : 0), py - 2 * ps + a, w * 0.24, 1, 0.03, floor);
        }
      } else if (i % 5 === 0 && kind !== "houses" && kind !== "street" && kind !== "field" && kind !== "bridge") {
        p.rect(px - 0.07 * ps, py - ps, Math.max(1, 0.15 * ps), ps, lit(wx, wz, 0.85), floor);
        p.rect(px - 0.07 * ps, py - 0.92 * ps, Math.max(1, 0.15 * ps), Math.max(1, 0.2 * ps), mix(shine * 1.1, air.haze, 1 - Math.exp(-wz / 260)), floor);
      }
    }
  }
}

/** Four metres of a street: a shop below, windows above, and everyone's lamp out but one or two. */
function drawFront(p, eye, ends, i, side, lit, floor, air) {
  if (!ends) return;
  const [[x, y, scale, atX, atZ], [nx, ny, ns, nextX, nextZ]] = ends;
  if (Math.abs(nx - x) < 0.5 || Math.max(x, nx) < 0 || Math.min(x, nx) > p.width) return;
  const block = Math.floor(i / 5);
  const floors = 2 + Math.floor(speck(block, side + 71) * 3);
  const tall = 3.4 + floors * 2.8;
  const tone = 0.26 + speck(block, side + 72) * 0.26;
  const [shade, other] = [lit(atX, atZ, tone, 0.05), lit(nextX, nextZ, tone, 0.05)];
  const shop = speck(block, side + 73) > 0.45;
  const open = shop && speck(block, side + 74) < 0.25 + air.lit * 0.4;
  p.shape([[x, y], [x, y - tall * scale], [nx, ny - tall * ns], [nx, ny]], (cx, cy) => {
    const share = clamp((cx - x) / (nx - x));
    const size = mix(scale, ns, share);
    const u = clamp((share * ns) / size); // how far along it really is, seen at a slant
    const up = (mix(y, ny, share) - cy) / size;
    const wall = mix(shade, other, share);
    if (up > tall - 0.35) return wall * 1.35;
    if (up < 3) {
      if (!shop) return u > 0.4 && u < 0.66 && i % 5 === 2 && up < 2.2 ? 0.04 : wall * 0.9;
      if (up > 2.4) return wall * 1.5;
      return up > 0.6 && u > 0.08 && u < 0.92 ? (open ? 0.86 : 0.07) : wall * 0.7;
    }
    const level = Math.floor((up - 3) / 2.8);
    const v = ((up - 3) / 2.8) % 1;
    if (v < 0.22 || v > 0.8 || u < 0.28 || u > 0.72) return wall;
    if (size > 7 && Math.abs(u - 0.5) < 0.03) return wall * 0.6;
    return speck(i * 3 + level, side + 75) < air.lit * 0.42 ? 0.88 : 0.05 + air.low * 0.16;
  }, floor);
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

function drawLamp(p, [x, y, scale, , z], side, floor, tick, air) {
  // Its light again in the wet road, as far down as it is up.
  if (scale > 1 && air.wet > 0.3) for (let j = 1; j < Math.min(90, 6 * scale); j += 1) {
    const wide = Math.max(1, (0.12 + speck(j, tick >> 2) * 0.3) * scale);
    for (let k = -wide; k < wide; k += 1) p.add(x - side * 2 * scale + k, y + j, 0.2 * Math.exp(-z / 90) * (0.3 + speck(j, 7)) * (j / (6 * scale)));
  }
  const fog = Math.exp(-z / Math.min(150, air.clear * 1.5));
  const reach = side * 1.3 * scale;
  p.rect(x, y - 5.6 * scale, Math.max(1, 0.13 * scale), 5.6 * scale, 0.16, floor);
  p.rect(Math.min(x, x - reach), y - 5.6 * scale, Math.abs(reach), Math.max(1, 0.1 * scale), 0.16, floor);
  p.glow(x - reach, y - 5.5 * scale, Math.min(60, Math.max(3, 2.2 * scale)), 0.6 * fog, floor);
  p.rect(x - reach - 0.22 * scale, y - 5.55 * scale, Math.max(1, 0.45 * scale), Math.max(1, 0.16 * scale), 1.1, floor);
}

/** Rain meets the glass faster the faster you go. */
function drawRain(p, { middle, horizon }, speed, tick, inside, hard) {
  const size = p.width / 320;
  for (let i = 0; i < 110 * hard * Math.min(1.4, (p.width * p.height) / 57600); i += 1) {
    const angle = speck(i, 21) * Math.PI * 2;
    const near = (speck(i, 22) + tick * (0.02 + speed / 900) * (0.6 + speck(i, 23) * 0.5)) % 1;
    const out = 8 + near * near * 215 * Math.max(0.7, size);
    const [x, y] = [middle + Math.cos(angle) * out * 1.15, horizon + 4 + Math.sin(angle) * out * 0.8 + near * 18];
    const lamp = Math.exp(-(((y - horizon - 40) / 60) ** 2));
    const long = 2 + near * (5 + speed * 0.12);
    for (let k = 0; k < long; k += 1) p.add(x + Math.cos(angle) * k, y + Math.sin(angle) * k * 0.7 + k * 0.55, (0.08 + lamp * (inside ? 0.3 : 0.4)) * near);
  }
}

/** Snow comes at you slowly until you go quickly. */
function drawSnow(p, { middle, horizon }, speed, tick, thick) {
  for (let i = 0; i < 150 * thick * Math.min(1.4, (p.width * p.height) / 57600); i += 1) {
    const angle = speck(i, 61) * Math.PI * 2;
    const near = (speck(i, 62) + tick * (0.0035 + speed / 1500) * (0.6 + speck(i, 63) * 0.6)) % 1;
    const out = 6 + near ** 1.7 * p.width * 0.68;
    const x = middle + Math.cos(angle) * out + Math.sin(tick * 0.03 + i) * 3 * near;
    const y = horizon + Math.sin(angle) * out * 0.7 + near * 26;
    p.rect(x, y, near > 0.75 ? 2 : 1, near > 0.75 ? 2 : 1, 0.35 + near * 0.6);
  }
}

/** Water off the back wheels, and a good deal more of it when they slide. */
function drawSpray(p, eye, pose, drive, tick, { wet, snow }) {
  const [sin, cos] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
  const put = (right, up, forward, size, value) => {
    const z = pose.z + forward * cos - right * sin;
    if (z < 3) return;
    const x = eye.middle + ((pose.x + right * cos + forward * sin) * eye.reach) / z;
    const y = eye.horizon + ((eye.up - pose.ground - up) * eye.reach) / z;
    if (size > 1) p.glow(x, y, (size * eye.reach) / z / 10, value);
    else p.add(x, y, value);
  };
  const fine = Math.round(drive.spray * 44 * Math.min(1, wet + snow));
  const thick = Math.round(drive.slide * 30 + (drive.surface === "puddle" ? 14 : 0));
  for (let i = 0; i < fine + thick; i += 1) {
    const age = speck(i, tick);
    const right = (i % 2 ? 0.66 : -0.66) + (speck(i, tick + 3) - 0.5) * (0.4 + age * 0.9);
    put(right, age * (i < fine ? 0.5 : 0.8) * speck(i, tick + 9), -1.2 - age * 1.9, i < fine ? 1 : 2 + age * 4, i < fine ? 0.5 : 0.13);
  }
}
