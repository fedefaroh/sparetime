// Everything alive in Plot besides you: the animals you can keep, and what comes out where it's dark. No drawing, no React.
import { at, get as look, litAt } from "./plot-beyond.js";
import { H, HALF, M, MATS, boxesOf, matOf, shapeOf, upOf } from "./plot-land.js";
const { PI, abs, atan2, cos, floor, hypot, max, min, random, sin } = Math;

/** What there is. `wide` and `tall` are how much room it takes; `gives` is [what, least, most]. */
export const BEASTS = {
  sheep: { name: "Sheep", tall: 1.1, wide: 0.42, hp: 8, pace: 1.1, gives: [["meat", 1, 2], ["wool", 1, 1]], eats: ["barley", "grass"] },
  hen: { name: "Hen", tall: 0.6, wide: 0.22, hp: 4, pace: 1, gives: [["bird", 1, 1], ["feather", 1, 3]], eats: ["barley"], light: true },
  pig: { name: "Pig", tall: 0.8, wide: 0.42, hp: 10, pace: 1.1, gives: [["meat", 2, 3]], eats: ["apple", "mushroom", "berries"] },
  cow: { name: "Cow", tall: 1.3, wide: 0.46, hp: 12, pace: 0.9, gives: [["meat", 2, 3], ["hide", 1, 2]], eats: ["barley", "grass"] },
  // And what comes out at night.
  straw: { name: "Strawman", bad: true, tall: 1.85, wide: 0.3, hp: 16, pace: 2.5, hits: 3, every: 1.1, gives: [["thatch", 0, 2], ["barley", 0, 2], ["ore", 0, 1]], day: "falls" },
  crawler: { name: "Crawler", bad: true, tall: 0.7, wide: 0.5, hp: 11, pace: 3.5, hits: 2, every: 0.9, climbs: true, gives: [["thread", 1, 2]], day: "calms" },
  slinger: { name: "Slinger", bad: true, tall: 1.6, wide: 0.28, hp: 12, pace: 2.6, throws: 2, every: 3.2, gives: [["flint", 0, 2], ["arrow", 0, 3], ["stone", 0, 2]], day: "falls" },
  puff: { name: "Puffball", bad: true, tall: 1.2, wide: 0.34, hp: 13, pace: 2.3, bursts: 15, gives: [["powder", 1, 3]], day: "calms" },
  stoneman: { name: "The Stoneman", bad: true, tall: 3.2, wide: 0.85, hp: 150, pace: 2.2, hits: 14, every: 1.8, reach: 2.7, gives: [["heart", 1, 1], ["moon", 5, 7]], stays: true },
};
export const HARD = [{ name: "None", most: 0, hits: 0 }, { name: "Some", most: 8, hits: 0.7 }, { name: "Plenty", most: 14, hits: 1 }];
const NIGHT = ["straw", "straw", "straw", "straw", "crawler", "crawler", "slinger", "puff"];

export const newBeast = (w, id, x, y, z, more) => { const b = { n: (w.nth = (w.nth ?? 0) + 1), id, x, y, z, vx: 0, vy: 0, vz: 0, yaw: random() * 6, hp: BEASTS[id].hp, ground: false, wait: random() * 4, go: null, path: null, think: random(), hurt: 0, rest: 0, stride: 0, lit: 0, fed: 0, small: 0, shorn: 0, asleep: id === "stoneman", ...more }; w.beasts.push(b); return b; };

