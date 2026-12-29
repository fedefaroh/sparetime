// Baseball, seven a side for three innings. Everything is in metres and sixtieths of a second. Home is at 0, 0, and z runs out over the pitcher. No drawing.
export const [BASE, FENCE, TALL] = [18, 50, 1.9]; // from one base to the next, out to the hay bales, and how high those are
const D = BASE / Math.SQRT2;
export const BASES = [[0, 0], [D, D], [0, D * 2], [-D, D]];
export const BASE_NAMES = ["home", "first", "second", "third"];
export const MOUND = [0, 12];
export const ZONE = { half: 0.36, low: 0.5, high: 1.25 };
export const [WINDUP, LEAD] = [44, 6]; // steps from starting to throw until it's gone, and from starting to swing until the bat's there
export const INNINGS = 3;
const POSTS = [["pitcher", 0, 12], ["catcher", 0, -1.3], ["first", 11.6, 15.6], ["second", 5.4, 23.4], ["third", -10.6, 17], ["left", -14.5, 34], ["right", 13.5, 34.5]];
export const SQUADS = [
  [
    { name: "Ines", about: "Keeps the north light. Throws it as straight as the beam.", speed: 1, power: 1, arm: 1.08 },
    { name: "Wen", about: "Mends boats. Never drops one.", speed: 0.9, power: 1.06, arm: 1 },
    { name: "Eli", about: "Saves seeds in old tins. Never wastes a throw.", speed: 1.02, power: 0.94, arm: 1.04 },
    { name: "Joan", about: "Has a new baby. Quickest to first.", speed: 1.12, power: 0.92, arm: 0.98, left: true },
    { name: "Finlay", about: "Home from sea. Hits it a very long way.", speed: 1, power: 1.12, arm: 1.05 },
    { name: "Una", about: "Works a loom. Knows the ball by the sound of it.", speed: 0.96, power: 0.96, arm: 1 },
    { name: "Bill", about: "Plays the accordion. Joan’s other half, and a step behind.", speed: 1, power: 1.04, arm: 1.06, left: true },
  ],
  [
    { name: "Peg", about: "Holds the Friday dance. You can’t tell what’s coming.", speed: 1.08, power: 0.92, arm: 1.04 },
    { name: "Hal", about: "Keeps bees. Never hears you call for it.", speed: 0.9, power: 1.04, arm: 1 },
    { name: "Jack", about: "Works iron. Stand well back.", speed: 0.92, power: 1.14, arm: 1.04 },
    { name: "Nell", about: "Milks forty cows. It’s Nell’s field.", speed: 1.02, power: 1, arm: 1, left: true },
    { name: "Amos", about: "Grinds flour. Runs all evening.", speed: 1.12, power: 0.94, arm: 0.98 },
    { name: "Ivor", about: "Teaches the whole school. Lets the bad ones go by.", speed: 0.98, power: 0.96, arm: 1.02 },
    { name: "Ruth", about: "The Reverend. Throws from the back of the church.", speed: 0.96, power: 1, arm: 1.08 },
  ],
];
// What Hill Farms are like. `pace` is how long a fast one takes to get to you, `window` how many steps either side still hits it, `eye` how well they time theirs, `chase` how
// often they go after a bad one, `legs` how quick they are in the field, `think` how long before they throw, and `dare` how much room they want before they run.
const LEVELS = {
  gentle: { pace: 68, window: 12, eye: 1.05, chase: 0.42, legs: 0.86, think: 30, dare: 22 },
  fair: { pace: 56, window: 8.5, eye: 0.8, chase: 0.3, legs: 0.95, think: 20, dare: 14 },
  hard: { pace: 48, window: 7, eye: 0.64, chase: 0.18, legs: 1.03, think: 13, dare: 8 },
};
const [RUN, CHASE, THROW, REACH, DIVE] = [7.3, 4.9, 22, 0.95, 2.5];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const far = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

/** Where somebody `s` metres round the bases is. */
export function along(s) {
  const k = clamp(s, 0, BASE * 4);
  const i = Math.min(3, Math.floor(k / BASE));
  const [[ax, az], [bx, bz]] = [BASES[i], BASES[(i + 1) % 4]];
  const t = k / BASE - i;
  return [ax + (bx - ax) * t, az + (bz - az) * t];
}
export const batting = (g) => (g.top ? 1 : 0); // Hill Farms go first, as visitors do
export const yours = (g) => batting(g) === 0;
export const inZone = ({ x, y }) => Math.abs(x) <= ZONE.half && y >= ZONE.low && y <= ZONE.high;

function field(g) {
  const team = 1 - batting(g);
  g.fielders = POSTS.map(([post, x, z], i) => ({ post, team, who: SQUADS[team][i], x, z, home: [x, z], face: Math.PI / 2, run: 0, speed: 0, down: 0, dive: null, breath: 1 }));
}
export function createMatch({ level = "gentle", random = Math.random } = {}) {
  const g = {
    level, random, set: LEVELS[level], inning: 1, top: true, score: [0, 0], lines: [[], []], hits: [0, 0], homers: [0, 0], next: [0, 0], outs: 0, strikes: 0, balls: 0,
    runners: [], state: "ready", wait: 70, ball: null, events: [], aim: { x: 0, y: 0.85 }, expect: 0, last: [], pitch: null, me: null, to: null, tick: 0, note: null, drill: false, over: false, pressed: {},
  };
  field(g);
  g.lines[1].push(0);
  up(g);
  return g;
}
const say = (g, what, who = null, more = {}) => g.events.push({ what, who, ...more });
const gauss = (g) => (g.random() + g.random() + g.random() + g.random() - 2) * 1.22;

