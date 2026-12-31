// The road at night, as it's seen from behind the car or from the seat. Light comes from the
// headlamps, the lamps by the houses, and very little else. No React.
import { drawBody, seatOver } from "./night-drive-body.js";
import { drawDash } from "./night-drive-dash.js";
import { drawStrip, stripTall } from "./night-drive-strip.js";
import { crossingTone, drawField, fieldOf, fieldTone } from "./night-drive-airfield.js";
import { cragTop, drawCrag, drawSummit } from "./night-drive-mountain.js";
import { drawWood } from "./night-drive-forest.js";
import { HOUSE, drawHouse } from "./night-drive-house.js";
import { drawPlace } from "./night-drive-places.js";
import { MOON, drawFar, lumpsAt } from "./night-drive-far.js";
import { drawSprite, drawStone, plant } from "./night-drive-scenery.js";
import { plannedAs, stretchAs } from "./night-drive-back.js";
import { drawCanal, drawLantern, drawStreet, drawString, planTown } from "./night-drive-town.js";
import { TERRACES, drawHomes, drawTurf, overValley, riverPaint, valleyPaint } from "./night-drive-valley.js";
import { drawnAs, isPaved, shakeOf } from "./night-drive-laid.js";
import { showRide } from "./night-drive-ride.js";
import { airOf, roadAir } from "./night-drive-sky.js";
import { asSeen, lightLeft, lookedAt } from "./night-drive-turn.js";
import { Magnified } from "./night-drive-light.js";
import { KNOCK, carOf, createDrive, feelOf, milesAnHour, speedOf } from "./night-drive.js";
import { HALF_ROAD, SEG, VERGE, WIDER, along, findRoad, markerAt, outBy, postOf, slopeAt } from "./night-drive-roads.js";
import { drawBank, drawCurtains, drawFalling, drawMirror, drawSplashes, flashAt, lightened } from "./night-drive-weather.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const NOISE = Float32Array.from({ length: 4096 }, (_, i) => {
  let h = Math.imul(i + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
});
const speck = (a, b = 0) => NOISE[(a * 157 + b * 2713) & 4095];

const SEEN = 120; // readings of road drawn
const EDGE = HALF_ROAD + VERGE; // on the ground
const BESIDE = EDGE - WIDER; // and as everything beside the road is measured, before outBy
const STUDDED = 1 / 170; // a bend tighter than this has studs along its edges
const DROP = -0.35; // how far the land has to fall away before you see over the edge
const BANK = 3.4; // metres, at its highest
// The headlamps: how far they carry, and how wide they start and open out.
const [CARRY, BEAM, OPEN] = [52, 3, 0.29];
/** How much of the headlamps' light is left this far away: one clear pool of it, not far in front. */
const fallOf = (away) => (1.3 * Math.exp(-away / CARRY) + 1.5 * Math.exp(-(((away - 9) / 8) ** 2))) * Math.min(1, away / 5 + 0.06 * Math.min(1, away / 1.2));
// How a beam falls off to either side, worked out beforehand because every pixel of road asks for it: `bell(t * t)` is Math.exp(-t * t).
const BELL = Float32Array.from({ length: 2305 }, (_, i) => Math.exp(-i / 256));
const bell = (square) => (square < 9 ? BELL[(square * 256 + 0.5) | 0] : 0);
const softly = (light) => (light > 0.75 ? 0.75 + (light - 0.75) * 0.3 : light); // leaves don't shine like paint
const GLARE = 0.68; // the brightest the ground gets before it's held back, so the lines painted on it always stand out
/** What's on the plate of a car nobody has given one: its name, or as many whole words of it as fit. */
export const plateFor = (name) => name.toUpperCase().replace(/^THE /, "").replace(/[^A-Z0-9 ]/g, "").replace(/^(.{1,7})(?: .*)?$/, "$1").slice(0, 7);
const STONEWORK = 0.82; // how much of a bank's height the stone that holds it back is
const wideAt = (road, which, i) => road.wide?.[which][i] ?? 0; // metres more, where there's a lay-by

/** `air` is how it looks out: see airOf. */
export const createCamera = () => ({ across: null, yaw: 0, slope: 0, roll: 0, pitch: 0, rolling: 0, pitching: 0, shake: 0, before: 0, tracks: [], since: 99, air: airOf() });

const [MOST_YAW, DIP] = [1.12, 14]; // radians the view will swing from the road, and steps it takes to see again once it's gone right round
const nearly = (across) => across - clamp(across * 0.06, -0.5, 0.5); // the view keeps a little to the middle of the road
/** Moves the camera a sixtieth of a second after the car. `still` keeps it level and steady. */
export function follow(camera, driven, still) {
  const drive = asSeen(driven);
  const road = findRoad(drive.road);
  const travel = Math.atan2(drive.side, Math.max(3, Math.abs(drive.ahead)));
  if (camera.road !== drive.road) Object.assign(camera, { road: drive.road, across: null, tracks: [], since: camera.road ? 0 : DIP }); // it's turned round
  camera.since += 1;
  const ahead = along(road, road.bend, drive.at + 18) * 11;
  const yaw = clamp((drive.facing + travel) * 0.75 + drive.facing * 0.12 + ahead * 0.35, -MOST_YAW, MOST_YAW);
  if (camera.across === null) Object.assign(camera, { across: nearly(drive.across), yaw, slope: slopeAt(road, drive.at) });
  camera.across += (nearly(drive.across) - camera.across) * 0.16;
  camera.yaw += (yaw - camera.yaw) * 0.09;
  camera.slope += (slopeAt(road, drive.at + 4) - camera.slope) * 0.08;
  const [pull, push] = [drive.turning * drive.ahead, drive.ahead - camera.before];
  camera.before = drive.ahead;
  if (drive.ride) showRide(camera, drive, still);
  else if (!still) {
    // The body on its springs: it leans, goes past, and comes back. A soft car takes longer about it.
    const soft = feelOf(drive.car)[2];
    camera.rolling = (camera.rolling + ((clamp(-pull * 0.0085 * soft, -0.15, 0.15) - camera.roll) * 0.05) / soft) * 0.8;
    camera.pitching = (camera.pitching + ((clamp(push * 0.3 * soft, -0.075, 0.05) - camera.pitch) * 0.045) / soft) * 0.8;
    camera.roll += camera.rolling;
    camera.pitch += camera.pitching;
  } else {
    camera.roll *= 0.88;
    camera.pitch *= 0.9;
  }
  // What the tyres leave in the wet when they let go.
  if (drive.slide > 0.3 || (drive.braking && drive.ahead > 12)) camera.tracks.push([drive.at, drive.across, drive.facing]);
  while (camera.tracks.length > 120 || (camera.tracks.length && camera.tracks[0][0] < drive.at - 12)) camera.tracks.shift();
  const rough = drive.surface === "grass" ? speedOf(drive) * 0.03 : speedOf(drive) * shakeOf(drive.surface);
  camera.shake = still ? 0 : Math.max(camera.shake * 0.86, rough, drive.knock > KNOCK ? Math.min(5, drive.knock * 0.5) : 0);
}

/** Draws one frame into `p`. `view` is "behind", "bonnet" or "inside". `others` are [{ car, at, across, facing, faint, name }].
 * `call` is where the job goes next, as lampsAt gives it: its work lamps, and a flag on the hill.
 * `stand` is for a photograph, with a camera of its own: { yaw, back, up, reach, low, aside, clear } is where it stands and how it looks, { turn, lamps } the car, { light, lampX } what's been set up to light it, and `under` draws its shadow.
 * `room` under 1 stands further back, for a picture of it. `shown` is what's along the bottom of it, outside the car: "all" (the hill, `reading` and the speed), "speed" or "nothing".
 * `reading` is a number and a word after it, ["2:33", "left"], or null for the miles you've driven. */