/** Whether something this size would be inside anything, and if so how high that comes. */
export function bumps(w, x, y, z, wide, tall) {
  let hit = null;
  for (let X = floor(x - wide); X <= floor(x + wide); X++) for (let Z = floor(z - wide); Z <= floor(z + wide); Z++) for (let Y = floor(y); Y <= floor(y + tall); Y++) { const c = look(w, X, Y, Z); if (!c) continue; for (const b of boxesOf(c)) if (x + wide > X + b[0] && x - wide < X + b[3] && z + wide > Z + b[2] && z - wide < Z + b[5] && y + tall > Y + b[1] && y < Y + b[4] - 1e-6) { hit ??= { top: -1, fence: false }; hit.top = max(hit.top, Y + b[4]); hit.fence ||= matOf(c) === M.hurdle; } }
  return hit;
}
/** How light it is somewhere, from 0 to 15, with the sky counting for as much as the hour allows. */
export function lightAt(w, x, y, z) { const p = [floor(x), max(0, min(H - 1, floor(y))), floor(z)], day = dayness(w.hour); return max(litAt(w, "lamp", ...p), litAt(w, "sky", ...p) - (1 - day) * 12); }
export const dayness = (h) => max(0, min(1, (h - 5) / 1.6)) * (1 - max(0, min(1, (h - 18.6) / 1.6)));
const free = (w, x, y, z) => { const c = look(w, x, y, z), m = MATS[matOf(c)]; return !m || (!m.wet && boxesOf(c).every((b) => b[4] <= 0.5 && b[1] === 0)) || (m.id === "door" && upOf(c)); };
/** Somewhere to stand: feet and head clear, and something under them. */
export const stands = (w, x, y, z, tall = 2) => { if (y < 1 || y > H - 3) return false; for (let k = 0; k < tall; k++) if (!free(w, x, y + k, z)) return false; const under = look(w, x, y - 1, z), m = MATS[matOf(under)]; return Boolean(boxesOf(under).length) && !m?.hot && m?.id !== "hurdle"; };
/** A way there on foot, as a list of cells, or as near as it can get. It gives up after a while, as anybody would. */
export function wayTo(w, from, to, tall = 2, most = 260) {
  const key = (x, y, z) => at(x, y, z), S = from.map(floor), G = to.map(floor), far = (x, y, z) => abs(x - G[0]) + abs(z - G[2]) + abs(y - G[1]) * 1.4, open = [{ x: S[0], y: S[1], z: S[2], g: 0, f: far(...S), from: null }], seen = new Set([key(...S)]); let best = open[0], n = 0;
  while (open.length && n++ < most) {
    let k = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[k].f) k = i; const p = open[k]; open[k] = open.at(-1); open.pop();
    if (far(p.x, p.y, p.z) < far(best.x, best.y, best.z)) best = p; if (far(p.x, p.y, p.z) <= 1.5) { best = p; break; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const d of [0, 1, -1, -2, -3]) {
      const [x, y, z] = [p.x + a, p.y + d, p.z + b]; if (!stands(w, x, y, z, tall)) continue; if (d > 0 && !free(w, p.x, p.y + tall, p.z)) continue; if (d < 0) { let clear = true; for (let q = d + tall; q < tall; q++) clear &&= free(w, x, p.y + q, z); if (!clear) continue; }
      const i = key(x, y, z); if (seen.has(i)) break; seen.add(i); const g = p.g + 1 + abs(d) * 0.4; open.push({ x, y, z, g, f: g + far(x, y, z), from: p }); break;
    }
  }
  const out = []; for (let p = best; p?.from; p = p.from) out.unshift([p.x + 0.5, p.y, p.z + 0.5]); return out;
}
/** Whether there's nothing solid between two points. */
export function clearTo(w, a, b) { const long = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(long * 3); for (let i = 1; i < n; i++) { const t = i / n, [x, y, z] = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t), c = look(w, floor(x), floor(y), floor(z)); if (c && MATS[matOf(c)] && boxesOf(c).some((q) => x - floor(x) > q[0] && x - floor(x) < q[3] && y - floor(y) > q[1] && y - floor(y) < q[4] && z - floor(z) > q[2] && z - floor(z) < q[5])) return false; } return true; }