/** Somebody new comes up to bat. */
function up(g) {
  const team = batting(g);
  g.batter = SQUADS[team][g.next[team] % 7];
  g.next[team] += 1;
  [g.strikes, g.balls] = [0, 0];
  g.last = [];
  g.expect = 0;
  say(g, "up", g.batter);
}
function ready(g, wait = 48) {
  Object.assign(g, { state: "ready", wait, ball: null, pitch: null, me: null, to: null, swing: null, note: null, caught: false });
  g.steal = false;
  for (const f of g.fielders) Object.assign(f, { down: 0, dive: null, goal: null });
}
const pause = (g, note, wait = 70, then = ready) => Object.assign(g, { state: "dead", note, wait, then });

// Pitching.
function throwPitch(g, kind, aim) {
  const { pace } = yours(g) ? g.set : LEVELS.fair;
  const time = kind === "slow" ? pace * 1.42 : pace;
  const stray = kind === "slow" ? 0.05 : 0.085;
  g.pitch = { kind, x: aim.x + gauss(g) * stray, y: clamp(aim.y + gauss(g) * stray, 0.15, 1.9), bend: aim.bend ?? 0, time, at: 0 };
  Object.assign(g, { state: "windup", wait: 0, swing: null });
}
/** Where the ball is on its way in. It bends late. */
export function pitched({ x, y, bend, time, at, kind }) {
  const k = at / time;
  const t = Math.min(1, k);
  const rise = kind === "slow" ? 1.5 : 0.35;
  return { x: 0.3 * (1 - t) + x * t - bend * (t - t ** 3), y: 1.75 * (1 - t) + y * t + rise * t * (1 - t) * 2 - Math.max(0, k - 1) * 0.4, z: 10.9 * (1 - k) };
}
function theirPitch(g) {
  const kind = g.random() < 0.34 ? "slow" : "fast";
  const behind = g.balls - g.strikes;
  const good = g.random() < 0.56 + behind * 0.09 + (g.level === "gentle" ? 0.08 : 0);
  let aim;
  if (good) aim = { x: (g.random() - 0.5) * ZONE.half * 1.7, y: ZONE.low + 0.08 + g.random() * (ZONE.high - ZONE.low - 0.16) };
  else {
    const out = 0.2 + g.random() * 0.4;
    const side = Math.floor(g.random() * 4);
    aim = side < 2 ? { x: (side ? 1 : -1) * (ZONE.half + out), y: 0.6 + g.random() * 0.6 } : side === 2 ? { x: (g.random() - 0.5) * 0.5, y: ZONE.low - out * 0.8 } : { x: (g.random() - 0.5) * 0.5, y: ZONE.high + out };
  }
  aim.bend = g.random() < (g.level === "hard" ? 0.5 : g.level === "fair" ? 0.3 : 0.12) ? (g.random() < 0.5 ? -1 : 1) * 0.7 : 0;
  throwPitch(g, kind, aim);
}
/** Whether and when Hill Farms will swing at this one, worked out once it's on its way. */
function theirSwing(g) {
  const { pitch, set } = g;
  const good = inZone(pitch);
  const edge = Math.max(Math.abs(pitch.x) / ZONE.half, Math.abs(pitch.y - 0.875) / 0.375);
  const chance = good ? (g.strikes === 2 ? 0.94 : 0.7) : clamp(set.chase + (g.strikes === 2 ? 0.16 : 0) - (edge - 1) * 0.3 + (pitch.kind === "slow" ? 0.08 : 0));
  if (g.random() > chance) return null;
  const same = g.last.filter((kind) => kind === pitch.kind).length; // the same thing again is easier to time
  const fooled = g.expect ? ((g.expect - pitch.time) / pitch.time) * 1.75 : 0;
  const off = gauss(g) * (set.eye - Math.min(0.24, same * 0.08) + Math.max(0, edge - 0.6) * 0.3 + Math.abs(pitch.bend) * 0.18) + fooled;
  const look = g.random();
  return { at: Math.round(pitch.time - LEAD + off * set.window), aim: { x: (g.random() - 0.5) * 1.4, z: look < 0.36 ? -1 : look < 0.72 ? 0 : 1 } };
}

