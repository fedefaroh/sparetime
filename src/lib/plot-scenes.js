// The three ways into Plot, each showing what it's like before you go in. They play on a copy of the land and put it back after.
// Quiet: things grow wherever you point. Survival: things come wherever you point. Creative: things get built where you press.
import { aimedAt, newBeast, strike } from "./plot-beasts.js";
import { mark, spread } from "./plot-beyond.js";
import { H, HALF, M, N, POST, at, boxesOf, cell, chance, matOf, treeOf } from "./plot-land.js";
import { TONE } from "./plot-map.js";
import { get, reach } from "./plot-rules.js";
import { showpiece } from "./plot-showpiece.js";

const { PI, atan2, cos, exp, floor, hypot, max, min, random, sin } = Math;
const EYE = [60.5, 74], AHEAD = [-0.581, -0.814], ACROSS = [0.814, -0.581]; // where you'd stand by the cottage, and the ways it goes from there
const spot = (d, s) => [EYE[0] + AHEAD[0] * d + ACROSS[0] * s, EYE[1] + AHEAD[1] * d + ACROSS[1] * s];
const ease = (t) => { const v = max(0, min(1, t)); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Who comes out in Survival: [what, where it starts, where it's going (each how far ahead and how far across), when]. */
const COMING = [
  ["straw", 13, -5, 4.6, -2.2, 0], ["crawler", 12, 4, 4.1, 1.9, 0.1], ["straw", 17, 6, 5.6, 5.1, 0.5], ["slinger", 18, -9, 8.4, -6.4, 0.7], ["puff", 16, 1, 7, -0.4, 1.1], ["crawler", 18, -7, 5.4, -4.5, 1.3],
  ["straw", 21, -2, 8, -2.2, 1.7], ["slinger", 21, 10, 9.5, 7.6, 2], ["straw", 22, 5, 9, 4.6, 2.4], ["crawler", 21, 12, 7, 6.6, 2.8], ["puff", 23, -12, 10.4, -5.4, 3.2], ["stoneman", 15, 8, 6.4, 2.5, 0.6],
  ["straw", 27, -14, 13, -10.5, 3.6], ["crawler", 25, -3, 9.4, -0.6, 4], ["slinger", 28, 15, 13.5, 11.5, 4.2], ["straw", 29, 14, 12.4, 9, 4.8], ["straw", 30, -8, 14, -7.4, 5.2],
];
const SKIES = { quiet: { cloud: 0.18, mist: 0 }, survive: { cloud: 0.5, mist: 0.86 }, create: { cloud: 0.1, mist: 0 } };
export const HOURS = { quiet: 7.4, survive: 19.45, create: 11.4 };

/** `w` is a copy, all theirs to change. `show(way)` starts one; `tick` moves it on; `press` is a press on the picture itself. */
export function createScenes(w) {
  const was = new Map(); // how the land really is, wherever a scene's changed it
  let way = null, t = 0, calm = false, box = null, relightIn = 0, todo = [], seeds = [], torches = [], thrown = [], falling = [], next = 0, batch = 0, trail = 0, throwIn = 3, pound = 0, turning = 0, ended = 0;
  const look = [0, 0], seat = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  w.skies = { cloud: 0.18, rain: 0, mist: 0 };
  const seen = []; // for the picture and the sounds
  const set = (x, y, z, c, lights = true) => {
    if (x < 1 || z < 1 || y < 1 || x > N - 2 || z > N - 2 || y > H - 2) return;
    const i = at(x, y, z); if (!was.has(i)) was.set(i, w.cells[i]); if (w.cells[i] === c) return;
    w.cells[i] = c; const k = (z >> 4) * 8 + (x >> 4); if (c && y > w.highs[k]) w.highs[k] = y;
    mark(w, x, z);
    if (lights) box = box ? [min(box[0], x), max(box[1], x), min(box[2], z), max(box[3], z)] : [x, x, z, z];
  };
  const relight = () => { if (!box) return; const [a, b, c, d] = box; box = null; for (const one of spread(w, (a + b) >> 1, (c + d) >> 1, 16 + ((max(b - a, d - c) + 1) >> 1))) w.dirty.add(one); };
  const back = () => { for (const [i, c] of was) set(i % N, floor(i / (N * N)), floor(i / N) % N, c); was.clear(); relight(); };
  /** The top of whatever's stood on at `x`, `z`, looking down from `y`. */
  const ground = (x, y, z) => { const X = floor(x), Z = floor(z); for (let Y = min(H - 1, floor(y)); Y > 0; Y--) { const b = boxesOf(get(w, X, Y, Z)); if (b.length) return Y + b.reduce((n, q) => max(n, q[4]), 0); } return 1; };
  const where = (dir) => (dir ? reach(w, [seat.x, seat.y, seat.z], dir, 70) : null);
  /** The first bare turf at `x`, `z`, where something could come up, or null. */
  const bed = (x, z, from = 32) => { const X = floor(x), Z = floor(z), Y = ground(X, from, Z); return matOf(get(w, X, Y - 1, Z)) === M.turf && bare(X, Y, Z) ? [X, Y, Z] : null; };
  const bare = (X, Y, Z) => [0, M.grass].includes(matOf(get(w, X, Y, Z)));
  const grow = (x, z, what, when) => todo.push({ x, z, what, when });
  const plant = ({ x, z, what }) => { // comes up a stage at a time
    const b = bed(x, z); if (!b) return; if (what === "barley") set(b[0], b[1] - 1, b[2], cell(M.earth), false);
    if (!["barley", "bulbs"].includes(what)) return set(...b, cell(M[what]), false);
    const last = 3; if (calm) return set(...b, cell(M[what], last), false);
    for (let s = 0; s <= last; s++) todo.push({ at: b, c: cell(M[what], s), when: t + s * (0.8 + random() * 0.5) });
  };
  const oak = (x, z) => { const b = bed(x, z); if (!b) return; const all = treeOf(b[0], b[1] - 1, b[2], 3, false, 6); for (const [X, Y, Z, c] of all) if (!get(w, X, Y, Z)) todo.push({ at: [X, Y, Z], c, when: t + 0.5 + (Y - b[1]) * 0.42 + chance(X, Z, Y) * 0.7, lights: true }); };
  const settle = () => { while (todo.length) { const now = todo.splice(0); for (const one of now) if (one.at) set(...one.at, one.c, one.lights); else if (one.tree) oak(one.x, one.z); else plant(one); } relight(); };

  const begin = {
    quiet() {
      for (let d = 0; d < 8; d++) for (let s = 0; s < 6; s++) if (s % 3 !== 2) grow(...spot(5.5 + d * 0.95, -6.6 + s * 0.95), "barley", 0.5 + d * 0.22 + s * 0.05);
      for (let n = 0; n < 300; n++) { const d = 3 + chance(n, 1, 8) * 17, s = (chance(n, 2, 8) - 0.42) * d * 1.5; grow(...spot(d, s), ["daisies", "daisies", "bulbs", "grass", "bulbs"][n % 5], 0.3 + d * 0.34 + chance(n, 3, 8) * 1.4); }
      todo.push({ tree: true, x: spot(13, 8)[0], z: spot(13, 8)[1], when: 2.2 });
      seeds = Array.from({ length: 34 }, (_, n) => { const [x, z] = spot(1.5 + chance(n, 4, 8) * 13, (chance(n, 5, 8) - 0.5) * 14); return { x, z, y: 21 + chance(n, 6, 8) * 3.6, n }; });
    },
    survive() {
      for (const places of [[[5, 4.6], [5.6, 4], [4.4, 5]], [[5.4, -5], [6, -5.6], [4.6, -4.4]], [[11, 1], [11.6, 0], [10.4, 2]]]) for (const [d, s] of places) if (light(...spot(d, s), 1e9)) break;
      for (const one of COMING) come(one);
    },
    create() { todo = showpiece((x, z) => ground(x, 30, z), (x, y, z) => matOf(get(w, x, y, z))); next = 0; ended = 0; },
  };
  function light(x, z, lasts, from = 34) {
    const X = floor(x), Z = floor(z), Y = floor(ground(x, from, z)); if (!bare(X, Y, Z)) return false;
    set(X, Y, Z, cell(M.torch)); relight(); torches.push({ x: X, y: Y, z: Z, until: t + lasts });
    if (torches.length > 9) put(torches.splice(3, 1)[0]);
    return true;
  }
  const put = ({ x, y, z }) => { set(x, y, z, 0); relight(); };
  function come([id, d, s, d1, s1, wait], late = 0) {
    const [x, z] = spot(calm ? d1 : d, calm ? s1 : s), [gx, gz] = spot(d1, s1), y = ground(x, id === "crawler" ? 34 : 24, z);
    newBeast(w, id, x, y, z, { angry: true, yaw: atan2(-(EYE[0] - x), -(EYE[1] - z)), goal: [gx, gz], plan: [id, d, s, d1, s1, wait], from: t + wait * 0.55 + late, lunge: t + 4 + random() * 6, scare: 0, hp: { stoneman: 40, straw: 12, crawler: 8, slinger: 8, puff: 8 }[id], swung: 0, hurt: 0, safe: 0, stride: random() * 4, small: 0 });
  }

  const goOn = {
    quiet(dt, dir) {
      const now = todo.filter((one) => one.when <= t); todo = todo.filter((one) => one.when > t);
      let lights = false; for (const one of now) if (one.at) { set(...one.at, one.c, one.lights); lights ||= one.lights; } else if (one.tree) oak(one.x, one.z); else plant(one);
      if (lights && relightIn <= 0) relightIn = 0.5;
      const on = where(dir); trail -= dt;
      if (on && on.n[1] > 0 && trail <= 0) { trail = 0.13; const x = on.x + floor(random() * 3) - 1, z = on.z + floor(random() * 3) - 1; plant({ x, z, what: random() < 0.55 ? "daisies" : random() < 0.6 ? "bulbs" : "grass" }); }
      for (const q of seeds) { // they go where the air goes, and the pointer's a little wind of its own
        q.x += (0.34 + sin(t * 0.5 + q.n) * 0.16) * dt; q.z += sin(t * 0.37 + q.n * 2) * 0.24 * dt; q.y += sin(t * 0.8 + q.n * 1.7) * 0.18 * dt;
        if (on) { const a = q.x - on.at[0], b = q.z - on.at[2], far = hypot(a, b); if (far < 2.6 && far > 0.01) { q.x += (a / far) * (2.6 - far) * dt * 0.9; q.z += (b / far) * (2.6 - far) * dt * 0.9; q.y += (2.6 - far) * dt * 0.5; } }
        const d = (q.x - EYE[0]) * ACROSS[0] + (q.z - EYE[1]) * ACROSS[1]; if (d > 9) { q.x -= ACROSS[0] * 17; q.z -= ACROSS[1] * 17; q.y = 21 + random() * 3.6; }
      }
      w.air = seeds.map((q) => ({ x: q.x, y: q.y, z: q.z, s: 0.05, v: 1 }));
    },
    survive(dt, dir) {
      const on = where(dir), air = [];
      for (const b of w.beasts) {
        b.hurt = max(0, b.hurt - dt); b.safe = max(0, b.safe - dt); b.swung = max(0, b.swung - dt); b.scare = max(0, b.scare - dt); b.shoved = max(0, (b.shoved ?? 0) - dt);
        if (b.gone) { b.gone -= dt; if (b.gone <= 0) { b.over = true; come(b.plan, 1.2 + random() * 1.5); } continue; }
        const big = b.id === "stoneman"; let [gx, gz] = b.goal;
        if (on && !big) { const a = on.at[0] - gx, c = on.at[2] - gz, far = hypot(a, c) || 1, pull = min(3.4, far * 0.45); gx += (a / far) * pull; gz += (c / far) * pull; }
        if (b.scare > 0) { gx = b.x + (b.x - b.fled[0]) * 3; gz = b.z + (b.z - b.fled[1]) * 3; } else for (const q of torches) if (!big && q.until < 1e8 && hypot(q.x - gx, q.z - gz) < 3.6) { const a = gx - q.x, c = gz - q.z, far = hypot(a, c) || 1; gx = q.x + (a / far) * 3.8; gz = q.z + (c / far) * 3.8; }
        const a = gx - b.x, c = gz - b.z, far = hypot(a, c), pace = t < b.from ? 0 : (big ? 1.6 : b.id === "crawler" ? 2.9 : 1.9) * min(1, far) * (b.scare > 0 ? 1.7 : 1), grip = 1 - exp(-dt * 6);
        if (b.shoved <= 0) { b.vx += ((far > 0.15 ? a / far : 0) * pace - b.vx) * grip; b.vz += ((far > 0.15 ? c / far : 0) * pace - b.vz) * grip; }
        if (!big) for (const o of w.beasts) if (o !== b && !o.gone) { const p = b.x - o.x, q = b.z - o.z, d = hypot(p, q), room = big || o.id === "stoneman" ? 1.7 : 0.95; if (d < room && d > 0.01) { b.vx += (p / d) * (room - d) * 9 * dt; b.vz += (q / d) * (room - d) * 9 * dt; } }
        const climbs = b.id === "crawler" ? 4 : 1.15; for (const [p, q] of [[b.vx * dt, 0], [0, b.vz * dt]]) { const up = ground(b.x + p, b.y + climbs + 0.9, b.z + q); if (up - b.y <= climbs) { b.x += p; b.z += q; } else if (p) b.vx = 0; else b.vz = 0; }
        const low = ground(b.x, b.y + climbs, b.z); b.vy -= 20 * dt; b.y += b.vy * dt; if (b.y <= low) { b.y += (low - b.y) * min(1, dt * 14); b.vy = 0; b.ground = true; } else b.ground = false;
        const going = hypot(b.vx, b.vz), foot = floor(b.stride * (big ? 0.7 : 0)); b.stride += going * dt; if (big && floor(b.stride * 0.7) !== foot) { pound = 1; seen.push({ type: "pound" }); }
        const face = b.scare > 0 ? atan2(-b.vx, -b.vz) : atan2(-(seat.x - b.x), -(seat.z - b.z)); b.yaw += atan2(sin(face - b.yaw), cos(face - b.yaw)) * min(1, dt * 5);
        if (t > b.lunge && b.scare <= 0) { b.lunge = t + 3 + random() * 5; b.swung = 0.35; if (!big) { b.vx += (seat.x - b.x) * 0.3; b.vz += (seat.z - b.z) * 0.3; b.vy = 3.4; b.shoved = 0.24; } }
        if (b.id === "puff") b.lit = max(0, sin(t * 0.9 + b.n) - 0.8) * 1.5;
      }
      w.beasts = w.beasts.filter((b) => !b.over); w.drops.length = 0;
      throwIn -= dt; if (throwIn <= 0) { throwIn = 1.8 + random() * 2.4; const b = w.beasts.find((one) => one.id === "slinger" && !one.gone && t > one.from + 2 && random() < 0.7); if (b) { b.swung = 0.35; const side = random() < 0.5 ? -1.1 : 1.1; thrown.push({ from: [b.x, b.y + 1.5, b.z], to: [seat.x + ACROSS[0] * side, seat.y + 0.2, seat.z + ACROSS[1] * side], t: 0, over: 0.95, high: 1.6, s: 0.1, v: 0.5 }); } }
      for (const q of thrown) {
        q.t += dt / q.over; const k = min(1, q.t), [x, y, z] = mix(q.from, q.to, k); air.push({ x, y: y + sin(k * PI) * q.high, z, s: q.s, v: q.v });
        if (q.t >= 1 && q.lands) { light(q.to[0], q.to[2], 6.5, q.to[1] + 1.2); seen.push({ type: "laid", x: 0, y: 0, z: 0, c: cell(M.torch) }); for (const b of w.beasts) if (b.id !== "stoneman" && hypot(b.x - q.to[0], b.z - q.to[2]) < 4.6) { b.scare = 1.3 + random(); b.fled = [q.to[0] + 0.01, q.to[2]]; } }
      }
      thrown = thrown.filter((q) => q.t < 1);
      for (const q of torches) if (q.until <= t) { put(q); q.out = true; } torches = torches.filter((q) => !q.out);
      for (const q of torches) for (let i = 0; i < 3; i++) { const k = (t * 0.55 + i / 3 + q.x * 0.37) % 1; air.push({ x: q.x + 0.5 + sin(k * 9 + i) * 0.16, y: q.y + 0.75 + k * 1.5, z: q.z + 0.5 + cos(k * 7 + i) * 0.16, s: 0.045 * (1 - k), v: 1.6 }); } // sparks
      w.air = air;
    },
    create(dt) {
      ended = max(0, ended - dt); const pace = ended > 0 ? 5 : 1; turning += dt * (pace - 1); // hurried along
      while (next < todo.length && todo[next].when <= t + turning) { const q = todo[next++]; falling.push({ ...q, left: q.c ? 0.42 : 0 }); }
      batch -= dt; const land = batch <= 0; if (land) batch = 0.11; let last = null;
      for (const q of falling) { q.left -= dt; if (land && q.left <= 0) { set(q.x, q.y, q.z, q.c); q.in = true; last = q; } }
      falling = falling.filter((q) => !q.in);
      if (last && random() < 0.5) seen.push({ type: "chip", at: [last.x + 0.5, last.y + 0.5, last.z + 0.5], n: [0, 0, 1], c: last.c || cell(M.earth), quiet: true });
      if (land && last && relightIn <= 0) relightIn = 0.7;
      w.air = falling.filter((q) => q.c && q.left < 0.42).slice(0, 420).map((q) => { const k = max(0, q.left) / 0.42; return { x: q.x + 0.5, y: q.y + 0.5 + k * k * 9, z: q.z + 0.5, s: 0.94, v: (TONE[MAT(q.c)] ?? 160) / 255 }; });
    },
  };
  /** Where you're looking from, and at what. */
  const views = {
    quiet: () => [[EYE[0] + ACROSS[0] * sin(t * 0.16) * 2.2, 22.5 + sin(t * 0.23) * 0.25, EYE[1] + ACROSS[1] * sin(t * 0.16) * 2.2], [...spot(10, 0.4 + sin(t * 0.16) * 0.8)].toSpliced(1, 0, 21.4)],
    survive: () => [[EYE[0], 21.75 + sin(t * 1.7) * 0.035 - pound * 0.09, EYE[1]], [...spot(10, sin(t * 0.3) * 0.5)].toSpliced(1, 0, 21.7 + pound * 0.15)],
    create: () => { const p = ease((t + turning) / 15), a = sin(max(0, t - 9) * 0.1) * 11 * p; return [mix([72, 25, 84], [68 + a, 34, 105], p), mix([79, 23, 60], [79, 29, 57], p)]; },
  };

  return {
    seat, seen,
    show(to, still) {
      if (way === to && calm === still) return;
      way = to; calm = still; t = 0; back();
      w.air = []; w.beasts = []; w.drops.length = 0; todo = []; seeds = []; torches = []; thrown = []; falling = []; relightIn = 0; batch = 0; turning = 0; pound = 0; throwIn = 3.5;
      begin[to]();
      if (calm) { if (to === "create") { for (const q of todo) set(q.x, q.y, q.z, q.c); next = todo.length; t = 99; relight(); } else settle(); }
      [w.x, w.z] = to === "create" ? [79, 66] : spot(8, 0);
    },
    /** `aim` is where the pointer is on the picture, from -1 to 1 each way, and `dir` the way it points, or null for neither. */
    tick(dt, aim, dir) {
      if (!way) return; t += calm ? 0 : dt; pound *= exp(-dt * 7);
      goOn[way](calm ? 0 : dt, dir);
      if (relightIn > 0 && (relightIn -= dt) <= 0) relight();
      const quick = calm ? 1 : 1 - exp(-dt * 2.6); for (const k of [0, 1]) look[k] += ((aim?.[k] ?? 0) - look[k]) * (calm ? 0 : quick);
      const [from, to] = views[way](), d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], yaw = atan2(-d[0], -d[2]) - look[0] * 0.11, pitch = atan2(d[1], hypot(d[0], d[2])) + look[1] * 0.06;
      const first = !seat.y, q = first ? 1 : quick; seat.x += (from[0] - seat.x) * q; seat.y += (from[1] - seat.y) * q; seat.z += (from[2] - seat.z) * q; seat.yaw += (yaw - seat.yaw) * q; seat.pitch += (pitch - seat.pitch) * q;
      const low = ground(seat.x, H - 1, seat.z) + 0.6; if (way !== "survive" && seat.y < low && low < 34) seat.y = low;
      const hour = HOURS[way] + (way === "quiet" ? sin(t * 0.07) * 1.1 : way === "create" ? ease((t + turning - 19) / 5) * (0.5 + 0.5 * cos(max(0, t + turning - 33) * 0.16)) * 7.9 : 0); w.hour += (hour - w.hour) * q;
      for (const k of ["cloud", "mist"]) w.skies[k] += (SKIES[way][k] + (way === "quiet" && k === "mist" ? 0.6 * exp(-t * 0.25) : 0) - w.skies[k]) * q;
    },
    press(dir) {
      const on = where(dir);
      if (way === "survive") {
        const hit = aimedAt(w, [seat.x, seat.y, seat.z], dir, on ? on.t : 40);
        if (hit) { strike(w, hit.b, 6, [seat.x, seat.y, seat.z]); seen.push(...w.events.splice(0)); }
        if (on) thrown.push({ from: [seat.x + 0.3, seat.y - 0.5, seat.z], to: [on.x + 0.5, on.y + (on.n[1] > 0 ? 1 : 0), on.z + 0.5], t: 0, over: 0.5, high: 1.2, s: 0.13, v: 1.5, lands: true });
      } else if (way === "quiet") {
        if (!on) return;
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const far = hypot(a, b); if (far < 3.4 && random() < 0.75) grow(on.x + a, on.z + b, far < 1.5 ? "bulbs" : random() < 0.6 ? "daisies" : "grass", t + far * 0.16); }
        if (calm) settle(); seen.push({ type: "laid", x: on.x, y: on.y, z: on.z, c: cell(M.daisies) });
      } else {
        ended = 0.9; if (!on || matOf(on.c) === M.water) return;
        const list = tower(on.x, floor(ground(on.x, on.y + 1.5, on.z)), on.z); if (calm) { for (const q of list) set(q.x, q.y, q.z, q.c); relight(); } else falling.push(...list.map((q) => ({ ...q, left: 0.3 + q.when })));
        seen.push({ type: "laid", x: on.x, y: on.y, z: on.z, c: cell(M.walling) });
      }
    },
  };
}
const NAMES = Object.fromEntries(Object.entries(M).map(([id, i]) => [i, id]));
const MAT = (c) => NAMES[matOf(c)];
/** A lookout with a light in it, wherever you press. */
function tower(x, y, z) {
  const out = [], put = (a, b, c, what) => out.push({ x: x + a, y: y + b, z: z + c, c: what, when: b * 0.07 + chance(a + 9, c + 9, b) * 0.06 }), tall = 6 + floor(chance(x, z, 4) * 4);
  for (let b = -1; b < tall; b++) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) put(a, b, c, a || c ? cell(b % 4 === 3 ? M.brick : M.walling) : b === tall - 1 ? cell(M.boards) : 0);
  for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const edge = max(Math.abs(a), Math.abs(c)); put(a, tall, c, cell(M.slate, HALF)); if (edge === 1 && a && c) put(a, tall + 1, c, cell(M.log, POST)); if (edge < 2) put(a, tall + 3, c, a || c ? cell(M.slate, HALF) : cell(M.slate)); if (edge === 1 && a && c) put(a, tall + 2, c, cell(M.log, POST)); }
  put(0, tall + 1, 0, cell(M.lamp)); put(0, tall + 4, 0, cell(M.log, POST));
  return out;
}