export function drawDrive(p, drive, camera, look) {
  const seen = asSeen(drive);
  drawAll(p, seen, camera, lookedAt(drive, seen, look), drive);
  const left = Math.min(lightLeft(drive), look?.stand ? 1 : camera.since / DIP); // it's dark for a moment as you turn round
  if (left < 1) for (let row = 0; row < p.height; row += 1) for (let i = row * p.width + p.left; i < row * p.width + p.right; i += 1) p.level[i] *= left;
}
export const behindOf = (car) => 6.6 + clamp((car.tall - 1.46) * 1.6, 0, 1.2); // metres from the camera to the car
/** How far the view behind the car is turned. With something close at its back there's less room to swing round, so the car is seen more from the side and never leaves the picture. */
function swungBy(road, drive, camera, behind) {
  const [left, right] = road.wide.map((list) => EDGE - 0.4 + Math.min(...[0, 0.35, 0.7, 1].map((share) => along(road, list, drive.at - behind * share)))); // here, and where the view is from
  const most = (room) => Math.asin(clamp(room / behind + 0.3, 0, 1));
  return clamp(camera.yaw, -most(right - camera.across), most(camera.across + left));
}
function drawAll(p, drive, camera, { view = "behind", still = false, radio = null, others = [], shown = "all", room = 1, call = null, reading = null, stand = null } = {}, driven = drive) {
  const [inside, over] = [view === "inside", view === "bonnet"];
  const riding = inside || over; // the camera goes with the car, not after it
  const { width, height, level, left: firstColumn, right: endColumn } = p;
  const road = findRoad(drive.road);
  const air = lightened(roadAir(camera.air), still ? 0 : flashAt(drive.ticks, camera.air));
  const speed = speedOf(drive);
  const tick = still ? 0 : drive.ticks;
  const car = carOf(drive.car);
  // How many times finer than 320 by 180 the picture is. Everything measured in pixels grows with it.
  const g = Math.max(1, Math.sqrt((width * height) / 57600));
  const wide = g * Math.min(1.25, Math.sqrt(width / g / 320), (height / g / 180) * 1.05);
  const reach = stand ? stand.reach * Math.min(width / 320, height / 180) : (riding ? 186 : 174 - (still ? 0 : Math.min(26, speed * 0.5))) * wide * room;
  const jolt = g * camera.shake * (speck(drive.ticks) - 0.5);
  // Held upright, a phone would show mostly bonnet, so it looks up a little. Held sideways it looks down, to keep the car clear of the dashboard.
  const share = riding ? 0.385 + (over ? clamp((height / width - 1) * 0.25, 0, 0.14) : 0) : 0.4 + (stand ? 0 : clamp((height / width - 1) * 0.17, 0, 0.14) - (shown === "all" ? clamp(stripTall(g) / height - 0.14, 0, 0.1) : 0));
  let horizon = height * share + clamp(camera.slope * reach * 0.8, -26 * g, 26 * g) + (riding ? camera.pitch * reach : 0) + jolt;
  const yaw = stand ? stand.yaw : riding ? clamp(drive.facing, -1.3, 1.3) : swungBy(road, drive, camera, behindOf(car));
  const seat = over ? seatOver(drive.car) : null;
  const behind = behindOf(car);
  const back = stand ? stand.back : inside ? 0 : over ? seat.back : behind;
  // Behind the car, the way the camera looks, and never on the far side of a wall.
  const from = drive.at - back * Math.cos(yaw);
  const widest = (which) => (road.wide ? along(road, road.wide[which], from) : 0);
  const across = stand ? drive.across - back * Math.sin(yaw) : inside ? drive.across - 0.3 : over ? drive.across - back * Math.sin(yaw) : clamp(camera.across - behind * Math.sin(yaw), 0.4 - EDGE - widest(0), EDGE - 0.4 + widest(1));
  const base = along(road, road.height, from);
  const up = stand ? along(road, road.height, drive.at) + stand.up : Math.max(base, riding ? 0 : along(road, road.height, drive.at) - 0.3) + (inside ? car.eye : over ? seat.up : 2.3 + clamp((car.tall - 1.46) * 0.75, 0, 0.6));
  if (stand) horizon = height * stand.low - (stand.up * reach) / back;
  const eye = { middle: width * (0.5 + (stand?.aside ?? 0)), horizon, reach, up, g, clear: stand?.clear ?? NEAREST };
  const dark = air.dark + air.eyes; // what you make out with no lamp at all
  const start = ((from % road.length) + road.length) % road.length;
  const first = Math.floor(start / SEG);
  const facing = road.heading[first] + road.bend[first] * (start % SEG) + yaw;
  const sunAt = road.sunset && air.sunAt > 3 ? road.sunset : air.sunAt;
  drawFar(p, eye, facing, drive, still, air, sunAt, true);
  p.behind = air.clear < 90 ? air.haze : mix(air.top, air.low, 0.6); // about how bright it is behind anything that stands up
  const turns = air.rain > 0.05 ? Float32Array.from({ length: width }, (_, column) => facing + Math.atan((column - eye.middle) / reach)) : null;
  if (turns && !road.summit) drawCurtains(p, horizon, turns, { air, tick, g });
  if (road.summit) drawSummit(p, road, eye, { start, across, facing }, air, tick);
  // Over the edge: the valley floor, with somebody's light on here and there.
  const bearings = Int32Array.from({ length: width }, (_, column) => Math.floor((facing + Math.atan((column - eye.middle) / reach)) * 150));
  const level0 = Math.round(horizon);
  const [near0, far0] = [air.dark * 0.26 + air.snow * 0.12, air.dark * 1.13 + air.snow * 0.1];
  const valley = (row, column) => {
    const down = (row - level0) / g;
    return down > 1 && down < 30 && air.clear > 90 && speck(bearings[column], Math.floor(down)) > 0.992 ? 0.85 : mix((near0 + far0 * Math.exp(-down / 9)) * (0.85 + speck(bearings[column] >> 1, Math.floor(down * 2)) * 0.3), air.haze, air.clear < 90 ? 0.7 : 0);
  };
  const lie = air.dark * 0.45 + 0.03;
  const fine = (value) => Math.floor(value / g);
  const river = (row, column) => mix(lie + speck(fine(column) >> 3, fine(row) + (tick >> 3)) * 0.06 + (speck(fine(column) >> 2, fine(row) * 3 + (tick >> 2)) > 0.985 ? 0.3 : 0), air.haze, air.clear < 90 ? 0.6 : 0);
  // The sea takes whatever light the sky has, in lines that move, and lays a path to the sun or the moon.
  const turnover = Math.abs(air.sunUp * 2 - 1); // the sun's path is gone before the moon's begins
  const [shining, bearing] = air.sunUp > 0.5 ? [Math.min(1, air.sun * 3) * turnover, sunAt] : [air.moon * 0.75 * turnover, MOON];
  const pathAt = eye.middle + Math.tan(clamp(((bearing - facing + Math.PI * 9) % (Math.PI * 2)) - Math.PI, -1.4, 1.4)) * reach;
  const sea = (row, column) => {
    const down = Math.max(1, (row - level0) / g);
    // Waves are longer and thicker nearer to you, and thin away to nothing at both ends.
    const depth = Math.log(down + 3) * 17;
    const line = Math.floor(depth);
    const place = (column / g + facing * reach / g) / (5 + down * 0.36) + speck(line, 91) * 9;
    const swell = speck(Math.floor(place), line * 5 + ((tick + line * 5) >> 5));
    const crest = 1 - Math.abs((place - Math.floor(place)) * 2 - 1) > (depth - line) * 0.8 + 0.1 ? 1 : 0;
    const path = shining * Math.exp(-(((column - pathAt) / g / (5 + down * 0.34)) ** 2)) * (swell > 0.3 ? 0.22 + crest * 0.55 : 0.1);
    const wave = crest * (swell > 0.66 ? 0.03 + air.low * 0.13 : swell < 0.2 ? -0.025 : 0);
    return mix(air.low * 0.62 * Math.exp(-down / 34) + lie + wave + path, air.haze, air.clear < 90 ? 0.75 : 0.08);
  };

  // The hill has a whole valley under it, and a river in the bottom of that.
  const below = road.valley ? overValley(road, { start, across, facing, eye }) : null;
  const [fields, water] = below ? [valleyPaint(below, eye, air, shining, pathAt), riverPaint(below, eye, air, tick, shining, pathAt)] : [valley, river];
  const open = below ? (seen0.length === level.length ? seen0.fill(0) : (seen0 = new Uint8Array(level.length))) : null;

  // Where the car is from here, and where its lamps point.
  const carAngle = riding ? 0 : drive.facing - yaw;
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
    const spread = (BEAM + away * OPEN) * car.spread;
    const fall = fallOf(away);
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
  // In town, where the road and the pavement are, so the canal keeps to its own side of the railings.
  const field = fieldOf(road);
  const shore = road.beside.includes("street") ? (land0.length === level.length ? land0.fill(0) : (land0 = new Uint8Array(level.length))) : null;
  // And where there's water lying, for what's upside down in it.
  if (air.wet > 0.6 && film0.length !== level.length) [film0, held0] = [new Float32Array(level.length), new Float32Array(level.length)];
  const wet0 = air.wet > 0.6 ? held0 : null;
  if (wet0) film0.fill(0);
  // A little of what's behind too, so a wall beside you doesn't stop short.
  for (let n = 3; n > 0; n -= 1) {
    const i = (Math.floor(start / SEG) - n + road.count) % road.count;
    posts.push({ x: x - Math.sin(angle) * SEG * n, z: z - Math.cos(angle) * SEG * n, angle, i, y: road.height[i], clip: height });
  }
  const { snow, wet, haze } = air;
  const film = film0;
  const [soaked, scatter] = [0.2 * Math.min(1, wet), air.clear < 90 ? 0.22 : 0.05];
  // Turned well away from the road, the ground at your feet belongs to a part of it you've already passed.
  const passed = z > 0.55 ? Math.min(30, Math.ceil((z - 0.5) / Math.max(0.2, Math.cos(angle)) / SEG)) : 0;
  const from0 = { x, z };
  for (let n = -passed; n < SEEN; n += 1) {
    if (n <= 0) [x, z, metres] = [from0.x + Math.sin(angle) * SEG * n, from0.z + Math.cos(angle) * SEG * n, (((start + SEG * n) % road.length) + road.length) % road.length];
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
      const canal = shore && road.beside[i] === "bridge" && (!road.canal || road.canal[i]);
      const street = road.beside[i] === "street" || canal;
      const surface = road.laid?.[i] ?? "tar";
      const hard = isPaved(surface);
      const flat = field?.[i];
      const falls = road.land.map((side) => side[i] < DROP);
      const over = road.sea.map((side) => (side[i] ? sea : road.beside[i] === "bridge" ? (road.canal?.[i] ? river : water) : fields));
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
        const spread = 1 / ((BEAM + away * OPEN) * car.spread);
        const fall = away > 0 ? fallOf(away) * car.beam : 0;
        const [left, right] = beams.map((beam) => (beam ? beam[0] + (aim + beam[1]) * away : null));
        const ripple = 0.82 + 0.3 * Math.sin(place * 2.1 + tick * 0.2) * speck(row, tick >> 1);
        const [underLeft, underRight] = road.lamplit.map((list) => along(road, list, place));
        const bay = road.wide?.map((list) => along(road, list, place));
        let pooling = -1; // how much water lies there, worked out for every fourth pixel
        // How far to go over to a finer grain, and then a finer one still, so the road at your feet is never in blocks.
        const cell = (up * metre * metre) / reach / 7; // rows to each of the coarsest
        const fine = clamp((cell - Math.min(3, g * 1.5)) / 4);
        const finest = clamp((cell - 14) / 16);
        const thin = 0.55 / metre; // half the least a line can be and still be seen
        const rippling = mix(1, ripple * 1.05, Math.min(1, wet));
        const shiny = Math.min(1.2, wet) * (air.low * 0.4 + 0.02) * Math.min(1, far / 16) * (0.86 + 0.28 * speck(row, tick >> 2));
        for (let column = firstColumn, at = row * width + firstColumn; column < endColumn; column += 1, at += 1) {
          const aside = (column - centre) / metre;
          const m = aside / slant;
          const side = Math.abs(m);
          const off = side - WIDER; // as what's beside the road is measured
          const beside = m > 0 ? off : -off;
          if (side > EDGE && falls[m > 0 ? 1 : 0]) {
            if (row >= level0) level[at] = over[m > 0 ? 1 : 0](row, column); // above that it's all sky
            if (open) open[at] = road.beside[i] === "bridge" || road.sea[m > 0 ? 1 : 0][i] ? 0 : 1;
            continue;
          }
          if (shore) shore[at] = 1;
          const spot = place + aside * lean;
          let light = 0;
          if (fall) {
            const here = (column - eye.middle) / metre;
            if (left !== null) light += bell(((here - left) * spread) ** 2);
            if (right !== null) light += bell(((here - right) * spread) ** 2);
            light *= fall;
            light /= 1 + light * 0.32; // however close, never a white-out
          }
          let tone;
          let painted = 0;
          if (side < HALF_ROAD) {
            tone = 0.3 + speck(Math.floor(m * 30), Math.floor(spot * 7)) * 0.1 * (1 - fine);
            if (fine > 0) tone += (finest < 1 ? speck(Math.floor(m * 45), Math.floor(spot * 34)) * (1 - finest) : 0) * 0.1 * fine + (finest > 0 ? speck(Math.floor(m * 150), Math.floor(spot * 130)) * 0.1 * finest : 0);
            light *= rippling;
            // The same from edge to edge, but for a square of newer tar here and there. Nothing on it says where to drive.
            if (speck(Math.floor(spot / 7), m > 0 ? 3 : 4) > 0.93 && side > 0.7 && side < 4.8) tone *= 0.92;
            if (surface !== "tar") tone = drawnAs(surface, m, spot, metre);
            // Paint throws the lamps straight back at you, so the lines show the way before the road does.
            if (!hard) painted = 0;
            else if (side < 0.1 + thin && ((spot % 9) + 9) % 9 < 4.2) { tone = 0.86; painted = 0.9; }
            else if (Math.abs(side - HALF_ROAD + 0.28) < 0.075 + thin) { tone = 0.8; painted = 0.8; }
            const runway = flat && crossingTone(flat, m, spot);
            if (runway) [tone, painted] = runway;
            if (snow > 0.05) tone = mix(tone, 0.34 + (fine > 0 ? mix(speck(Math.floor(m * 16), Math.floor(spot * 7)), speck(Math.floor(m * 60), Math.floor(spot * 50)), fine) : speck(Math.floor(m * 16), Math.floor(spot * 7))) * 0.12, snow * (painted ? 0.15 : 0.9)); // ploughed: darker than what's piled either side, with the lines showing
            if (pooled) {
              const [a, b] = [(((spot - pool.at + road.length * 1.5) % road.length) - road.length / 2) / pool.long, (m - pool.across) / pool.wide];
              const deep = a * a + b * b;
              if (deep < 1) tone = (deep > 0.8 ? 0.6 : 0.82 - speck(Math.floor(m * 5), (tick >> 2) + row) * 0.4) * (hard ? 1 : 0.62); // muddier off the tar
            }
            if (spot > 0 && spot < 2) tone = (Math.floor(m + 20) + Math.floor(spot)) % 2 ? 0.95 : 0.08;
          } else if (flat) [tone, painted] = fieldTone(flat, beside, spot, metre);
          else if (street) {
            // A kerb, flagstones, and cobbles where it opens out.
            const [flag, row] = off < 8 ? [spot / 0.9, off / 0.72] : [spot / 0.42 + (Math.floor(off / 0.36) % 2) * 0.5, off / 0.36];
            const joint = metre > 14 && (row - Math.floor(row) < 0.09 || flag + 9 - Math.floor(flag + 9) < 0.08);
            tone = off < 4.55 ? 0.62 : (0.3 + speck(Math.floor(flag), Math.floor(row) + (m > 0 ? 60 : 0)) * (off < 8 ? 0.1 : 0.18)) * (joint ? 0.62 : 1);
          } else if (bay && bay[m > 0 ? 1 : 0] > 0.3 && side < EDGE + bay[m > 0 ? 1 : 0] && !road.grassy[m > 0 ? 1 : 0][i]) {
            // A lay-by: stones rolled flat.
            tone = 0.46 + (speck(Math.floor(m * 13), Math.floor(spot * 8)) - 0.5) * 0.24;
          } else if (paved && off < 6.2) tone = off < 4.55 ? 0.6 : 0.36 + (Math.floor(spot) % 3 ? 0 : 0.05);
          else tone = (trees ? 0.12 : 0.14) + (fine > 0 ? mix(speck(Math.floor(m * 12), Math.floor(spot * 6)), finest > 0 ? mix(speck(Math.floor(m * 40), Math.floor(spot * 30)), speck(Math.floor(m * 130), Math.floor(spot * 110)), finest) : speck(Math.floor(m * 40), Math.floor(spot * 30)), fine) : speck(Math.floor(m * 12), Math.floor(spot * 6))) * 0.16 + speck(Math.floor(m * 1.6), Math.floor(spot * 0.8)) * 0.07;
          if (snow > 0.05 && side >= HALF_ROAD) tone = mix(tone, off < 5.1 ? 0.98 : 0.74 + (fine > 0 ? mix(speck(Math.floor(m * 9), Math.floor(spot * 5)), speck(Math.floor(m * 50), Math.floor(spot * 40)), fine) : speck(Math.floor(m * 9), Math.floor(spot * 5))) * 0.12, snow * 0.92);
          if (snow > 0.05 && side < HALF_ROAD) {
            // Powder blowing over it from the banks, in long thin tongues.
            const tongue = lumpsAt(spot * 5 + m * 9 - tick * 0.5, m * 2.2 + 20) - 0.5;
            if (tongue > 0) tone = mix(tone, 0.82, Math.min(0.75, tongue * 4) * snow * (painted ? 0.4 : 1));
          }
          let sheen = 0;
          let watery = 0;
          if (wet > 0.6 && (side < HALF_ROAD || street)) {
            // Wet tar is darker, but it has the sky in it: more the flatter you look along it, and most where the water stands.
            if (!(column & 3) || pooling < 0) pooling = clamp((lumpsAt(spot * 2.1, m * 1.7 + 30) - 0.42) * 5);
            tone *= 1 - soaked * (1 - painted);
            sheen = shiny * (0.3 + pooling * 0.9);
            light *= 1 + pooling * 0.22;
            watery = 0.35 + pooling * 0.65;
          }
          let shown = tone * (dark + light * (1 - snow * 0.5)) + painted * (0.14 + light * 0.5) + sheen;
          // Street lamps lean out over the road, and light most of the way across it.
          if (underLeft > 0.004) shown += tone * 0.95 * underLeft * bell(((m + 3.2 + WIDER) / 5.2) ** 2);
          if (underRight > 0.004) shown += tone * 0.95 * underRight * bell(((m - 3.2 - WIDER) / 5.2) ** 2);
          if (stand) shown += tone * stand.light * Math.exp(-((((column - eye.middle) / metre - stand.lampX) ** 2) / 9 + ((far - back + 0.3) ** 2) / 14));
          if (snow > 0.05 && shown > 0.62) shown = 0.62 + (shown - 0.62) * mix(1, 0.34, snow); // white, but never so white you can't see how it lies
          if (!painted && shown > GLARE) shown = GLARE + (shown - GLARE) * 0.25;
          shown += (haze + light * scatter - shown) * fog;
          level[at] = shown;
          if (wet0) {
            film[at] = watery;
            wet0[at] = shown;
          }
        }
      }
      clip = Math.min(clip, top);
    }
    now.clip = clip;
    before = now;
    if (n < 0) continue;
    posts.push(now);
    // On to the next reading. The first is only part of the way.
    const on = n ? SEG : SEG - (start % SEG);
    x += Math.sin(angle) * on;
    z += cos * on;
    angle += road.bend[i] * on;
    metres = (metres + on) % road.length;
    if (Math.cos(angle) < 0.12) break;
  }

  if (below) drawHomes(p, below, eye, air, open);
  if (!riding) drawTracks(p, eye, camera.tracks, { from, across, yaw, ground: base });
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
    const there = { x, z, ground: along(road, road.height, one.at), yaw: post.angle + road.bend[post.i] * on + one.facing, roll: 0, pitch: 0, steer: 0, light: 0.4 + lampsAt(z, x) * 0.5 + dark * 0.4, braking: Boolean(one.braking), reversing: false };
    return [{ n, lead, draw: () => drawOther(p, one, eye, there, post.clip, Math.exp(-z / (air.clear * 1.6))) }];
  }).sort((a, b) => b.lead - a.lead);
  // Whatever is between you and your own car is drawn after it.
  const beyond = riding ? cars : cars.filter(({ lead }) => lead >= gap - 1);
  drawBeside(p, road, eye, posts, { drive, lampsAt, tick, cars: beyond, air, dark, shore, call });
  if (wet0) drawMirror(p, eye, { film: film0, was: held0, tick, wet: Math.min(1.2, air.wet) });
  if (!still && air.rain > 0.05 && !stand) drawSplashes(p, posts, eye, { tick, gone: drive.travelled, air, lampsAt, wide: EDGE });
  if (!still) drawFalling(p, eye, { speed, gone: drive.travelled, tick, air, lampsAt, ground: base, inside });
  // What falls on the car itself from the lamps it passes under.
  const passing = Math.min(1, along(road, road.lamplit[0], drive.at) + along(road, road.lamplit[1], drive.at));
  const light = stand ? 0.12 + Math.min(0.32, air.dark * 0.6) + passing * 0.12 + stand.light * 0.36 : 0.44 + Math.min(0.5, air.dark * 0.6) + passing * 0.4;
  if (inside) {
    drawInside(p, drive, { radio, still, passing, air });
    return; // it has dials of its own
  }
  if (over) {
    // Your own car stays where it is in the picture, whatever the road does.
    const fixed = { ...eye, horizon: height * share + jolt * 0.5, up: seat.up };
    drawBody(p, drive.car, fixed, { x: 0, z: seat.back, ground: 0, yaw: 0, roll: 0, pitch: 0, steer: 0, light: Math.min(0.7, air.dark * 0.7 + air.moon * 0.06) + passing * 0.5 - 0.05, over: seat.back, tick: still ? null : drive.ticks });
  } else {
    const ground = along(road, road.height, drive.at);
    const pose = { x: carX, z: carZ, ground, yaw: carAngle, roll: camera.roll, pitch: camera.pitch, heave: camera.heave ?? 0, steer: drive.wheel, light, braking: drive.braking && drive.moved, reversing: drive.ahead < -0.3, tick: still ? null : drive.ticks, fine: g > 2, words: g > 2 ? plateFor(car.name) : "" };
    if (stand) {
      Object.assign(pose, { yaw: stand.turn, roll: 0, pitch: 0, steer: 0.2, lamps: stand.lamps, fine: true, empty: true, soft: true });
      stand.under(p, eye, pose);
    } else drawSpray(p, eye, pose, drive, tick, air);
    drawBody(p, drive.car, eye, pose);
    for (const near of cars) if (!beyond.includes(near)) near.draw();
    if (air.wet > 0.3) drawShine(p, eye, pose, tick, Math.min(1.2, air.wet));
  }
  if (shown === "nothing") return;
  drawStrip(p, driven, { speed: milesAnHour(drive), flag: call?.at, reading: reading ?? [(drive.travelled / 1609.3).toFixed(1).padStart(4, "0"), "miles"], only: shown === "speed", g });
}