// Hitting it.
function path(ball) {
  const list = [];
  let { x, y, z, vx, vy, vz } = ball;
  let [bounced, gone] = [false, null];
  for (let i = 0; i < 900; i += 1) {
    const speed = Math.hypot(vx, vy, vz);
    if (y > 0 || vy > 0.4) { const drag = 0.0068 * speed; vx -= vx * drag / 60 * 1; vz -= vz * drag / 60; vy -= (9.8 + vy * drag) / 60; }
    else { const flat = Math.hypot(vx, vz); const less = Math.max(0, flat - 4.6 / 60) / (flat || 1); vx *= less; vz *= less; vy = 0; y = 0; bounced = true; }
    x += vx / 60; y += vy / 60; z += vz / 60;
    if (y < 0) { y = 0; bounced = true; vy = Math.abs(vy) > 1.6 ? -vy * 0.44 : 0; vx *= 0.8; vz *= 0.8; }
    const r = Math.hypot(x, z);
    if (!gone && r > FENCE && z > 0) {
      if (y > TALL) gone = { bounced, i };
      else { const [nx, nz] = [x / r, z / r]; const into = vx * nx + vz * nz; if (into > 0) { vx = (vx - 1.7 * into * nx) * 0.6; vz = (vz - 1.7 * into * nz) * 0.6; x = nx * FENCE; z = nz * FENCE; } }
    }
    list.push({ x, y, z, bounced });
    if ((gone && i > gone.i + 70) || (y === 0 && Math.hypot(vx, vz) < 0.05)) break;
  }
  return { list, gone };
}
function contact(g, off, aim) {
  const { pitch, batter } = g;
  const side = batter.left ? 1 : -1; // which way pulling it goes
  const wide = Math.max(0, Math.abs(pitch.x) - ZONE.half, pitch.y - ZONE.high, ZONE.low - pitch.y);
  const good = clamp((1 - Math.abs(off) ** 1.6) * (1 - wide * 1.3));
  const turn = ((aim.x * 25 - off * side * -1 * -30 + gauss(g) * 7) * Math.PI) / 180;
  const lift = ((aim.z < 0 ? 29 + gauss(g) * 7 : aim.z > 0 ? -4 + gauss(g) * 5 : 9 + gauss(g) * 8) + (pitch.y - 0.875) * 9 + (1 - good) * gauss(g) * 16) * (Math.PI / 180);
  const speed = (12 + 17.5 * good) * batter.power;
  const flat = Math.cos(lift) * speed;
  g.ball = { x: 0, y: Math.max(0.3, pitch.y), z: 0.4, vx: Math.sin(turn) * flat, vy: Math.sin(lift) * speed, vz: Math.cos(turn) * flat, owner: null, thrown: null, i: 0 };
  const { list, gone } = path(g.ball);
  Object.assign(g.ball, { path: list, gone });
  g.contact = { good, tick: g.tick, lift: lift * 57.3, aimed: aim.z, speed };
  if (Math.abs(turn) > Math.PI / 4 || (good < 0.1 && g.random() < 0.7)) {
    if (Math.abs(turn) <= Math.PI / 4) g.ball.path = path({ ...g.ball, vx: g.ball.vx * 0.4 + 6, vz: -4, vy: 9 }).list; // tipped up and back
    if (g.strikes < 2) g.strikes += 1;
    say(g, "foul", batter);
    for (const r of g.runners) r.goal = r.base;
    pause(g, "Foul", 80);
    g.foul = true;
    return;
  }
  g.foul = false;
  say(g, "hit", batter, { good, up: lift > 0.4 });
  live(g);
}
/** Puts one in play without anybody pitching it, for practice. In degrees and metres a second. */
export function launch(g, turn, lift, speed) {
  const [a, b] = [(turn * Math.PI) / 180, (lift * Math.PI) / 180];
  g.ball = { x: 0, y: 0.9, z: 0.4, vx: Math.sin(a) * Math.cos(b) * speed, vy: Math.sin(b) * speed, vz: Math.cos(a) * Math.cos(b) * speed, owner: null, thrown: null, i: 0 };
  const { list, gone } = path(g.ball);
  Object.assign(g.ball, { path: list, gone });
  g.contact = { good: 0.8, tick: g.tick };
  live(g);
}
/** The ball's in play: everybody runs. */
function live(g, hit = true) {
  g.state = "live";
  g.play = { runs: [], outs: 0, still: 0, hit, last: null, age: 0, start: g.runners.map((r) => r.base) };
  if (hit) {
    const batter = { who: g.batter, s: 0.6, base: 0, goal: 1, run: 0, batter: true };
    g.runners.push(batter);
  }
  const at = (base) => g.runners.some((r) => r.base === base);
  for (const r of g.runners) {
    r.must = null;
    r.forced = hit && (r.base === 0 || Array.from({ length: r.base - 1 }, (_, i) => i + 1).every(at));
  }
  if (g.ball.gone && hit) {
    g.homer = !g.ball.gone.bounced;
    const many = g.homer ? 4 : 2;
    for (const r of g.runners) r.goal = Math.min(4, r.base + many);
  } else g.homer = false;
  choose(g);
}
/** Who can get to it first, and where, `from` a step of its path. */
function meet(g, f, from) {
  const pace = (CHASE * f.who.speed * (f.team ? g.set.legs : 1)) / 60;
  const { path: list } = g.ball;
  for (let i = from; i < list.length; i += 2) {
    const b = list[i];
    if (b.y > 2.3) continue;
    if (far(f.x, f.z, b.x, b.z) - REACH * 0.7 <= pace * Math.max(0, i - from - 22)) return { i, x: b.x, z: b.z };
  }
  const end = list.at(-1);
  return { i: list.length + (far(f.x, f.z, end.x, end.z) / pace), x: end.x, z: end.z };
}
function choose(g) {
  const all = g.fielders.filter((f) => !f.down).map((f) => ({ f, ...meet(g, f, g.ball.i) })).filter(({ f, i }) => !(f.post === "catcher" && i > 60)).sort((a, b) => a.i - b.i);
  [g.chase, g.back] = all;
  if (g.chase && !yours(g)) g.me = g.chase.f;
  cover(g);
}
/** Somebody on every base, whoever's nearest and isn't after the ball. */
function cover(g) {
  g.covers = [null, null, null, null];
  const busy = new Set([g.chase?.f, g.ball.owner].filter(Boolean));
  const free = g.fielders.filter((f) => !busy.has(f) && !["left", "right"].includes(f.post));
  for (const [i, post] of [[0, "catcher"], [1, "first"], [2, "second"], [3, "third"]]) { const f = free.find((one) => one.post === post); if (f) { g.covers[i] = f; busy.add(f); } }
  for (let i = 0; i < 4; i += 1) if (!g.covers[i]) {
    const f = g.fielders.filter((one) => !busy.has(one)).sort((a, b) => far(a.x, a.z, ...BASES[i]) - far(b.x, b.z, ...BASES[i]))[0];
    if (f) { g.covers[i] = f; busy.add(f); }
  }
}
const pay = (g, r) => { r.home = true; g.play.runs.push(r); };
function out(g, r, how, by) {
  r.out = true;
  g.outs += 1;
  g.play.outs += 1;
  g.play.last = how;
  say(g, how, r.who, { by });
}
/** A throw from whoever has it to a base. */
function sling(g, base) {
  const f = g.ball.owner;
  const [tx, tz] = BASES[base];
  const long = far(f.x, f.z, tx, tz);
  if (long < 1.2) return;
  const n = Math.max(6, Math.round((long / (THROW * f.who.arm)) * 60) + 6);
  Object.assign(g.ball, { owner: null, thrown: { base, from: { x: f.x, z: f.z }, n, i: 0, long } });
  f.threw = g.tick;
  if (!yours(g)) g.me = g.covers[base] ?? g.me;
  g.to = null;
  say(g, "throw", f.who, { base });
}
/** How many steps until the ball could be at a base. */
function ballTo(g, base) {
  const { ball } = g;
  const [bx, bz] = BASES[base % 4];
  const think = yours(g) ? g.set.think : 16;
  if (ball.owner) return (ball.owner.hold ?? 0) + (far(ball.owner.x, ball.owner.z, bx, bz) / THROW) * 60 + 6;
  if (ball.thrown) { const { n, i, base: b } = ball.thrown; return n - i + (b === base % 4 ? 0 : 14 + (far(...BASES[b], bx, bz) / THROW) * 60); }
  const { i, x, z } = g.chase ?? { i: ball.i + 60, x: ball.x, z: ball.z };
  return i - ball.i + think + (far(x, z, bx, bz) / THROW) * 60 + 6;
}
const runTo = (r, base) => (Math.abs(base * BASE - r.s) / (RUN * r.who.speed)) * 60;
/** Which base is worth throwing to: the furthest round where somebody can still be got, or in front of whoever's furthest on. */
export function bestBase(g) {
  let best = null;
  for (const r of g.runners) {
    if (r.out || r.home) continue;
    const back = r.must !== null && r.s > r.must * BASE + 0.4;
    const base = back ? r.must : r.goal;
    if (!back && Math.abs(r.s - base * BASE) < 0.2) continue;
    const spare = runTo(r, base) - ballTo(g, base);
    if (spare > -2 && (!best || base > best.base)) best = { base, spare };
  }
  if (best) return best.base % 4;
  const lead = Math.max(0, ...g.runners.filter((r) => !r.out && !r.home).map((r) => Math.ceil(r.s / BASE - 0.05)));
  return lead >= 3 ? 0 : lead + 1 > 3 ? 0 : Math.max(2, lead + 1) % 4;
}