/** Moves something with weight, up steps and over single blocks. Gives back whether it was stopped. */
function move(w, b, dt) {
  const k = BEASTS[b.id], s = b.small > 0 ? 0.55 : 1, wide = k.wide * s, tall = k.tall * s, wet = matOf(look(w, floor(b.x), floor(b.y + 0.4), floor(b.z))) === M.water; let stopped = false;
  for (const a of ["x", "z"]) {
    const by = (a === "x" ? b.vx : b.vz) * dt; if (!by) continue; const [x, z] = a === "x" ? [b.x + by, b.z] : [b.x, b.z + by], hit = bumps(w, x, b.y, z, wide, tall);
    if (!hit) { b[a] += by; continue; }
    if (b.ground && !hit.fence && hit.top - b.y <= 0.56 && !bumps(w, x, hit.top, z, wide, tall)) { b.y = hit.top; b[a] += by; continue; }
    stopped = true; if (k.climbs && b.angry && !hit.fence) b.vy = 2.6; else if (b.ground && !hit.fence && hit.top - b.y <= 1.05) b.vy = 7.2; else if (!b.shoved) b[a === "x" ? "vx" : "vz"] = 0;
  }
  b.vy = wet ? min(b.vy + 14 * dt, 1.6) : max(k.light ? -2.4 : -30, b.vy - 22 * dt); const y = b.y + b.vy * dt, hit = bumps(w, b.x, y, b.z, wide, tall); b.ground = false;
  if (!hit) b.y = y; else if (b.vy <= 0) { if (hit.top < b.y + 0.02) b.y = max(hit.top, y); b.fell = b.vy; b.vy = 0; b.ground = true; } else b.vy = 0;
  return stopped;
}
const heading = (b, x, z, pace) => { const d = hypot(x - b.x, z - b.z) || 1, v = [((x - b.x) / d) * pace, ((z - b.z) / d) * pace]; b.vx += (v[0] - b.vx) * 0.25; b.vz += (v[1] - b.vz) * 0.25; const want = atan2(-(x - b.x), -(z - b.z)); b.yaw += atan2(sin(want - b.yaw), cos(want - b.yaw)) * 0.2; };
const slow = (b) => { b.vx *= 0.8; b.vz *= 0.8; };

/** Something's hurt a creature. `from` is where, to knock it back from. */
export function strike(w, b, much, from, by = "you") {
  if (b.gone || b.safe > 0) return; b.hp -= much; b.hurt = 0.35; b.safe = 0.28; b.asleep = false; b.angry = BEASTS[b.id].bad; b.scared = BEASTS[b.id].bad ? 0 : 5;
  if (from && b.id !== "stoneman") { const d = hypot(b.x - from[0], b.z - from[2]) || 1; b.vx = ((b.x - from[0]) / d) * 6.5; b.vz = ((b.z - from[2]) / d) * 6.5; b.vy = 4.2; b.shoved = 0.28; }
  w.events.push({ type: "struck", id: b.id, x: b.x, y: b.y + 0.6, z: b.z });
  if (b.hp <= 0) { b.gone = 0.7; b.by = by; if (by === "you" && !w.beaten.includes(b.id)) w.beaten.push(b.id); w.events.push({ type: "beaten", id: b.id, x: b.x, y: b.y + 0.5, z: b.z, by }); if (b.small <= 0) for (const [id, least, most] of BEASTS[b.id].gives) if (id !== "wool" || !b.shorn) drop(w, id, least + floor(random() * (most - least + 1)), b.x, b.y + 0.5, b.z); }
}
/** Leaves something lying about, to be walked over and picked up. */
export function drop(w, id, many, x, y, z, more) { if (many > 0) { w.drops.push({ id, many, x, y, z, vx: (random() - 0.5) * 2, vy: 2.5, vz: (random() - 0.5) * 2, age: 0, ...more }); if (w.drops.length > 60) w.drops.splice(w.drops.findIndex((d) => !d.pack), 1); } }
/** Something goes off. What people have built stays up, unless it was a keg that did it. */
export function burst(w, x, y, z, r, much, all, change) {
  const list = []; for (let X = floor(x - r); X <= x + r; X++) for (let Y = max(1, floor(y - r)); Y <= y + r; Y++) for (let Z = floor(z - r); Z <= z + r; Z++) {
    if (Y > H - 2 || hypot(X + 0.5 - x, Y + 0.5 - y, Z + 0.5 - z) > r * (0.8 + random() * 0.25)) continue; const c = look(w, X, Y, Z), m = MATS[matOf(c)]; if (!m || m.wet || ["chest", "find", "furnace", "keeper", "bed"].includes(m.id)) continue;
    if (m.id === "keg" && all) { w.fuses.push({ x: X, y: Y, z: Z, left: 0.2 + random() * 0.4 }); continue; } if (!all && !(["turf", "earth", "sand", "gravel", "clay", "grass", "daisies"].includes(m.id) || (m.id === "stone" && shapeOf(c) === 0) || (m.id === "stone" && shapeOf(c) === HALF && (c >> 12) & 1))) continue; list.push([X, Y, Z, 0]); if (random() < 0.3) drop(w, m.gives ?? m.id, 1, X + 0.5, Y + 0.5, Z + 0.5); }
  if (list.length) change(w, list, { keep: false }); w.events.push({ type: "burst", x, y, z, r });
  for (const b of w.beasts) { const d = hypot(b.x - x, b.y + 0.5 - y, b.z - z); if (d < r * 1.9 && !b.gone) { b.safe = 0; strike(w, b, floor(much * (1 - d / (r * 2))) + 1, [x, y, z], "burst"); } }
  const d = hypot(w.x - x, w.y + 0.9 - y, w.z - z); if (d < r * 1.9) w.hurtYou(much * (1 - d / (r * 2)) * (clearTo(w, [x, y + 0.3, z], [w.x, w.y + 1, w.z]) ? 1 : 0.3), [x, y, z], "burst");
}

