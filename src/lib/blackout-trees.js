// What grows in the forest and the orchard: what sort each tree is, where its branches are, and what becomes of them when they're shot at. No drawing in here.
const { PI, abs, cos, hypot, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Mostly spruces, with a birch or two together and a tall pine here and there. */
export const sortOf = ({ x, z, r, sort }) => sort ?? (sin(x * 0.19 + 1.3) + sin(z * 0.17 + x * 0.07) > 1.02 ? "birch" : speck(r * 91, x) > 0.87 ? "pine" : "spruce");
/** How thick its trunk is at a height: it narrows all the way up. */
export const thick = (t, y) => sortOf(t) === "apple" ? t.r * (y < 0.3 ? 1.32 - y * 0.8 : 1.08 - 0.2 * min(1, (y - 0.3) / (forkOf(t) - 0.3))) : t.r * (sortOf(t) === "birch" ? 0.86 : 1) * (1 - (0.88 * max(0, y)) / tallOf(t));
/** How tall it stands. */
export const tallOf = (t) => (sortOf(t) === "apple" ? 4.2 : t.high * { spruce: 1, birch: 0.92, pine: 1.22 }[sortOf(t)]);
// An old apple tree is cut every winter to an open cup, so it's a short trunk that leans a little, and then four or five limbs that go out before they go up.
const own = (t) => (k) => speck(t.x * 3.1 + k, t.z * 1.7);
/** How high the limbs start. Anything lower than that stops a shot. */
export const forkOf = (t) => 1.9 + own(t)(1) * 0.3;
/** How far over its trunk has gone, at a height. */
export const leanOf = (t, y) => { if (sortOf(t) !== "apple") return [0, 0]; const s = own(t), k = min(1, max(0, y) / forkOf(t)); return [(s(2) - 0.5) * 0.26 * k, (s(3) - 0.5) * 0.26 * k]; };
/** Its limbs, which always stand: each { a, from, to }, measured from where the trunk comes up. */
export function limbsOf(t) {
  const s = own(t), up = forkOf(t), [lx, lz] = leanOf(t, up), many = 4 + (s(4) > 0.5 ? 1 : 0);
  return Array.from({ length: many }, (_, i) => { const a = t.turn + ((i + (s(i + 5) - 0.5) * 0.5) / many) * PI * 2, out = 0.7 + s(i + 11) * 0.35; return { a, from: [lx, up - 0.12, lz], to: [lx + cos(a) * out, up + 0.34 + s(i + 17) * 0.3, lz + sin(a) * out] }; });
}
const grown = new WeakMap();
/** Its branches, lowest first, each { y, a, long, drop }: how high it starts, which way it goes, how far, and how much lower the end of it is (or higher, if that's less than nothing). An apple tree's start from its limbs, so they've an `x` and a `z` of their own too. */
export function boughsOf(t) {
  if (grown.has(t)) return grown.get(t);
  if (sortOf(t) === "apple") {
    const s = own(t), all = limbsOf(t).flatMap(({ a, from, to }, i) => [[1, 0, 0.72, 0.95], [0.97, -0.95, 0.72, 0.5], [0.66, 0.9, 0.62, 0.52], [0.42, -0.5, 0.3, 0.85]].map(([at, off, long, rise], k) => {
      const n = i * 11 + k, o = from.map((v, j) => v + (to[j] - v) * at); return { y: o[1], x: o[0], z: o[2], a: a + off + (s(n + 23) - 0.5) * 0.7, long: long * (0.8 + s(n + 29) * 0.45), drop: -rise * (0.75 + s(n + 37) * 0.5), r: (k ? 0.34 : 0.46) * t.r };
    })); grown.set(t, all); return all;
  }
  const s = (k) => speck(t.x * 3.1 + k, t.z * 1.7), sort = sortOf(t), high = tallOf(t), out = [], from = { spruce: 2.85, birch: 3.1, pine: high * 0.56 }[sort] + s(2) * 0.4, to = high - { spruce: 0.45, birch: 0.5, pine: 0.3 }[sort];
  for (let y = from, n = 0; y < to; n++) {
    const u = (y - from) / (to - from), many = sort === "spruce" ? (u < 0.45 ? 7 : u < 0.8 ? 6 : 5) : sort === "pine" ? 5 : 2;
    for (let i = 0; i < many; i++) {
      const k = n * 9 + i, own = s(k + 40), a = t.turn + n * 0.47 + ((i + (s(k + 60) - 0.5) * 0.5) / many) * PI * 2;
      if (sort === "spruce") { const long = (0.24 + 1.72 * (1 - u) ** 0.85) * (0.8 + own * 0.34); out.push({ y: y + (s(k + 80) - 0.5) * 0.16, a, long, drop: long * (0.46 - u * 0.34) }); }
      else if (sort === "pine") out.push({ y: y + (s(k + 80) - 0.5) * 0.4, a, long: (1.1 + sin(min(1, u * 1.25 + 0.15) * PI) * 0.95) * (0.75 + own * 0.45), drop: -0.25 - own * 0.35 });
      else { const long = (0.5 + 1.25 * (1 - u)) * (0.7 + own * 0.5); out.push({ y: y + s(k + 80) * 0.3, a, long, drop: -long * (0.75 + own * 0.5) }); }
    }
    y += sort === "spruce" ? 0.66 - u * 0.22 : sort === "pine" ? 0.62 : 0.52;
  }
  grown.set(t, out); return out;
}
/** Where a branch has got to, `u` of the way along it. */
export const along = (t, { y, a, long, drop, x = 0, z = 0 }, u) => [t.x + x + cos(a) * long * u, y - drop * (u * 0.45 + u * u * 0.55), t.z + z + sin(a) * long * u];
/** The apples nobody picked, hanging under one branch of an apple tree: each [x, y, z, how big]. */
export function applesOn(t, one, k) {
  const s = (j) => speck(t.x * 5.3 + k * 3 + j, t.z), many = s(1) < 0.42 ? 0 : s(1) < 0.8 ? 1 : 2;
  return Array.from({ length: many }, (_, i) => { const [x, y, z] = along(t, one, 0.35 + s(i + 2) * 0.6), r = 0.042 + s(i + 5) * 0.012; return [x, y - 0.06 - r, z, r]; });
}
/** A shot into something round whose box is square: where the outside of it really is, and which way it faces there. `slip` brings one that caught the corner in to it. */
export function roundly(at, normal, [x, z], wood) {
  const across = normal[0] ? 2 : 0, mid = across ? z : x, side = 2 - across, o = max(-0.9, min(0.9, (at[across] - mid) / wood)), deep = Math.sqrt(1 - o * o), face = [0, 0, 0], slip = [0, 0, 0];
  face[across] = o; face[side] = normal[side] * deep; slip[across] = mid + o * wood - at[across]; return { out: ((side ? z : x) - at[side]) * normal[side] + deep * wood, face, slip };
}
/** The same for something round lying on its side, `along` x or z, with its middle `y` up. Shot in the end it's flat, and past the edge of it there's nothing there. */
export function rolled(at, normal, [x, y, z], wood, along) {
  const long = along === "x" ? 0 : 2, side = 2 - long, mid = side ? z : x, out = at[1] - y;
  if (normal[long]) return { out: 0.008, bare: hypot(at[side] - mid, out) > wood };
  const face = [0, 0, 0], slip = [0, 0, 0];
  if (normal[1]) { const o = (at[side] - mid) / wood; if (abs(o) > 0.9) return { out: 0, bare: true }; const deep = Math.sqrt(1 - o * o); face[side] = o; face[1] = normal[1] * deep; return { out: (y - at[1]) * normal[1] + deep * wood, face, slip }; }
  const o = out / wood; if (abs(o) > 0.93) return { out: 0, bare: true }; const deep = Math.sqrt(1 - o * o); face[1] = o; face[side] = normal[side] * deep; return { out: (mid - at[side]) * normal[side] + deep * wood, face, slip };
}
/** How near two straight lines come to each other, between their ends, how far along the second that is, and how far along the first. */
function apart(p, d, L, q, e) {
  const r = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], b = dot(d, e), c = dot(d, r), ee = dot(e, e), f = dot(e, r), den = ee - b * b;
  const s = den > 1e-6 ? max(0, min(L, (b * f - c * ee) / den)) : 0, t = max(0, min(1, (b * s + f) / ee)), s1 = max(0, min(L, b * t - c));
  return [hypot(p[0] + d[0] * s1 - q[0] - e[0] * t, p[1] + d[1] * s1 - q[1] - e[1] * t, p[2] + d[2] * s1 - q[2] - e[2] * t), t, s1];
}
/**
 * Follows a shot through whatever it goes past. One through the leaves knocks the snow off a branch; one into the wood of it, or a second one, and it
 * comes down. One in the trunk shakes the snow off two or three above it. It's kept on the night, in `w.trees`, by tree and then by branch: [1 for
 * bare and 2 for gone, and when]. The trees themselves always stand, and a branch never stops a shot.
 */
