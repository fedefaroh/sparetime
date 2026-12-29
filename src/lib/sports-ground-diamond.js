// Baseball at Hill Farms, from behind home for the pitch and from up above once it's been hit. One camera, which moves between the two.
import { Light } from "./night-drive-light.js";
import { athlete, lookOf, viewOf } from "./sports-ground-athletes.js";
import { KITS, limb, speck } from "./sports-ground-people.js";
import { along, BASE, BASES, batting, FENCE, LEAD, SQUADS, WINDUP, yours, ZONE } from "./sports-ground-baseball.js";
import { clamp, createScene, earth, fence, ground, lamps, lying, mist, mix, OVER, ROUND, SCALE, sidelines, sky, slate, yard } from "./sports-ground-farm.js";
export { createScene };
/** Works out the grass for an evening, which takes long enough to notice if it’s left until the first pitch. */
export const prepare = (evening) => void ground(evening);
export const HIGH = 416;
const WEAR = [{ ...KITS.harbour, shorts: 0.82, socks: 0.2, long: true }, { ...KITS.farms, shorts: 0.5, long: true }];
export const kitOf = (team) => WEAR[team];

// The camera: where it is, how far down it's looking and how close.
const PLATE = { x: 0, y: 2.2, z: -6.6, down: 0.085, f: 640 };
const plateFor = (width) => ({ ...PLATE, f: width < 600 ? 560 : PLATE.f });
function above(g, width) {
  const { ball } = g;
  let [x, z] = [ball.x, ball.z];
  if (ball.owner || ball.thrown) { x *= 0.55; z = mix(z, 13, 0.5); } // somebody's got it, so the bases matter more
  const narrow = width < 600;
  const d = clamp(z, 6, 42);
  return { x: x * (narrow ? 0.85 : 0.7), y: (narrow ? 19 : 16.5) + Math.max(0, z - 20) * 0.12, z: d - (narrow ? 25 : 22), down: 0.62, f: narrow ? 400 : 430 };
}
const HOLD = 13;
const live = (g) => g.state === "live" || (g.state === "dead" && (g.foul || g.shot));
export function look(g, width, before, { still = false } = {}) {
  if (g.state === "live") g.shot = true;
  if (g.state === "ready" || g.state === "windup" || g.state === "pitch" || g.state === "over") g.shot = false;
  const up = Boolean(live(g) && g.ball && !(g.contact && g.tick - g.contact.tick < HOLD)); // a moment at the plate first, to see it leave the bat
  const goal = up ? above(g, width) : plateFor(width);
  if (!before || before.width !== width || (still && before.up !== up)) return { ...goal, width, up };
  const cam = { width, up };
  for (const k of ["x", "y", "z", "down", "f"]) cam[k] = Math.abs(goal[k] - before[k]) < (k === "f" ? 0.4 : 0.0015) ? goal[k] : before[k] + (goal[k] - before[k]) * (up ? 0.12 : 0.11);
  return cam;
}
function eye(p, cam) {
  const [s, c] = [Math.sin(cam.down), Math.cos(cam.down)];
  return (x, y, z) => { const [a, b, d] = [x - cam.x, y - cam.y, z - cam.z]; const deep = Math.max(0.2, d * c - b * s); return [p.width / 2 + (cam.f * a) / deep, HIGH / 2 - (cam.f * (b * c + d * s)) / deep, cam.f / deep, d * c - b * s]; };
}
const horizonOf = (cam) => HIGH / 2 - cam.f * Math.tan(cam.down);

