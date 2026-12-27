// The Garage itself: a brick workshop with its door open on the night, and your car in the middle
// under the lamp. No React.
import { drawBody } from "./night-drive-body.js";
import { bonnetOf } from "./night-drive-fittings.js";
import { airOf } from "./night-drive-sky.js";

const speck = (n) => {
  const h = Math.imul((n | 0) ^ ((n | 0) >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const Z = 7.4; // metres from the car

/** Where everything stands in a picture this size. */
function layout(width, height) {
  const wide = Math.min(width / 320, height / 150);
  const floor = Math.round(height * 0.72);
  const reach = 262 * Math.min(width / 225, height / 150); // on a narrow screen the car comes before the walls
  return { wide, floor, eye: { middle: width * 0.5, horizon: height * 0.88 - (1.6 * reach) / Z, reach, up: 1.6 } };
}

/** `turn` is how far round it stands: a quarter turn shows its side, a half turn its face. */
export function drawWorkshop(p, car, { turn = 2.35, tick = 0, still = false, air = airOf() } = {}) {
  const { width, height } = p;
  const { wide, floor, eye } = layout(width, height);
  const lamp = width * 0.5;
  const brick = Math.max(5, Math.round(7 * wide));
  p.rect(0, 0, width, floor, (x, y) => {
    const row = Math.floor(y / brick);
    const light = Math.max(0, 0.56 - Math.hypot((x - lamp) * 0.55, (y - 6 * wide) * 0.6) / (190 * wide));
    return 0.07 + light + (speck(row * 97 + Math.floor((x + (row % 2) * brick) / (brick * 2)) * 31) - 0.5) * 0.03 - (y % brick === 0 || (x + (row % 2) * brick) % (brick * 2) === 0 ? 0.05 : 0);
  });
  p.rect(0, floor, width, height - floor, (x, y) => 0.1 + 0.4 * Math.exp(-(((x - lamp) / (120 * wide)) ** 2) - ((y - height * 0.9) / (height * 0.2)) ** 2) + (speck((x >> 1) * 7919 + y * 104729) - 0.5) * 0.04 - ((x - lamp) % Math.max(12, Math.round((y - floor + 30) * 1.4)) === 0 ? 0.05 : 0));
  p.rect(0, floor, width, 1, 0.02);

  // The door, open on whatever the night is doing.
  const [left, doorWide, doorTop] = [8 * wide, 58 * wide, floor - 84 * wide];
  p.rect(left - 3, doorTop - 3, doorWide + 6, floor - doorTop + 3, 0.02);
  p.rect(left, doorTop, doorWide, floor - doorTop, (x, y) => (y > floor - 22 * wide ? air.dark * 0.7 + air.snow * 0.4 : air.top + ((air.low - air.top) * (y - doorTop)) / (floor - doorTop)));
  for (let k = 0; k < 4; k += 1) p.rect(left, doorTop + k * 3, doorWide, 2, 0.3 - k * 0.04);
  if (air.stars > 0.1) for (let i = 0; i < 14; i += 1) p.add(left + speck(i * 91) * doorWide, doorTop + 13 + speck(i * 37) * 36 * wide, air.stars * 0.6);
  p.shape([[left + doorWide * 0.05, floor], [left + doorWide * 0.95, floor], [left + doorWide * 0.6, floor - 22 * wide], [left + doorWide * 0.5, floor - 22 * wide]], 0.05 + air.dark * 0.4 + air.snow * 0.3);
  p.glow(left + doorWide * 0.24, floor - 34 * wide, 12 * wide, 0.5);
  p.rect(left + doorWide * 0.22, floor - 35 * wide, Math.max(2, 2 * wide), Math.max(1, wide), 1);
  if (!still && air.rain + air.snow > 0.1) for (let i = 0; i < 24 * Math.min(2, air.rain + air.snow); i += 1) {
    const y = doorTop + 12 + ((speck(i * 53) * 200 + tick * (air.snow > 0.1 ? 0.35 : 1.8) * (1 + speck(i * 17) * 0.4)) % (floor - doorTop - 14));
    p.rect(left + 1 + speck(i * 71) * (doorWide - 3), y, 1, air.snow > 0.1 ? 1 : 3, air.snow > 0.1 ? 0.8 : 0.4);
  }
  if (air.clear < 90) p.rect(left, doorTop + 12, doorWide, floor - doorTop - 12, (x, y) => p.level[y * width + x] * 0.45 + air.haze * 0.55);

  // The bench, with everything hung up over it.
  const bench = width - 84 * wide;
  p.rect(bench, floor - 78 * wide, 74 * wide, 32 * wide, 0.05);
  p.rect(bench + 1, floor - 77 * wide, 74 * wide - 2, 32 * wide - 2, 0.24);
  for (let i = 0; i < 7; i += 1) {
    const [x, long] = [bench + (6 + i * 9.6) * wide, (9 + speck(i * 9 + 4) * 13) * wide];
    p.rect(x, floor - 72 * wide, Math.max(1, 1.6 * wide), long, 0.75);
    if (i % 3 === 0) p.rect(x - 2 * wide, floor - 72 * wide + long, 6 * wide, 3 * wide, 0.65);
    else if (i % 3 === 1) p.disc(x + wide * 0.7, floor - 72 * wide + long, 2.4 * wide, 0.7);
    else p.rect(x - wide, floor - 72 * wide, 4 * wide, 5 * wide, 0.4);
  }
  p.rect(bench - 2 * wide, floor - 27 * wide, 80 * wide, 4 * wide, 0.5);
  p.rect(bench - 2 * wide, floor - 27 * wide, 80 * wide, 1, 0.75);
  for (const x of [bench + 2 * wide, bench + 70 * wide]) p.rect(x, floor - 23 * wide, 4 * wide, 24 * wide, 0.04);
  p.rect(bench + 8 * wide, floor - 36 * wide, 15 * wide, 9 * wide, 0.4);
  p.rect(bench + 8 * wide, floor - 33 * wide, 15 * wide, 1, 0.05);
  p.disc(bench + 48 * wide, floor - 31 * wide, 4 * wide, 0.6);
  p.disc(bench + 48 * wide, floor - 31 * wide, 1.8 * wide, 0.06);
  // Tyres by the door.
  for (let i = 0; i < 4; i += 1) {
    const y = floor - (7 + i * 7) * wide;
    p.rect(left + doorWide + 12 * wide, y, 24 * wide, 6.4 * wide, 0.03);
    for (let k = 0; k < 6; k += 1) p.rect(left + doorWide + (14 + k * 3.6) * wide, y + wide, Math.max(1, wide), 4 * wide, 0.14);
  }

  // The lamp over it all.
  p.rect(lamp, 0, 1, 7 * wide, 0.02);
  p.shape([[lamp - 5 * wide, 6 * wide], [lamp + 6 * wide, 6 * wide], [lamp + 17 * wide, 13 * wide], [lamp - 16 * wide, 13 * wide]], 0.03);
  p.rect(lamp - 13 * wide, 13 * wide, 27 * wide, Math.max(1, 2 * wide), 1.1);
  p.glow(lamp, 14 * wide, 44 * wide, 0.36);

  drawBody(p, car.built ? car : car.id, eye, { x: 0, z: Z, ground: 0, yaw: turn, roll: 0, pitch: 0, steer: 0.22, light: 0.85, braking: false, reversing: false, lamps: [true, true], tick: still ? null : tick });
}

/** Which part of the bench belongs to where the car was pressed, or null for somewhere else. `x` and `y` are in the picture's own pixels. */
export function partAt(car, { width, height, turn }, x, y) {
  const { body } = car;
  const { eye } = layout(width, height);
  const spots = [];
  const spot = (tab, right, up, forward) => {
    const [across, deep] = [right * Math.cos(turn) + forward * Math.sin(turn), Z + forward * Math.cos(turn) - right * Math.sin(turn)];
    spots.push({ tab, deep, away: Math.hypot(eye.middle + (across * eye.reach) / deep - x, eye.horizon - ((up - eye.up) * eye.reach) / deep - y) });
  };
  const ends = body.lower.map(([forward]) => forward);
  for (const side of [-1, 1]) {
    for (const axle of body.axles) spot("wheels", side * body.half, body.tyre, axle);
    spot("lights", side * (body.half - body.lamp.out), body.lamp.up, Math.max(...ends));
    spot("lights", side * (body.half - body.back.out), (body.back.low + body.back.high) / 2, Math.min(...ends));
    spot("paint", side * body.half, body.lower[2][1] - 0.2, 0);
  }
  const [bonnet, up] = bonnetOf(body);
  spot("engine", 0, up, bonnet);
  spot("engine", 0, body.lower[0][1], Math.min(...ends));
  spot(car.tall > Math.max(...body.cabin.map(([, high]) => high)) + 0.05 ? "extras" : "body", 0, car.tall, (body.cabin[0][0] + body.cabin.at(-1)[0]) / 2);
  // What's on the far side is hidden by what's on the near one.
  const nearest = spots.sort((a, b) => a.away + a.deep * 3 - (b.away + b.deep * 3))[0];
  return nearest.away < eye.reach * 0.13 ? nearest.tab : null;
}