/** Everybody on the bases decides, the one in front first. */
function coach(g) {
  const { ball, play } = g;
  const list = g.runners.filter((r) => !r.out && !r.home).sort((a, b) => b.s - a.s);
  const air = play.hit && !ball.owner && !ball.thrown && !ball.path?.[ball.i]?.bounced && !play.caught;
  let ahead = 5;
  for (const r of list) {
    if (r.must !== null) { r.goal = r.must; if (r.s <= r.must * BASE + 0.05) r.must = null; ahead = r.goal; continue; }
    if (air && !r.batter && g.outs < 2 && !r.sent) { r.goal = r.base; r.creep = g.hang > 50 ? 0.28 : 0; ahead = r.base; if (r.creep) ahead = r.base + 0.5; continue; }
    r.creep = 0;
    if (r.forced && r.goal === r.base) r.goal = r.base + 1;
    const mine = g.wait4you ? 999 : !yours(g) ? g.set.dare : 20;
    const near = Math.abs(r.goal * BASE - r.s) < 5 || r.s >= r.goal * BASE - 0.1;
    if (near && r.goal < 4 && !g.ball.gone && !r.told) {
      const next = r.goal + 1;
      if ((next < ahead || next === 4) && runTo(r, next) + mine < ballTo(g, next)) r.goal = next;
    }
    // Turning back, if the ball's there first and nobody's behind.
    const from = r.goal - 1;
    if (r.goal - r.base > (r.forced ? 1 : 0) && r.s < r.goal * BASE - 5 && r.s >= from * BASE && !r.told && ballTo(g, r.goal) + 14 < runTo(r, r.goal) && ball.owner) r.goal = from;
    if (r.goal >= ahead && r.goal < 4 && r.goal > Math.ceil(r.s / BASE - 0.02)) r.goal = Math.max(Math.ceil(r.s / BASE - 0.02), ahead - 1);
    ahead = r.goal === 4 ? 5 : r.goal;
  }
}
function orders(g, press) {
  const list = g.runners.filter((r) => !r.out && !r.home).sort((a, b) => b.s - a.s);
  if (press.pass) {
    let ahead = 5;
    let any = false;
    for (const r of list) {
      const can = r.must === null && r.goal < 4 && (r.goal + 1 < ahead || r.goal + 1 === 4) && r.goal * BASE - r.s < 9;
      if (can) { r.goal += 1; r.told = true; r.sent = true; any = true; }
      ahead = r.goal === 4 ? 5 : r.goal;
    }
    if (any) say(g, "go", list[0]?.who);
  }
  if (press.shoot) for (const r of list) {
    const safe = Math.max(r.forced ? r.base + 1 : r.base, Math.floor(r.s / BASE + 0.001));
    if (r.goal > safe) { r.goal = safe; r.told = true; r.sent = false; }
  }
}
function runners(g, quick = 1) {
  for (const r of g.runners) {
    if (r.out) { r.gone = (r.gone ?? 0) + 1; continue; }
    const goal = r.goal * BASE + (r.creep ? r.creep * BASE : 0);
    const pace = (RUN * r.who.speed * quick) / 60;
    const gap = goal - r.s;
    r.way = Math.sign(gap);
    if (Math.abs(gap) <= pace) { r.s = goal; r.moving = false; if (r.goal === 4 && !r.home && g.play) pay(g, r); } else { r.s += Math.sign(gap) * pace; r.run += pace; r.moving = true; }
    if (r.told && r.s === r.goal * BASE) r.told = false;
  }
}