// The plate is looked at longest, so the ground there is worked out a pixel at a time, once, and kept.
const settled = new Map();
function backdrop(p, cam, scene, late) {
  const { width: w, level } = p;
  const home = plateFor(w);
  const still = ["x", "y", "z", "down", "f"].every((k) => cam[k] === home[k]);
  const key = `${scene.evening}${w}`;
  const kept = still && settled.get(key);
  const grass = ground(scene.evening);
  const [s, c] = [Math.sin(cam.down), Math.cos(cam.down)];
  const horizon = horizonOf(cam);
  const from = Math.max(0, Math.ceil(horizon));
  if (kept) level.set(kept, from * w);
  else {
    for (let y = from; y < HIGH; y += 1) {
      const v = (HIGH / 2 - y - 0.5) / cam.f;
      const far = cam.y / Math.max(0.0005, s - v * c);
      const z = cam.z + far * (c + v * s);
      const dim = Math.max(0.55, 1 - Math.max(0, z - 45) * 0.012);
      for (let x = 0, k = far / cam.f; x < w; x += 1) { const at = cam.x + (x + 0.5 - w / 2) * k; level[y * w + x] = (still && z < 52 ? earth(at, z, scene.evening) : lying(grass, at, z)) * dim; }
    }
    if (still) settled.set(key, level.slice(from * w));
  }
  // The valley, getting darker inning by inning.
  const [early, night] = sky(scene.evening);
  const grow = SCALE / cam.f;
  for (let y = 0; y < Math.min(HIGH, from); y += 1) {
    const r = Math.max(0, OVER - 1 - Math.floor((horizon - y) * grow));
    for (let x = 0; x < w; x += 1) { const i = r * ROUND + clamp(Math.floor(ROUND / 2 + (x - w / 2) * grow + cam.x * 3), 0, ROUND - 1); level[y * w + x] = early[i] + (night[i] - early[i]) * late; }
  }
}