/** Everything alive has its turn. `change` alters the ground. */
export function liveOn(w, dt, change) {
  const me = [w.x, w.y, w.z], hard = HARD[w.hard], bright = dayness(w.hour), hunted = w.mode === "survive" && !w.dead && w.hard > 0;
  for (const b of w.beasts) {
    const k = BEASTS[b.id]; b.hurt = max(0, b.hurt - dt); b.safe = max(0, (b.safe ?? 0) - dt); b.shoved = max(0, (b.shoved ?? 0) - dt); b.rest = max(0, b.rest - dt); b.fed = max(0, b.fed - dt); b.small = max(0, b.small - dt);
    if (b.gone) { b.gone -= dt; slow(b); move(w, b, dt); if (b.gone <= 0) b.out = true; continue; }
    const far = hypot(b.x - w.x, b.z - w.z), up = b.y - w.y;
    if (far > 52) { if ((k.bad && !k.stays) || (b.wild && far > 90)) b.out = true; continue; } // too far off to be doing anything
    if (b.shoved > 0) { move(w, b, dt); b.think = 0; continue; }
    b.wait -= dt; b.think -= dt; let pace = 0;
    if (matOf(look(w, floor(b.x), floor(b.y - 0.1), floor(b.z))) === M.ember && b.id !== "stoneman") strike(w, b, 3, null, "heat");
    if (k.bad) {
      const lit = lightAt(w, b.x, b.y + 0.5, b.z), sees = hunted && far < (k.stays ? 9 : 17) && abs(up) < 9 && (b.angry || k.stays || !(k.day === "calms" && bright > 0.6 && lit > 9)) && (b.angry || clearTo(w, [b.x, b.y + k.tall * 0.8, b.z], [w.x, w.y + 1.4, w.z]));
      if (k.day === "falls" && bright > 0.7 && litAt(w, "sky", floor(b.x), floor(b.y + 1), floor(b.z)) > 13) { b.sun = (b.sun ?? 0) + dt; if (b.sun > 2 && b.safe <= 0) strike(w, b, 4, null, "sun"); } // in the daylight they come apart
      if (b.asleep) { if (sees) { b.asleep = false; b.angry = true; w.events.push({ type: "wakes", x: b.x, y: b.y, z: b.z }); } else continue; }
      if (sees) { if (!b.angry) w.events.push({ type: "notices", id: b.id, x: b.x, y: b.y, z: b.z }); b.angry = true; b.lost = 0; } else if (b.angry) { b.lost = (b.lost ?? 0) + dt; if (b.lost > 6 || !hunted || far > 26) b.angry = false; }
      if (b.angry && hunted) {
        const near = k.throws ? far < 10 && far > 3.5 && clearTo(w, [b.x, b.y + 1.3, b.z], [w.x, w.y + 1.2, w.z]) : far < (k.reach ?? 1.35) && up < 1.9 && up > -k.tall;
        if (k.bursts) { const close = far < 2.6 && abs(up) < 2.2; if (close && !b.lit) w.events.push({ type: "fuse", x: b.x, y: b.y, z: b.z }); b.lit = max(0, b.lit + (close || (b.lit > 1.1) ? dt : -dt * 1.4)); if (b.lit > 1.5) { b.out = true; burst(w, b.x, b.y + 0.6, b.z, 2.7, k.bursts, false, change); continue; } }
        if (near) { slow(b); const want = atan2(-(w.x - b.x), -(w.z - b.z)); b.yaw += atan2(sin(want - b.yaw), cos(want - b.yaw)) * 0.25;
          if (b.rest <= 0 && !k.bursts) { b.rest = k.every; b.swung = 0.35; if (k.throws) { const d = hypot(w.x - b.x, w.z - b.z), T = d / 13; w.flying.push({ id: "stone", x: b.x, y: b.y + 1.45, z: b.z, vx: (w.x - b.x) / T + (random() - 0.5) * 3.4, vy: (w.y + 1.1 - b.y - 1.45) / T + 4.9 * T, vz: (w.z - b.z) / T + (random() - 0.5) * 3.4, much: k.throws, from: b.n, age: 0 }); w.events.push({ type: "thrown", x: b.x, y: b.y, z: b.z }); } else { w.hurtYou(k.hits, [b.x, b.y, b.z], b.id); if (b.id === "stoneman") w.events.push({ type: "pound", x: b.x, y: b.y, z: b.z }); } } }
        else { if (b.think <= 0) { b.think = 0.5 + random() * 0.4; b.path = far < 24 ? wayTo(w, [b.x, b.y + 0.05, b.z], me, k.tall > 2 ? 3 : 2) : null; }
          pace = k.pace * (b.lit > 0 ? 0.4 : 1); }
      }
    } else {
      if (b.scared > 0) { b.scared -= dt; if (!b.go || b.wait <= 0) { const a = atan2(b.x - w.x, b.z - w.z) + (random() - 0.5) * 1.6; b.go = [b.x + sin(a) * 6, b.z + cos(a) * 6]; b.wait = 0.9; } heading(b, ...b.go, k.pace * 2.8); if (move(w, b, dt)) b.go = null; walked(b, dt); continue; }
      if (k.eats.includes(w.row[w.slot]) && far < 8 && abs(up) < 2 && (w.mode === "create" || w.have[w.row[w.slot]] > 0)) { if (far > 1.7) heading(b, w.x, w.z, k.pace * 1.5); else slow(b); move(w, b, dt); walked(b, dt); continue; } // it's seen what you've got
      if (b.fed > 0) { const other = w.beasts.find((o) => o !== b && o.id === b.id && o.fed > 0 && !o.gone && hypot(o.x - b.x, o.z - b.z) < 9); if (other) { heading(b, other.x, other.z, k.pace * 1.3); if (hypot(other.x - b.x, other.z - b.z) < 1.2) { b.fed = other.fed = 0; b.had = other.had = 240; newBeast(w, b.id, b.x, b.y, b.z, { small: 300 }); w.events.push({ type: "born", id: b.id, x: b.x, y: b.y, z: b.z }); } move(w, b, dt); walked(b, dt); continue; } }
      b.had = max(0, (b.had ?? 0) - dt); if (b.id === "hen" && b.small <= 0 && random() < dt / 240) drop(w, "egg", 1, b.x, b.y + 0.2, b.z);
      if (b.shorn && random() < dt / 150 && matOf(look(w, floor(b.x), floor(b.y - 0.05), floor(b.z))) === M.turf) b.shorn = 0;
    }
    if (!(k.bad && b.angry)) { // nothing much on its mind
      if (b.wait <= 0) { b.path = null; if (b.go) { b.go = null; b.wait = (2 + random() * 7) * (k.bad ? 0.3 : 1); } else { const drawn = k.bad && hunted && far < 34 && random() < 0.7 ? 5 / far : 0; b.go = [b.x + (random() - 0.5) * 9 + (w.x - b.x) * drawn, b.z + (random() - 0.5) * 9 + (w.z - b.z) * drawn]; b.wait = 2 + random() * 3; if (k.bad) b.wait *= 1.3; } }
      if (b.go) { const [x, z] = [b.x - sin(b.yaw) * 0.8, b.z - cos(b.yaw) * 0.8], drops = !boxesOf(look(w, floor(x), floor(b.y - 0.1), floor(z))).length && !boxesOf(look(w, floor(x), floor(b.y - 1.1), floor(z))).length && !boxesOf(look(w, floor(x), floor(b.y - 2.1), floor(z))).length; if (drops && b.ground) { b.go = null; b.yaw += 2; b.wait = 1; slow(b); } else if (hypot(b.go[0] - b.x, b.go[1] - b.z) < 0.5) b.go = null; else heading(b, ...b.go, k.pace * (k.bad ? 0.45 : 1)); } else slow(b);
      if (move(w, b, dt) && b.go && random() < 0.02) b.go = null;
    } else { if (pace) { while (b.path?.length && hypot(b.path[0][0] - b.x, b.path[0][2] - b.z) < 0.45) b.path.shift(); const next = b.path?.[0] ?? (far < 3 || k.climbs ? [w.x, 0, w.z] : null); if (next) heading(b, next[0], next[2], pace); else slow(b); } move(w, b, dt); }
    walked(b, dt); b.swung = max(0, (b.swung ?? 0) - dt);
  }
  // They don't stand in one another, or in you.
  for (let i = 0; i < w.beasts.length; i++) for (let j = i + 1; j < w.beasts.length; j++) { const [a, b] = [w.beasts[i], w.beasts[j]], d = hypot(a.x - b.x, a.z - b.z), r = (BEASTS[a.id].wide + BEASTS[b.id].wide) * 0.9; if (d < r && d > 0.001 && abs(a.y - b.y) < 1) { const p = ((r - d) / d) * 0.1; for (const [o, s] of [[a, 1], [b, -1]]) { const [x, z] = [o.x + (a.x - b.x) * p * s, o.z + (a.z - b.z) * p * s]; if (!bumps(w, x, o.y, z, BEASTS[o.id].wide, BEASTS[o.id].tall)) { o.x = x; o.z = z; } } } }
  if (w.beasts.some((b) => b.out)) w.beasts = w.beasts.filter((b) => !b.out);
  come(w, dt, hard);
  things(w, dt);
}
const walked = (b, dt) => { b.stride += hypot(b.vx, b.vz) * dt; };

