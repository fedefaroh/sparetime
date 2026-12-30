// How dice move on the table: thrown, knocking into each other and the edge, and coming to
// rest. What each die shows is settled before it is thrown; this only brings it to rest that
// way up. Everything is in the table's own measure, and nothing here draws.
export const TABLE = { width: 240, height: 168, tray: 42 };
export const HALF = 14; // half a die
const REACH = 19; // how close two dice may come to each other's middle, and to the edge
const EDGE = 5;
const TAU = Math.PI * 2;
const between = (random, low, high) => low + random() * (high - low);

/** Where dice may land: the whole table, or the part above the tray for kept dice. */
export const areaOf = (tray, table = TABLE) => ({ left: EDGE + REACH, right: table.width - EDGE - REACH, top: EDGE + REACH, bottom: table.height - EDGE - REACH - (tray ? TABLE.tray - 4 : 0) });
export const traySpot = (index, count, table = TABLE) => ({ x: table.width / 2 + (index - (count - 1) / 2) * Math.min(38, (table.width - 14) / count), y: table.height - TABLE.tray / 2 - 1 });

/** Dice set down in tidy rows, as they wait or as they were left. */
export function layOut(faces, tray, table = TABLE) {
  const { top, bottom } = areaOf(tray, table);
  const rows = faces.length > 3 ? [Math.ceil(faces.length / 2), Math.floor(faces.length / 2)] : [faces.length];
  const spots = rows.flatMap((across, row) => Array.from({ length: across }, (_, index) => ({
    x: table.width / 2 + (index - (across - 1) / 2) * 52,
    y: (top + bottom) / 2 + (row - (rows.length - 1) / 2) * 44,
  })));
  return faces.map((face, index) => ({ ...spots[index], z: 0, vx: 0, vy: 0, yaw: ((index * 7) % 5 - 2) * 0.09, spin: 0, tilt: 0, turns: 0, axis: 0, face, age: 1, life: 1, to: null }));
}

/** Throws one die from where it is. `push` is the speed and way of the hand, in pixels a second. */
export function throwDie(die, face, push, random = Math.random) {
  const speed = Math.min(620, Math.max(300, Math.hypot(push.x, push.y))) * between(random, 0.8, 1.15);
  const way = Math.atan2(push.y, push.x) + between(random, -0.45, 0.45);
  Object.assign(die, {
    face, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed, spin: between(random, -7, 7), axis: way + Math.PI / 2,
    turns: between(random, 2.2, 3.4) * TAU / 2, age: 0, life: between(random, 1, 1.45), to: null,
  });
}

/** Slides a die to a spot, for keeping it or putting it back. */
export function slideTo(die, spot) {
  die.to = spot;
}

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** An empty place on the table for a die taken back out of the tray. */
export function freeSpot(dice, index, tray, table = TABLE) {
  const { left, right, top, bottom } = areaOf(tray, table);
  const others = dice.filter((die, at) => at !== index).map((die) => die.to ?? die);
  let best = null;
  for (let y = top; y <= bottom; y += 6) for (let x = left; x <= right; x += 6) {
    const room = Math.min(...others.map((die) => apart(die, { x, y })), REACH * 2.4);
    const near = Math.hypot(x - dice[index].x, y - dice[index].y) / 1000;
    if (!best || room - near > best.score) best = { x, y, score: room - near };
  }
  return { x: best.x, y: best.y };
}

export const isMoving = (die) => die.age < die.life || die.to !== null;

