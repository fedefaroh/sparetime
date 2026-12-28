// A match on the golf course, drawn a frame at a time: from above, and a little to one side. No React.
import { limb, speck } from "./sports-ground-people.js";
import { athlete, lookOf } from "./sports-ground-athletes.js";
import { EDGE, FOX, HOLES, lightAt, putting, reach, topOf } from "./sports-ground-golf.js";
import { backdrop, createCourse, duck, FAR, fox, HIGH, lantern, lay, NEAR, owl, photoMiddle, RISE, SKY, wall, weather } from "./sports-ground-links.js";
export { HIGH };
const KITS = [{ shirt: 0.93, trim: 0.5, shorts: 0.64, socks: 0.9, bars: true, long: true }, { shirt: 0.12, trim: 0.55, shorts: 0.5, socks: 0.1, band: true, long: true }];
export const kitOf = (team) => KITS[team];
const limit = (v, a, b) => Math.max(a, Math.min(b, v));
/** Where to look from. By the flag it's close up, and otherwise it's the whole width of the hole. */
export function look(g, width, was, { still = false } = {}) {
  const { ball, pin, hole } = g;
  const near = g.state === "aim" ? Math.hypot(ball.x - pin.x, ball.z - pin.z) < 24 : was?.near && was.hole === hole && Math.hypot(ball.x - pin.x, ball.z - pin.z) < 40;
  const s = near ? NEAR : FAR;
  const wide = width / s;
  let x = ball.x;
  let z = 0;
  if (near) { x = (ball.x + pin.x) / 2; z = (ball.z + pin.z) / 2; if (g.state === "away") x = limit(x, ball.x - wide * 0.4, ball.x + wide * 0.4); }
  else if (g.state === "aim") {
    const way = Math.cos(g.turn) >= 0 ? 1 : -1;
    x = ball.x + way * wide * 0.34;
    if (g.charge !== null) { const spot = ball.x + Math.cos(g.turn) * lightAt(g); x = way > 0 ? Math.max(x, spot - wide * 0.3) : Math.min(x, spot + wide * 0.3); }
  } else if (g.state === "away") x = ball.x + limit(ball.vx * 0.35, -wide * 0.2, wide * 0.2);
  if (g.ahead && g.state === "aim" && !near) x = pin.x - wide * 0.15;
  const cut = !was || was.hole !== hole || was.near !== Boolean(near);
  const intro = !near && g.fresh && g.state === "aim" && !still;
  if (intro && g.since < 0.9) x = pin.x - wide * 0.15;
  const go = still ? 1 : intro ? 0.06 : g.state === "away" ? 0.16 : 0.09;
  x = limit(x, -30 + wide / 2, Math.max(-30 + wide / 2, pin.x + 42 - wide / 2));
  return { hole, near: Boolean(near), s, x: cut ? x : was.x + (x - was.x) * go, z: cut ? z : was.z + (z - was.z) * go };
}
const spotOn = (p, v, x, z, y = 0) => [p.width / 2 + (x - v.x) * v.s, (v.near ? HIGH * 0.58 : SKY + (EDGE + 1) * v.s) + (z - v.z) * v.s - y * v.s * RISE];
/** A soft dark patch under somebody's feet. */
const shade = (p, x, y, wide, k = 0.4) => { for (let j = -2; j <= 3; j += 1) for (let i = -Math.ceil(wide); i <= wide * 1.7; i += 1) { const [c, r] = [Math.round(x + i), Math.round(y + j)]; const q = ((i - wide * 0.35) / (wide * 1.35)) ** 2 + (j / 3.4) ** 2; if (q < 1 && c >= 0 && r >= 0 && c < p.width && r < p.height) p.level[r * p.width + c] *= 1 - k * (1 - q * 0.6); } };
/** Clubs in a bag, standing beside whoever's carrying it. */
function bag(p, x, y, k, tone) { limb(p, x, y - k, x + 1.6 * k, y - 9 * k, 3.4 * k, tone); p.rect(x - 0.4 * k, y - 10 * k, 4.4 * k, 1.4 * k, 0.85); for (const [a, b] of [[0.4, 14], [2, 15.4], [3.6, 13.4]]) { limb(p, x + a * k, y - 10 * k, x + (a + 0.4) * k, y - b * k, Math.max(1, 0.5 * k), 0.7); p.rect(x + (a - 0.6) * k, y - (b + 1) * k, 2 * k, 1.4 * k, 0.95); } }
/** Somebody with a club: `t` is how far round it is, from -1 right back, through 0 at the ball, to 1 all the way round. */
function golfer(p, c, r, h, team, who, side, t, { ball = null, breath = 0 } = {}) {
  const u = (h * (lookOf(who.name).tall ?? 1)) / 26;
  const a = t * (t < 0 ? 2.15 : 2.5);
  const reachOut = 7.4 - Math.abs(t) * 0.9;
  const grip = [side * Math.sin(a) * reachOut, 1.6 + Math.cos(a) * reachOut];
  const turnOf = a * (t < 0 ? 1.62 : 1.45);
  const low = 0.3 - Math.max(0, t) * 0.25;
  const hand = athlete(p, c, r, h, kitOf(team), lookOf(who.name), { view: "front", arms: "grip", grip, low, sway: side * t * 0.7 + breath });
  const end = Math.abs(t) < 0.02 && ball ? [ball[0] - side * 1.2, ball[1] - 1] : [hand[0] + side * Math.sin(turnOf) * 9.6 * u, hand[1] + Math.cos(turnOf) * 9.6 * u];
  limb(p, ...hand, ...end, Math.max(1, Math.round(0.45 * u)), 0.88);
  p.rect(end[0] - u * 0.5 - (side < 0 ? u : 0), end[1] - u * 0.6, Math.max(2, 2 * u), Math.max(2, 1.2 * u), 0.98);
  return hand;
}
const note = (p, x, y, k) => { p.rect(x, y, k, 6 * k, 0.95); p.rect(x, y, 3 * k, k, 0.95); p.disc(x - k * 0.6, y + 6 * k, k * 1.1, 0.95); };
/** People walk to where they're wanted, and stand about when they get there. */
function crowd(scene, g, v, still) {
  scene.people ??= (g.drill ? [g.people[0]] : g.people).flatMap((squad, team) => squad.map((who, i) => ({ who, team, x: g.balls[team].x - 3 - i * 3, z: g.balls[team].z + (team ? 4 : -4), run: 0, speed: 0, side: 1 })));
  const by = v.near ? 0.62 : 1;
  for (const q of scene.people) {
    const mine = q.team === g.side;
    const ball = g.balls[q.team];
    const aim = mine && (g.state === "aim" || g.state === "away") ? g.turn : Math.atan2(g.pin.z - ball.z, g.pin.x - ball.x);
    const way = Math.cos(aim) >= 0 ? 1 : -1;
    let [x, z] = [ball.x - way * 5.5 * by, ball.z - 3.5 * by];
    if (mine && q.who === g.who && g.state !== "between") { if (g.state === "aim") { x = ball.x - way * 0.5 * by; z = ball.z - 1.5 * by; } else { x = g.from.x - way * 0.5 * by; z = g.from.z - 1.5 * by; } }
    else if (!mine && v.near) { x = g.ball.x - way * (6 + g.people[q.team].indexOf(q.who) * 2); z = g.ball.z + 4.4; }
    else if (!mine) { x = ball.x - way * 4 * by; z = ball.z + (g.people[q.team].indexOf(q.who) ? 5.4 : -4.6) * by; if (Math.hypot(x - g.ball.x, z - g.ball.z) < 5 * by) z += (z >= g.ball.z ? 5 : -5) * by; }
    else if (g.state !== "aim") { x = g.from.x - way * 5 * by; z = g.from.z - 3 * by; }
    const [dx, dz] = [x - q.x, z - q.z];
    const d = Math.hypot(dx, dz);
    const pace = Math.min(d, Math.max(0.16, d * 0.07)) * (d < 0.05 || still ? (still ? 99 : 0) : 1);
    if (still) { q.x = x; q.z = z; q.speed = 0; } else { q.x += (dx / (d || 1)) * Math.min(d, pace); q.z += (dz / (d || 1)) * Math.min(d, pace); q.speed = d > 0.3 ? 1 : 0; q.run += q.speed * 0.13; }
    q.side = q.speed && Math.abs(dx) > 0.2 ? Math.sign(dx) : way;
  }
}
const arrow = (p, x, y, a, long, tone) => { const [cx, cy] = [Math.cos(a), Math.sin(a)]; p.line(x - cx * long / 2, y - cy * long / 2, x + cx * long / 2, y + cy * long / 2, tone); for (const k of [-1, 1]) p.line(x + cx * long / 2, y + cy * long / 2, x + cx * long / 2 - cx * 4 + cy * 4 * k, y + cy * long / 2 - cy * 4 - cx * 4 * k, tone); };
/** Where the fox is, if it's about. */
function foxAt(g) {
  const { guest } = g;
  const t = !guest || guest.hole !== g.at ? 9 : (g.tick - guest.at) / FOX;
  if (t >= 1) return null;
  const from = EDGE + 1;
  const out = Math.max(0, 1 - t / 0.32, (t - 0.72) / 0.28); // how far off it still is
  return { x: guest.x - 2.6 - out * 26, z: guest.z + (from - guest.z) * out * 0.9, d: t > 0.72 ? -1 : 1, run: out > 0 ? t * 90 : 0, held: t > 0.42 && t < 0.66 };
}
/** The evening, and the hole everybody's on. The next is painted while they walk to it, so nothing stops. */
export const createScene = (evening) => ({ evening, photos: {}, course: null, coming: null, match: null });
function courseFor(g, scene) {
  const late = g.drill ? 2 : Math.min(5, g.at);
  if (scene.course?.hole !== g.hole || scene.course.at !== late) {
    scene.course = scene.coming?.hole === g.hole ? scene.coming : createCourse(g.hole, late, scene.evening);
    scene.coming = null;
  } else if (scene.match !== g) scene.course.people = null;
  scene.match = g;
  if (g.state === "between") scene.coming ??= createCourse(HOLES[(g.at + 1) % HOLES.length], Math.min(5, g.at + 1), scene.evening);
  scene.coming?.work(4);
  return scene.course;
}
/** The match as it stands. */
export function drawGolf(p, g, v, scene, { still = false } = {}) {
  const course = courseFor(g, scene);
  drawHole(p, g, v, course, still);
  course.work(3);
}
function drawHole(p, g, v, scene, still) {
  const { guest } = g;
  const { near, s } = v;
  if (near) scene.work();
  const map = near ? scene.near : scene.far;
  const spot = (x, z, y = 0) => spotOn(p, v, x, z, y);
  const left = Math.round((v.x - map.x0) * s - p.width / 2);
  const [, base] = spotOn(p, v, 0, map.z0);
  const top = Math.round(base);
  for (let r = 0; r < p.height; r += 1) {
    const from = limit(r - top, 0, map.height - 1) * map.width;
    for (let c = 0; c < p.width; c += 1) p.level[r * p.width + c] = map.level[from + limit(c + left, 0, map.width - 1)];
  }
  const { late, evening } = scene;
  if (!near) {
    const over = Math.round(limit(left * 0.35 + 90, 0, scene.sky.width - p.width));
    for (let r = 0; r < SKY; r += 1) p.level.set(scene.sky.level.subarray(r * scene.sky.width + over, r * scene.sky.width + over + p.width), r * p.width);
    if (still || Math.floor(g.tick / 50) % 3) { p.rect(640 - over, 32, 2, 2, 1); p.glow(641 - over, 33, 8, 0.4); }
    lay(p, scene.edge, -left, SKY + 9 - scene.edge.height);
  }
  const { ball, pin, hole } = g;
  crowd(scene, g, v, still);
  const visitor = foxAt(g);
  // Ducks, going round and round.
  hole.water.forEach(([wx, wz, a, b], n) => { for (let i = 0; i < 3; i += 1) { const t = (still ? 0 : g.tick / 900) + i * 0.34 + n * 2; const [c, r] = spot(wx + Math.cos(t) * a * 0.55, wz + Math.sin(t) * b * 0.45 + 1); if (!near) duck(p, c, r, i === 2 ? 0.8 : 1.1, Math.sin(t) > 0 ? -1 : 1); } });
  const mine = g.side === 0 && !g.auto;
  if (g.state === "aim" && (mine || g.plan)) {
    const flat = putting(hole, ball);
    const most = reach(g);
    const [cx, cz] = [Math.cos(g.turn), Math.sin(g.turn)];
    for (let d = near ? 1 : 3; d < most; d += near ? 0.7 : 2.4) { const [c, r] = spot(ball.x + cx * d, ball.z + cz * d); p.rect(c, r, 2, 1, 0.86); }
    const far = lightAt(g);
    if (far !== null) {
      const [c, r] = spot(ball.x + cx * far, ball.z + cz * far);
      const wide = Math.max(near ? 13 : 8, (1 + far * g.who.stray) * s * (flat ? 0.6 : 1));
      for (let j = -Math.ceil(wide * 0.7); j <= wide * 0.7; j += 1) for (let i = -Math.ceil(wide); i <= wide; i += 1) { const q = (i / wide) ** 2 + (j / (wide * 0.7)) ** 2; if (q < 1) p.add(c + i, r + j, 0.52 * (1 - q * 0.6)); }
      if (!flat) { const h = topOf(far, g.who); for (let k = 1; k < 26; k += 1) { const t = k / 26; const [ac, ar] = spot(ball.x + cx * far * t, ball.z + cz * far * t, 4 * h * t * (1 - t)); p.rect(ac - 1, ar - 1, 4, 4, 0.05); p.rect(ac, ar, 2, 2, 0.85); } }
    }
  }
  if (g.ring && !g.over) { const [c, r] = spot(g.ring.x, g.ring.z); for (let k = 0; k < 160; k += 1) { const t = (k / 160) * Math.PI * 2; if (Math.floor(k / 4) % 2) p.rect(c + Math.cos(t) * g.ring.r * s, r + Math.sin(t) * g.ring.r * s * 0.75, 2, 2, 0.97); } }
  const things = [];
  hole.trees.forEach((t, i) => things.push([t.z, () => { const [c, r] = spot(t.x, t.z); const { p: sprite, x, y } = scene.trees[s][i]; if (c > -120 && c < p.width + 120) lay(p, sprite, c - x, r - y, still ? 0 : (g.wind.x * 1.1 + Math.sin(g.tick / 26 + i * 1.7) * (0.35 + Math.hypot(g.wind.x, g.wind.z) * 0.6)) * (near ? 2.2 : 1)); }]));
  for (const w of [hole.wall, hole.low]) if (w && Math.abs(spot(w.x, 0)[0] - p.width / 2) < p.width / 2 + 20) things.push([w.from, () => wall(p, w, spot, s)]);
  for (const [x, z] of scene.lanterns) things.push([z, () => { const [c, r] = spot(x, z); if (c < -20 || c > p.width + 20) return; lantern(p, c, r, s); p.glow(c + (3.6 * s) / 5, r - (11 * s) / 5, 3.4 * s, 0.3 + late * 0.3); }]);
  const cheer = g.state === "rest" && ball.done && g.since < 1.6;
  for (const w of scene.watch) if (!g.drill) things.push([w.z, () => {
    const [c, r] = spot(w.x, w.z);
    if (c < -30 || c > p.width + 30) return;
    const h = near ? 60 : 32;
    shade(p, c, r, h * 0.2);
    const coat = { shirt: 0.2 + speck(w.i, 7) * 0.4, trim: speck(w.i, 8) > 0.5 ? 0.9 : 0.1, shorts: 0.42 + speck(w.i, 12) * 0.25, socks: 0.1, long: true };
    const hand = athlete(p, c, r, h, coat, lookOf(w.name), { view: "front", arms: cheer && !still ? "up" : g.state === "away" && !g.sent.flat ? "brow" : ["cup", "cross", "cup", "hips"][w.i % 4], up: cheer && !still ? Math.max(0, Math.sin(g.tick / 7 + w.i * 2)) * h * 0.1 : 0 });
    if (evening === "rain" && w.i % 2 === 0) { const k = h / 32; p.rect(c + 5 * k, r - 38 * k, Math.max(1, k), 20 * k, 0.7); for (let j = 0; j < 6 * k; j += 1) p.rect(c + 5 * k - 4 * k - j * 1.9, r - 43 * k + j, 9 * k + j * 3.8, 1, w.i % 4 ? 0.75 - j * 0.02 : 0.22); }
    else if (w.i % 3 === 0) p.glow(hand[0], hand[1], near ? 40 : 24, 0.25);
  }]);
  things.push([pin.z, () => {
    const [c, r] = spot(pin.x, pin.z);
    const high = near ? 84 : 48;
    if (near) { p.disc(c, r, 7, 0.36); p.disc(c, r, 6, 0.02); p.rect(c - 6, r - 1, 13, 1, 0.16); } else p.disc(c, r, 2, 0.02);
    const pole = near ? 3 : 2;
    for (let y = 0; y < high; y += 1) p.rect(c, r - y, pole, 1, Math.floor(y / (near ? 14 : 8)) % 2 ? 0.95 : 0.55);
    const blow = Math.max(-1, Math.min(1, g.wind.x / 1.4)) || 0.2;
    const long = near ? 27 : 17;
    for (let k = 0; k < long; k += 1) { const drop = k * (1 - Math.abs(blow)) * 0.8 + (still ? 0 : Math.sin(g.tick / 9 - k / 4) * 1.3 * (k / long) * (0.4 + Math.abs(blow))); p.rect(c + (blow > 0 ? pole : -1) + Math.sign(blow) * k, r - high + drop, 1, (near ? 15 : 10) * (1 - (k / long) * 0.35), 0.97 - (k % 6 > 3 ? 0.14 : 0)); }
    // The lantern everybody aims at.
    const [lx, ly] = [c - Math.sign(blow) * (near ? 5 : 3), r - high + (near ? 8 : 5)];
    p.rect(lx - (near ? 4 : 2), ly - 1, near ? 9 : 5, 1, 0.3); p.rect(lx - (near ? 3 : 1), ly, near ? 7 : 4, near ? 10 : 6, 1);
    p.glow(lx, ly + 4, near ? 60 : 38, 0.32 + late * 0.22);
  }]);
  const flat = g.sent?.flat;
  for (const q of scene.people) things.push([q.z, () => {
    const [c, r] = spot(q.x, q.z);
    if (c < -40 || c > p.width + 40) return;
    const h = near ? 62 : 35;
    const k = h / 26;
    shade(p, c, r, h * 0.2);
    const act = q.team === g.side && q.who === g.who && !q.speed;
    const breath = still ? 0 : Math.sin(g.tick / 50 + q.who.name.length) * 0.2;
    if (act && g.state === "aim") {
      const back = g.charge === null ? 0 : Math.max(0.03, Math.min(1, lightAt(g) / reach(g)));
      golfer(p, c, r, h, q.team, q.who, q.side, -back * (putting(hole, ball) ? 0.2 : 1), { ball: spot(ball.x, ball.z), breath: back ? 0 : breath });
      if (q.who.name === "Edie" && g.plan && !g.plan.hard) for (const d of still ? [0.4] : [0, 0.5]) { const t = (g.since * 0.7 + d) % 1; note(p, c + (8 + Math.sin(t * 7) * 3) * k * 0.6, r - h - 4 - t * 16, near ? 2 : 1); }
    } else if (act && g.state === "away" && g.since < 1.5) golfer(p, c, r, h, q.team, q.who, q.side, flat ? Math.min(0.24, -0.2 + g.since * 2.4) : Math.min(1, -0.9 + g.since * 9));
    else {
      const partner = q.who !== g.who || q.team !== g.side;
      const won = g.state === "between" && g.won === q.team;
      const arms = won ? "up" : g.state === "away" && !flat && g.since > 0.4 ? "brow" : partner ? (g.people[q.team].indexOf(q.who) ? "hips" : "cross") : "down";
      if (q.speed && partner) bag(p, c - q.side * 4 * k, r - 7 * k, k * 0.8, q.team ? 0.12 : 0.6);
      const hand = athlete(p, c, r, h, kitOf(q.team), lookOf(q.who.name), q.speed ? { view: "side", side: q.side, run: q.run, speed: 0.6 } : { view: "front", arms, sway: breath, up: won && !still ? Math.max(0, Math.sin(g.tick / 8 + c)) * k * 2 : 0 });
      if (!q.speed && q.who !== g.who && q.team === g.side) bag(p, c - q.side * 9 * k, r, k * 0.8, q.team ? 0.12 : 0.6);
      if (late > 0.3 && partner && q.speed) { p.rect(hand[0], hand[1], 1.4 * k, 2.4 * k, 1); p.glow(hand[0], hand[1] + k, 16 * k, 0.4); }
    }
  }]);
  if (visitor) things.push([visitor.z, () => { const [c, r] = spot(visitor.x, visitor.z); shade(p, c, r, 8, 0.4); fox(p, c, r, 1.05, still ? 1 : visitor.d, still ? 0 : visitor.run, visitor.held && !still); }]);
  g.balls.forEach((b) => { if (b.done && b.x === pin.x) return; things.push([b.z + 0.1, () => { const [c, r] = spot(b.x, b.z); p.rect(c - 2, r, near ? 7 : 5, 2, 0.05); }]); });
  things.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  // The owl looks round when somebody makes a mess of one.
  if (scene.perch && !g.drill) { const [c, r] = spot(scene.perch.x, scene.perch.z, scene.perch.y); const since = g.tick - (g.missed ?? -999); const looking = since < 150 ? Math.sign(ball.x - scene.perch.x) || 1 : still ? 0 : Math.sin(g.tick / 420) * 0.35; if (c > -20 && c < p.width + 20) owl(p, c, r, near ? 2 : 1, looking, !still && since > 150 && g.tick % 260 < 7); }
  weather(p, evening, left, still ? 0 : g.tick);
  // The balls go on last, so you never lose one behind a tree, or in the mist.
  if (g.state === "away") ball.trail.forEach(([x, y, z], i) => { const [c, r] = spot(x, z, y); p.rect(c, r - 1, 2, 2, 0.35 + (i / 26) * 0.5); });
  g.balls.forEach((b, i) => {
    if ((b.done && b.x === pin.x) || (visitor?.held && b === guest.ball && !still)) return;
    const [c, r] = spot(b.x, b.z, b.y);
    const k = near ? 3 : 2;
    p.disc(c, r - k, k + 1, 0.03); p.disc(c, r - k, k, i ? 0.62 : 1);
    if (near) p.set(c - 1, r - k - 1, 1);
    if (b === ball && g.state === "rest") p.shape([[c - 5, r - 20], [c + 6, r - 20], [c + 0.5, r - 13]], 0.98);
  });
  if (g.state === "aim") {
    const far = mine || g.plan ? lightAt(g) : null;
    if (far !== null) { const [c, r] = spot(ball.x + Math.cos(g.turn) * far, ball.z + Math.sin(g.turn) * far); const wide = Math.max(near ? 13 : 8, (1 + far * g.who.stray) * s * (putting(hole, ball) ? 0.6 : 1)); const words = String(Math.round(far)); p.rect(c - words.length * 4 - 2, r + wide * 0.7 + 3, words.length * 8 + 3, 14, 0.04); p.text(c - words.length * 4 + 1, r + wide * 0.7 + 5, words, 0.95, 2); }
    const q = scene.people.find((o) => o.team === g.side && o.who === g.who);
    const [c, r] = spot(q.x, q.z);
    const words = g.who.name.toUpperCase();
    const y = Math.max(near ? 66 : 0, r - (near ? 86 : 53));
    p.rect(c - words.length * 4 - 3, y, words.length * 8 + 5, 14, mine ? 0.95 : 0.05); p.text(c - words.length * 4, y + 2, words, mine ? 0.05 : 0.9, 2);
  }
}
/** The four of them: by the board before, and outside the clubhouse after. */
export function drawPhoto(p, { photos, evening }, kind, won, time = 0) {
  const w = p.width;
  const narrow = w < 600;
  const h = narrow ? 118 : 132;
  const middle = photoMiddle(w);
  const key = `${kind}${w}${evening}`;
  photos[key] ??= backdrop(kind, w, evening);
  p.level.set(photos[key].level);
  const who = [["Rowan", 1], ["Ines", 0], ["Finlay", 0], ["Edie", 1]];
  who.forEach(([name, team], n) => {
    const x = middle + (n - 1.5) * 98;
    const y = 392 - (team ? 12 : 0);
    const glad = kind === "after" && won === team;
    const sway = time ? Math.sin(time / 50 + n * 1.7) * 0.25 : 0;
    shade(p, x, y, h * 0.24, 0.45);
    if (n === 0 || n === 3) bag(p, x + (n ? 32 : -42), y, h / 32, team ? 0.12 : 0.6);
    if (kind === "before" && name === "Finlay") { golfer(p, x, y, h, team, { name }, 1, -0.02, { ball: [x + 16, y + 3], breath: sway }); p.disc(x + 18, y + 2, 3, 1); return; }
    const arms = kind === "after" ? (glad ? (n % 2 ? "up" : "hips") : "cup") : ["cross", "hold", "", "hips"][n];
    const hand = athlete(p, x, y, h, kitOf(team), lookOf(name), { view: "front", arms, sway, up: glad && time ? Math.max(0, Math.sin(time / 9 + n)) * 7 : 0 });
    if (kind === "before" && name === "Ines") { p.rect(x - 5, y - h * 0.5, 11, 15, 1); p.rect(x - 7, y - h * 0.5 - 3, 15, 3, 0.25); p.rect(x - 7, y - h * 0.5 + 15, 15, 3, 0.25); p.glow(x, y - h * 0.45, 60, 0.35); }
    if (arms === "cup") for (let k = 0; k < 12; k += 1) p.add(hand[0] + Math.sin(k / 2.4 + n + time / 16) * 2, hand[1] - 12 - k, 0.28 * (1 - k / 12));
  });
  const [ox, oy] = kind === "before" ? [middle + 74, 72] : [narrow ? 40 : 60, 84];
  owl(p, ox, oy, 2.4, time ? Math.sin(time / 70) : 0, time % 200 > 194);
  shade(p, middle, 408, 22, 0.4);
  fox(p, middle, 409, 2, 1, 0, kind === "after"); // it brought one back
  if (evening !== "clear") weather(p, evening, 0, time);
}
export function drawBoard(p, g) {
  const narrow = p.width < 600;
  const w = narrow ? 370 : 460;
  const x = Math.round((p.width - w) / 2);
  p.rect(x, 4, w, 58, 0.05); p.rect(x, 4, w, 1, 0.4); p.rect(x, 61, w, 1, 0.4);
  const half = narrow ? 126 : 150;
  for (const [i, name] of [[0, "HARBOUR"], [1, "FOREST"]]) {
    const at = i ? x + w - half : x;
    p.rect(at + 2, 7, half - 4, 26, i ? 0.13 : 0.93); if (i) p.rect(at + 2, 30, half - 4, 2, 0.6); else for (let k = 0; k * 12 < half - 4; k += 1) p.rect(at + 2 + k * 12, 30, Math.min(6, half - 4 - k * 12), 3, 0.5);
    p.text(at + (narrow ? 5 : 10), 11, name, i ? 0.93 : 0.06, 3);
    p.text(at + half - 21, 10, String(g.score[i]), i ? 0.97 : 0.03, 4);
    const { shots } = g.balls[i];
    p.text(at + (narrow ? 5 : 10), 42, `${shots} SHOT${shots === 1 ? "" : "S"}`, 0.75, 2);
    if (g.side === i && g.state !== "between" && g.state !== "over") p.rect(at + 2, 35, half - 4, 1, 0.95);
  }
  const mid = p.width / 2;
  const write = (y, words, tone, size) => p.text(Math.round(mid - (words.length * 4 - 1) * size / 2), y, words, tone, size);
  write(9, g.golden ? "NEXT HOLE" : `HOLE ${(g.at % HOLES.length) + 1}`, 0.97, 3);
  write(28, `${Math.round(Math.hypot(g.ball.x - g.pin.x, g.ball.z - g.pin.z))} TO GO`, 0.85, 2);
  const windy = Math.hypot(g.wind.x, g.wind.z);
  p.text(mid - 38, 45, "WIND", 0.75, 2); arrow(p, mid + 20, 50, Math.atan2(g.wind.z, g.wind.x), 8 + windy * 5, 0.97); arrow(p, mid + 20, 51, Math.atan2(g.wind.z, g.wind.x), 8 + windy * 5, 0.97);
}