/** New ones: monsters where it's dark and you aren't looking, and an animal now and then, wherever there are hardly any. */
function come(w, dt, hard) {
  if ((w.comes = (w.comes ?? 2) - dt) > 0) return; w.comes = 1.1;
  const tame = w.beasts.filter((b) => !BEASTS[b.id].bad), here = tame.filter((b) => hypot(b.x - w.x, b.z - w.z) < 60).length, away = max(-w.x, w.x - 128, -w.z, w.z - 128) > 0; if (here < 5 && tame.length < 50 && (here === tame.length || away) && dayness(w.hour) > 0.6 && random() < (away ? 0.16 : 0.02)) { const spot = open(w, 18, 42); if (spot) newBeast(w, ["sheep", "sheep", "hen", "pig", "cow"][floor(random() * 5)], ...spot, { wild: away }); }
  if (w.mode !== "survive" || !hard.most || w.dead) return; const bad = w.beasts.filter((b) => BEASTS[b.id].bad && !BEASTS[b.id].stays).length, first = w.day === 0 && w.hour < 19;
  for (let t = 0; t < 14 && bad < hard.most; t++) { if (t === 0 && random() < 0.6) break; // they don't all turn up at once
    const a = random() * PI * 2, r = 13 + random() * 19, x = floor(w.x + sin(a) * r), z = floor(w.z + cos(a) * r), y0 = floor(w.y) - 7 + floor(random() * 15); let y = y0; while (y > y0 - 9 && !stands(w, x, y, z)) y--; if (y <= y0 - 9 || y < 2) continue;
    if (lightAt(w, x, y, z) > 4 || (first && litAt(w, "sky", x, y, z) > 6)) continue; const above = litAt(w, "sky", x, y, z) > 9; if (above && w.kept) continue; if (above && dayness(w.hour) > 0.1) continue;
    if (clearTo(w, [x + 0.5, y + 1.4, z + 0.5], [w.x, w.y + 1.5, w.z]) && r < 20) continue; newBeast(w, NIGHT[floor(random() * NIGHT.length)], x + 0.5, y, z + 0.5); break;
  }
}
/** A patch of open grass so far from you, or nothing. */
export function open(w, least, most) { for (let t = 0; t < 60; t++) { const a = random() * PI * 2, r = least + random() * (most - least), x = floor(w.x + sin(a) * r), z = floor(w.z + cos(a) * r); for (let y = H - 4; y > 8; y--) { const c = look(w, x, y - 1, z); if (!boxesOf(c).length) continue; if (matOf(c) === M.turf && stands(w, x, y, z)) return [x + 0.5, y + (shapeOf(c) === HALF ? -0.5 : 0), z + 0.5]; break; } } return null; }