// Everybody's drawn on their own first, then put in the picture with a dark edge round them.
const pool = new Map();
function stamp(p, x, y, h, draw) {
  // The camera swoops right past people on its way down. Whoever it's on top of isn't drawn: they'd be a picture the size of a barn.
  if (!(h > 0 && h < 520)) return null;
  const step = h > 200 ? 120 : 24;
  const size = Math.ceil((h * 1.5) / step) * step;
  if (!pool.has(size)) pool.set(size, new Light(size * 2, Math.ceil(size * 1.25)));
  const own = pool.get(size);
  own.level.fill(-1);
  const [fx, fy] = [own.width / 2, own.height - Math.ceil(h * 0.12) - 3];
  const got = draw(own, fx, fy);
  const [left, top] = [Math.round(x) - fx, Math.round(y) - fy];
  const { width: w, height: t, level } = own;
  for (let r = 1; r < t - 1; r += 1) {
    const to = top + r;
    if (to < 0 || to >= p.height) continue;
    for (let c = 1; c < w - 1; c += 1) {
      const at = left + c;
      if (at < 0 || at >= p.width) continue;
      const i = r * w + c;
      const v = level[i];
      if (v >= 0) p.level[to * p.width + at] = v;
      else if (level[i - 1] >= 0 || level[i + 1] >= 0 || level[i - w] >= 0 || level[i + w] >= 0) p.level[to * p.width + at] = 0.035;
    }
  }
  return got;
}
/** Lamps on every side, so a shadow each way and a dark place under them. */
function shade(p, x, y, long, much = 0.5) {
  p.shape([[x - long * 0.2, y - 1], [x - long * 0.1, y - long * 0.05], [x + long * 0.1, y - long * 0.05], [x + long * 0.2, y - 1], [x + long * 0.1, y + long * 0.05], [x - long * 0.1, y + long * 0.05]], (c, r) => p.level[r * p.width + c] * (1 - much));
  for (const dx of [-0.62, 0.62]) for (let i = 2; i < long * 0.75; i += 1) { const w = Math.round(long * 0.04); const [cx, cy] = [Math.round(x + dx * i), Math.round(y + i * 0.2)]; for (let k = -w; k <= w; k += 1) if (cx >= 0 && cx < p.width && cy + k >= 0 && cy + k < p.height) p.level[(cy + k) * p.width + cx] *= 1 - much * 0.5 * (1 - i / long); }
}
/** A glove, on whichever hand isn't throwing. */
const glove = (p, x, y, u) => { p.disc(x, y, 2.3 * u, 0.34); p.disc(x, y, 1.2 * u, 0.2); if (u > 1.4) for (const k of [-1.5, -0.2, 1.1]) p.rect(x + k * u, y - 3 * u, Math.max(1, 0.9 * u), 1.8 * u, 0.4); };
function person(p, c, r, s, f, pose, hand) {
  const h = 1.75 * s;
  const look = lookOf(f.who.name);
  const u = (h * (look.tall ?? 1)) / 26;
  shade(p, c, r, h * 0.8);
  stamp(p, c, r, h, (own, x, y) => {
    const got = athlete(own, x, y, h, kitOf(f.team), look, pose);
    if (hand === "glove") glove(own, ...got, u);
    if (hand === "ball") { own.disc(...got, Math.max(1.4, 1.1 * u), 1); }
  });
}
/** A bat from their hands, `turn` round from straight up, and only as long as it looks from here. */
function bat(p, [x, y], u, turn, long) {
  const [dx, dy] = [Math.sin(turn) * long * u, -Math.cos(turn) * long * u];
  const to = (k) => [x + dx * k, y + dy * k];
  limb(p, ...to(-0.1), ...to(0.42), Math.max(1, u * 0.65), 0.34);
  limb(p, ...to(0.42), ...to(0.7), Math.max(1, u * 1), 0.66);
  limb(p, ...to(0.66), ...to(1), Math.max(2, u * 1.5), 0.78);
  limb(p, x + dx * 0.68 - dy * 0.02, y + dy * 0.68 + dx * 0.02, x + dx * 0.96 - dy * 0.02, y + dy * 0.96 + dx * 0.02, 1, 0.96);
}
function batter(p, at, g, since, still) {
  const { batter: who } = g;
  if (!who) return;
  const team = batting(g);
  const side = who.left ? -1 : 1; // which way they face
  const [c, r, s] = at(-side * 0.98, 0, 0.05);
  const own = lookOf(who.name);
  const look = { ...own, style: "cap", hat: team ? 0.1 : 0.9 }; // a helmet, whatever else they usually wear
  const h = 1.75 * s;
  const u = (h * (look.tall ?? 1)) / 26;
  const breath = still ? 0 : Math.sin(g.tick / 28) * 0.25;
  let [grip, turn, long, lean, low] = [[-1.6 * side, 2.2 + breath * 0.5], (-0.5 + (still ? 0 : Math.sin(g.tick / 17) * 0.07)) * side, 12, 0.12, 0.16];
  if (since < 26) {
    // Down, through and round. It's level and at its longest as it meets the ball.
    const k = since / LEAD;
    if (k < 1) { grip = [mix(-1.6, 3.6, k) * side, mix(2.2, 5.6, k)]; turn = mix(-0.7, 1.75, k ** 1.4) * side; long = mix(11, 15, k); lean = 0.12 + k * 0.4; low = 0.26; }
    else { const t = Math.min(1, (since - LEAD) / 9); grip = [mix(3.6, 0.4, t) * side, mix(5.6, 0.8, t)]; turn = mix(1.75, -0.9, t) * side; long = mix(15, 9, t); lean = 0.5; low = 0.2; }
  } else if (g.state === "windup" || g.state === "pitch") [lean, low] = [0.2, 0.24];
  shade(p, c, r, h * 0.72);
  if (since > 1 && since < LEAD + 2) for (let q = 1; q < 5; q += 1) { const a = turn - q * 0.17 * side; const [hx, hy] = [c + grip[0] * u + side * u, r - 17.6 * u + grip[1] * u]; for (let k = 0.72; k < 1.02; k += 0.05) { const [x, y] = [hx + Math.sin(a) * long * u * k, hy - Math.cos(a) * long * u * k]; p.add(x, y, 0.3 / q); p.add(x + 1, y, 0.3 / q); } } // where the bat's just been
  stamp(p, c, r, h, (own2, x, y) => {
    const hand = athlete(own2, x, y, h, kitOf(team), look, { view: "side", side, arms: "grip", grip, lean, low, sway: g.state === "ready" ? breath : 0 });
    bat(own2, hand, u, turn, long);
  });
}
function pitcher(p, at, g) {
  const f = g.fielders[0];
  const [c, r, s] = at(f.x, 0, f.z);
  let pose = { view: "front", arms: "hold" };
  let hand = null;
  if (g.state === "windup") {
    const k = g.wait / WINDUP;
    // A slow one starts the same way, but their arm comes over later and lower. That's the thing to watch.
    const slow = g.pitch.kind === "slow";
    pose = k < 0.38 ? { view: "front", arms: "up" } : k < 0.72 ? { view: "side", side: 1, arms: "hold", tuck: 0.9 } : k < (slow ? 0.95 : 0.88) ? { view: "side", side: 1, arms: "cock", lean: slow ? 0 : 0.4 } : { view: "front", arms: slow ? "wide" : "follow", low: 0.2 };
    if (k >= 0.72 && k < (slow ? 0.95 : 0.88)) hand = "ball";
  } else if (g.state === "pitch") pose = { view: "front", arms: g.pitch.at < 14 ? "follow" : "down", low: 0.25 };
  else if (g.state === "ready" && g.wait > 0) pose = { view: "front", arms: "hips" };
  person(p, c, r, s, f, pose, hand ?? (g.state === "ready" && g.wait <= 0 ? "glove" : null));
}
const facing = (f) => ({ view: viewOf(f.face), side: Math.cos(f.face) < 0 ? -1 : 1 });
/** Chalk dust on the grass, for where it's coming down and where it's going. */
function ring(p, [c, r], w, t, tick = 0) { for (let a = 0; a < 72; a += 1) if ((a + Math.floor(tick / 4)) % 9 < 7) { const [x, y] = [Math.round(c + Math.cos((a / 36) * Math.PI) * w), Math.round(r + Math.sin((a / 36) * Math.PI) * w * 0.55)]; p.rect(x, y, 2, 1, t - speck(a, 3) * 0.15); } }
function name(p, x, y, text, size, tone = 1) {
  const t = text.toUpperCase();
  const long = (t.length * 4 - 1) * size;
  const left = Math.round(clamp(x - long / 2, 4, p.width - long - 4));
  p.rect(left - 3, y - 2, long + 6, size * 5 + 4, 0.04);
  p.text(left, Math.round(y), t, tone, size);
}
function ballAt(p, at, ball, big = 1) {
  const [c, r, s] = at(ball.x, ball.y, ball.z);
  const radius = Math.max(1.8, 0.075 * s * big);
  p.disc(c, r, radius + 1, 0.05); p.disc(c, r, radius, 0.94);
  if (radius < 4) return;
  p.disc(c - radius * 0.25, r - radius * 0.3, radius * 0.5, 1);
  const turn = (ball.z ?? 0) * 1.4; // the seams, going round
  for (let k = -1; k <= 1; k += 0.16) for (const e of [-1, 1]) { const [a, b] = [e * (0.75 - k * k * 0.45), k * 0.85]; p.set(c + (a * Math.cos(turn) - b * Math.sin(turn)) * radius, r + (a * Math.sin(turn) + b * Math.cos(turn)) * radius, 0.25); }
}
function under(p, at, x, z, much = 0.13) { const [c, r, s] = at(x, 0, z); p.rect(c - much * s, r - 1, Math.max(3, much * 2 * s), Math.max(1, 0.06 * s), 0.05); }
/** Home, first, second and third: sacks from Amos's mill, filled and tied. */
function sack(p, at, [x, z]) {
  const [c, r, s, d] = at(x, 0, z);
  if (d < 1) return;
  const w = Math.max(6, 0.72 * s); const h = Math.max(3, w * 0.42);
  p.rect(c - w / 2 - 1, r - h * 0.35, w + 2, h * 0.9, 0.12); p.rect(c - w / 2, r - h * 0.6, w, h, 0.97); p.rect(c - w / 2, r + h * 0.16, w, Math.max(1, h * 0.24), 0.62);
  if (w > 13) p.rect(c - w * 0.2, r - h * 0.35, w * 0.4, 1, 0.5);
}

