// The trees as they're seen: trunks, and branches one by one, so any of them can lose its snow, or its apples, or come down. Where they are is blackout-trees.js's business.
import * as T from "three";
import { apple, knob } from "./blackout-apples.js";
import { BARK, BIRCH, Batch, DRIFT, NEEDLE, surfaced } from "./blackout-make.js";
import { along, applesOn, boughsOf, forkOf, leanOf, limbsOf, sortOf, tallOf } from "./blackout-trees.js";
const { PI, abs, cos, hypot, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const SNOW = 1.5, LYING = 36, WINDFALLS = 60;

/** Three corners, lit as though they belonged to something rounder. */
function corner(b, p, q, r, tone, pat, out) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const pts = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? [p, r, q] : [p, q, r];
  for (const c of pts) { b.at.push(...c); b.way.push(...out); b.tone.push(tone, tone, tone); b.pat.push(pat); }
}
const unit = (v) => { const l = hypot(...v) || 1; return v.map((k) => k / l); };
/** A branch with needles on it: `teeth` down each side, from `from` to `to` of the way along, `wide` next to its length. */
function frond(b, t, one, { teeth, from, to, wide, up = 0, tone, pat, seed }) {
  const c = cos(one.a), s = sin(one.a), spine = Array.from({ length: teeth + 1 }, (_, i) => { const p = along(t, one, from + ((to - from) * i) / teeth); p[1] += up; return p; });
  for (let i = 0; i < teeth; i++) for (const k of [-1, 1]) {
    const own = speck(seed + i * 3, k), u = from + ((to - from) * min(1, (i + 0.95 + own * 0.3))) / teeth, p = along(t, one, min(1.04, u)), w = wide * one.long * (teeth === 1 ? 0.9 : [0.8, 1, 0.78, 0.46][i]) * (0.8 + own * 0.4);
    corner(b, spine[i], [p[0] - s * k * w, p[1] + up - w * (up ? 0.42 : 0.62), p[2] + c * k * w], spine[i + 1], tone * (0.85 + own * 0.3), pat, unit([c * 0.35 - s * k * 0.4, 0.85, s * 0.35 + c * k * 0.4]));
  }
}
/** Something thin, from one point to another. */
function twig(b, p, q, r, tone, pat) { const d = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), side = unit([-d[2], 0, d[0]]); for (const o of [side, unit([-d[0] * d[1], 1 - d[1] * d[1], -d[2] * d[1]])]) { const k = o.map((v) => v * r); corner(b, p.map((v, i) => v - k[i]), p.map((v, i) => v + k[i]), q, tone, pat, unit([side[0] * 0.3, 1, side[2] * 0.3])); } }
/** One of an apple tree's: a crooked stick with the year's shoots standing up off it, and in `s` the last few leaves. The apples are their own. */
function stick(b, s, t, one, k) {
  const seed = k * 7 + t.x * 3, own = (i) => speck(seed, i), at = (u) => { const p = along(t, one, u), o = sin(u * PI) * (own(1) - 0.5) * 0.16; return [p[0] - sin(one.a) * o, p[1] + sin(u * 5 + seed) * 0.03, p[2] + cos(one.a) * o]; };
  b.rod(at(0), at(0.55), one.r, 0.42, { end: 0.72, seg: 5, pat: BARK }); b.rod(at(0.55), at(1), one.r * 0.72, 0.44, { end: 0.35, seg: 4, pat: BARK });
  for (let i = 0; i < 6; i++) { const u = 0.3 + i * 0.14, p = at(min(1, u)), a = one.a + (i % 2 ? 1 : -1) * (0.3 + own(i + 3) * 1.1), l = 0.3 + own(i + 11) * 0.42, q = [p[0] + cos(a) * l * 0.55, p[1] + l * (0.65 + own(i + 19) * 0.35), p[2] + sin(a) * l * 0.55]; twig(b, p, q, 0.015, 0.5, 0); if (i % 2) twig(b, p.map((v, j) => v + (q[j] - v) * 0.45), [q[0] + cos(a + 1.6) * 0.16, q[1] - 0.02, q[2] + sin(a + 1.6) * 0.16], 0.009, 0.52, 0); }
  for (let i = 0; i < 4; i++) { if (own(i + 27) < 0.35) continue; const p = at(0.35 + own(i + 31) * 0.65), a = own(i + 41) * 6, l = 0.075 + own(i + 45) * 0.04, c = cos(a), d = sin(a); corner(s, [p[0], p[1] - 0.02, p[2]], [p[0] + c * l - d * l * 0.4, p[1] - l * 0.9, p[2] + d * l + c * l * 0.4], [p[0] + c * l * 0.5 + d * l * 0.4, p[1] - l * 1.5, p[2] + d * l * 0.5 - c * l * 0.4], 0.34 + own(i + 49) * 0.3, 0, unit([c, 0.5, d])); }
}
/** And the rest of one: a short trunk that leans, thick where it was grafted, and the limbs that always stand. */
function old(b, t) {
  const { x, z, r, turn } = t, s = (k) => speck(x * 3.1 + k, z * 1.7), up = forkOf(t), on = (y) => { const [lx, lz] = leanOf(t, y); return [x + lx, y, z + lz]; };
  b.rod(on(-0.02), on(0.3), r * 1.32, 0.42, { end: 0.82, seg: 10, pat: BARK }); b.rod(on(0.28), on(up), r * 1.08, 0.44, { end: 0.82, seg: 10, pat: BARK }); knob(b, ...on(up), r * 1.02, r * 0.85, r * 1.02, 0.43, BARK);
  for (let k = 0; k < 5; k++) { const a = turn + k * 1.26 + s(k + 50) * 0.5, l = r * (1.7 + s(k + 53)); b.rod([x + cos(a) * r * 0.6, 0.26, z + sin(a) * r * 0.6], [x + cos(a) * l, -0.04, z + sin(a) * l], r * 0.4, 0.4, { end: 0.4, seg: 5, pat: BARK }); }
  for (let k = 0; k < 2; k++) { const y = 0.7 + s(k + 60) * 0.8, a = s(k + 63) * 6, [lx, , lz] = on(y); knob(b, lx + cos(a) * r * 0.62, y, lz + sin(a) * r * 0.62, r * 0.5, r * 0.75, r * 0.5, 0.4, BARK); } // where a limb came off, years ago
  for (const { a, from, to } of limbsOf(t)) { const p = (u, lift = 0) => [x + from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + lift, z + from[2] + (to[2] - from[2]) * u], m = p(0.55, -0.09); b.rod(p(0), m, r * 0.66, 0.44, { end: 0.82, seg: 7, pat: BARK }); b.rod(m, p(1), r * 0.55, 0.45, { end: 0.84, seg: 6, pat: BARK }); knob(b, ...p(1), r * 0.48, r * 0.46, r * 0.48, 0.45, BARK); if (s(a) > 0.5) knob(b, ...p(0.5, 0.03), r * 0.3, r * 0.5, r * 0.3, 0.42, BARK); }
}
/** One branch, in `b`, and the snow on it, in `s`. */
function bough(b, s, t, one, k, far) {
  if (sortOf(t) === "apple") { stick(b, s, t, one, k); return; }
  const sort = sortOf(t), seed = k * 7 + t.x, tone = 0.15 + speck(seed, 2) * 0.09, big = one.long > 1.05;
  if (sort === "birch") {
    const at = (u) => along(t, one, u), tip = at(1); twig(b, at(0), tip, 0.028, 0.34, 0);
    if (!far) for (let i = 0; i < 4; i++) { const u = 0.3 + i * 0.18, p = at(u), a = one.a + (i % 2 ? 1 : -1) * (0.7 + speck(seed, i) * 0.4), l = one.long * (0.5 - i * 0.07); twig(b, p, [p[0] + cos(a) * l, p[1] + l * (0.5 + speck(seed, i + 9) * 0.5), p[2] + sin(a) * l], 0.012, 0.3, 0); }
    if (!far) twig(s, at(0.04).map((v, i) => v + (i === 1 ? 0.03 : 0)), at(0.7).map((v, i) => v + (i === 1 ? 0.03 : 0)), 0.02, SNOW, DRIFT); return;
  }
  const pine = sort === "pine"; if (pine) { twig(b, along(t, one, 0), along(t, one, 0.9), 0.045, 0.28, BARK); if (!far) for (const o of [-0.5, 0.5]) frond(b, t, { ...one, a: one.a + o, long: one.long * 0.8 }, { teeth: 2, from: 0.5, to: 1, wide: 0.24, tone, pat: NEEDLE, seed: seed + o }); }
  frond(b, t, one, { teeth: far ? 1 : big ? 4 : 2, from: pine ? 0.45 : 0.04, to: 1, wide: pine ? 0.3 : 0.37, tone, pat: NEEDLE, seed });
  frond(s, t, one, { teeth: far ? 1 : big ? 3 : 2, from: pine ? 0.5 : 0.14, to: 0.96, wide: pine ? 0.2 : 0.22, up: 0.045, tone: SNOW * (0.82 + speck(seed, 4) * 0.18), pat: DRIFT, seed: seed + 5 });
}
/** Everything about one that doesn't move. */
function trunk(b, t, far) {
  if (sortOf(t) === "apple") { old(b, t); return; }
  const { x, z, r, turn } = t, s = (k) => speck(x * 3.1 + k, z * 1.7), sort = sortOf(t), high = tallOf(t), birch = sort === "birch", tone = birch ? 1.05 : sort === "pine" ? 0.42 : 0.34;
  b.rod([x, -0.02, z], [x, high, z], r * (birch ? 0.86 : 1), tone, { end: 0.12, seg: far ? 5 : 10, pat: birch ? BIRCH : BARK });
  if (far) return;
  for (let k = 0; k < 5; k++) { const a = turn + k * 1.26 + s(k) * 0.5, l = r * (1.7 + s(k + 3)); b.rod([x + cos(a) * r * 0.5, 0.34, z + sin(a) * r * 0.5], [x + cos(a) * l, -0.04, z + sin(a) * l], r * 0.42, tone * 0.9, { end: 0.4, seg: 5, pat: birch ? BIRCH : BARK }); } // roots
  b.rod([x, 0, z], [x + 0.03, 0.15, z], r * 3.4, SNOW, { end: 0.34, seg: 9, pat: DRIFT }); { const a = 2.2 + s(4) * 0.6, o = r * 0.55; b.rod([x + cos(a) * o, 0.1, z + sin(a) * o], [x + cos(a) * o * 0.9, 1.1 + s(6) * 0.8, z + sin(a) * o * 0.9], r * 0.5, SNOW, { end: 0.25, seg: 6, pat: DRIFT }); } // drifted round the foot, and blown up one side
  if (!birch) for (let k = 0; k < 8; k++) { const a = turn + k * 2.1, y = 1 + s(k + 21) * 1.5, l = 0.3 + s(k + 31) * 0.55; twig(b, [x, y, z], [x + cos(a) * l, y - 0.05 - s(k) * 0.16, z + sin(a) * l], 0.022, 0.3, 0); } // dead twigs
}

