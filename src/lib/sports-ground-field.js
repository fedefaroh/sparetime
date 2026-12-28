// The football match, drawn: the players, the ball, the weather and what you need to see to play. The airfield behind it is in airfield.js. No React.
import { athlete, lookOf, viewOf } from "./sports-ground-athletes.js";
import { backdrop, col, createScene, CROWD, FULL, HIGH, K, LAMPS, plane, row, S, SOCK, STRIP, TOP } from "./sports-ground-airfield.js";
import { KITS, limb, speck } from "./sports-ground-people.js";
import { choosing, EDGE, GOAL, PLAYS, POSTS, way } from "./sports-ground-football.js";

const TALL = 45;
const LEAN = 5; // how far the posts are turned towards you, so there's a gap to see
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const kitOf = (team) => (team ? { shirt: 0.11, trim: 0.93, shorts: 0.6, socks: 0.6, long: true, pads: true, band: true } : { ...KITS.harbour, shorts: 0.86, socks: 0.86, long: true, pads: true });
const COATS = { Peg: { shirt: 0.95, trim: 0.1, shorts: 0.12, socks: 0.12, long: true }, Nell: { shirt: 0.36, trim: 0.85, shorts: 0.16, socks: 0.16, long: true } };
export { createScene, HIGH };

/** How far along the field the picture starts. It keeps up with the ball, and shows more of where it's going. */
export function look(g, width, before) {
  const { ball: b } = g;
  const w = way(g.side);
  const still = g.state === "choose" || g.state === "aim";
  let x = still ? g.line + w * (width < 600 ? 3.5 : 7) : b.flight?.kind === "pass" ? b.x * 0.55 + b.flight.tx * 0.45 : b.x + (b.owner ? b.owner.vx * 0.45 : 0) + (b.owner?.i === 0 && !g.open ? w * (width < 600 ? 4 : 8) : 0);
  if (g.state === "aim") x = POSTS * w; // you have to see what you're aiming at, even if the kicker is off the edge
  if (g.ring) x = (b.x + g.ring.x) / 2;
  const to = clamp(col(x) - width / 2, 0, FULL - width);
  return before === null || before === undefined ? to : before + (to - before) * 0.09;
}
function shade(p, x, y, long, much, wide = 1) {
  for (const [dx, dy, dark] of [[-0.62, 0.2, 1], [0.62, 0.2, 1]]) {
    const steps = Math.ceil(long * 0.75);
    for (let i = 0; i < steps; i += 1) {
      const t = i / steps;
      const w = Math.max(1, Math.round(long * 0.095 * wide));
      const [cx, cy] = [Math.round(x + dx * long * t), Math.round(y + dy * long * t)];
      if (cy >= 0 && cy < p.height) for (let k = -w; k <= w; k += 1) if (cx + k >= 0 && cx + k < p.width) p.level[cy * p.width + cx + k] *= 1 - much * dark * (1 - t * 0.75);
    }
  }
}
/** The posts at one end, and the sock on top of them that says what the wind's doing. */
function posts(p, side, from, g, still) {
  const x = Math.round(col(POSTS * side) - from);
  if (x < -30 || x > p.width + 30) return;
  const [far, near, bar, up] = [row(-3), row(3), 56, 150];
  const [fx, nx] = [x + LEAN * 3, x - LEAN * 3];
  limb(p, x + side * 12, row(0), x + side * 12, row(0) - bar + 6, 4, 0.5);
  limb(p, x + side * 12, row(0) - bar + 6, x, row(0) - bar, 3, 0.6);
  limb(p, fx, far - bar, nx, near - bar, 3, 0.95);
  limb(p, fx, far - bar, fx, far - up, 3, 0.86);
  limb(p, nx, near - bar, nx, near - up, 3, 1);
  // Padding round the foot of it, in case anybody isn't looking.
  p.rect(x + side * 12 - 5, row(0) - 27, 10, 28, (c, r) => (Math.floor((r - row(0)) / 7) % 2 ? 0.92 : 0.2) * (c < x + side * 12 ? 1 : 0.8));
  // The wind goes across the field, so the sock points into the picture or out of it.
  const { wind } = g;
  const long = 5 + Math.abs(wind) * 16;
  const flap = still ? 0 : Math.sin(g.tick / 7) * 1.5;
  limb(p, nx, near - up, nx - side * 4, near - up + (wind > 0 ? 0.8 : -0.8) * long + flap, 4, 0.97);
}
/** Chalk, for the play you're thinking about. `to` turns yards into pixels. */
function chalk(p, points, tone, dashes = true) {
  for (let i = 1; i < points.length; i += 1) {
    const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay));
    for (let k = 0; k < steps; k += 1) if (!dashes || k % 9 < 6) p.rect(Math.round(ax + ((bx - ax) * k) / steps), Math.round(ay + ((by - ay) * k) / steps), 2, 2, tone);
  }
  const [[ax, ay], [bx, by]] = points.slice(-2);
  const a = Math.atan2(by - ay, bx - ax);
  for (const turn of [2.5, -2.5]) limb(p, bx, by, bx + Math.cos(a + turn) * 8, by + Math.sin(a + turn) * 8, 2, tone);
}
/** Each line of a play: where somebody starts, and everywhere they go. */
function linesOf(id) {
  const { home, routes } = PLAYS[id];
  if (id === "run") return [[home[3], [-3.5, 1], [1.5, 0.3], [9, 1.5]], [home[4], ...routes[1]]];
  return routes.map((route, i) => [home[i + 3], ...route]);
}
/** One play on the clubhouse slate, small enough to choose from. */
export function drawPlay(p, id, flip = 1) {
  const { width: w, height: h } = p;
  p.rect(0, 0, w, h, (x, y) => 0.1 + speck(x >> 2, y) * 0.03);
  const deep = id === "long" ? 27 : id === "run" ? 14 : 15;
  const at = ([x, z]) => [12 + ((x + 5) / (deep + 5)) * (w - 24), h / 2 + (z * flip * (h / 2 - 7)) / 10];
  if (id === "kick") {
    const [x, y] = [w * 0.8, h * 0.5];
    p.rect(x - 1, y + 6, 2, h * 0.36, 0.9); p.rect(x - 11, y + 4, 22, 2, 0.9); p.rect(x - 11, y - 18, 2, 22, 0.9); p.rect(x + 9, y - 18, 2, 22, 0.9);
    for (let k = 0; k <= 22; k += 1) if (k % 4 < 3) { const t = k / 22; p.rect(14 + (x - 14) * t, h * 0.8 - (h * 0.42) * t - Math.sin(t * Math.PI) * 13, 2, 2, 0.9); }
    p.disc(13, h * 0.82, 3, 0.95);
    return;
  }
  const line = at([0, 0])[0];
  for (let y = 4; y < h - 4; y += 1) if (y % 3) p.set(line, y, 0.4);
  for (const one of PLAYS[id].home) { const [x, y] = at(one); for (let a = 0; a < 16; a += 1) p.set(x + Math.cos(a / 2.5) * 3, y + Math.sin(a / 2.5) * 3, 0.9); }
  for (const points of linesOf(id)) chalk(p, points.map(at), 0.92, false);
}