/** Everything on the field, the ones furthest away first. */
export function drawGame(p, g, cam, scene, { still = false, touching = false } = {}) {
  const time = still ? 0 : g.tick;
  const over = g.state === "over";
  const cheering = g.state === "dead" && (g.result?.runs > 0 || g.result?.homer) && g.shot;
  scene.cheer += ((cheering ? 1 : 0) - scene.cheer) * 0.06;
  if (still) scene.cheer = cheering ? 1 : 0;
  backdrop(p, cam, scene, clamp((g.inning - 1 + (g.top ? 0 : 0.5)) / 2.5));
  const at = eye(p, cam);
  yard(p, at, time);
  lamps(p, at, true, scene, time);
  fence(p, at, g, scene, time);
  const { up } = cam;
  for (const i of [2, 1, 3]) sack(p, at, BASES[i]);
  const { ball } = g;
  const mine = up && !yours(g);
  if (up && mine && !ball.owner && !ball.thrown && ball.path && !ball.gone) { // where it's coming down
    const down = ball.path.slice(ball.i).find((b) => b.bounced);
    if (down && !ball.path[ball.i].bounced) ring(p, at(down.x, 0, down.z), 13, 0.95, time);
  }
  if (up && mine && ball.owner && g.state === "live" && g.busy) {
    const [x, z] = BASES[g.shown];
    ring(p, at(x, 0, z), 17, 1, time);
    const [a, b] = [at(ball.owner.x, 1, ball.owner.z), at(x, 0.4, z)];
    for (let k = 0.12; k < 0.92; k += 0.045) p.rect(mix(a[0], b[0], k), mix(a[1], b[1], k), 2, 2, 0.85);
  }
  const list = [];
  const tags = [];
  sidelines(list, p, at, g, scene, time);
  if (up) for (const f of g.fielders) list.push([f.z, () => {
    // Nobody goes through the hay after one that's gone, however hard they ran.
    const far = Math.hypot(f.x, f.z);
    const k = far > FENCE - 0.8 ? (FENCE - 0.8) / far : 1;
    const [c, r, s, deep] = at(f.x * k, 0, f.z * k);
    if (deep < 9) return; // still on the way up, and right over the catcher
    const has = ball.owner === f;
    const { view, side } = facing(f);
    let pose = { view, side, run: f.run * 1.25, speed: f.speed > 0.2 ? f.speed : 0 };
    let hand = has ? "ball" : "glove";
    if (f.dive) pose = { dive: side };
    else if (f.down) pose = { prone: side };
    else if (f.threw > g.tick - 14) { pose = { view: "side", side, arms: "follow" }; hand = null; }
    else if (has) pose = { ...pose, arms: g.busy ? "cock" : "hold" };
    else if (!f.speed || f.speed < 0.2) pose = { ...pose, low: ball.thrown || ball.owner ? 0 : 0.3, arms: (ball.thrown && g.covers?.[ball.thrown.base] === f) || (!ball.owner && g.chase?.f === f && ball.y > 1.6) ? "reach" : "hold" };
    person(p, c, r, s, f, pose, hand);
    if (f === g.me && mine) tags.push(() => {
      const top = Math.round(r - 2.05 * s);
      name(p, c, top - 14, f.who.name, 2); for (let i = 0; i < 5; i += 1) p.rect(c - 4 + i, top + i, 9 - i * 2, 1, 1);
      if (f.breath < 0.98) for (let a = 0; a < 40; a += 1) p.rect(c + Math.sin((a / 20) * Math.PI) * 14, r - Math.cos((a / 20) * Math.PI) * 6, 2, 1, a / 40 < f.breath ? 1 : 0.45);
    });
  }]);
  else for (const [i, f] of g.fielders.entries()) if (i > 1) list.push([f.z, () => { const [c, r, s, d] = at(f.x, 0, f.z); if (d < 4) return; person(p, c, r, s, f, { view: "front", arms: f.speed > 0.2 ? "down" : "hold", speed: f.speed > 0.2 ? f.speed : 0, run: f.run, sway: time ? Math.sin(time / 40 + i) * 0.2 : 0 }, "glove"); }]);
  for (const r of g.runners) {
    if (r.home && !r.moving && r.s >= BASE * 4) continue;
    if (r.out && r.gone > 40) continue;
    const [x, z] = along(r.s);
    list.push([z - 0.1, () => {
      const [c, row, s, d] = at(x, 0, z);
      if (d < 9 && (up || r.batter)) return;
      if (d < 4) return;
      const [nx, nz] = along(clamp(r.s + 0.3 * (r.way || 1), 0, BASE * 4));
      const face = Math.atan2(-(nz - z), nx - x);
      const moving = r.moving && !r.out;
      const side = Math.cos(face) < 0 ? -1 : 1;
      const slide = moving && Math.abs(r.goal * BASE - r.s) < 1.7 && r.goal > 1 && r.goal < 4;
      if (slide && time) for (let k = 0; k < 7; k += 1) p.glow(c - side * (6 + speck(k, g.tick >> 2) * 16), row - speck(k + 9, g.tick >> 2) * 7, 5, 0.22); // the dust
      person(p, c, row, s, { team: batting(g), who: r.who }, slide ? { slide: 0.6, side } : { view: moving ? viewOf(face) : "front", side, run: r.run * 1.25, speed: moving ? 1 : 0, arms: r.out ? "hips" : cheering && !moving ? "up" : "down" });
      if (up && yours(g) && !r.out) tags.push(() => name(p, c, Math.round(row - 2.35 * s), r.who.name, 1, 0.95));
    }]);
  }
  if (up) {
    if (!ball.owner && ball.y !== undefined) under(p, at, ball.x, ball.z);
    // Where it's been, for as long as it's in the air.
    if (!still && !ball.owner && ball.path && !ball.thrown && ball.i > 4) for (let k = 1; k < 12; k += 1) { const b = ball.path[ball.i - k * 2]; if (b && !b.bounced) { const [c, r] = at(b.x, b.y, b.z); p.disc(c, r, 1.6 - k * 0.1, 0.72 - k * 0.045); } }
    list.push([ball.z - 0.2, () => { if (!ball.owner) ballAt(p, at, ball, 1.5); }]);
  } else list.push([12, () => pitcher(p, at, g)]);
  if (scene.evening === "mist") list.push([up ? 99 : 20, () => mist(p, horizonOf(cam), time)]); // the outfield's in it, and everybody nearer isn't
  list.sort((a, b) => b[0] - a[0]);
  for (const [, draw] of list) draw();
  for (const draw of tags) draw();
  if (up) lamps(p, at, false, scene, time);
  else if (!over) plate(p, at, g, still);
  // What to chalk up. It stays while everybody walks back, and then it's rubbed out.
  if (g.says) g.told = [g.says[0], g.says[1] || (touching ? "Tap carry on" : "Press S to carry on")];
  else if (g.note && g.state === "dead") {
    const off = g.swing?.off;
    const why = off !== undefined && (Math.abs(off) > 1 || g.foul) && yours(g) ? (Math.abs(off) > 0.15 ? (off < 0 ? "Too early" : "Too late") : "Just missed") : "";
    g.told = [g.note, why];
  } else g.told = null;
  slate(p, g);
}
/** What there is to see at the plate: the catcher, whoever's batting, the zone, and the ball coming in. */
function plate(p, at, g, still) {
  const pitching = !yours(g);
  const swinging = g.swing?.tick !== undefined ? g.tick - g.swing.tick : 99;
  batter(p, at, g, g.contact && g.tick - g.contact.tick < 20 ? LEAD + g.tick - g.contact.tick : swinging, still);
  // The catcher keeps low and to the side, so you can see past.
  const f = g.fielders[1];
  const [kc, kr, ks] = at((g.batter?.left ? -1 : 1) * 0.82, -0.72, -1.7);
  stamp(p, kc, kr, 1.6 * ks, (own, x, y) => athlete(own, x, y, 1.6 * ks, kitOf(f.team), { ...lookOf(f.who.name), style: "cap", hat: f.team ? 0.14 : 0.8 }, { view: "back", arms: "hold" }));
  // The zone, in chalk.
  const [l, t] = at(-ZONE.half, ZONE.high, 0);
  const [r, b] = at(ZONE.half, ZONE.low, 0);
  for (const [x, y, dx, dy] of [[l, t, 1, 1], [r, t, -1, 1], [l, b, 1, -1], [r, b, -1, -1]]) { p.rect(dx > 0 ? x : x - 11, y - 1, 12, 2, 0.85); p.rect(x - 1, dy > 0 ? y : y - 11, 2, 12, 0.85); }
  if (pitching && (g.state === "ready" || g.state === "windup")) { // the mitt
    const [x, y] = at(g.aim.x, g.aim.y, 0);
    p.disc(x, y, 11, 0.05); p.disc(x, y, 9.6, 0.5); p.disc(x + 1, y + 1, 5.6, 0.24); for (const k of [-6, -2, 2]) { p.rect(x + k, y - 13, 4, 7, 0.05); p.rect(x + k + 1, y - 12, 2, 6, 0.56); } p.disc(x - 9, y - 1, 3, 0.05); p.disc(x - 9, y - 1, 2, 0.56); for (let k = -5; k <= 5; k += 2) p.set(x + k, y + 7, 0.85);
  }
  if (g.state === "live" && g.ball?.path) ballAt(p, at, g.ball);
  if (g.state === "pitch" && g.ball) { if (g.ball.z > 0.4) under(p, at, g.ball.x, g.ball.z, 0.07); ballAt(p, at, g.ball); }
}