export function growTrees(scene, trees, beyond) {
  // In lots, so the ones nobody's looking at needn't be drawn.
  const skin = surfaced(); skin.side = T.DoubleSide; const lots = new Map(), where = trees.map(() => []);
  const put = (t, n) => { const far = n === undefined, wide = sortOf(t) === "apple" ? 9.5 : 16, key = `${Math.floor(t.x / wide)},${Math.floor(t.z / wide)},${far}`; if (!lots.has(key)) lots.set(key, { wood: {}, snow: {}, b: new Batch(), s: new Batch(), far }); const lot = lots.get(key), { b, s } = lot; trunk(b, t, far); boughsOf(t).forEach((one, k) => { if (far && (k * 5) % 7 > 3) return; const from = b.pat.length, from1 = s.pat.length; bough(b, s, t, far ? { ...one, long: one.long * 1.15 } : one, k, far); if (sortOf(t) === "apple") for (const [x, y, z, r] of applesOn(t, one, k)) { b.rod([x, y + r, z], [x, y + r + 0.06, z], 0.006, 0.3, { seg: 3 }); apple(s, x, y, z, r, 0.62 + speck(x, z) * 0.45); } if (!far) where[n].push({ wood: [lot.wood, from, b.pat.length], snow: [lot.snow, from1, s.pat.length] }); }); };
  trees.forEach(put); for (const t of beyond) put(t);
  for (const lot of lots.values()) for (const [part, b] of [[lot.wood, lot.b], [lot.snow, lot.s]]) { if (!b.at.length) continue; part.m = b.mesh(skin, { cast: !lot.far && b === lot.b }); part.m.geometry.computeBoundingSphere(); part.first = lot.far ? null : part.m.geometry.attributes.position.array.slice(); scene.add(part.m); }
  const fell = [], shown = new Map(); let night = null;
  /** Folds some of a lot away to nothing, or puts it back. */
  const fold = ([{ m, first }, from, to], away) => { if (to <= from) return; const p = m.geometry.attributes.position, a = p.array; if (away) for (let i = from + 1; i < to; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = a[from * 3 + k]; else a.set(first.subarray(from * 3, to * 3), from * 3); p.addUpdateRange(from * 3, (to - from) * 3); p.needsUpdate = true; };
  const drop = (n, k, late) => {
    const t = { ...trees[n], sort: sortOf(trees[n]), x: 0, z: 0 }, one = boughsOf(trees[n])[k], b = new Batch(), mid = along(t, one, 0.5); bough(b, b, trees[n], one, k, false);
    for (let i = 0; i < b.at.length; i += 3) { b.at[i] -= trees[n].x + mid[0]; b.at[i + 1] -= mid[1]; b.at[i + 2] -= trees[n].z + mid[2]; }
    const m = b.mesh(skin), g = new T.Group(); g.add(m); g.position.set(trees[n].x + mid[0] * 1.15, mid[1], trees[n].z + mid[2] * 1.15); scene.add(g); m.frustumCulled = true; m.geometry.computeBoundingSphere();
    const pitch = Math.atan2(one.drop, one.long), f = { g, m, v: 0, lies: 0.1 + speck(k, n) * 0.05, a: one.a, flat: pitch, turn: (speck(k, n + 3) - 0.5) * 1.6, t: 0, done: false }; fell.push(f); if (late) rest(f); if (fell.length > LYING) { const old = fell.shift(); scene.remove(old.g); old.m.geometry.dispose(); }
  };
  const axis = new T.Vector3(), turned = new T.Quaternion(), spun = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
  const pose = (f, k) => { axis.set(-sin(f.a), 0, cos(f.a)); turned.setFromAxisAngle(axis, f.flat * k); spun.setFromAxisAngle(UP, f.turn * k); f.g.quaternion.copy(spun).multiply(turned); };
  const rest = (f) => { f.done = true; f.g.position.y = f.lies; pose(f, 1); };
  // Apples on their way down, off a tree or out of a crate. They bounce, and roll a little, and stay.
  const loose = [], round = () => { const b = new Batch(); apple(b, 0, 0, 0, 1, 1); return b.mesh(new T.MeshLambertMaterial({ vertexColors: true })); }, first = round(), tones = [0.55, 0.75, 0.95].map((v) => new T.MeshLambertMaterial({ color: new T.Color(v, v, v) })); first.visible = false;
  const roll = (at, v, r = 0.05, late = false) => { const m = new T.Mesh(first.geometry, tones[loose.length % 3]); m.scale.setScalar(r); m.position.set(...at); m.castShadow = m.receiveShadow = true; scene.add(m); const one = { m, r, v: [...v], done: late }; if (late) m.position.y = r; loose.push(one); if (loose.length > WINDFALLS) scene.remove(loose.shift().m); };
  return {
    roll,
    /** Makes what's drawn the same as what's been done to them. */
    sync(w) {
      if (night !== w) { night = w; for (const key of shown.keys()) { const [n, k] = key.split(",").map(Number), { wood, snow } = where[n][k]; fold(wood, false); fold(snow, false); } shown.clear(); for (const f of fell.splice(0)) { scene.remove(f.g); f.m.geometry.dispose(); } for (const { m } of loose.splice(0)) scene.remove(m); }
      for (const [n, all] of Object.entries(w.trees ?? {})) for (const [k, [now, at]] of Object.entries(all)) { const key = `${n},${k}`; if (shown.get(key) === now) continue; if (!shown.has(key) && sortOf(trees[n]) === "apple") applesOn(trees[n], boughsOf(trees[n])[k], +k).forEach(([x, y, z, r], i) => roll([x, y, z], [(speck(x, i) - 0.5) * 0.9, -0.2, (speck(z, i) - 0.5) * 0.9], r, w.time - at > 2)); shown.set(key, now); fold(where[n][k].snow, true); if (now !== 2) continue; fold(where[n][k].wood, true); drop(+n, +k, w.time - at > 0.5); }
    },
    /** The ones on their way down. */
    move(dt, calm) {
      for (const one of loose) {
        if (one.done) continue; const { m, r, v } = one, p = m.position; v[1] -= 9.8 * dt; p.x += v[0] * dt; p.y += v[1] * dt; p.z += v[2] * dt; m.rotation.x += v[2] * dt / r; m.rotation.z -= v[0] * dt / r;
        if (p.y <= r) { p.y = r; v[1] = abs(v[1]) > 0.7 ? abs(v[1]) * 0.34 : 0; const slow = v[1] ? 0.7 : Math.exp(-dt * 2.2); v[0] *= slow; v[2] *= slow; if (calm || (!v[1] && hypot(v[0], v[2]) < 0.06)) one.done = true; }
      }
      for (const f of fell) { if (f.done) continue; f.t += dt; f.v = min(5.5, f.v + dt * 8.5); f.g.position.y -= f.v * dt; if (calm || f.g.position.y <= f.lies) { rest(f); continue; } pose(f, min(1, f.t * 1.3)); f.g.rotateOnAxis(axis.set(1, 0, 0), sin(f.t * 9) * 0.16); }
    },
    /** What comes off one when it's hit. */
    dust(bits, { n, k, down, at, way }, lit) {
      if (sortOf(trees[n]) === "apple") { const one = boughsOf(trees[n])[k]; for (let i = 0; i < 5; i++) { const p = along(trees[n], one, 0.2 + i * 0.2); bits.puff(p, [0, -0.2, 0], 2, 0.45 * lit, 1.1); } bits.splinter(at, way.map((v) => v * 0.5), down ? 14 : 5, 0.9 * lit, 2.4); if (down) bits.puff(at, way, 7, 0.3 * lit, 1.6); return; }
      const t = trees[n], one = boughsOf(t)[k], birch = sortOf(t) === "birch", many = birch ? 3 : 7;
      for (let i = 0; i < many; i++) { const p = along(t, one, 0.2 + (i / many) * 0.8); bits.smoke([p[0], p[1] - 0.05, p[2]], [(Math.random() - 0.5) * 0.25, -0.9 - Math.random() * 1.5, (Math.random() - 0.5) * 0.25], { size: 0.06 + one.long * 0.03, grow: 0.42, tone: 0.9 * lit, much: 0.4, life: 1.5 }); bits.puff(p, [0, -0.5, 0], 3, 1.4 * lit, 1); }
      if (down) { bits.splinter(at, way.map((v) => v * 0.6), 12, 0.9 * lit, 2.6); bits.puff(at, way, 8, 0.25 * lit, 1.6); }
    },
  };
}