/** What's in the air and what's lying about. */
function things(w, dt) {
  for (const f of w.flying) {
    f.age += dt; f.vy -= 9.8 * dt; const n = 3; for (let i = 0; i < n && !f.out; i++) {
      f.x += (f.vx * dt) / n; f.y += (f.vy * dt) / n; f.z += (f.vz * dt) / n; const c = look(w, floor(f.x), floor(f.y), floor(f.z)), hit = c && boxesOf(c).some((q) => f.x - floor(f.x) >= q[0] && f.x - floor(f.x) <= q[3] && f.y - floor(f.y) >= q[1] && f.y - floor(f.y) <= q[4] && f.z - floor(f.z) >= q[2] && f.z - floor(f.z) <= q[5]);
      if (hit) { f.out = true; w.events.push({ type: "stuck", x: f.x, y: f.y, z: f.z, c }); if (f.id === "arrow" && f.from === "you" && w.mode === "survive") drop(w, "arrow", 1, f.x - (f.vx * dt) / 2, f.y + 0.1, f.z - (f.vz * dt) / 2, { vx: 0, vz: 0, vy: 0 }); if (f.id === "egg" && random() < 0.2 && !bumps(w, f.x - f.vx * 0.02, f.y + 0.05, f.z - f.vz * 0.02, 0.2, 0.5)) newBeast(w, "hen", f.x - f.vx * 0.02, f.y + 0.05, f.z - f.vz * 0.02, { small: 240 }); }
      else if (f.from !== "you" && !w.dead && hypot(f.x - w.x, f.z - w.z) < 0.42 && f.y > w.y && f.y < w.y + 1.75) { f.out = true; w.hurtYou(f.much, [f.x - f.vx, f.y, f.z - f.vz], "slinger"); }
      else for (const b of w.beasts) { const k = BEASTS[b.id]; if (b.n !== f.from && !b.gone && hypot(f.x - b.x, f.z - b.z) < k.wide + 0.15 && f.y > b.y && f.y < b.y + k.tall + 0.1) { f.out = true; b.safe = 0; strike(w, b, f.much, [f.x - f.vx, f.y, f.z - f.vz], f.from === "you" ? "you" : "other"); break; } }
    } if (f.age > 8 || f.y < 0) f.out = true;
  }
  w.flying = w.flying.filter((f) => !f.out);
  for (const d of w.drops) { if (hypot(d.x - w.x, d.z - w.z) > 90) continue; d.age += dt; const near = hypot(d.x - w.x, d.y - w.y - 0.6, d.z - w.z); if (!w.dead && d.age > 0.5 && near < 1.9) { d.x += (w.x - d.x) * dt * 9; d.y += (w.y + 0.7 - d.y) * dt * 9; d.z += (w.z - d.z) * dt * 9; if (near < 0.8) { d.out = true; if (d.pack) for (const [id, n] of Object.entries(d.pack)) w.give(id, n); else w.give(d.id, d.many); if (d.wear) for (const [id, n] of Object.entries(d.wear)) w.wear[id] ??= n; w.events.push({ type: "picked", id: d.id, many: d.many, pack: Boolean(d.pack) }); } continue; }
    d.vy = max(-20, d.vy - 16 * dt); const wet = matOf(look(w, floor(d.x), floor(d.y), floor(d.z))) === M.water; if (wet) d.vy = 0.5; const y = d.y + d.vy * dt; if (bumps(w, d.x, y, d.z, 0.12, 0.2)) { d.vy = 0; d.vx *= 0.8; d.vz *= 0.8; if (bumps(w, d.x, d.y, d.z, 0.12, 0.2)) d.y += 2 * dt; } else d.y = max(1, y); if (!bumps(w, d.x + d.vx * dt, d.y, d.z, 0.12, 0.2)) d.x += d.vx * dt; else d.vx = 0; if (!bumps(w, d.x, d.y, d.z + d.vz * dt, 0.12, 0.2)) d.z += d.vz * dt; else d.vz = 0; if (d.age > 420 && !d.pack) d.out = true; }
  if (w.drops.some((d) => d.out)) w.drops = w.drops.filter((d) => !d.out);
}
/** The creature along a line, if there's one nearer than `far`. */
export function aimedAt(w, [ox, oy, oz], [dx, dy, dz], far) {
  let best = null; for (const b of w.beasts) { if (b.gone) continue; const k = BEASTS[b.id], s = b.small > 0 ? 0.55 : 1, r = k.wide * s + 0.1, lo = [b.x - r, b.y - 0.05, b.z - r], hi = [b.x + r, b.y + k.tall * s + 0.1, b.z + r], o = [ox, oy, oz], v = [dx, dy, dz]; let a = 0, e = far; for (let i = 0; i < 3; i++) { if (!v[i]) { if (o[i] < lo[i] || o[i] > hi[i]) e = -1; continue; } let p = (lo[i] - o[i]) / v[i], q = (hi[i] - o[i]) / v[i]; if (p > q) [p, q] = [q, p]; a = max(a, p); e = min(e, q); } if (a <= e && (!best || a < best.t)) best = { b, t: a }; } return best;
}
/** The animals and the one in the hall, the day you come. */
export function stock(w, hall) { const was = [w.x, w.z]; [w.x, w.z] = [64, 62]; for (const [id, n] of [["sheep", 5], ["hen", 4], ["pig", 3], ["cow", 3]]) for (let i = 0; i < n; i++) { const s = open(w, 4, 32); if (s) newBeast(w, id, ...s); } [w.x, w.z] = was; if (hall && w.mode === "survive") newBeast(w, "stoneman", hall.x + 3.5, hall.y, hall.z + 0.5); }
export const keptBeasts = (w) => w.beasts.filter((b) => !b.gone && (!BEASTS[b.id].bad || BEASTS[b.id].stays)).slice(0, 60).map((b) => [b.id, +b.x.toFixed(1), +b.y.toFixed(2), +b.z.toFixed(1), Math.ceil(b.hp), Math.ceil(b.small), b.shorn ? 1 : 0]);