let inside = null;
/** The inside of the barn, where the pictures are taken. */
function barn(w) {
  if (inside?.width === w) return inside;
  const p = new Light(w, HIGH);
  const floor = 268;
  p.rect(0, 0, w, floor, (x, y) => { const k = (x / 26) | 0; let v = 0.15 + speck(k, 3) * 0.045 + (speck(x, y >> 3) - 0.5) * 0.03; if (x % 26 === 0) v = 0.06; if (speck(k, y >> 5) > 0.965 && x % 26 > 9 && x % 26 < 14 && y % 32 < 5) v = 0.08; return v * (0.7 + 0.75 * Math.exp(-((x - w * 0.5) ** 2) / (w * w * 0.12) - ((y - 170) ** 2) / 26000)); });
  p.rect(0, floor, w, HIGH - floor, (x, y) => (0.27 + (speck(x, y) - 0.5) * 0.1 + (speck(x >> 2, y) > 0.87 ? 0.13 : 0)) * (0.62 + 0.6 * Math.exp(-((x - w * 0.5) ** 2) / (w * w * 0.16))));
  for (const y of [34, 132]) p.rect(0, y, w, 11, (x, r) => 0.23 + (speck(x >> 3, r) - 0.5) * 0.05 + (r === y ? 0.12 : 0) - (r > y + 8 ? 0.1 : 0));
  for (let x = w < 600 ? 24 : 52; x < w; x += w < 600 ? 200 : 232) { p.rect(x, 0, 13, floor + 4, (c, r) => 0.26 + (speck(c, r >> 3) - 0.5) * 0.06 + (c === x ? 0.1 : 0) - (c > x + 9 ? 0.1 : 0)); }
  // What's kept in here: a fork, a horse collar, a coil of rope, and bales up to the roof at one side.
  const wall = w < 600 ? w - 70 : w - 118;
  p.rect(wall, 70, 3, 118, 0.42); for (const k of [-9, -3, 3, 9]) p.rect(wall + k, 186, 2, 34, 0.55); p.rect(wall - 9, 184, 21, 3, 0.5);
  for (let a = 0; a < 3; a += 1) for (let t = 0; t < 90; t += 1) p.rect(wall + 44 + Math.cos((t / 45) * Math.PI) * (17 - a * 3), 92 + Math.sin((t / 45) * Math.PI) * (21 - a * 3), 2, 2, 0.5 - a * 0.07);
  for (const [bx, by] of [[-24, 214], [36, 220], [-30, 160], [22, 166], [-22, 106]]) p.rect(bx, by, 62, 52, (x, y) => (y < by + 4 ? 0.52 : 0.33) + (speck(x, y >> 1) - 0.5) * 0.14 - (Math.abs(Math.abs(x - bx - 31) - 14) < 1 ? 0.14 : 0) - (x < bx + 2 || x > bx + 59 || y > by + 49 ? 0.2 : 0));
  inside = p;
  return p;
}
/** Everybody in the barn doorway light. `kind` is "before" or "after", and `won` whoever did. */
export function drawPhoto(p, scene, kind, won, time = 0) {
  const w = p.width;
  p.level.set(barn(w).level);
  const middle = w < 600 ? w / 2 : 218;
  for (const [x, y] of [[middle - 96, 58], [middle + 96, 58]]) { limb(p, x, 0, x, y - 8, 1, 0.4); p.rect(x - 5, y - 9, 11, 3, 0.4); p.rect(x - 4, y - 6, 9, 13, 0.98); p.rect(x - 5, y + 7, 11, 3, 0.35); p.rect(x, y - 6, 1, 13, 0.6); p.glow(x, y, 96, 0.3 + (time ? Math.sin(time / 9 + x) * 0.012 : 0)); if (time) for (let i = 0; i < 3; i += 1) { const a = time / (20 + i * 6) + i * 2 + x; p.set(x + Math.cos(a) * (13 + i * 5), y + Math.sin(a * 1.7) * 12, 1); } }
  const front = won === 1 ? 1 : 0;
  // The back row's up on a hay trailer.
  const deck = 276;
  p.rect(middle - 206, deck, 412, 13, (x, y) => (y === deck ? 0.62 : 0.4) + (speck(x >> 4, y) - 0.5) * 0.06 - (x % 40 === 0 ? 0.16 : 0)); p.rect(middle - 206, deck + 13, 412, 4, 0.06);
  for (const k of [-150, 150]) { p.disc(middle + k, deck + 34, 24, 0.05); p.disc(middle + k, deck + 34, 15, 0.3); p.disc(middle + k, deck + 34, 5, 0.1); }
  const row = (team, y, tall, gap) => SQUADS[team].forEach(({ name: who }, n) => {
    const x = middle + (n - 3) * gap;
    const happy = kind === "after" && won === team;
    const hop = happy && time ? Math.max(0, Math.sin(time / 9 + n * 1.3)) * 6 : 0;
    const arms = happy ? (n % 2 ? "up" : "hips") : kind === "after" && won !== null ? ["hips", "down", "cross"][n % 3] : ["hold", "hips", "down", "cross", "hips", "down", "hold"][n];
    if (y > deck + 20) shade(p, x, y, tall * 0.6, 0.5);
    stamp(p, x, y, tall, (own, a, b) => { const hand = athlete(own, a, b, tall, kitOf(team), lookOf(who), { view: "front", up: hop, sway: time ? Math.sin(time / 50 + n * 1.7 + team) * 0.25 : 0, arms }); if (kind === "before" && arms === "hold") glove(own, ...hand, tall / 26); });
  });
  row(1 - front, deck + 1, 122, 57);
  row(front, 398, 142, 60);
}