let land0 = new Uint8Array(0);
let seen0 = new Uint8Array(0);
let film0 = new Float32Array(0);
let held0 = new Float32Array(0);
const SHINES = new Set(["lighthouse", "searchlight", "call"]); // what throws its light right across the picture
const NEAREST = 0.6; // metres; nothing closer is drawn
const BARRIER = { field: [0.5, 0.2], wall: [0.95, 0.42], bridge: [0.75, 0.6], houses: [0.6, 0.45], wood: [0.55, 0.16] };

/** How many of the picture's pixels go to one of the dashboard's, so its words are always big enough to read. */
export const dashGrain = (width, height) => (width * height <= 112_000 ? 1 : width < 500 ? 1.5 : Math.max(2, Math.round(Math.sqrt((width * height) / 80_000))));
export function drawInside(p, drive, look) {
  const grain = dashGrain(p.width, p.height);
  drawDash(grain === 1 ? p : new Magnified(p, grain), drive, look);
}

/** Another car, hidden below the row `floor` where the road drops away, and dimmer through thick air. */
let under = new Float32Array(0);
/** Remembers how the picture is, before something's drawn on it that can be seen through. */
function keepUnder({ level, width, height, left, right }, [first, last] = [0, width]) {
  [left, right] = [Math.max(left, first), Math.min(right, last)];
  if (under.length !== level.length) under = new Float32Array(level.length);
  if (right - left === width) under.set(level);
  else for (let row = 0; row < height; row += 1) for (let i = row * width + left, end = row * width + right; i < end; i += 1) under[i] = level[i];
}
/** Lets what was there show through what's been drawn since, `share` of the way, down to the row `edge`. Below that it's put back as it was. Nothing drawn is left brighter than `most`. */
function blend({ level, width, height, left, right }, edge, share, most, [first, last] = [0, width]) {
  [left, right] = [Math.max(left, first), Math.min(right, last)];
  const was = under;
  for (let row = 0; row < height; row += 1) {
    const kept = row < edge ? share : 1;
    for (let i = row * width + left, end = row * width + right; i < end; i += 1) {
      const now = level[i];
      const before = was[i];
      if (now !== before) level[i] = kept === 1 ? before : (now < most ? now : most) + (before - (now < most ? now : most)) * kept;
    }
  }
}
function drawOther(p, { car, faint, name }, eye, pose, floor, seen) {
  keepUnder(p);
  drawBody(p, car, eye, pose);
  const share = faint ? 0.5 : 0.25 + seen * 0.75;
  blend(p, Math.ceil(floor) + 1, 1 - share, 1);
  if (!name) return;
  const words = name.toUpperCase().slice(0, 12);
  const x = eye.middle + (pose.x * eye.reach) / pose.z - words.length * 2;
  const y = eye.horizon + ((eye.up - pose.ground - carOf(car).tall - 0.45) * eye.reach) / pose.z - 5;
  p.rect(x - 2, y - 2, words.length * 4 + 3, 9, 0.02);
  p.text(Math.round(x), Math.round(y), words, 0.95); // on whole pixels, or its letters fill in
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
      for (let k = -1; k < 3 * eye.g; k += 1) p.add(x + k, y, k < 2 * eye.g ? 0.05 : 0.02);
    }
  }
}