function walkTo(f, x, z, pace) {
  const d = far(f.x, f.z, x, z);
  if (d < 0.12) { f.speed *= 0.7; return true; }
  const go = Math.min(d, pace / 60);
  f.x += ((x - f.x) / d) * go; f.z += ((z - f.z) / d) * go;
  f.face = Math.atan2(-(z - f.z), x - f.x);
  f.run += go; f.speed = clamp(pace / 7);
  return d - go < 0.12;
}
function fielding(g, input, press) {
  const { ball } = g;
  const you = !yours(g);
  const legs = you ? 1 : g.set.legs;
  if (you && press.pass && !ball.owner && !ball.thrown) { // be somebody else
    const other = g.fielders.filter((f) => f !== g.me && !f.down).sort((a, b) => far(a.x, a.z, ball.x, ball.z) - far(b.x, b.z, ball.x, ball.z))[0];
    if (other) { g.me = other; g.chase = { f: other, ...meet(g, other, ball.i) }; cover(g); }
  }
  for (const f of g.fielders) {
    f.speed = Math.max(0, f.speed - 0.08);
    if (f.down) { f.down -= 1; if (f.dive) { f.x += f.dive.x; f.z += f.dive.z; f.dive.x *= 0.86; f.dive.z *= 0.86; } if (!f.down) f.dive = null; continue; }
    if (f === ball.owner) continue;
    const pace = CHASE * f.who.speed * legs;
    if (!ball.owner && !ball.thrown && f === g.chase?.f) {
      const to = g.chase;
      if (you && f === g.me) {
        const push = Math.hypot(input.x, input.z);
        const fast = input.fast && f.breath > 0.02;
        f.breath = clamp(f.breath + (fast ? -0.011 : 0.004));
        const own = pace * (fast ? 1.24 : 1);
        if (press.shoot) {
          const [dx, dz] = push ? [input.x / push, input.z / push] : [ball.x - f.x, ball.z - f.z].map((v, _, a) => v / (Math.hypot(...a) || 1));
          f.dive = { x: dx * 0.3, z: dz * 0.3 }; f.down = 42; f.face = Math.atan2(-dz, dx); f.dove = g.tick;
          continue;
        }
        if (push) { f.x += (input.x / push) * own / 60; f.z += (input.z / push) * own / 60; f.face = Math.atan2(-input.z, input.x); f.run += own / 60; f.speed = clamp(own / 7); f.x = clamp(f.x, -44, 44); f.z = clamp(f.z, -4, 46); } else walkTo(f, to.x, to.z, own * 0.86); // left alone, they go by themselves
      } else walkTo(f, to.x, to.z, pace);
      continue;
    }
    const base = g.covers?.indexOf(f) ?? -1;
    if (base >= 0) { const [bx, bz] = BASES[base]; if (walkTo(f, bx * 0.985, bz + (base ? 0 : 0.2), pace) || far(f.x, f.z, bx, bz) < 1) { const at = [ball.x - f.x, ball.z - f.z]; f.face = Math.atan2(-at[1], at[0]); } } else if (!ball.owner && f === g.back?.f) walkTo(f, f.x + (g.chase.x * 1.08 - f.x), f.z + (g.chase.z + 3 - f.z), pace * 0.8);
  }
}
/** Whoever's near enough takes it. */
function pick(g) {
  const { ball } = g;
  if (ball.gone && ball.i > ball.gone.i) return;
  for (const f of g.fielders) {
    const reach = f.dive ? DIVE * 0.62 : f.down ? 0 : REACH;
    if (f.team === 0 && f !== g.chase?.f && !ball.thrown && far(f.x, f.z, ball.x, ball.z) > 0.7) continue;
    if (f.threw > g.tick - 25 || far(f.x, f.z, ball.x, ball.z) > reach || ball.y > (f.dive ? 1.7 : 2.4) || g.play.age < 8) continue;
    const air = g.play.hit && !ball.thrown && !ball.path[Math.min(ball.i, ball.path.length - 1)].bounced;
    take(g, f);
    if (air) {
      g.play.caught = true;
      const batter = g.runners.find((r) => r.batter);
      out(g, batter, "caught", f.who);
      g.play.force = true;
      for (const r of g.runners) { r.forced = false; r.creep = 0; if (!r.out && !r.home && r.s > r.base * BASE + 0.05) r.must = r.base; }
    } else if (g.play.hit && !g.play.touched) say(g, "field", f.who);
    g.play.touched = true;
    return;
  }
}
function take(g, f) {
  const { ball } = g;
  Object.assign(ball, { owner: f, thrown: null, x: f.x, z: f.z, y: 1.1 });
  f.hold = (f.team ? g.set.think : 5) + (f.down ? 22 : 0);
  f.down = Math.min(f.down, 20);
  if (f.team === 0) g.me = f;
  g.to = null;
  cover(g);
}
/** Somebody has it: is anybody out? */
function touching(g) {
  const f = g.ball.owner;
  for (const r of g.runners) {
    if (r.out || r.home || g.outs >= 3) continue;
    const [x, z] = along(r.s);
    const on = Math.abs(r.s - Math.round(r.s / BASE) * BASE) < 0.3 && (r.s > 1 || !r.batter);
    if (r.must !== null && far(f.x, f.z, ...BASES[r.must]) < 1.15 && r.s > r.must * BASE + 0.3) { out(g, r, "back", f.who); g.play.force = true; continue; }
    if (r.forced && r.base < 4 && r.s < (r.base + 1) * BASE - 0.15 && far(f.x, f.z, ...BASES[(r.base + 1) % 4]) < 1.15) {
      out(g, r, "force", f.who);
      g.play.force = true;
      for (const o of g.runners) if (o.base > r.base) o.forced = false; // nobody's pushing them on any more
      continue;
    }
    if (!on && far(f.x, f.z, x, z) < 1.15) { out(g, r, "tag", f.who); g.play.force = false; }
  }
}
function carry(g, input, press) {
  const { ball } = g;
  const f = ball.owner;
  if (f.hold > 0) f.hold -= 1;
  const busy = g.runners.some((r) => !r.out && !r.home && (Math.abs(r.s - r.goal * BASE) > 0.1 || r.must !== null));
  g.busy = busy;
  if (f.team === 0) {
    const { x, z } = input;
    if (x || z) g.to = Math.abs(x) > Math.abs(z) ? (x > 0 ? 1 : 3) : z < 0 ? 2 : 0; // the bases are where they are in the picture
    const to = g.to ?? bestBase(g);
    g.shown = to;
    if (press.pass) f.runs = to;
    if (f.runs !== undefined && f.runs !== null) { const [bx, bz] = BASES[g.to ?? f.runs]; if (walkTo(f, bx, bz, CHASE * f.who.speed)) f.runs = null; }
    if (press.shoot && !f.down) { f.runs = null; sling(g, to); }
  } else if (!f.hold && busy && !f.down) {
    const to = bestBase(g);
    const [bx, bz] = BASES[to];
    if (far(f.x, f.z, bx, bz) < 4.5) walkTo(f, bx, bz, CHASE * f.who.speed); else sling(g, to);
  }
  if (ball.owner) Object.assign(ball, { x: f.x, z: f.z, y: 1.1 });
}
function finishPlay(g) {
  const { play } = g;
  const third = g.outs >= 3;
  const batterIn = !g.runners.some((r) => r.batter && r.out);
  const runs = third && play.force ? [] : play.runs;
  const team = batting(g);
  if (runs.length) { g.score[team] += runs.length; g.lines[team][g.inning - 1] += runs.length; }
  if (play.hit && batterIn && !play.outs) { g.hits[team] += 1; }
  if (g.homer) { g.homers[team] += 1; }
  const batter = g.runners.find((r) => r.batter);
  const got = batter && !batter.out ? (batter.home ? 4 : Math.round(batter.s / BASE)) : 0;
  g.result = { runs: runs.length, outs: play.outs, got, how: play.last, homer: g.homer, hit: play.hit };
  const note = g.homer ? "Home run!" : play.outs > 1 ? "Two out at once!" : play.outs ? { caught: "Caught", force: "Out", tag: "Tagged out", back: "Out, off the base" }[play.last] : play.hit ? ["", "Safe at first", "Two bases!", "Three bases!", "All the way home!"][got] : "Safe";
  if (runs.length) say(g, "run", runs[0].who, { n: runs.length, homer: g.homer });
  settle(g);
  for (const r of g.runners) { r.base = Math.round(r.s / BASE); r.goal = r.base; r.batter = false; r.forced = false; r.told = false; r.sent = false; r.must = null; }
  const text = runs.length && !g.homer ? `${note === "Safe" ? "" : `${note}. `}${runs.length === 1 ? "One run" : `${runs.length} runs`} in` : note;
  g.play = null;
  if (won(g)) return pause(g, text, 90, over);
  if (play.hit && !third) up(g);
  return pause(g, text, 62, third ? change : ready);
}
const settle = (g) => { g.runners = g.runners.filter((r) => !r.out && !r.home); };
/** Harbour go in front at home in the last inning, and that's the end of it. */
const won = (g) => !g.top && g.inning >= INNINGS && g.score[0] > g.score[1];
const over = (g) => { g.over = true; g.state = "over"; say(g, "over"); };
function change(g) {
  if (g.drill) return ready(g);
  if (g.top ? g.inning >= INNINGS && g.score[0] > g.score[1] : g.inning >= INNINGS && g.score[0] !== g.score[1]) return over(g);
  if (!g.top) g.inning += 1;
  g.top = !g.top;
  g.lines[batting(g)].push(0);
  Object.assign(g, { outs: 0, runners: [], aim: { x: 0, y: 0.85 } });
  field(g);
  ready(g, 120);
  g.fresh = true;
  if (g.inning > INNINGS) { // after three, everybody starts with somebody on second, or it could go on all night
    const team = batting(g);
    g.runners.push({ who: SQUADS[team][(g.next[team] + 6) % 7], s: BASE * 2, base: 2, goal: 2, run: 0, forced: false, must: null });
    say(g, "extra");
  }
  up(g);
  say(g, "change");
  return undefined;
}
function strike(g, how) {
  g.strikes += 1;
  if (g.strikes < 3) { say(g, how, g.batter); return thrown(g, how === "looking" ? "Strike" : "Swing and a miss"); }
  g.outs += 1;
  say(g, "strikeout", g.batter);
  const last = g.outs >= 3;
  if (!last) up(g);
  return last ? pause(g, "Strike three. Out", 80, change) : thrown(g, "Strike three. Out");
}
/** The catcher has it, and the runners may be off. */
function thrown(g, note) {
  if (g.runners.some((r) => r.goal !== r.base)) {
    const f = g.fielders[1];
    g.ball = { x: f.x, y: 1.1, z: f.z, owner: null, thrown: null, i: 0, path: [{ x: 0, y: 1, z: -1.2, bounced: true }], gone: null };
    live(g, false);
    g.chase = { f, i: 0, x: f.x, z: f.z };
    take(g, f);
    g.play.hit = false;
    return undefined;
  }
  return pause(g, note, 44);
}
function ball4(g) {
  g.balls += 1;
  if (g.balls < 4) { say(g, "ball", g.batter); return thrown(g, "Ball"); }
  say(g, "walk", g.batter);
  // Everybody with somebody behind them moves up.
  let base = 1;
  const on = (b) => g.runners.find((r) => r.base === b);
  const push = [];
  while (on(base)) { push.push(on(base)); base += 1; }
  for (const r of push) { r.goal = r.base + 1; r.base += 1; }
  for (const r of g.runners) if (!push.includes(r)) r.goal = r.base;
  g.runners.push({ who: g.batter, s: 0.6, base: 1, goal: 1, run: 0, forced: false, must: null });
  const team = batting(g);
  if (g.runners.some((r) => r.base === 4)) { g.score[team] += 1; g.lines[team][g.inning - 1] += 1; say(g, "run", push.at(-1).who, { n: 1 }); }
  const done = won(g);
  if (!done) up(g);
  return pause(g, "Ball four. Take your base", 130, done ? over : ready);
}