export function shaken(w, from, at, box) {
  const { trees } = w.place; if (!trees) return;
  const d = at.map((v, k) => v - from[k]), L = hypot(...d) || 1e-6, way = d.map((v) => v / L), flat = way[0] ** 2 + way[2] ** 2;
  const mark = (n, k, down, on) => { const one = ((w.trees ??= {})[n] ??= {}), was = one[k]?.[0] ?? 0, now = down ? 2 : 1; if (was >= now) return false; one[k] = [now, w.time]; w.events.push({ type: "branch", n, k, down, at: on, way }); return true; };
  if (box?.tree !== undefined) { // and the whole of it shivers
    const n = box.tree, all = boughsOf(trees[n]); let left = 3;
    for (let k = 0; k < all.length && left; k++) if (all[k].y > at[1] + 0.3 && !w.trees?.[n]?.[k] && speck(k, n + at[1]) > 0.5) { mark(n, k, false, along(trees[n], all[k], 0.6)); left--; }
  }
  if (max(from[1], at[1]) < 1.9) return; // under all of them
  const past = []; // every branch it goes through, and then the first few of them
  for (let n = 0; n < trees.length; n++) {
    const t = trees[n], s = flat > 1e-9 ? max(0, min(L, ((t.x - from[0]) * way[0] + (t.z - from[2]) * way[2]) / flat)) : 0; if (hypot(from[0] + way[0] * s - t.x, from[2] + way[2] * s - t.z) > 2.3) continue;
    const all = boughsOf(t);
    for (let k = 0; k < all.length; k++) {
      if (w.trees?.[n]?.[k]?.[0] === 2) continue;
      const [a, m, b] = [0, 0.5, 1].map((u) => along(t, all[k], u)), in0 = apart(from, way, L, a, m.map((v, i) => v - a[i])), out0 = apart(from, way, L, m, b.map((v, i) => v - m[i])), [near, half, far] = in0[0] < out0[0] ? in0 : out0, u = half / 2 + (in0[0] < out0[0] ? 0 : 0.5); if (near > 0.06 + all[k].long * 0.11 * (1 - u * 0.5)) continue;
      past.push({ n, k, near, far, on: along(t, all[k], u) });
    }
  }
  past.sort((a, b) => a.far - b.far).slice(0, 3).forEach(({ n, k, near, on }) => mark(n, k, near < 0.07 || Boolean(w.trees?.[n]?.[k]), on));
}