/** Moves every die on by `dt` seconds. Returns how hard the hardest knock was, 0 to 1. */
export function step(dice, dt, tray, table = TABLE) {
  const { left, right, top, bottom } = areaOf(tray, table);
  let knock = 0;
  const loose = dice.filter((die) => die.age < die.life || (die.life !== 1 && !die.to && !die.kept));
  for (const die of dice) {
    if (die.to) {
      const share = Math.min(1, dt * 14);
      die.x += (die.to.x - die.x) * share;
      die.y += (die.to.y - die.y) * share;
      if (apart(die, die.to) < 0.6) Object.assign(die, die.to, { to: null });
      continue;
    }
    if (die.age >= die.life) continue;
    die.age = Math.min(die.life, die.age + dt);
    const left01 = 1 - die.age / die.life; // 1 as it leaves the hand, 0 at rest
    die.x += die.vx * left01 * dt;
    die.y += die.vy * left01 * dt;
    die.yaw += die.spin * left01 * dt;
    die.tilt = die.turns * left01 * left01;
    const bounce = Math.abs(Math.sin(left01 * left01 * 9)) * left01 * 16;
    if (die.z > 1.5 && bounce <= 1.5) knock = Math.max(knock, 0.25 + left01 * 0.5);
    die.z = bounce;
    for (const [axis, speed, low, high] of [["x", "vx", left, right], ["y", "vy", top, bottom]]) {
      if (die[axis] >= low && die[axis] <= high) continue;
      if ((die[axis] < low) === (die[speed] < 0)) {
        knock = Math.max(knock, Math.min(1, (Math.abs(die[speed]) * left01) / 300));
        die[speed] *= -0.72;
        die.spin *= -0.8;
      }
      die[axis] = Math.min(high, Math.max(low, die[axis]));
    }
  }
  // Twice over, so a push into a third die is passed on.
  for (let pass = 0; pass < 2; pass += 1) loose.forEach((a, index) => loose.slice(index + 1).forEach((b) => {
    const gap = apart(a, b);
    if (gap >= REACH * 2) return;
    const nx = gap ? (b.x - a.x) / gap : 1;
    const ny = gap ? (b.y - a.y) / gap : 0;
    const push = (REACH * 2 - gap) / 2;
    for (const [die, way] of [[a, -1], [b, 1]]) {
      die.x = Math.min(right, Math.max(left, die.x + nx * push * way));
      die.y = Math.min(bottom, Math.max(top, die.y + ny * push * way));
    }
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (closing <= 0) return;
    if (pass === 0) knock = Math.max(knock, Math.min(1, closing / 700));
    a.vx -= closing * nx * 0.9; a.vy -= closing * ny * 0.9;
    b.vx += closing * nx * 0.9; b.vy += closing * ny * 0.9;
  }));
  return knock;
}

/** Whether every die that isn't kept lies clear of the others. */
export const isClear = (dice) => dice.every((a, index) => dice.slice(index + 1).every((b) => apart(a, b) > HALF * 2));

/** One held in the hand at (x, y), rattling. `t` is seconds. */
export function shake(die, index, count, at, t) {
  const round = t * 15 + (index * TAU) / count;
  const wide = count > 1 ? 15 : 3;
  Object.assign(die, { x: at.x + Math.cos(round) * wide, y: at.y + Math.sin(round * 1.3) * wide * 0.7, z: 14, tilt: 0.7 + Math.sin(t * 21 + index * 2), axis: round, yaw: t * 5 + index, age: 1, life: 1, to: null });
}

// ---- Which way up. Each face has its middle direction, and the two ways across it.
const FRAMES = {
  1: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  6: [[1, 0, 0], [0, -1, 0], [0, 0, -1]],
  2: [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  5: [[0, 0, 1], [-1, 0, 0], [0, -1, 0]],
  3: [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
  4: [[0, -1, 0], [0, 0, 1], [-1, 0, 0]],
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The six sides of a die, each with its middle direction `n` and its two ways across, `u` and `v`. */
export function sidesOf({ face, tilt, axis, yaw }) {
  const base = FRAMES[face ?? 1];
  const [kx, ky] = [Math.cos(axis), Math.sin(axis)];
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  const turn = (local) => {
    const [x, y, z] = base.map((way) => dot(way, local)); // the settled way up
    const along = (kx * x + ky * y) * (1 - c); // tipped over `axis`, which lies flat on the table
    const [tx, ty, tz] = [x * c + ky * z * s + kx * along, y * c - kx * z * s + ky * along, z * c + (kx * y - ky * x) * s];
    return [tx * cy - ty * sy, tx * sy + ty * cy, tz];
  };
  return Object.entries(FRAMES).map(([side, [u, v, n]]) => ({ side: Number(side), n: turn(n), u: turn(u), v: turn(v) }));
}
/** The ones that can be seen from straight above. */
export const sidesUp = (die) => sidesOf(die).filter(({ n }) => n[2] > 0.04);
