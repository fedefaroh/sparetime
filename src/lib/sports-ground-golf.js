// Golf at the Sports Ground: Harbour v the Forest, two a side with one ball each, over six short holes. No React, no drawing.
// x runs from the tee to the flag, z across (up the screen is less), y is up. All in yards, more or less.
const [STEP, G] = [1 / 60, 20];
export const EDGE = 27; // how far out the woods begin
export const MOST = 8; // shots, and then you pick it up and walk on
export const GIVEN = 1.1; // this near, nobody makes you
export const LEVELS = { gentle: { turn: 0.13, length: 0.24 }, fair: { turn: 0.075, length: 0.14 }, hard: { turn: 0.04, length: 0.075 } };
/** `far` is their longest shot, `high` how much it goes up, `stray` how wide the light is, and `quick` how fast it moves. */
export const SQUADS = [
  [
    { name: "Ines", far: 84, high: 0.1, stray: 0.014, quick: 0.8, about: "Keeps the north light. Hits it low, under the wind, and it goes where Ines looked." },
    { name: "Finlay", far: 128, high: 0.21, stray: 0.045, quick: 1.15, about: "Home from sea. Hits it a very long way, over nearly anything, and lands somewhere near." },
  ],
  [
    { name: "Rowan", far: 88, high: 0.1, stray: 0.016, quick: 0.8, about: "Looks after the paths. Knows every tree on the course, and how a ball comes off it." },
    { name: "Edie", far: 122, high: 0.2, stray: 0.04, quick: 1.1, about: "Runs the sawmill. Hums before every shot. If the humming stops, it’s a hard one." },
  ],
];
const tree = (x, z, r = 3.4, h = 13) => ({ x, z, r, h });
/** The same hole, longer. */
const long = (k, h) => ({ ...h, pin: [h.pin[0] * k, h.pin[1]], path: h.path.map(([x, z]) => [x * k, z]), sand: h.sand.map(([x, z, r]) => [h.pin[0] * k + (x - h.pin[0]), z, r]), water: h.water.map(([x, z, a, b]) => [x * k, z, a * k, b]), trees: h.trees.map((t) => ({ ...t, x: t.x * k })), ...(h.wall && { wall: { ...h.wall, x: h.pin[0] * k + h.wall.x - h.pin[0] } }), ...(h.low && { low: { ...h.low, x: h.low.x * k } }) });
export const HOLES = [
  long(1.1, { name: "The First", says: "Short and straight. Get your eye in.", pin: [138, -2], path: [[0, 0], [70, 2], [138, -2]], wide: 13, green: 10, slope: [0, 0.35], sand: [[124, 9, 4]], water: [], trees: [tree(40, -19), tree(58, 20), tree(88, -20), tree(104, 19), tree(118, -17)] }),
  long(1.3, { name: "The Bend", says: "Round the trees, or over them if you’re Finlay.", pin: [172, -13], path: [[0, 8], [84, 15], [118, 8], [172, -13]], start: 8, wide: 9.5, green: 9, slope: [-0.5, 0.3], sand: [[158, -20, 4]], water: [], trees: [tree(66, -4, 4, 15), tree(76, -10, 4.4, 17), tree(78, 0, 4.2, 16), tree(88, -6, 4.4, 17), tree(90, 3, 3.6, 14), tree(100, -12, 4, 16), tree(102, -2, 3.8, 14), tree(58, -14), tree(130, 20), tree(48, 23)] }),
  long(1.3, { name: "The Pond", says: "Carry it, or go round by the dry side.", pin: [150, 3], path: [[0, 0], [66, -8], [104, -16], [150, 3]], wide: 9.5, green: 10, slope: [0.5, 0], sand: [[164, 7, 4]], water: [[106, 8, 24, 12.5]], trees: [tree(46, 18), tree(72, -23), tree(128, -23), tree(60, 23)] }),
  long(1.35, { name: "The Old Wall", says: "A low wall, right across. It’s kinder than it looks from the far side.", pin: [160, 6], path: [[0, 0], [80, -4], [160, 6]], wide: 12, green: 9, slope: [0, -0.6], sand: [[146, -2, 4], [147, 15, 3.6]], water: [], wall: { x: 172, from: -12, to: 24, h: 5 }, low: { x: 92, from: -27, to: 27, h: 2.2 }, trees: [tree(52, 18), tree(74, -20), tree(112, 21), tree(124, -18)] }),
  long(1.3, { name: "The Hollow", says: "The green’s in a dip. A near miss rolls in close.", pin: [126, -4], path: [[0, 4], [60, 6], [126, -4]], start: 4, wide: 10, green: 9, slope: [0, 0], bowl: 17, sand: [], water: [], trees: [tree(56, -12, 4, 15), tree(66, -20), tree(92, 16, 4, 15), tree(100, 22), tree(36, 21)] }),
  long(1.28, { name: "Home", says: "Back to the clubhouse. They’ve all come out to watch.", pin: [204, 0], path: [[0, 0], [90, 9], [150, 6], [204, 0]], wide: 11, green: 11, slope: [-0.4, -0.4], sand: [[188, -10, 4.4], [190, 11, 4]], water: [[128, -13, 17, 8]], trees: [tree(60, -16, 4, 15), tree(74, -20), tree(104, 23), tree(168, 22), tree(170, -21)] }),
];
export const pinOf = (h) => ({ x: h.pin[0], z: h.pin[1] });
export const teeOf = (h) => ({ x: 0, z: h.start ?? h.path[0][1] });
const near = (x, z, [ax, az], [bx, bz]) => { const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
/** What's underfoot: green, sand, water, fair, rough, or out in the woods. */
export function ground(h, x, z) {
  if (Math.abs(z) > EDGE || x < -14 || x > h.pin[0] + 26) return "out";
  if (Math.hypot(x - h.pin[0], z - h.pin[1]) < h.green) return "green";
  for (const [sx, sz, r] of h.sand) if (Math.hypot(x - sx, z - sz) < r) return "sand";
  for (const [wx, wz, a, b] of h.water) if (((x - wx) / a) ** 2 + ((z - wz) / b) ** 2 < 1) return "water";
  for (let i = 1; i < h.path.length; i += 1) if (near(x, z, h.path[i - 1], h.path[i]) < h.wide) return "fair";
  return "rough";
}
/** How a ball bounces up, carries on, and slows down as it rolls. */
const FEEL = { green: [0.3, 0.5, 5], fair: [0.38, 0.62, 10], rough: [0.25, 0.45, 26], sand: [0, 0.12, 90], out: [0.2, 0.3, 40], water: [0, 0, 90] };
/** How much of a full shot you can make from here. */
export const LIE = { green: 1, fair: 1, rough: 0.82, sand: 0.62, tee: 1, out: 0.8 };
const HOLE = { r: 0.52, speed: 6.4 };
/** Moves a ball on by a sixtieth. Returns what happened, or null: tree, wall, bounce, water, out, holed, stopped. */
function roll(h, wind, b) {
  const pin = pinOf(h);
  const was = b.x;
  b.x += b.vx * STEP; b.z += b.vz * STEP;
  let said = null;
  if (b.y > 0 || b.vy > 0) {
    b.vx += wind.x * STEP; b.vz += wind.z * STEP;
    b.vy -= G * STEP; b.y += b.vy * STEP;
    for (const t of h.trees) {
      if (b.hit !== t && b.y > 1.6 && b.y < t.h && Math.hypot(b.x - t.x, b.z - t.z) < t.r * Math.min(1, (t.h - b.y) / 4 + 0.35)) {
        b.hit = t; // leaves: it loses most of its speed, and comes off the side it went in
        const a = Math.atan2(b.z - t.z, b.x - t.x);
        const speed = Math.hypot(b.vx, b.vz) * 0.2;
        b.vx = b.vx * 0.12 + Math.cos(a) * speed; b.vz = b.vz * 0.12 + Math.sin(a) * speed; b.vy = Math.min(1, b.vy * 0.2);
        said = "tree";
      }
    }
    if (b.y <= 0) {
      b.y = 0;
      const on = ground(h, b.x, b.z);
      const [up, on2] = FEEL[on];
      if (on === "water") return "water";
      if (on === "out") return "out";
      const speed = Math.hypot(b.vx, b.vz);
      const keep = Math.max(on2, Math.min(0.92, on2 + 0.25 * (1 - Math.min(1, -b.vy / 14)))); // a low one skids on
      b.vx *= keep; b.vz *= keep;
      b.vy = -b.vy * up;
      if (b.vy < 1.6) b.vy = 0;
      said ??= speed > 2 ? "bounce" : null;
    }
  }
  if (b.y <= 0.01 && b.vy <= 0) {
    b.y = 0;
    const on = ground(h, b.x, b.z);
    if (on === "water") return "water";
    if (on === "out") return "out";
    const away = Math.hypot(b.x - pin.x, b.z - pin.z);
    if (on === "green") { b.vx += h.slope[0] * STEP; b.vz += h.slope[1] * STEP; }
    if (h.bowl && away < h.bowl && away > 1.5) { const pull = 3.2 * Math.min(1, away / 6); b.vx -= ((b.x - pin.x) / away) * pull * STEP; b.vz -= ((b.z - pin.z) / away) * pull * STEP; }
    const speed = Math.hypot(b.vx, b.vz);
    if (away < HOLE.r && speed < HOLE.speed) { b.x = pin.x; b.z = pin.z; b.vx = b.vz = 0; return "holed"; }
    const slow = FEEL[on][2] * (on === "fair" && h.bowl && away < h.bowl ? 0.55 : 1) * STEP;
    if (speed <= slow) { b.vx = b.vz = 0; return "stopped"; }
    b.vx -= (b.vx / speed) * slow; b.vz -= (b.vz / speed) * slow;
  }
  for (const w of [h.wall, h.low]) if (w && b.y < w.h && (was - w.x) * (b.x - w.x) <= 0 && was !== b.x && b.z > w.from && b.z < w.to) {
    b.x = w.x + (was < w.x ? -0.1 : 0.1); b.vx *= -0.45; b.vz *= 0.7; said = "wall";
  }
  return said;
}
/** The green's near enough to roll it: on it, or just beside. */
export const putting = (h, b) => ground(h, b.x, b.z) === "green";
/** How high it goes. */
export const topOf = (far, who) => far * who.high + 1.2 + (far < 30 ? far * 0.12 : 3.6 * (who.high > 0.15 ? 1 : 0.4));
/** Sets a ball going so that on a still evening, over flat ground, it would come down (or on the green, stop) `far` away. */
function hit(h, b, who, turn, far, putt) {
  const [cx, cz] = [Math.cos(turn), Math.sin(turn)];
  b.hit = null;
  if (putt) { const v = Math.sqrt(2 * FEEL.green[2] * Math.max(0.2, far)); Object.assign(b, { vx: cx * v, vz: cz * v, vy: 0, y: 0 }); return; }
  const top = topOf(far, who);
  const time = Math.sqrt((8 * top) / G);
  Object.assign(b, { vx: (cx * far) / time, vz: (cz * far) / time, vy: (G * time) / 2, y: 0.01 });
}
/** Tries a shot out without anybody seeing. Returns where it ends up, and whether it cost anything. */
export function ahead(h, wind, from, who, turn, far) {
  const b = { x: from.x, z: from.z, y: 0 };
  hit(h, b, who, turn, far, putting(h, from));
  let trees = 0;
  let edge = { x: from.x, z: from.z };
  for (let i = 0; i < 1200; i += 1) {
    const what = roll(h, wind, b);
    if (what === "tree") trees += 1;
    if (what === "holed" || what === "stopped") return { x: b.x, z: b.z, holed: what === "holed", lost: false, trees };
    if (what === "water" || what === "out") return { ...edge, holed: false, lost: true, trees };
    if (!["water", "out"].includes(ground(h, b.x, b.z))) edge = { x: b.x, z: b.z };
  }
  return { x: b.x, z: b.z, holed: false, lost: false, trees };
}
export const reach = (g, who = g.who) => {
  const away = Math.hypot(g.pin.x - g.ball.x, g.pin.z - g.ball.z);
  if (putting(g.hole, g.ball)) return Math.max(7, away * 1.9);
  const lie = g.ball.shots === 0 ? 1 : LIE[ground(g.hole, g.ball.x, g.ball.z)] ?? 0.8;
  return Math.min(who.far, Math.max(18, away * 1.55)) * lie;
};
const tell = (g, what, more = {}) => {
  if (what === "tree" || what === "water" || what === "out") g.missed = g.tick; // the owl looks round
  g.events.push({ what, side: g.side, who: g.who, ...more });
};

const airOf = (random) => { const [a, s] = [random() * Math.PI * 2, 0.5 + random() * 2.1]; return { x: Math.cos(a) * s, z: Math.sin(a) * s }; };
export function createMatch({ level = "gentle", random = Math.random, auto = false } = {}) {
  const g = { level, random, auto, score: [0, 0], card: [], at: -1, golden: false, honour: 0, events: [], tick: 0, shots: 0, tally: { long: 0, given: [0, 0], lost: [0, 0], putts: [0, 0] }, people: SQUADS };
  nextHole(g);
  return g;
}
/** Everybody walks to the next tee. */
export function nextHole(g, hole = null) {
  g.at += 1;
  g.hole = hole ?? HOLES[g.at % HOLES.length];
  g.pin = pinOf(g.hole);
  g.wind = airOf(g.random);
  const tee = teeOf(g.hole);
  g.balls = [0, 1].map((i) => ({ x: tee.x, z: tee.z + (i ? 1.4 : -1.4), y: 0, vx: 0, vy: 0, vz: 0, shots: 0, done: false, trail: [] }));
  g.side = g.honour;
  g.fresh = true;
  tell(g, "hole");
  turn(g);
}
const away = (g, i) => Math.hypot(g.balls[i].x - g.pin.x, g.balls[i].z - g.pin.z);
/** Whoever's further from the flag goes next. */
export function turn(g) {
  const [a, b] = g.balls;
  if (g.drill) g.side = 0;
  else if (a.done || b.done) g.side = a.done ? 1 : 0;
  else if (a.shots + b.shots === 0) g.side = g.honour;
  else if (a.shots === 0 || b.shots === 0) g.side = a.shots === 0 ? 0 : 1;
  else g.side = away(g, 0) >= away(g, 1) ? 0 : 1;
  g.ball = g.balls[g.side];
  if (a.shots + b.shots) g.fresh = false;
  g.state = "aim";
  g.since = 0;
  g.charge = null;
  g.plan = null;
  g.turning = 0;
  g.need = !g.drill && g.balls[1 - g.side].done ? g.balls[1 - g.side].shots : null;
  const squad = g.people[g.side];
  g.who = squad[away(g, g.side) > squad[0].far * 0.95 ? 1 : 0];
  g.turn = Math.atan2(g.pin.z - g.ball.z, g.pin.x - g.ball.x);
  g.held = true; // whatever was held down before doesn't count
  tell(g, "turn");
}
/** How many more shots it would probably take from here. */
function worth(g, at) {
  const { hole, pin } = g;
  if (at.holed) return at.flat ? 0 : 1; // nobody plans on a shot going straight in
  const d = Math.hypot(at.x - pin.x, at.z - pin.z);
  const on = ground(hole, at.x, at.z);
  let v = d < GIVEN ? 1 : on === "green" ? 1.25 + d * 0.085 : 2 + d * 0.0095 + (on === "rough" ? 0.22 : on === "sand" ? 0.5 : 0);
  if (d > 14) for (const t of hole.trees) { const f = ((t.x - at.x) * (pin.x - at.x) + (t.z - at.z) * (pin.z - at.z)) / (d * d); if (f > 0 && f < 0.4 && Math.hypot(at.x + (pin.x - at.x) * f - t.x, at.z + (pin.z - at.z) * f - t.z) < t.r + 1) { v += 0.35; break; } }
  return v + (at.lost ? 1.2 : 0);
}
/** The best shot anybody can see from here, tried out on the quiet. */
export function plan(g) {
  const { hole, wind, ball, pin } = g;
  const straight = Math.atan2(pin.z - ball.z, pin.x - ball.x);
  const flat = putting(hole, ball);
  let best = null;
  const look = (who, a, far) => {
    let v = worth(g, { ...ahead(hole, wind, ball, who, a, far), flat });
    if (!flat && v < (best?.v ?? 99)) v = v * 0.4 + 0.3 * (worth(g, ahead(hole, wind, ball, who, a + who.stray, far * 0.96)) + worth(g, ahead(hole, wind, ball, who, a - who.stray, far * 1.02)));
    if (!best || v < best.v) best = { v, who, a, far };
  };
  for (const who of flat ? [g.people[g.side][0]] : g.people[g.side]) {
    const most = reach(g, who);
    for (let i = -7; i <= 7; i += 1) for (let k = 1; k <= 9; k += 1) look(who, straight + i * (flat ? 0.03 : 0.055), most * (k / 9));
  }
  const { who, a, far } = best;
  const most = reach(g, who);
  for (let i = -3; i <= 3; i += 1) for (let k = -3; k <= 3; k += 1) look(who, a + i * (flat ? 0.01 : 0.016), Math.min(most, far + (k * most) / 34));
  return best;
}
/** The light runs out to the longest shot, waits, and comes back, until you let go. */
export const lightAt = (g) => { if (g.charge === null) return null; const t = g.charge * g.who.quick * 0.62; const c = t % 2.3; return reach(g) * Math.max(0.03, c < 1 ? c : c < 1.3 ? 1 : 2.3 - c); };
function swing(g, turning, far) {
  const { ball, hole, who, random } = g;
  const flat = putting(hole, ball);
  const off = () => (random() + random() - 1) * who.stray;
  ball.shots += 1;
  if (flat) g.tally.putts[g.side] += 1;
  ball.trail = [];
  ball.edge = { x: ball.x, z: ball.z };
  g.from = { x: ball.x, z: ball.z, on: ground(hole, ball.x, ball.z) };
  hit(hole, ball, who, turning + off() * (flat ? 0.35 : 1), far * (1 + off() * (flat ? 0.5 : 0.8)), flat);
  Object.assign(g, { state: "away", since: 0, charge: null, sent: { turn: turning, far, flat }, touched: false });
  tell(g, flat ? "putt" : "hit", { far });
}
export function change(g) { const squad = g.people[g.side]; g.who = squad[squad.indexOf(g.who) ? 0 : 1]; g.charge = null; tell(g, "change"); }
function theirs(g) {
  const { random } = g;
  if (g.since < 0.55) return;
  if (!g.plan) {
    const best = plan(g);
    const flat = putting(g.hole, g.ball);
    const miss = LEVELS[g.auto ? g.auto[g.side] : g.level];
    const off = () => random() + random() - 1;
    g.who = best.who;
    g.plan = { a: best.a + off() * miss.turn * (flat ? 0.9 : 1), far: Math.min(reach(g), best.far * (1 + off() * miss.length * (flat ? 1.8 : 1))), hard: best.v > 3.4 };
    g.swinging = 0;
    if (g.plan.hard && !flat) tell(g, "worry");
    else if (g.who.name === "Edie") tell(g, "hum");
  }
  const d = Math.atan2(Math.sin(g.plan.a - g.turn), Math.cos(g.plan.a - g.turn));
  g.turn += Math.sign(d) * Math.min(Math.abs(d), 0.02);
  if (Math.abs(d) > 0.001 || g.since < 1.2) return;
  g.charge ??= 0;
  g.charge += STEP;
  if (lightAt(g) >= g.plan.far - 0.4 || g.charge > 3) swing(g, g.plan.a, g.plan.far);
}
function yours(g, { x = 0, z = 0, pass = false, shoot = false }) {
  if (g.held) { if (!pass && !shoot) g.held = false; pass = shoot = false; }
  // Left is your left as you face the flag, and up is always up the picture.
  const lean = Math.abs(x) > Math.abs(z) ? x : z * (Math.cos(g.turn) >= 0 ? 1 : -1);
  if (Math.abs(lean) > 0.3) { g.turning = Math.min(1, g.turning + STEP * 1.1); g.turn += Math.sign(lean) * STEP * (0.07 + g.turning ** 2 * 0.95); } else g.turning = 0;
  if (pass && !g.passed) { if (g.charge !== null) { g.charge = null; g.held = true; } else if (g.since > 0.15) change(g); }
  g.passed = pass;
  if (shoot && !g.held) g.charge = (g.charge ?? 0) + STEP;
  else if (g.charge !== null) { if (g.charge > 0.1) swing(g, g.turn, lightAt(g)); else g.charge = null; }
}
/** Works out where the hole stands. Returns the winner, null if it's halved, or undefined if there's more to do. */
function settle(g) {
  const [a, b] = g.balls;
  if (a.done && b.done) return a.shots === b.shots ? null : a.shots < b.shots ? 0 : 1;
  if (a.shots >= MOST && b.shots >= MOST) return null;
  for (const i of [0, 1]) if (g.balls[i].done && g.balls[1 - i].shots >= g.balls[i].shots) return i;
  for (const i of [0, 1]) if (!g.balls[i].done && g.balls[i].shots >= MOST) return 1 - i;
  return undefined;
}
/** Moves on by a sixtieth. Returns "won", "lost" or "halved" for a hole, "golden", "over", or null. */
export function step(g, input = {}) {
  g.tick += 1;
  g.since += STEP;
  g.ahead = Boolean(input.fast); // looking up the hole at the flag
  const { ball, hole } = g;
  if (g.state === "aim") { if (g.side === 1 || g.auto) theirs(g); else yours(g, input); return null; }
  if (g.state === "away") {
    const what = roll(hole, g.wind, ball);
    if (g.tick % 2 === 0) { ball.trail.push([ball.x, ball.y, ball.z]); if (ball.trail.length > 26) ball.trail.shift(); }
    if (!["water", "out"].includes(ground(hole, ball.x, ball.z))) ball.edge = { x: ball.x, z: ball.z };
    if (what === "bounce") { if (!g.touched) tell(g, "land", { x: ball.x, z: ball.z, on: ground(hole, ball.x, ball.z) }); g.touched = true; }
    if (what === "tree" || what === "wall") tell(g, what);
    const lost = what === "water" || what === "out";
    if (!lost && what !== "stopped" && what !== "holed" && g.since < 22) return null;
    const left = away(g, g.side);
    if (lost) { ball.shots += 1; g.tally.lost[g.side] += 1; Object.assign(ball, { ...ball.edge, y: 0, vx: 0, vz: 0, vy: 0 }); tell(g, what); }
    else if (what === "holed") { ball.done = true; tell(g, "holed", { shots: ball.shots, far: Math.hypot(g.from.x - g.pin.x, g.from.z - g.pin.z) }); }
    else if (left < GIVEN && !g.drill) { ball.done = true; ball.shots += 1; g.tally.given[g.side] += 1; tell(g, "given", { shots: ball.shots }); }
    else tell(g, "rest", { left, on: ground(hole, ball.x, ball.z) });
    if (!lost && !g.sent.flat && g.side === 0) g.tally.long = Math.max(g.tally.long, Math.hypot(ball.x - g.from.x, ball.z - g.from.z));
    Object.assign(g, { state: "rest", since: 0, lost });
    return null;
  }
  if (g.state === "rest") {
    if (g.since < (ball.done ? 1.7 : g.lost ? 1.5 : 1)) return null;
    if (g.drill) { g.ready = true; return null; }
    const won = settle(g);
    if (won === undefined) { turn(g); return null; }
    g.state = "between";
    g.since = 0;
    g.won = won;
    if (won !== null) { g.score[won] += 1; g.honour = won; }
    g.card.push({ name: hole.name, shots: g.balls.map((b) => b.shots), done: g.balls.map((b) => b.done), won });
    tell(g, "settled", { won });
    if (g.at + 1 >= HOLES.length && g.score[0] !== g.score[1]) { g.state = "over"; tell(g, "end"); return "over"; }
    if (g.at + 1 === HOLES.length) { g.golden = true; tell(g, "golden"); }
    return won === null ? "halved" : won ? "lost" : "won";
  }
  return null;
}
/** How long the fox stays, in sixtieths: out of the woods, a ball picked up, put back where it was, and home. */
export const FOX = 330;
/** Once a match a fox comes to look at whichever ball isn't being played, and changes nothing. */
function visit(g) {
  if (g.guest || g.drill || g.at < 1 || g.state !== "aim" || g.since < 0.5 || away(g, g.side) < 24) return;
  const other = g.balls[1 - g.side];
  const along = other.x - g.ball.x;
  if (other.shots === 0 || other.done || along < -8 || along > 62 || Math.hypot(along, other.z - g.ball.z) < 9) return;
  g.guest = { at: g.tick, hole: g.at, ball: other, x: other.x, z: other.z };
  tell(g, "fox");
}
const WALK = 2.4; // seconds between a hole being won and everybody being at the next tee
/** A sixtieth of a whole match: the walks between holes as well, and three times as fast while somebody else is playing and you're hurrying them. Also returns "hole" at each new tee. */
export function round(g, input = {}) {
  if (g.state === "between" && g.since > WALK) { nextHole(g); return "hole"; }
  let news = step(g, input);
  for (let i = 0; i < 2 && !news && input.fast && (g.side === 1 || g.state !== "aim") && !(g.state === "between" && g.since > WALK); i += 1) news = step(g, input);
  visit(g);
  return news;
}