/** Moves on by a sixtieth. `input`: { x, z, fast, pass, shoot }. Gives "change" at the end of a half, "over" at the end, or null. */
export function step(g, input) {
  const press = { pass: input.pass && !g.pressed.pass, shoot: input.shoot && !g.pressed.shoot, fast: input.fast && !g.pressed.fast };
  g.pressed = { pass: input.pass, shoot: input.shoot, fast: input.fast };
  g.tick += 1;
  const bats = yours(g);
  if (g.state === "over") return "over";
  if (g.state === "ready") {
    for (const f of g.fielders) if (!walkTo(f, ...f.home, 7)) { /* on the way back */ } else f.face = Math.PI / 2;
    runners(g, 1);
    if (g.wait > 0) { g.wait -= input.fast ? 3 : 1; return null; }
    if (bats) {
      if (press.pass && g.runners.length && !g.steal) { g.steal = true; say(g, "steal", g.runners.at(-1).who); }
      g.idle = (g.idle ?? 0) + 1;
      if (g.idle > 22 + g.lull) { g.idle = 0; g.lull = Math.floor(g.random() * 40); if (g.script) throwPitch(g, g.script.kind, g.script); else theirPitch(g); }
      g.lull ??= 20;
    } else {
      const push = Math.hypot(input.x, input.z);
      if (push) { g.aim.x = clamp(g.aim.x + (input.x / push) * 0.019, -0.85, 0.85); g.aim.y = clamp(g.aim.y - (input.z / push) * 0.019, 0.25, 1.65); }
      if (press.shoot || press.pass) throwPitch(g, press.shoot ? "fast" : "slow", g.aim);
    }
    return null;
  }
  if (g.state === "windup") {
    if (bats && press.pass && g.runners.length) g.steal = true;
    g.wait += 1;
    if (g.wait >= WINDUP) {
      g.state = "pitch";
      if (g.steal) { let ahead = 5; for (const r of [...g.runners].sort((a, b) => b.base - a.base)) { if (r.base < 3 && r.base + 1 < ahead) { r.goal = r.base + 1; r.sent = true; } ahead = r.goal; } }
      if (!bats) g.swing = g.noSwing ? null : theirSwing(g);
    }
    return null;
  }
  if (g.state === "pitch") {
    const { pitch } = g;
    pitch.at += 1;
    // Once it's gone, leaning on an arrow bends it a little.
    if (!bats && input.x && pitch.at < pitch.time * 0.8) { pitch.x = clamp(pitch.x + input.x * 0.0042, -1, 1); pitch.bend = clamp(pitch.bend + input.x * 0.012, -0.7, 0.7); }
    Object.assign(g, { ball: pitched(pitch) });
    runners(g, 1);
    if (bats && press.shoot && !g.swing) g.swing = { at: pitch.at, aim: { x: input.x, z: Math.sign(input.z) }, tick: g.tick };
    const { swing } = g;
    if (swing && !swing.tick && pitch.at >= swing.at) swing.tick = g.tick;
    if (swing && pitch.at >= pitch.time && pitch.at >= swing.at + 2) {
      if (!swing.checked) {
        swing.checked = true;
        const wide = Math.max(0, Math.abs(pitch.x) - ZONE.half, pitch.y - ZONE.high, ZONE.low - pitch.y);
        const off = (swing.at + LEAD - pitch.time) / Math.max(2, g.set.window * (1 - wide * 0.8));
        swing.off = off;
        if (Math.abs(off) <= 1) {
          if (bats) swing.aim = { x: input.x || swing.aim.x, z: Math.sign(input.z) || swing.aim.z };
          contact(g, off, swing.aim);
          g.note = null;
          return null;
        }
      }
    }
    if (pitch.at >= pitch.time * 1.12 + (swing ? 0 : 3)) {
      if (!bats) { g.last = [pitch.kind, ...g.last].slice(0, 3); g.expect = g.expect ? g.expect * 0.45 + pitch.time * 0.55 : pitch.time; }
      if (swing) strike(g, "miss"); else if (inZone(pitch)) strike(g, "looking"); else ball4(g);
    }
    return null;
  }
  if (g.state === "live") {
    const { ball, play } = g;
    play.age += 1;
    if (!ball.owner && !ball.thrown && ball.path) { ball.i = Math.min(ball.path.length - 1, ball.i + 1); const { x, y, z } = ball.path[ball.i]; Object.assign(ball, { x, y, z }); if (play.age === 1) { g.hang = ball.path.findIndex((b) => b.bounced); if (g.hang < 0) g.hang = 200; } }
    if (ball.thrown) {
      const t = ball.thrown;
      t.i += 1;
      const k = Math.min(1, t.i / t.n);
      const [bx, bz] = BASES[t.base];
      Object.assign(ball, { x: t.from.x + (bx - t.from.x) * k, z: t.from.z + (bz - t.from.z) * k, y: 1.5 + Math.sin(Math.PI * k) * t.long * 0.045 - (t.i > t.n ? 1 : 0) });
    }
    if (bats) orders(g, press);
    coach(g);
    runners(g);
    if (ball.owner) carry(g, input, press);
    if (!ball.owner) { fielding(g, input, press); if (!ball.thrown || ball.thrown.i >= ball.thrown.n - 1) pick(g); } else { fielding(g, { x: 0, z: 0 }, {}); touching(g); }
    if (ball.owner && g.runners.some((r) => !r.out)) touching(g);
    if (ball.gone && ball.i > ball.gone.i && ball.i === ball.gone.i + 1) say(g, g.homer ? "homer" : "over2", g.batter);
    const still = g.outs >= 3 || ((ball.owner || ball.gone) && g.runners.every((r) => r.out || r.home || (r.s === r.goal * BASE && r.must === null)));
    play.still = still ? play.still + 1 : 0;
    if (play.still > (g.outs >= 3 ? 30 : 34) || play.age > 1500) finishPlay(g);
    return null;
  }
  if (g.state === "dead") {
    if (g.ball?.path && g.foul) { g.ball.i = Math.min(g.ball.path.length - 1, g.ball.i + 1); const { x, y, z } = g.ball.path[g.ball.i]; Object.assign(g.ball, { x, y, z }); }
    runners(g, 1);
    g.wait -= input.fast ? 3 : 1;
    if (g.wait > 0) return null;
    g.foul = false;
    const { then } = g;
    for (const r of g.runners) { if (r.base >= 4) r.home = true; r.s = r.base * BASE; r.goal = r.base; r.sent = false; }
    settle(g);
    then(g);
    return then === change && !g.over ? "change" : g.over ? "over" : null;
  }
  return null;
}