/** Somebody's shape for whatever they're doing. */
function poseOf(g, o, still) {
  const { ball: b } = g;
  const f = b.flight;
  const speed = Math.min(1, Math.hypot(o.vx, o.vz) / 5.8);
  const has = b.owner === o;
  const over = g.state === "dead";
  const mine = over && g.by?.team === o.team;
  const side = Math.cos(o.face) >= 0 ? 1 : -1;
  const run = speed > 0.12 ? speed : 0;
  const pose = { view: viewOf(o.face), side, run: o.run * 0.95, speed: run, number: o.i + 1, up: o.up * S * 0.9, kick: clamp(o.leg * 4, 0, 1), sway: o.dodge > 0 ? o.jink * 2.4 : 0 };
  if (over && ((g.how === "touchdown" && mine) || (g.how === "good" && mine))) return { ...pose, view: "front", speed: 0, arms: "up", up: still ? 0 : Math.abs(Math.sin(g.tick / 7 + o.i)) * (g.how === "good" ? 5 : 9) };
  if (over && ["touchdown", "good", "wide"].includes(g.how) && (g.how === "wide" ? mine : !mine)) return { ...pose, view: "front", speed: 0, arms: "hips" };
  const flat = over && g.how === "tackle" && g.tackler === o && g.wait > 0.75;
  if (o.down > 0.35 || flat) return { ...pose, prone: side };
  if (o.down > 0 || (over && g.how === "tackle" && g.tackler === o && g.wait > 0.4)) return { ...pose, view: "side", speed: 0, low: 1.7, arms: "set" };
  if (o.lunge > 0) return { ...pose, dive: side };
  if (g.state === "aim" || g.state === "kicked") {
    if (o.team === g.side && o.i === 0) return { ...pose, view: "side", side: way(g.side), speed: 0, low: 1.7, arms: "place" }; // Kneels and holds it for the kicker.
    if (o.i === 1 || o.i === 2) return { ...pose, view: "side", side: way(o.team), arms: "push", lean: 0.8 };
    if (o.team === g.side && o.i === 4) return { ...pose, view: "side", side: way(g.side), lean: o.leg > 0 ? -0.8 : 0.3 };
  }
  // Down on the line, waiting for the snap.
  if (g.state === "choose" && run === 0) return o.i === 1 || o.i === 2 ? { ...pose, view: "side", side: way(o.team), low: 1.85, arms: "set" } : { ...pose, view: "side", side: way(o.team), low: has ? 0.35 : 0.5, lean: 0.4, arms: has ? "hold" : "down" };
  if (has && o.i === 0 && !g.open && g.side === o.team) return { ...pose, view: "side", side: run && g.since < 0.4 ? side : way(o.team), arms: g.since > 0.4 && g.play !== "run" ? "cock" : "hold" };
  if (has) { const w = Math.sign(o.vx) || way(o.team); return { ...pose, view: Math.abs(Math.sin(o.face)) < 0.95 ? "side" : pose.view, lean: 0.8, arms: "carry", stiff: g.players.some((q) => q.team !== o.team && !q.down && (q.x - o.x) * w > -0.3 && Math.hypot(q.x - o.x, q.z - o.z) < 1.9) }; }
  if (o.held || g.players.some((q) => q.held === o)) { const foe = o.held ?? g.players.find((q) => q.held === o); return { ...pose, view: "side", side: foe.x >= o.x ? 1 : -1, speed: Math.max(0.3, run), run: still ? 0 : g.tick / 13 + o.i, lean: 1.1, low: 0.45, arms: "push" }; }
  if (o.threw > 0) return { ...pose, view: "side", side: Math.cos(o.face) >= 0 ? 1 : -1, arms: "follow", lean: 0.7 };
  if (o.up > 0) return { ...pose, arms: "up", tuck: 0.4 };
  if (f?.kind === "pass" && f.t > 0.62 && (f.to === o || Math.hypot(o.x - f.tx, o.z - f.tz) < 1.4)) return { ...pose, arms: b.y > 2.1 ? "up" : "reach", lean: 0.5 };
  if (o.team !== g.side && run === 0) return { ...pose, low: 0.35, arms: "guard" };
  return pose;
}
/** The ball: brown leather, one white stripe of lacing, and turning as it goes. */
function leather(p, x, y, tilt, spin = 0) {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  for (const [long, fat, tone] of [[6.6, 4, 0.03], [5.6, 3, 0]]) for (let k = -long; k <= long; k += 0.5) { const r = fat * Math.sqrt(Math.max(0, 1 - (k / long) ** 2)); for (let q = -r; q <= r; q += 0.5) p.set(x + c * k - s * q, y + s * k + c * q, tone || (Math.abs(Math.abs(k) - 3.6) < 0.5 ? 0.98 : 0.62 - q * 0.07)); }
  const lace = Math.cos(spin) * 1.6; for (let k = -2; k <= 2; k += 0.5) p.set(x + c * k - s * (lace - 0.6), y + s * k + c * (lace - 0.6), 1);
}
/** Rain, or mist, over everything. */
function weather(p, evening, from, time) {
  const w = p.width;
  if (evening === "rain") for (let i = 0; i < w / 4.5; i += 1) {
    const [x, y] = [(((speck(i, 1) * 3000 - from * 0.9 - time * 1.4) % w) + w) % w, (speck(i, 2) * 500 + time * (9 + speck(i, 3) * 4)) % (HIGH + 24) - 16];
    for (let k = 0; k < 9; k += 1) p.add(x - k * 0.16, y + k, 0.2);
    if (y > TOP + 20 && i % 3 === 0) { p.add(x - 2, y + 10, 0.3); p.add(x + 1, y + 10, 0.3); }
  }
  if (evening === "mist") for (let y = 0; y < HIGH; y += 2) {
    const thick = y < TOP ? 0.2 : 0.3 - ((y - TOP) / 300) * 0.16;
    for (let x = 0; x < w; x += 4) { const wx = x + from; const m = clamp(thick * (0.72 + 0.5 * Math.sin(wx / 96 + time / 230 + Math.sin(y / 27) * 1.3) * Math.sin(y / 19 + wx / 310 - time / 400)), 0, 0.5); for (let r = y; r < y + 2; r += 1) for (let k = r * w + x; k < r * w + x + 4; k += 1) p.level[k] += (0.42 - p.level[k]) * m; }
  }
}
export function drawField(p, g, shift, scene, { still = false } = {}) {
  const w = p.width;
  const choice = choosing(g) ? g.pick : null;
  const from = Math.round(clamp(shift, 0, FULL - w));
  const at = (o) => [Math.round(col(o.x) - from), Math.round(row(o.z))];
  const { ball: b } = g;
  const time = still ? 0 : g.tick;
  const { p: base, crowd } = scene.halves[g.half === 2 ? 1 : 0];
  for (let y = 0; y < HIGH; y += 1) p.level.set(base.level.subarray(y * FULL + from, y * FULL + from + w), y * w);
  const f = b.flight;
  const over = g.state === "dead";
  // Once a match the mail comes in, low over the posts, and everybody looks up.
  const mail = g.mail === null || still ? null : (g.tick - g.mail) / 330;
  const above = mail !== null && mail < 1;
  const glad = over && ["touchdown", "good"].includes(g.how) && g.side === 0;
  const strip = crowd[glad && !still ? 1 + (Math.floor(time / 9) % 2) : glad ? 1 : above ? 3 : 0];
  for (let y = 0; y < STRIP + 1; y += 1) p.level.set(strip.level.subarray(y * FULL + from, y * FULL + from + w), (CROWD + y) * w);
  // The tower's lamp goes round, and the sock says what the wind's doing.
  const turn = still ? 1 : Math.cos(time / 80);
  if (turn > -0.2) { p.glow(717 - from, 28, 14 + turn * 22, 0.3 + turn * 0.6, CROWD); p.rect(716 - from, 27, 3, 3, 1); }
  for (let k = 0; k < 15; k += 1) { const lift = Math.abs(g.wind); p.rect(SOCK - from + 1 + k * (0.45 + lift * 0.5), 63 + k * (0.75 - lift * 0.65) + (still ? 0 : Math.sin(time / 6 - k / 3) * lift), 1.5, 5 - k * 0.22, Math.floor(k / 3) % 2 ? 0.3 : 0.95); }
  for (const lamp of LAMPS) { const x = lamp - from; if (x < -110 || x > w + 110) continue; p.rect(x - 1.5, 12, 3, TOP - 14, 0.24); p.rect(x - 15, 5, 30, 8, 0.12); for (const k of [-12, -4, 4]) p.rect(x + k, 6, 7, 5, 1); p.glow(x, 9, 92, 0.42, TOP - 14); }
  // Where people have come down tonight.
  if (over && scene.was !== "dead" && (g.how === "tackle" || g.how === "touchdown") && !g.drill && g.by) { const o = g.by; scene.marks.push({ x: o.x, z: o.z, d: Math.cos(o.face) >= 0 ? 1 : -1 }); if (scene.marks.length > 70) scene.marks.shift(); }
  scene.was = g.state;
  scene.marks.forEach((m, i) => { const [x, y] = at(m); if (x < -30 || x > w + 30) return; for (let k = 0; k < 70; k += 1) { const [dx, dy] = [(speck(i + k * 7, 51) - 0.35) * -34 * m.d, (speck(i + k * 7, 52) - 0.5) * 7 * speck(k, 53)]; const [cx, cy] = [Math.round(x + dx), Math.round(y + dy)]; if (cx > 0 && cx < w - 1 && cy > TOP && cy < HIGH) { p.level[cy * w + cx] *= 0.62; p.level[cy * w + cx + 1] *= 0.8; } } });
  // Where it starts from, and the chalk line you're trying to reach.
  if (!g.drill && g.state !== "aim" && g.state !== "kicked") {
    const [a, c] = [col(g.line) - from, col(g.mark) - from];
    for (let y = row(-EDGE); y < row(EDGE); y += 1) { if (y % 8 < 5) p.rect(a - 1, y, 2, 1, 0.8); if (Math.abs(g.mark) < GOAL) p.rect(c - 2, y, 5, 1, speck(y, 3) > 0.12 ? 1 : 0.6); }
    // Nell from the post office holds the far stick, and the near one's stuck in the grass.
    if (Math.abs(g.mark) < GOAL) { athlete(p, c + 9, TOP - 1, 32, COATS.Nell, lookOf("Nell"), { view: "front", arms: above ? "brow" : glad ? "up" : "down" }); for (const [z, h] of [[-EDGE, 34], [EDGE, 30]]) { p.rect(c - 1, row(z) - h, 3, h, (x, y) => (Math.floor(y / 6) % 2 ? 1 : 0.25)); p.rect(c - 6, row(z) - h - 9, 13, 10, 0.05); p.rect(c - 5, row(z) - h - 8, 11, 8, 1); } }
  }
  if (choice && choice !== "kick") for (const points of linesOf(choice)) chalk(p, points.map(([x, z]) => at({ x: g.line + x, z: clamp(z * g.flip, -EDGE + 1, EDGE - 1) })), 0.97);
  if (g.ring) { const [x, y] = at(g.ring); for (const size of [27, 20]) for (let a = 0; a < 130; a += 1) { const t = (a / 130) * Math.PI * 2; p.rect(x + Math.cos(t) * size, y + Math.sin(t) * size * 0.5, 2, 1, 0.97); } }
  // Where a throw is coming down.
  if (f?.kind === "pass") { const [x, y] = at({ x: f.tx, z: f.tz }); for (let a = 0; a < 80; a += 1) { const t = (a / 80) * Math.PI * 2; const size = 9 + (1 - f.t) * 16; p.set(x + Math.cos(t) * size, y + Math.sin(t) * size * 0.5, 0.95); } }
  if (g.me && !["over", "aim", "kicked"].includes(g.state)) {
    const [x, y] = at(g.me);
    for (let a = 0; a < 110; a += 1) { const t = (a / 110) * Math.PI * 2 - Math.PI / 2; const full = a / 110 <= g.me.breath; p.set(x + Math.cos(t) * 17, y + Math.sin(t) * 8, full ? 1 : 0.45); if (full) p.set(x + Math.cos(t) * 16, y + Math.sin(t) * 7.4, 1); }
  }
  const people = g.players.filter((o) => !o.gone).map((o) => ({ o, z: o.z }));
  people.push({ ball: true, z: b.z + 0.05 });
  people.push({ post: -1, z: 0.4 }, { post: 1, z: 0.4 });
  // Peg keeps an eye on things from this side, and says whether it counts.
  if (!g.drill && g.state !== "photo") {
    const to = g.state === "aim" || g.state === "kicked" || (over && (g.how === "good" || g.how === "wide")) ? way(g.side) * (POSTS + 1.6) : (g.state === "play" ? b.x : g.line) - way(g.side) * 2.4;
    const was = scene.peg ?? to;
    const gap = still ? to - was : clamp(to - was, -0.11, 0.11);
    scene.peg = Math.abs(gap) < 0.02 ? was : was + gap;
    people.push({ peg: true, z: EDGE + 1.7, x: scene.peg, moved: Math.abs(gap) >= 0.02 ? Math.sign(gap) : 0 });
  }
  const dark = scene.evening === "mist" ? 0.24 : 0.42;
  const poses = new Map();
  for (const { o, peg, x: px, z } of people) if (o || peg) { const [x, y] = at(o ?? { x: px, z }); if (o) poses.set(o, poseOf(g, o, still)); if (x > -40 && x < w + 40) shade(p, x, y, TALL * (o && poses.get(o).prone ? 0.35 : 1), dark, o?.who.wide); }
  const [bx, by] = at(b);
  if (!b.owner) { const far = clamp(b.y / 5, 0, 1); p.rect(bx - 5 + far * 2, by, 10 - far * 4, 2, 0.06); }
  for (const { o, ball, post, peg, x: px, z, moved } of people.sort((q, r) => q.z - r.z)) {
    if (post) { posts(p, post, from, g, still); continue; }
    if (ball) {
      if (b.owner) continue;
      if (g.state === "aim") { leather(p, bx, by - 6, -Math.PI / 2 - 0.12 * way(g.side)); continue; }
      const d = f ? Math.sign(f.tx - f.x) || 1 : 1;
      const climb = f?.kind === "pass" ? Math.atan2(-(0.5 - f.t) * 1.1, d) : f ? b.spin * (f.kind === "kick" ? 13 : 9) * d : 0.2;
      leather(p, bx, by - b.y * S * 0.9 - 3, climb, still ? 0 : b.spin * 22);
      continue;
    }
    if (peg) {
      const [x, y] = at({ x: px, z });
      const yes = over && (g.how === "good" || g.how === "touchdown");
      const no = over && (g.how === "wide" || g.how === "miss");
      if (x > -30 && x < w + 30) athlete(p, x, y, TALL * 1.04, COATS.Peg, lookOf("Peg"), moved ? { view: "side", side: moved, run: still ? 0 : g.tick / 9, speed: 0.6 } : { view: yes || no ? "front" : "back", arms: yes ? "up" : no ? "wide" : "hips" });
      continue;
    }
    const [x, y] = at(o);
    if (x < -60 || x > w + 60) continue;
    const pose = poses.get(o);
    const hand = athlete(p, x, y, TALL, kitOf(o.team), lookOf(o.who.name), pose) ?? [x + pose.side * 9, y - 18];
    if (b.owner === o) {
      if (pose.prone) leather(p, x + pose.side * 15, y - 4, 0.2);
      else if (pose.arms === "carry") leather(p, hand[0] - pose.side * 1, hand[1] + 1, -0.35 * pose.side);
      else if (pose.arms === "hold") leather(p, hand[0] - (pose.view === "side" ? 0 : 5), hand[1] - 1, -0.8 * pose.side);
      else leather(p, hand[0], hand[1] - 3, -0.3 * pose.side);
    }
    // Turf, where somebody has just gone in.
    if (pose.prone && !still) { const since = over ? 1.5 - g.wait : 0.9 - o.down; if (since > 0 && since < 0.4) for (let i = 0; i < 12; i += 1) { const t = since / 0.4; p.rect(x + (speck(i, 61) - 0.3) * 40 * t * pose.side, y - Math.sin(t * Math.PI) * (5 + speck(i, 62) * 13), 2, 2, i % 3 ? 0.12 : 0.55); } }
  }
  if (above) { // Its shadow crosses the field ahead of it.
    const x = w + 130 - mail * (w + 330);
    const y = 92 + Math.sin(mail * 3) * 12;
    for (let k = -52; k <= 52; k += 1) { const h = Math.abs(k) < 6 ? 9 : 3; for (let r = -h; r <= h; r += 1) { const [cx, cy] = [Math.round(x - 40 + k), Math.round(286 + r)]; if (cx >= 0 && cx < w) p.level[cy * w + cx] *= 0.62; } }
    p.glow(x - 48, y + 2, 74, 0.5); plane(p, x, y, 2.5, -1, 0.5, { spin: g.tick * 1.3 }); p.rect(x - 34, y + 1, 5, 4, 1); if (g.tick % 40 < 20) p.rect(x + 58, y - 30, 4, 3, 1); p.text(x + 2, y - 8, "MAIL", 0.05, 2);
  }
  weather(p, scene.evening, from, time);
  words(p, g, from, at);
}
function words(p, g, from, at) {
  const w = p.width;
  const size = w < 600 ? 3 : 2;
  const tag = (o, text) => { const [x, y] = at(o); const long = (text.length * 4 - 1) * size; const left = Math.round(clamp(x - long / 2, 5, w - long - 5)); const top = y - 57 - size * 3 - o.up * S * 0.9; p.rect(left - 4, top - 3, long + 8, size * 5 + 6, 0.04); p.text(left, top, text, 1, size); };
  const point = (o, hollow) => { const [ax, y] = at(o); const x = clamp(ax, 12, w - 12); for (let i = 0; i < 8; i += 1) for (let k = -8 + i; k <= 8 - i; k += 1) if (!hollow || i < 2 || Math.abs(k) >= 6 - i) p.set(x + k, y - 61 + i, hollow ? 0.9 : 1); for (let k = -9; k <= 9; k += 1) p.set(x + k, y - 62, 0.04); };
  const { me } = g;
  const banner = (text, big, top) => { const long = (text.length * 4 - 1) * big; const left = Math.round(w / 2 - long / 2); p.rect(left - 14, top - 9, long + 28, big * 5 + 18, 0.035); p.rect(left - 14, top - 9, long + 28, 2, 0.95); p.rect(left - 14, top + big * 5 + 7, long + 28, 2, 0.95); p.text(left, top, text, 1, big); };
  if (g.state === "dead" && !g.drill) {
    const { gain } = g;
    const said = g.how === "touchdown" ? g.by.who.name.toUpperCase() : g.how === "good" ? "GOOD" : g.how === "wide" ? (g.short ? "SHORT" : "WIDE") : g.how === "miss" ? "NOT CAUGHT" : g.changed ? "STOLEN" : gain > 0 ? `${gain} YARD${gain === 1 ? "" : "S"}` : gain < 0 ? `BACK ${-gain}` : "NOTHING";
    banner(said, g.how === "touchdown" ? (w < 600 ? 7 : 8) : 4, g.how === "touchdown" ? 330 : 372);
  }
  if (g.state === "choose" && g.side === 1) banner("THEIR BALL", 4, 372);
  if (me && (g.state === "play" || (g.state === "choose" && g.side))) {
    const [x] = at(me);
    if (x < 5 || x > w - 5) { const s = x < 5 ? 1 : -1; const [ex, y] = [s > 0 ? 5 : w - 6, clamp(at(me)[1] - 20, 135, HIGH - 26)]; for (let i = 0; i < 10; i += 1) p.rect(ex + s * i, y - i, 1, i * 2 + 1, 1); }
    else tag(me, me.who.name.toUpperCase());
    if (g.target) point(g.target, false);
    else if (g.next) point(g.next, true);
  }
  // A kick: where it's pointed, how hard you're about to hit it, and how hard it needs to be.
  if (g.state === "aim" && g.side === 0) {
    const x = Math.round(col(POSTS) - from - g.aim * 3 * LEAN);
    const y = Math.round(row(g.aim * 3) - 100);
    if (x < w + 6) { for (const dx of [-10, 6]) p.rect(x + dx, y, 6, 2, 1); for (const dy of [-10, 6]) p.rect(x, y + dy, 2, 6, 1); }
    const [kx, ky] = at(g.players[4]);
    const long = 64;
    const left = clamp(kx - long / 2, 6, w - long - 6);
    p.rect(left - 3, ky - 74, long + 6, 13, 0.03); p.rect(left - 1, ky - 72, long + 2, 9, 0.3); p.rect(left, ky - 71, long * (g.charge ?? 0), 7, g.charge > 0.9 ? 0.6 : 1);
    const need = (g.long - 8) / 44;
    p.rect(left + long * need, ky - 78, 2, 20, 1); p.rect(left + long * 0.9, ky - 74, 1, 13, 0.6);
    // Which way the wind will take it.
    const many = Math.ceil(Math.abs(g.wind) * 3);
    for (let i = 0; i < many; i += 1) { const top = 150 + i * 10; const wx = clamp(x - 34, 20, w - 14); for (let k = 0; k < 6; k += 1) p.rect(wx - k, top + (g.wind > 0 ? -k : k), k * 2 + 1, 1, 0.95); }
  }
}
/** Everybody together: in front of the hangar before, inside it with soup at half-time, and out on the runway after. */
export function drawPhoto(p, scene, kind, won, time = 0) {
  const w = p.width;
  const narrow = w < 600;
  const [h, middle] = [narrow ? 104 : 124, narrow ? w / 2 : 252];
  const key = `${kind}${w}`;
  scene.photos[key] ??= backdrop(kind, w, scene.evening);
  p.level.set(scene.photos[key].level);
  const steam = (x, y, i) => { for (let k = 0; k < 12; k += 1) p.add(x + Math.sin(k / 2.4 + i + time / 16) * 2, y - k, 0.28 * (1 - k / 12)); };
  // Bea's gone to see about the runway lights.
  if (kind === "after") { const x = (narrow ? w * 0.5 : 470) - 46; athlete(p, x, 171, 30, kitOf(1), lookOf("Bea"), { view: "back" }); p.glow(x + 10, 160, 26, 0.7); p.rect(x + 8, 157, 4, 6, 1); }
  const squad = (team, y, gap, tall, back) => {
    const all = [2, 0, 4, 1, 3].filter((i) => !(kind === "after" && team && i === 3));
    all.forEach((i, n) => {
      const names = team ? ["Tam", "Otis", "Lou", "Bea", "Birdie"] : ["Eli", "Wen", "Joan", "Ines", "Finlay"];
      const x = middle + (n - (all.length - 1) / 2) * gap + (back ? gap * 0.25 : -gap * 0.25);
      const happy = kind === "after" && won === team;
      shade(p, x, y, tall * 0.5, 0.38, 1.2);
      const holds = i === 0 && kind === "before" && !back;
      const arms = kind === "tea" ? "cup" : happy ? (n % 2 ? "up" : "hips") : holds ? "hold" : ["cross", "hips", "down"][(n + team) % 3];
      const hand = athlete(p, x, y, tall, kitOf(team), lookOf(names[i]), { view: "front", number: i + 1, sway: time ? Math.sin(time / 50 + n * 1.7 + team) * 0.25 : 0, arms, up: happy && time ? Math.max(0, Math.sin(time / 9 + n)) * 7 : 0 });
      if (kind === "tea") steam(hand[0], hand[1] - 12, n + team * 3);
      if (holds) { const by = y - tall * 0.44; p.disc(x, by, 1, 0.05); for (let k = -13; k <= 13; k += 1) { const r = 8 * Math.sqrt(1 - (k / 14) ** 2); p.rect(x + k, by - r - 1, 1, r * 2 + 2, 0.04); p.rect(x + k, by - r, 1, r * 2, Math.abs(Math.abs(k) - 8) < 1.2 ? 0.98 : 0.64); } p.rect(x - 4, by - 2, 9, 1, 1); for (let k = -4; k <= 4; k += 2) p.rect(x + k, by - 4, 1, 4, 1); }
    });
  };
  const front = won === 1 ? 1 : 0;
  const gap = narrow ? 78 : 90;
  squad(1 - front, 300, gap, h * 0.92, true);
  squad(front, 394, gap, h, false);
  if (scene.evening === "rain" && kind !== "tea") weather(p, "rain", 0, time);
}
const ORDER = ["", "1ST", "2ND", "3RD", "LAST"];
/** The scoreboard, with the time left, and under it which try this is and how far there is to go. */
export function drawBoard(p, g) {
  const narrow = p.width < 600;
  const [name, plate, clock, high] = [narrow ? 98 : 132, 38, 92, 42];
  const left = Math.round(p.width / 2 - name - plate - clock / 2);
  const top = 5;
  const long = (name + plate) * 2 + clock;
  p.rect(left - 3, top - 3, long + 6, high + 6, 0.03);
  p.rect(left - 3, top - 3, long + 6, 1, 0.5);
  const write = (text, x, wide, y, tone, size) => p.text(Math.round(x + (wide - (text.length * 4 - 1) * size) / 2), y, text, tone, size);
  p.rect(left, top, name, high, 0.93);
  for (let i = 0; i * 12 < name; i += 1) p.rect(left + i * 12, top + high - 7, 6, 7, 0.5);
  write("HARBOUR", left, name, top + 11, 0.05, 3);
  const right = left + name + plate * 2 + clock;
  p.rect(right, top, name, high, 0.13); p.rect(right, top + high - 7, name, 3, 0.95);
  write("AIRFIELD", right, name, top + 11, 0.97, 3);
  const scored = g.state === "dead" && ["touchdown", "good"].includes(g.how) ? g.side : -1;
  for (const team of [0, 1]) {
    const x = left + name + team * (plate + clock);
    const fresh = team === scored;
    p.rect(x, top, plate, high, 0.03); p.rect(x + 2, top + 2, plate - 4, high - 4, fresh ? 1 : 0.24); p.rect(x + 2, top + high / 2, plate - 4, 1, fresh ? 0.8 : 0.12);
    const score = String(g.score[team]);
    write(score, x, plate, top + (score.length > 1 ? 11 : 9), fresh ? 0.03 : 1, score.length > 1 ? 4 : 5);
  }
  const x = left + name + plate;
  p.rect(x, top, clock, high, 0.05);
  if (g.golden) { write("NEXT", x, clock, top + 7, 1, 3); write("SCORE", x, clock, top + 24, 1, 3); }
  else {
    const seconds = Math.ceil(g.clock);
    const from = x + Math.round((clock - 60) / 2);
    p.text(from, top + 4, String(Math.floor(seconds / 60)), 1, 5); p.rect(from + 18, top + 10, 4, 4, 1); p.rect(from + 18, top + 20, 4, 4, 1); p.text(from + 25, top + 4, String(seconds % 60).padStart(2, "0"), 1, 5);
    write(g.half === 1 ? "1ST HALF" : "2ND HALF", x, clock, top + 31, 0.75, 2);
  }
  // Whose ball it is, and what they need.
  const yards = Math.max(1, Math.ceil(Math.abs(g.mark - g.line)));
  const text = g.state === "aim" || g.state === "kicked" ? (g.extra ? "KICK FOR ONE MORE" : "KICK FOR THREE") : `${ORDER[g.down]} TRY   ${Math.abs(g.mark) >= GOAL ? "GOAL LINE" : `${yards} TO GO`}`;
  const wide = text.length * 8 + 18;
  const cx = Math.round(p.width / 2 - wide / 2);
  p.rect(cx, top + high + 3, wide, 18, 0.03); write(text, cx, wide, top + high + 7, 1, 2);
  // An arrow towards whoever has it.
  const lx = g.side ? cx + wide + 9 : cx - 9;
  for (let i = 0; i < 6; i += 1) p.rect(lx + (g.side ? 5 - i : i - 5), top + high + 12 - i, 1, i * 2 + 1, 1);
}