/** The back lamps on the wet road: two long smears that come and go. */
export function drawShine(p, eye, pose, tick, wet) {
  const [sin, cos] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
  for (const side of [-0.56, 0.56]) {
    const z = pose.z - 1.95 * cos - side * sin;
    if (z < 1) continue;
    const x = eye.middle + ((pose.x + side * cos - 1.95 * sin) * eye.reach) / z;
    const y = eye.horizon + ((eye.up - pose.ground) * eye.reach) / z;
    const long = (pose.braking ? 34 : 22) * eye.g;
    for (let j = 0; j < long; j += 1) {
      const wide = (3 + speck(j, tick >> 2) * 4) * eye.g;
      for (let k = -wide; k < wide; k += 1) p.add(x + k, y + j, wet * (pose.braking ? 0.42 : 0.17) * (1 - j / long) * (0.4 + speck(j, tick >> 1)));
    }
  }
}

/** Whether something worth seeing stands on this side, here or just beyond, that a tree would hide. */
const standsBy = (road, i, side) => [0, 1, 2, 3, 4].some((on) => road.landmarks[i + on]?.some(({ out }) => Math.sign(out) === side));

/** Everything that stands up, far to near: banks, walls, fences, trees, wires, posts, arrow boards, houses and landmarks. */
function drawBeside(p, road, eye, posts, { drive, lampsAt, tick, cars, air, dark, shore, call }) {
  const placesAt = (i) => (call?.set[i] ? [...(road.landmarks[i] ?? []), ...call.set[i]] : road.landmarks[i] ?? []);
  const seen = (post, m, up) => {
    const out = outBy(m);
    const [x, z] = [post.x + out * Math.cos(post.angle), post.z - out * Math.sin(post.angle)];
    if (z < eye.clear) return [-9999, 0, 0, x, z]; // behind you, or in the way
    return [eye.middle + (x * eye.reach) / z, eye.horizon + ((eye.up - post.y - up) * eye.reach) / z, eye.reach / z, x, z];
  };
  // A stretch of wall or rail, cut off where it passes you: both ends, seen.
  const stretch = (post, next, m, up = 0, nextUp = up, nextM = m) => {
    const ends = [post, next].map(({ x, y, z, angle }, i) => [x + outBy(i ? nextM : m) * Math.cos(angle), y + (i ? nextUp : up), z - outBy(i ? nextM : m) * Math.sin(angle)]);
    if (ends[0][2] < NEAREST && ends[1][2] < NEAREST) return null;
    return ends.map((end, i) => {
      const other = ends[1 - i];
      const share = end[2] < NEAREST ? (NEAREST - end[2]) / (other[2] - end[2]) : 0;
      const [x, y, z] = end.map((part, axis) => part + (other[axis] - part) * share);
      return [eye.middle + (x * eye.reach) / z, eye.horizon + ((eye.up - y) * eye.reach) / z, eye.reach / z, x, z, i ? 1 - share : share];
    });
  };
  const lit = (x, z, tone, extra = 0) => {
    const full = tone * (dark + 0.06 + lampsAt(z, x) * 1.2 + extra);
    // Close up, a wall is bright but you can still see its stones.
    return mix(full > 0.6 ? 0.6 + (full - 0.6) * 0.25 : full, air.haze, 1 - Math.exp(-z / air.clear));
  };

  /** How lit something standing here is: by you, by the sky and by any street lamp near it. */
  const glowing = (x, z, i, which) => dark * 1.05 + 0.05 + Math.min(1.1, lampsAt(z, x) * 1.35) + Math.min(1, road.lamplit[which][i]) * 0.5 + air.snow * 0.3;
  const fogAt = (z) => 1 - Math.exp(-z / air.clear);
  const grows = (kind, which, post, m, up, tall, i, side, floor, dim = 1) => {
    const [x, y, size, wx, wz] = seen(post, m, up);
    if (!size) return;
    const light = glowing(wx, wz, i, side);
    drawSprite(p, plant(kind, which, true), x, y, tall * size, softly(light) * dim, air.haze, fogAt(wz), floor, which % 3 === 1, air.snow);
  };
  const see = { stretch, seen, glowing, fogAt, shore };
  const town = road.beside.includes("street") ? planTown(road) : null;
  const field = fieldOf(road);
  const built = !road.falls; // its banks are held back with stone; where there are waterfalls it's the mountain's own rock
  const beacons = []; // work lamps in fog
  let wire = null; // the top of the last telegraph pole
  for (let n = posts.length - 1; n >= 0; n -= 1) {
    const post = posts[n];
    const next = posts[n + 1];
    for (const car of cars) if (car.n === n) car.draw();
    const { i, clip } = post;
    const floor = clip + 1;
    const kind = road.beside[i];
    const quay = town && (!road.canal || road.canal[i]);
    drawBank(p, eye, post, floor, { air, tick, lampsAt, lamplit: Math.min(1, road.lamplit[0][i] + road.lamplit[1][i]) });
    for (const side of [-1, 1]) {
      const [own, was] = plannedAs(road, i, side); // the same trees, whichever way you come
      const chance = speck(own, was + 5);
      let later = null; // what stands nearer than the landmarks do
      const which = side > 0 ? 1 : 0;
      const extra = wideAt(road, which, i);
      const edge = BESIDE + extra;
      const land = road.land[which][i];
      const bank = Math.max(0, land) * BANK;
      const above = bank > 0.8 && road.valley && !road.turf[i] ? bank * cragTop(i * SEG) * (built ? STONEWORK : 1) : built && bank > 0.8 && !road.turf?.[i] ? bank * cragTop(i * SEG) * STONEWORK : bank; // what grows on a cliff grows on top of it

      // Behind the barrier: trees, or the last houses.
      if (kind === "houses") {
        const plot = stretchAs(road, i);
        const usual = (plot + (was > 0 ? 7 : 3)) % 9;
        const bay = road.back && usual < HOUSE.bays ? HOUSE.bays - 1 - usual : usual;
        if (next && bay < HOUSE.bays) {
          const { near: out, deep } = HOUSE;
          const [front, back, peak] = [out, out + deep, out + deep / 2].map((m) => stretch(post, next, side * m));
          const number = Math.floor(plot / 9) * 2 + (was > 0 ? 1 : 0);
          if (front && back && peak) {
            const [, , , wx, wz] = front[0];
            const light = Math.min(1.25, glowing(wx, wz, i, which));
            drawHouse(p, { near: front[0], far: front[1], back: back[0], ridge: peak[0], farRidge: peak[1], bay, which: number, light, dim: light * 0.72, lights: [0, 1, 2].map((k) => speck(number, k + 60) < air.lit), snow: air.snow, haze: air.haze, fog: fogAt(wz) }, floor);
          }
        } else if (bay === 5) grows("broadleaf", own, post, side * (edge + 5 + chance * 3), 0, 6 + chance * 3, i, which, floor, 0.8);
        if (bay >= HOUSE.bays) grows("bush", own, post, side * (edge + 1.6), 0, 1.2 + chance * 0.5, i, which, floor, 0.8);
      } else if (kind === "street") {
        // Anything taller than the street stands behind it.
        for (const { kind: what, out } of placesAt(i)) {
          const spot = seen(post, out, 0);
          if (Math.sign(out) === side && Math.abs(out) > town[which][i].line) drawPlace(p, what, spot, lit(spot[3], spot[4], 0.42, 0.1), floor, 0, 1, tick);
        }
        drawStreet(p, road, { post, next, side, which, floor, air, tick, see });
        // Iron posts keep the cars off the pavement.
        const [bx, by, bs, wx, wz] = seen(post, side * BESIDE, 0);
        if (bs) {
          const iron = mix(0.05 + glowing(wx, wz, i, which) * 0.2, air.haze, fogAt(wz));
          p.rect(bx - 0.11 * bs, by - 0.85 * bs, Math.max(1, 0.22 * bs), 0.85 * bs, (cx) => (cx < bx - 0.03 * bs ? iron * 2 : iron), floor);
          p.rect(bx - 0.13 * bs, by - 0.74 * bs, Math.max(1, 0.26 * bs), Math.max(1, 0.12 * bs), Math.min(0.95, 0.3 + clamp(lampsAt(wz, wx) * 3)), floor);
        }
        if (side > 0 && i % 5 === 2 && town[0][i].kind === "old" && town[1][i].kind === "old") drawString(p, seen(post, 0.6 - town[0][i].line, 5.6), seen(post, town[1][i].line - 0.6, 5.6), fogAt(post.z), floor);
      } else if (kind === "field") {
        later = () => drawField(p, field[i], { post, next, side, which, edge, nextEdge: BESIDE + (next ? wideAt(road, which, next.i) : extra), bend: road.bend[i], heading: road.heading[i], floor, air, g: eye.g, see });
      } else if (kind === "bridge" && quay) drawCanal(p, road, { post, next, side, which, floor, air, tick, see });
      else if (kind === "wood" && road.woods) drawWood(p, road.woods[i], { post, next, side, which, edge, bank: above, floor, air, tick, clear: standsBy(road, i, side), own, was, see });
      else if (!road.sea[which][i] && (land > DROP || kind !== "bridge")) {
        const thick = kind === "wood" ? 0.96 : road.bare?.[i] ? 0.05 : road.valley && land < DROP ? 0.16 : kind === "open" ? 0.4 : kind === "wall" ? 0.26 : 0;
        for (let k = kind === "wood" ? 2 : 0; k >= 0; k -= 1) {
          const pick = own * 3 + k * 7 + (was > 0 ? 1 : 0);
          if (speck(own * 2 + k, was + 9) > thick || (road.valley && standsBy(road, i, side))) continue;
          const out = edge + (road.turf?.[i] ? 3.4 : 1.9) + bank * 0.3 + k * 4.5 + speck(own, was + k + 12) * (kind === "wood" ? 2.5 : 9);
          const falls = land < DROP;
          const leafy = speck(own >> 2, was + 40) > (kind === "wood" ? 0.45 : 0.3) && !falls && !(road.summit && kind === "open");
          const tall = leafy ? 6.5 + speck(pick, 2) * 4 : 7 + speck(pick, 2) * 7;
          const [, ty, ts] = seen(post, side * out, falls ? -5 : bank);
          // Down a drop only the tops show, over the edge of the road.
          const lip = falls ? ty - 5 * ts + (eye.up - post.y) * ts * (out / BESIDE - 1) : Infinity;
          grows(leafy ? "broadleaf" : "conifer", pick, post, side * out, falls ? -5 : above, tall, i, which, Math.min(floor, Math.ceil(lip)), k ? 0.62 : 0.85);
        }
      }
      // Bushes along the top of a bank, in under the trees, and over the edge above the sea.
      if (bank > 0.8 && kind === "open" && speck(own, 88) > 0.45) grows(road.summit ? "conifer" : "broadleaf", own, post, side * (edge + 1.4 + chance * 2), above - 0.3, 6 + chance * 4, i, which, floor, 0.95);
      if (road.sea[which][i] && kind === "open" && speck(own, was + 51) > 0.25) grows(speck(own, 52) > 0.7 ? "conifer" : "bush", own + 9, post, side * (edge + 2 + chance * 3), -2.4 - chance, 2.4 + speck(own, 53) * 1.3, i, which, floor, 0.55);
      else if (bank > 0.8 && (road.made ? kind !== "wood" : !road.woods)) {
        for (const k of [1, 0]) grows(speck(own * 2 + k, was + 54) > 0.86 ? "flowers" : "bush", own * 2 + k, post, side * (edge + (road.turf?.[i] ? 3 : 0.9) + k * 1.7), above - 0.35, 1.7 + speck(own + k, was + 55) * 1.3, i, which, floor, 0.95 - k * 0.25);
      } else if (road.bare?.[i]) {
        // Up on the top there's only heather and long grass.
        for (const k of [2, 1, 0]) if (speck(own * 3 + k, was + 61) > 0.35) grows(speck(own + k, was + 62) > 0.45 ? "grass" : speck(own, k) > 0.5 ? "flowers" : "bush", own * 3 + k, post, side * (edge + 1 + k * 3.4 + chance * 2), 0, 0.45 + speck(own, k + 63) * 0.45, i, which, floor, 0.8);
      } else if (kind === "wood" && !road.woods) grows("bush", own, post, side * (edge + 0.7), -0.1, 1 + chance * 0.9, i, which, floor, 0.85);
      else if (kind === "open" && !road.sea[which][i] && land > DROP && chance > 0.45) grows(chance > 0.9 ? "flowers" : "bush", own, post, side * (edge + 1.4 + chance * 3), 0, 0.9 + chance, i, which, floor, 0.85);
      if (kind === "wall" && !road.sea[which][i] && speck(own, was + 31) > 0.84) {
        const spot = seen(post, side * (edge + 2.5 + chance * 9), bank);
        drawPlace(p, "sheep", spot, lit(spot[3], spot[4], 0.4), floor, clamp(lampsAt(spot[4], spot[3]) * 7), chance > 0.5 ? 1 : -1, tick);
      }
      for (const { kind: what, out } of placesAt(i)) {
        if (Math.sign(out) !== side || (kind === "street" && Math.abs(out) > town[which][i].line)) continue;
        // Out at sea, things stand in the water.
        const swims = road.sea[which][i] && Math.abs(out) > 14;
        const spot = seen(post, out, swims ? -6 : bank);
        // The water in front of it is lower than the road, so only the road's own edge can hide its foot.
        const hides = swims ? posts.slice(0, n).reduce((least, near) => {
          const [ex, , es] = seen(near, side * (edge + 1.5), 0);
          return es && (spot[0] - ex) * side < 9 * spot[2] ? Math.min(least, near.clip) : least;
        }, Infinity) : floor;
        const about = SHINES.has(what) ? [0, p.width] : [Math.floor(spot[0] - 20 * spot[2] - 60 * eye.g), Math.ceil(spot[0] + 20 * spot[2] + 60 * eye.g)]; // the columns it can be in
        const misty = air.clear < 200 && spot[2] ? fogAt(spot[4]) * 0.92 : 0;
        if (misty) {
          keepUnder(p, about);
        }
        if (what === "call" && air.clear < 95 && spot[2]) beacons.push([spot, floor]);
        drawPlace(p, what, spot, lit(spot[3], spot[4], 0.42, 0.1), hides, 0, 1, tick);
        if (misty) blend(p, p.height, misty, 1.1, about);
      }

      later?.();

      // The hill itself, where the road is cut into it.
      if (next && bank > 0.4) {
        const over = Math.max(0, road.land[which][next.i]) * BANK;
        const foot = stretch(post, next, side * BESIDE);
        if (foot) {
          const [near, far] = foot;
          const shades = [glowing(near[3], near[4], i, which), glowing(far[3], far[4], next.i, which)];
          if (road.turf?.[i]) for (let row = TERRACES - 1; row >= 0; row -= 1) {
            const slope = row ? stretch(post, next, side * (BESIDE + row * 0.45)) : foot;
            if (slope) drawTurf(p, row, slope[0], slope[1], bank, over, i * SEG, SEG, shades, [air.haze, fogAt(near[4])], air.snow, floor);
          }
          else if (built) {
            const lid = bank * cragTop(i * SEG) * STONEWORK;
            drawStone(p, "cut", near, far, lid, over * cragTop(next.i * SEG) * STONEWORK, i * SEG, SEG, shades, [air.haze, fogAt(near[4])], floor, air.snow);
            // What hangs over the top of it, grows out of the joints and leans out from its foot, furthest first. Far off, a few will do.
            for (const k of post.z > 90 ? [2] : post.z > 45 ? [1, 3] : [0, 1, 2, 3, 4]) {
              const [on, one] = [(4 - k) / 5, own * 5 + k];
              const spot = { x: mix(post.x, next.x, on), z: mix(post.z, next.z, on), y: mix(post.y, next.y, on), angle: post.angle };
              if (speck(one, 71) > 0.12) grows("trail", one, spot, side * (BESIDE - 0.15), lid - 1.05 - speck(one, 72) * 0.8, 1.7 + speck(one, 73) * 1.1, i, which, floor, 1.15);
              if (speck(one, 75) > 0.72) grows("fern", one + 3, spot, side * (BESIDE - 0.2), lid * (0.2 + speck(one, 76) * 0.4), 0.7, i, which, floor);
              if (speck(one, 77) > 0.35) grows(speck(one, 79) > 0.5 ? "bush" : "fern", one + 5, spot, side * (BESIDE - 0.35), -0.1, 0.45 + speck(one, 78) * 0.6, i, which, floor);
            }
          } else if (road.valley) drawCrag(p, near, far, bank, over, i * SEG, SEG, shades, [air.haze, fogAt(near[4])], { snow: air.snow, tick, falls: road.falls, floor });
          else drawStone(p, "rock", near, far, bank, over, i * SEG, SEG, shades, [air.haze, fogAt(near[4])], floor);
        }
      }

      // What stops you.
      const ends = next && stretch(post, next, side * edge, 0, 0, side * (BESIDE + wideAt(road, which, next.i)));
      if (ends && ends[0][2] > 1.2 && kind !== "street" && (BARRIER[kind] || bank < 1)) {
        const [[x, y, scale, atX, atZ], [nx, ny, ns, nextX, nextZ]] = ends;
        if (quay) {
          // Iron railings, so you see the water through them.
          const iron = mix(0.1 + glowing(atX, atZ, i, which) * 0.3, air.haze, fogAt(atZ));
          for (const [low, high] of [[0, 0.14], [0.5, 0.56], [0.98, 1.08]]) p.shape([[x, y - low * scale], [x, y - high * scale - 0.6], [nx, ny - high * ns - 0.6], [nx, ny - low * ns]], iron * (high > 1 ? 2 : 1.1), floor);
          const bars = scale > 26 ? 16 : scale > 9 ? 8 : 4;
          for (let k = 0; k < bars; k += 1) {
            // Evenly along the road, not across the picture.
            const share = (k / bars) * scale / mix(ns, scale, k / bars);
            const [bx, by, bs] = [mix(x, nx, share), mix(y, ny, share), mix(scale, ns, share)];
            const stout = k % 8 === 0 ? 0.13 : 0.035;
            p.rect(bx - (stout * bs) / 2, by - (stout > 0.1 ? 1.24 : 1) * bs, Math.max(1, stout * bs), (stout > 0.1 ? 1.24 : 1) * bs, iron * (stout > 0.1 ? 1.8 : 1), floor);
          }
        } else if (BARRIER[kind] && kind !== "wood" && kind !== "field") {
          const [tall, tone] = BARRIER[kind];
          drawStone(p, "wall", ends[0], ends[1], tall, tall, i * SEG, SEG, [glowing(atX, atZ, i, which) * tone * 1.9, glowing(nextX, nextZ, next.i, which) * tone * 1.9], [air.haze, fogAt(atZ)], floor);
        } else if (!BARRIER[kind] && !road.fenced) {
          const metal = (at, z) => mix(Math.min(0.95, 0.66 * glowing(at, z, i, which)), air.haze, fogAt(z));
          const shade = metal(atX, atZ);
          const other = metal(nextX, nextZ);
          const along = (bright) => (cx) => mix(shade, other, clamp((cx - x) / (nx - x || 1))) * bright; // no step from one length to the next
          const half = ns / (scale + ns);
          for (const [px, py, size] of [[x, y, scale], [mix(x, nx, half), mix(y, ny, half), 2 * scale * half]]) {
            p.rect(px - 0.1 * size, py - 0.86 * size, Math.max(1, 0.2 * size), 0.86 * size, shade * 0.6, floor);
            p.rect(px - 0.1 * size, py - 0.86 * size, Math.max(1, 0.06 * size), 0.86 * size, shade * 0.95, floor);
          }
          // Pressed steel: lit along the top, a dark fold, and lit again below.
          for (const [low, high, bright] of [[0.4, 0.84, 0.5], [0.43, 0.56, 0.8], [0.52, 0.57, 1.05], [0.66, 0.8, 0.86], [0.77, 0.86, 1.3]]) p.shape([[x, y - low * scale], [x, y - high * scale - 0.4], [nx, ny - high * ns - 0.4], [nx, ny - low * ns]], along(bright), floor);
        } else if (!BARRIER[kind]) {
          // A white rail on posts: the top edge of each catches the light.
          const tone = (at, z) => mix(Math.min(0.95, 0.66 * glowing(at, z, i, which)), air.haze, fogAt(z));
          const shade = tone(atX, atZ);
          const other = tone(nextX, nextZ);
          const along = (bright) => (cx) => mix(shade, other, clamp((cx - x) / (nx - x || 1))) * bright;
          const post2 = [mix(x, nx, ns / (scale + ns) * 1), 0];
          for (const rail of [0.42, 0.8]) {
            p.shape([[x, y - rail * scale], [x, y - (rail + 0.17) * scale], [nx, ny - (rail + 0.17) * ns], [nx, ny - rail * ns]], along(0.72), floor);
            p.shape([[x, y - (rail + 0.12) * scale], [x, y - (rail + 0.18) * scale - 0.5], [nx, ny - (rail + 0.18) * ns - 0.5], [nx, ny - (rail + 0.12) * ns]], along(1.15), floor);
          }
          for (const [px, py, size] of [[x, y, scale], [post2[0], mix(y, ny, (post2[0] - x) / (nx - x || 1)), (2 * scale * ns) / (scale + ns)]]) {
            p.rect(px - 0.09 * size, py - 1.12 * size, Math.max(1, 0.19 * size), 1.12 * size, shade * 0.95, floor);
            p.rect(px - 0.09 * size, py - 1.12 * size, Math.max(1, 0.07 * size), 1.12 * size, shade * 1.25, floor);
            p.rect(px - 0.11 * size, py - 1.16 * size, Math.max(1, 0.23 * size), Math.max(1, 0.07 * size), shade * 1.35, floor);
          }
        }
      }
      // Grass, up against whatever's there.
      if (!["bridge", "houses", "street", "field"].includes(kind) && post.z < 75 && !(road.sea[which][i] && chance < 0.3)) {
        for (const k of post.z > 40 ? [0] : [0, 1, 2]) grows(speck(own + k, 81) > 0.8 ? "fern" : "grass", own * 3 + k, post, side * (edge - 0.1 - speck(own, k + 82) * 1.1), 0, 0.3 + speck(own * 3 + k, 83) * 0.5, i, which, floor);
        if (land < DROP && !road.sea[which][i] && speck(own, 84) > 0.35) grows("bush", own + 2, post, side * (BESIDE + 1.1), -1, 1.5 + chance * 1.2, i, which, floor, 0.95);
      }

      // Telegraph poles, on the left, with the wire hanging between them.
      if (side < 0 && i % 10 === 3) {
        const top = land > DROP && kind !== "bridge" && kind !== "wood" && kind !== "street" && kind !== "field" ? seen(post, -(edge + 1.2 + bank * 0.4), bank + 6.4) : null;
        if (top && top[2]) {
          const shade = lit(top[3], top[4], 0.26);
          p.rect(top[0], top[1], Math.max(1, 0.16 * top[2]), 6.4 * top[2], shade, floor);
          p.rect(top[0] - 0.6 * top[2], top[1] + 0.3 * top[2], 1.3 * top[2], Math.max(1, 0.1 * top[2]), shade, floor);
          if (wire) for (let k = 0; k < 8; k += 1) {
            const hang = (share) => {
              // Along the wire itself, and not along the picture of it, so a near pole doesn't bring it down to the road.
              const size = 1 / mix(1 / wire[2], 1 / top[2], share);
              const seen = (share * size) / top[2];
              return [mix(wire[0], top[0], seen), mix(wire[1], top[1], seen) + (0.35 + Math.sin(share * Math.PI) * 0.7) * size];
            };
            p.line(...hang(k / 8), ...hang((k + 1) / 8), mix(0.028, air.haze, fogAt(top[4])));
          }
        }
        wire = top && top[2] ? top : null;
      }

      if (road.lamps[i] === which + 1 && kind === "street") {
        const spot = seen(post, side * 5.7, 0);
        drawLantern(p, spot, air, 1 - Math.exp(-spot[4] / Math.min(150, air.clear * 1.5)), floor);
        if (air.wet > 0.3) drawSmear(p, spot, tick, eye.g);
      } else if (road.lamps[i] === which + 1) drawLamp(p, seen(post, side * (5.7 + extra), 0), side, floor, tick, air, eye.g, dark);
      // Cats' eyes, down the middle, further than the lamps themselves can show you.
      if (side < 0 && i % 2 === 0 && isPaved(road.laid?.[i])) {
        const [ex, ey, es, wx, wz] = seen(post, 0, 0.03);
        const shine = clamp(lampsAt(wz, wx) * 9);
        if (es && shine > 0.12) p.rect(ex - 0.06 * es, ey - 1, Math.max(1, 0.12 * es), Math.max(1, 0.06 * es), shine, floor);
      }
      // And studs along both edges wherever it bends, so you see which way it goes, and how far round, before you're there.
      if (Math.abs(road.bend[i]) > STUDDED && isPaved(road.laid?.[i])) {
        const [ex, ey, es, wx, wz] = seen(post, side * 4.18, 0.05);
        const shine = clamp(lampsAt(wz, wx) * 14 + 0.3) * Math.exp(-wz / Math.min(190, air.clear * 2.2));
        if (es && wz > 5) p.rect(ex - 0.08 * es, ey - Math.max(eye.g, 0.09 * es), Math.max(eye.g, 0.16 * es), Math.max(eye.g, 0.09 * es), mix(air.haze, 1, shine), floor);
      }
      const marker = markerAt(road, i, side);
      const [px, py, ps, wx, wz] = seen(post, side * (edge - 0.35), 0);
      const shine = clamp(lampsAt(wz, wx) * 4 + 0.12);
      if (marker === "board") {
        const [w, h] = [2.3 * ps, 1.2 * ps];
        const bright = mix(0.3 + shine * 0.75, air.haze, 1 - Math.exp(-wz / 260));
        p.rect(px - 0.06 * ps, py - 1.2 * ps, Math.max(1, 0.12 * ps), 1.2 * ps, bright * 0.4, floor);
        p.rect(px - w / 2, py - 2.2 * ps, w, h, bright, floor);
        // The arrow points the way round, away from the side it stands on.
        if (w > 5) for (let a = 0; a < h; a += 1) {
          const tip = (1 - Math.abs((a / h) * 2 - 1)) * w * 0.34;
          p.rect(px - side * (tip - w * 0.12) - (side > 0 ? w * 0.24 : 0), py - 2.2 * ps + a, w * 0.24, 1, 0.03, floor);
        }
      } else if (marker && drive.fallen.includes(postOf(road, i, side))) p.rect(px - 0.5 * ps, py - 0.16 * ps, ps, Math.max(1, 0.16 * ps), lit(wx, wz, 0.8), floor);
      else if (marker) {
        // Up where the snow lies, they're tall and striped, so you can still find the road.
        if (road.poles && road.bare[i]) for (let k = 0; k < 6; k += 1) p.rect(px - 0.07 * ps, py - (k + 1) * 0.45 * ps, Math.max(1, 0.14 * ps), 0.45 * ps + 0.5, k % 2 ? lit(wx, wz, 1.2) : 0.05, floor);
        p.rect(px - 0.1 * ps, py - 1.05 * ps, Math.max(1, 0.2 * ps), 1.05 * ps, lit(wx, wz, 1.1), floor);
        p.rect(px - 0.1 * ps, py - 0.86 * ps, Math.max(1, 0.2 * ps), 0.26 * ps, 0.05, floor);
        p.rect(px - 0.06 * ps, py - 0.82 * ps, Math.max(1, 0.12 * ps), Math.max(1, 0.18 * ps), mix(0.35 + shine * 0.8, air.haze, 1 - Math.exp(-wz / 260)), floor);
      }
    }
  }
  // A work lamp is where you're going, so no bank of fog in front of it ever puts it out.
  for (const [[x, y, size, , z], floor] of beacons) if (z < 130) {
    const [half, top, share] = [Math.max(2.6, 0.62 * size), y - 2.5 * size, Math.exp(-z / 90)];
    const rim = Math.max(1.5, half * 0.3);
    p.rect(x - half - rim, top - half * 1.6 - rim, (half + rim) * 2, (half + rim) * 2, mix(air.haze, 0.05, share), floor);
    p.rect(x - half, top - half * 1.6, half * 2, half * 2, mix(air.haze, 1.1, share), floor);
  }
}

function drawSmear(p, [x, y, scale, , z], tick, g) {
  if (scale > 1) for (let j = 1; j < Math.min(90 * g, 6 * scale); j += 1) {
    const wide = Math.max(1, (0.12 + speck(j, tick >> 2) * 0.3) * scale);
    for (let k = -wide; k < wide; k += 1) p.add(x + k, y + j, 0.2 * Math.exp(-z / 90) * (0.3 + speck(j, 7)) * (j / (6 * scale)));
  }
}

function drawLamp(p, [x, y, scale, , z], side, floor, tick, air, g, dark) {
  // Its light again in the wet road, as far down as it is up.
  if (air.wet > 0.3) drawSmear(p, [x - side * 2 * scale, y, scale, 0, z], tick, g);
  const fog = Math.exp(-z / Math.min(150, air.clear * 1.5));
  const reach = side * 1.3 * scale;
  const post = mix(0.14 + dark * 0.35, air.haze, 1 - Math.exp(-z / air.clear));
  p.rect(x - 0.12 * scale, y - 0.9 * scale, Math.max(1, 0.24 * scale), 0.9 * scale, post, floor);
  p.rect(x - 0.06 * scale, y - 5.6 * scale, Math.max(1, 0.12 * scale), 5.6 * scale, post, floor);
  p.rect(x - 0.06 * scale, y - 5.6 * scale, Math.max(1, 0.04 * scale), 5.6 * scale, post * 1.8, floor);
  p.rect(Math.min(x, x - reach), y - 5.6 * scale, Math.abs(reach), Math.max(1, 0.1 * scale), post * 1.4, floor);
  p.glow(x - reach, y - 5.4 * scale, Math.min(70 * g, Math.max(3 * g, 2.6 * scale)), 0.62 * fog, floor);
  p.rect(x - reach - 0.34 * scale, y - 5.66 * scale, Math.max(1, 0.68 * scale), Math.max(1, 0.14 * scale), post, floor);
  p.rect(x - reach - 0.28 * scale, y - 5.52 * scale, Math.max(1, 0.56 * scale), Math.max(1, 0.16 * scale), mix(air.haze, 1.15, fog), floor);
}

/** Water off the back wheels, and a good deal more of it when they slide. */
export function drawSpray(p, eye, pose, drive, tick, { wet, snow }) {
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

/** A car standing on a road under a sky, ready to be drawn: { drive, camera }. */
export function sceneOf(road, car, at, air) {
  const drive = createDrive(road, car, at);
  const camera = { ...createCamera(), air };
  for (let i = 0; i < 60; i += 1) follow(camera, drive, true);
  return { drive, camera };
}
