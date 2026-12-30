// The forest as it's seen. Everything solid is exactly where blackout-forest.js has it; the rest is only for looking at.
import * as T from "three";
import { BENCH, CABIN, EDGE, FELL, HUT, JOB, NORTH, POLES, ROCKS, SLEDGE, SWITCH, beyond, boxes, rideAt, trees } from "./blackout-forest.js";
import { BARK, Batch, CLOTH, DRIFT, PLANK, SHOPS, SLAB, STONE, TIN, grey, picture, surfaced } from "./blackout-make.js";
import { sky } from "./blackout-town.js";
const { PI, abs, cos, hypot, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const SNOW = 1.55; // brighter than anything else out here

export function buildForest(scene) {
  SHOPS.value = 0;
  const b = new Batch();
  for (const q of boxes) if (q.kind === "stone") b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.5, STONE); else LEFT[q.kind]?.(b, q);
  fence(b); line(b); cabin(b); hut(b); rocks(b); for (const f of FELL) fell(b, f);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  // The trees go in lots, so the ones nobody's looking at needn't be drawn.
  const lots = new Map(), put = (t, far) => { const k = `${Math.floor(t.x / 16)},${Math.floor(t.z / 16)},${far}`; if (!lots.has(k)) lots.set(k, { lot: new Batch(), far }); spruce(lots.get(k).lot, t, far); };
  for (const t of trees) put(t, false); for (const t of beyond) put(t, true);
  for (const { lot, far } of lots.values()) { const m = lot.mesh(surfaced(), { cast: !far }); m.geometry.computeBoundingSphere(); scene.add(m); }
  const g = new Batch(); floor(g); const ground = g.mesh(surfaced(), { cast: false }); ground.frustumCulled = false; scene.add(ground);
  const strung = lamps(scene), panes = windows(scene), herd = deer(scene), flakes = falling(scene);
  const breaks = cuts(scene);
  const lever = new T.Group(); lever.position.set(SWITCH.x + 0.22, 1.28, SWITCH.z + 0.03); lever.add(new Batch().rod([0, 0, 0], [0, 0.34, 0.06], 0.022, 0.4).rod([0, 0.3, 0.05], [0, 0.44, 0.075], 0.04, 1.3).mesh(surfaced())); scene.add(lever);
  return {
    ...sky(scene), lever,
    moon: { from: [30, 52, -22], at: [0, 0, -64], reach: 70, far: 170 }, fog: [0.02, 18, 80], dim: 0.3, home: 0, // the snow gives back what light there is
    tick(w, dt, calm) { flakes(w, calm); breaks(w, calm); },
    /** The power coming back: a lamp on each pole, from the hut back down the line, and who was standing there all along. */
    wake({ back, calm }) {
      const on = (i) => { const t = back - 1.2 - (POLES.length - 1 - i) * 0.34; return t <= 0 ? 0 : t < 0.07 || (t > 0.14 && t < 0.19 && !calm) ? 0.5 : 1; };
      strung.bulbs.forEach((m, i) => m.material.color.setScalar(max(0.14, on(i))));
      strung.pools.forEach((m, i) => { m.material.opacity = on(i) * 0.62; m.visible = back > 0; }); strung.glows.forEach((m, i) => { m.material.opacity = on(i) * 0.8; m.visible = back > 0; });
      panes.forEach((m) => m.material.color.setScalar(max(0.04, back > 3.4 ? 0.95 : 0)));
      herd(back, calm);
    },
  };
}

/** A spruce: bare underneath, then its branches in tiers, with the snow lying on them. */
function spruce(b, { x, z, r, high, turn }, far) {
  const s = (k) => speck(x * 3.1 + k, z * 1.7), lean = (s(1) - 0.5) * 0.3, tiers = far ? 4 : 7, from = 2.1 + s(2) * 0.5;
  b.rod([x, -0.02, z], [x + lean, high * 0.8, z], r, 0.34, { end: 0.35, seg: far ? 5 : 8, pat: BARK });
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers, y = from + (high - from) * t, tall = ((high - from) / tiers) * 1.5, wide = (1.95 - t * 1.6) * (0.85 + s(k + 5) * 0.3), X = x + (lean * y) / high, seg = far ? 5 : 7, o = (s(k + 9) - 0.5) * 0.2;
    b.rod([X + o, y - 0.25, z], [X, y + tall, z], wide, 0.1 + s(k + 13) * 0.05, { end: 0.06, seg, pat: BARK }); b.rod([X + o + 0.1, y + 0.02, z + 0.06], [X, y + tall + 0.05, z], wide * 0.78, 1.3 + s(k + 17) * 0.3, { end: 0.05, seg, pat: DRIFT });
  }
  if (far) return;
  b.rod([x, 0, z], [x + 0.03, 0.16, z], r * 3.6, SNOW * 0.92, { end: 0.35, seg: 8, pat: DRIFT }); // where it's drifted round the foot
  for (let k = 0; k < 6; k++) { const a = turn + k * 2.1, y = 0.9 + s(k + 21) * 1.5, l = 0.35 + s(k + 31) * 0.6; b.rod([x, y, z], [x + cos(a) * l, y + 0.05 - s(k) * 0.2, z + sin(a) * l], 0.022, 0.3, { end: 0.3, seg: 3 }); } // dead twigs
}
function floor(b) {
  const flat = (x0, x1, z0, z1, y, tone, pat = DRIFT) => b.box(x0, x1, y - 0.1, y, z0, z1, tone, pat);
  flat(-90, 90, NORTH - 60, 50, 0, SNOW);
  for (let i = 0; i < 400; i++) { const z = -i * 0.3, x = rideAt(z); for (const s of [-1, 1]) { const o = x + s * 0.5 - 0.35 + (speck(i, s) - 0.5) * 0.04; flat(o - 0.09, o + 0.09, z - 0.31, z, 0.006, 0.55, 0); } } // a sledge has been up here
  for (let i = 0; i < 170; i++) { const z = -1 - i * 0.7, x = rideAt(z) + 0.5 + (i % 2 ? 0.13 : -0.13) + (speck(i) - 0.5) * 0.06; flat(x - 0.06, x + 0.06, z - 0.15, z + 0.15, 0.007, 0.42, 0); } // and somebody after it
  for (let i = 0; i < 240; i++) { const x = (speck(i, 1) - 0.5) * 58, z = -2 - speck(i, 2) * 124, r = 0.5 + speck(i, 3) * 1.2; if (z < -116 && abs(x) < 5) continue; b.rod([x, -0.02, z], [x, 0.05 + speck(i, 4) * 0.07, z], r, SNOW * (0.86 + speck(i, 5) * 0.14), { end: 0.45, seg: 8, pat: DRIFT }); }
  for (let i = 0; i < 130; i++) { const x = (speck(i, 11) - 0.5) * 58, z = -3 - speck(i, 12) * 114; if (abs(x - rideAt(z)) < 2) continue; for (let k = 0; k < 4; k++) { const a = k * 1.7 + i, l = 0.25 + speck(i, k) * 0.35; b.rod([x, 0, z], [x + cos(a) * l * 0.5, l, z + sin(a) * l * 0.5], 0.014, 0.28, { end: 0.4, seg: 3 }); } } // brambles, coming up through it
  flat(-HUT.x, HUT.x, HUT.back, HUT.front, 0.012, 0.5, SLAB); flat(CABIN.x0, CABIN.x1, CABIN.z0, CABIN.z1, 0.012, 0.42, PLANK); for (let i = 0; i < 90; i++) b.mid(BENCH.x + (speck(i, 21) - 0.5) * 4.4, 0.012, BENCH.z + (speck(i, 22) - 0.5) * 3.4, 0.05 + speck(i) * 0.12, 0.012, 0.05, 0.62, 0, 0, i); // chips
}
const rounds = (b, x0, x1, y, z, r, k) => { b.rod([x0, y, z], [x1, y, z], r, 0.34 + speck(k, 2) * 0.1, { seg: 8, pat: BARK }); for (const x of [x0, x1]) b.rod([x - 0.012, y, z], [x + 0.012, y, z], r * 0.86, 0.78 + speck(k, x) * 0.2, { seg: 8 }); };
const roundsZ = (b, z0, z1, y, x, r, k) => { b.rod([x, y, z0], [x, y, z1], r, 0.34 + speck(k, 2) * 0.1, { seg: 8, pat: BARK }); for (const z of [z0, z1]) b.rod([x, y, z - 0.012], [x, y, z + 0.012], r * 0.86, 0.78 + speck(k, z) * 0.2, { seg: 8 }); };
/** What's lying about, by kind. */
const LEFT = {
  logs(b, q) {
    const across = q.x1 - q.x0 > q.z1 - q.z0, r = 0.19, rows = Math.round((q.y1 - 0.08) / 0.33), wide = 1.2;
    for (let k = 0; k < rows; k++) { const n = 3; for (let i = 0; i < n; i++) { const c = 0.2 + i * 0.39 + (k % 2) * 0.03, y = r + k * 0.33, e = speck(i, k + q.x0) * 0.16; if (across) rounds(b, q.x0 + e, q.x1 - 0.16 + e, y, q.z0 + c, r, i + k * 5); else roundsZ(b, q.z0 + e, q.z1 - 0.16 + e, y, q.x0 + c, r, i + k * 5); } }
    const y = r * 2 + (rows - 1) * 0.33; if (across) b.box(q.x0 + 0.15, q.x1 - 0.15, y - 0.03, y + 0.07, q.z0 + 0.08, q.z0 + wide - 0.1, SNOW, DRIFT); else b.box(q.x0 + 0.08, q.x0 + wide - 0.1, y - 0.03, y + 0.07, q.z0 + 0.15, q.z1 - 0.15, SNOW, DRIFT);
  },
  cabin(b, q) { const long = q.x1 - q.x0 > q.z1 - q.z0, r = 0.14, x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; b.box(q.x0 + 0.03, q.x1 - 0.03, q.y0, q.y1, q.z0 + 0.03, q.z1 - 0.03, 0.3, PLANK); for (let y = q.y0 + r; y < q.y1; y += r * 2) { const t = 0.42 + speck(y, x) * 0.12; if (long) b.rod([q.x0 - (q.x0 === CABIN.x0 ? 0.2 : 0), y, z], [q.x1 + (q.x1 === CABIN.x1 ? 0.2 : 0), y, z], r, t, { seg: 7, pat: BARK }); else b.rod([x, y, q.z0], [x, y, q.z1], r, t, { seg: 7, pat: BARK }); } },
  table(b, q) { b.box(q.x0, q.x1, 0.82, 0.9, q.z0, q.z1, 0.6, PLANK); for (const x of [q.x0 + 0.08, q.x1 - 0.08]) for (const z of [q.z0 + 0.08, q.z1 - 0.08]) b.box(x - 0.045, x + 0.045, 0, 0.82, z - 0.045, z + 0.045, 0.4); b.rod([q.x0 + 0.25, 0.9, q.z1 - 0.25], [q.x0 + 0.25, 1, q.z1 - 0.25], 0.05, 1, { seg: 7 }); b.rod([q.x1 - 0.3, 0.9, q.z1 - 0.3], [q.x1 - 0.3, 1.12, q.z1 - 0.3], 0.09, 0.4, { seg: 8, end: 0.6 }); },
  bunk(b, q) { b.box(q.x0, q.x1, 0.1, 0.36, q.z0, q.z1, 0.4, PLANK); b.box(q.x0 + 0.04, q.x1 - 0.04, 0.36, 0.52, q.z0 + 0.04, q.z1 - 0.04, 0.5, CLOTH); b.box(q.x0 + 0.1, q.x1 - 0.1, 0.52, 0.62, q.z1 - 0.45, q.z1 - 0.1, 0.95, CLOTH); },
  stove(b, q) { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; b.rod([x, 0.15, z], [x, 1.05, z], 0.32, 0.16, { seg: 10 }); b.rod([x, 1.05, z], [x, 1.1, z], 0.37, 0.25, { seg: 10 }); b.rod([x, 1.1, z], [x, 4.5, z], 0.09, 0.2, { seg: 7 }); b.rod([x, 4.5, z], [x, 4.6, z], 0.17, 0.25, { seg: 8, end: 0.3 }); b.box(x - 0.16, x + 0.16, 0.4, 0.68, z + 0.3, z + 0.34, 0.35); },
  bench(b, q) { for (const x of [q.x0 + 0.25, q.x1 - 0.25]) for (const s of [-1, 1]) b.rod([x, 0, (q.z0 + q.z1) / 2 + s * 0.36], [x, 1, (q.z0 + q.z1) / 2 - s * 0.24], 0.055, 0.5, { seg: 5 }); rounds(b, q.x0 - 0.2, q.x1 + 0.2, 0.8, (q.z0 + q.z1) / 2, 0.17, 3); b.mid((q.x0 + q.x1) / 2 + 0.3, 1.04, (q.z0 + q.z1) / 2, 0.02, 0.16, 1.1, 0.9, 0, 0.18); },
  chopped(b, q) { for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) roundsZ(b, q.z0 + speck(i, r) * 0.1, q.z1 - speck(r, i) * 0.1, 0.11 + r * 0.19, q.x0 + 0.1 + i * 0.2, 0.1, i + r * 7); b.box(q.x0, q.x1, 0.96, 1.04, q.z0, q.z1, SNOW, DRIFT); },
  works(b, q) { b.box(q.x0, q.x1, 0.1, 1.5, q.z0, q.z1, 0.42); for (let i = 0; i < 9; i++) b.box(q.x0 + 0.08 + i * 0.19, q.x0 + 0.16 + i * 0.19, 0.2, 1.35, q.z1, q.z1 + 0.12, 0.55); b.box(q.x0 - 0.04, q.x1 + 0.04, 1.5, 1.6, q.z0 - 0.04, q.z1 + 0.04, 0.6); for (const f of [0.25, 0.5, 0.75]) { const x = q.x0 + (q.x1 - q.x0) * f, z = (q.z0 + q.z1) / 2; for (let k = 0; k < 4; k++) b.rod([x, 1.6 + k * 0.12, z], [x, 1.68 + k * 0.12, z], 0.12 - k * 0.012, 0.85, { seg: 8, end: 0.6 }); b.rod([x, 2.05, z], [x, HUT.high, z], 0.015, 0.4, { seg: 4 }); } },
  metal(b, q) { const z = q.z1, x = SWITCH.x; b.box(q.x0, q.x1, 0.1, 2.05, q.z0, z, 0.5); b.box(q.x0 - 0.05, q.x1 + 0.05, 2.05, 2.13, q.z0, z + 0.05, 0.7); b.box(q.x0 + 0.08, q.x1 - 0.08, 0.75, 1.95, z, z + 0.02, 0.2); for (const o of [-0.5, -0.12]) { b.rod([x + o, 1.64, z + 0.02], [x + o, 1.64, z + 0.06], 0.14, 0.95, { seg: 12 }); b.mid(x + o, 1.68, z + 0.066, 0.014, 0.1, 0.01, 0.05, 0, 0, 0, 0.6); } for (let i = 0; i < 4; i++) b.box(x - 0.56 + i * 0.14, x - 0.47 + i * 0.14, 1, 1.24, z + 0.02, z + 0.05, 0.8); b.box(x + 0.1, x + 0.34, 1.02, 1.86, z + 0.02, z + 0.05, 0.72); },
  sledge(b, q) { const { x } = SLEDGE; for (const s of [-1, 1]) { b.rod([x + s * 0.42, 0.06, q.z0 - 0.2], [x + s * 0.42, 0.06, q.z1], 0.045, 0.5, { seg: 5 }); b.rod([x + s * 0.42, 0.06, q.z1], [x + s * 0.42, 0.5, q.z1 + 0.45], 0.045, 0.5, { seg: 5 }); for (const z of [q.z0 + 0.3, q.z1 - 0.3]) b.rod([x + s * 0.42, 0.06, z], [x + s * 0.42, 0.42, z], 0.035, 0.5, { seg: 4 }); } for (let i = 0; i < 5; i++) b.box(q.x0 + 0.02 + i * 0.24, q.x0 + 0.22 + i * 0.24, 0.42, 0.48, q.z0, q.z1, 0.55, PLANK); b.box(q.x0 + 0.1, q.x1 - 0.1, 0.48, 0.7, q.z0 + 0.1, q.z0 + 0.8, 0.6, CLOTH); b.box(q.x0 + 0.15, q.x1 - 0.2, 0.48, 0.68, q.z1 - 0.7, q.z1 - 0.15, 0.4, PLANK); },
  tractor(b, q) { const x = (q.x0 + q.x1) / 2; b.box(x - 0.42, x + 0.42, 0.65, 1.3, q.z0 + 0.1, q.z0 + 1.7, 0.5); b.box(x - 0.36, x + 0.36, 0.7, 1.25, q.z0 + 0.06, q.z0 + 0.1, 0.12); b.box(x - 0.44, x + 0.44, 1.3, 1.36, q.z0 + 0.1, q.z0 + 1.7, SNOW, DRIFT); b.box(x - 0.3, x + 0.3, 0.95, 1.05, q.z1 - 1.3, q.z1 - 0.8, 0.2); b.box(x - 0.3, x + 0.3, 1.05, 1.5, q.z1 - 0.84, q.z1 - 0.76, 0.2); b.rod([x, 1.2, q.z0 + 1.7], [x, 1.5, q.z0 + 1.95], 0.025, 0.3); b.rod([x, 1.49, q.z0 + 1.93], [x, 1.52, q.z0 + 1.96], 0.2, 0.15, { seg: 10 }); b.rod([x + 0.25, 1.3, q.z0 + 0.6], [x + 0.25, 2, q.z0 + 0.6], 0.04, 0.25, { seg: 6 }); for (const s of [-1, 1]) { for (const [z, r, w] of [[q.z0 + 0.5, 0.36, 0.1], [q.z1 - 0.8, 0.66, 0.17]]) { b.rod([x + s * (0.72 - w), r, z], [x + s * (0.72 + w), r, z], r, 0.08, { seg: 12 }); b.rod([x + s * (0.7 - w), r, z], [x + s * (0.74 + w), r, z], r * 0.5, 0.6, { seg: 8 }); } b.rod([x + s * 0.3, 0.95, q.z0 + 0.06], [x + s * 0.3, 0.95, q.z0], 0.1, 1.2, { seg: 8 }); } },
};
function fell(b, [x0, x1, z]) { b.rod([x0, 0.48, z], [x1, 0.5, z], 0.34, 0.36, { end: 0.6, seg: 9, pat: BARK }); b.box(x0 + 0.3, x1 - 0.2, 0.74, 0.86, z - 0.17, z + 0.17, SNOW, DRIFT); b.rod([x0 - 0.3, 0.55, z], [x0, 0.5, z], 1.05, 0.2, { end: 0.35, seg: 9, pat: BARK }); for (let i = 0; i < 9; i++) { const a = i * 0.7; b.rod([x0 - 0.1, 0.55, z], [x0 - 0.4 - speck(i) * 0.4, 0.6 + cos(a) * 1.2, z + sin(a) * 1.2], 0.05, 0.28, { end: 0.3, seg: 4 }); } for (let i = 0; i < 16; i++) { const x = x0 + 1.4 + speck(i, x0) * (x1 - x0 - 1.4), s = i % 2 ? 1 : -1, l = 0.4 + speck(i, 5) * 0.5; b.rod([x, 0.5, z], [x + 0.25, 0.45 + (speck(i, 6) - 0.2) * 0.8, z + s * l], 0.035, 0.28, { end: 0.3, seg: 4 }); } }
function rocks(b) { ROCKS.forEach(([x, z, r, y], i) => { b.rod([x, -0.05, z], [x + 0.08, y * 0.62, z], r * 0.98, 0.36, { end: 0.86, seg: 7, flat: 0.88, pat: STONE }); b.rod([x + 0.08, y * 0.6, z], [x + 0.16, y - 0.05, z - 0.05], r * 0.85, 0.42, { end: 0.55, seg: 6, flat: 0.88, pat: STONE }); b.rod([x + 0.14, y - 0.09, z - 0.04], [x + 0.16, y + 0.06, z - 0.05], r * 0.56, SNOW, { end: 0.6, seg: 7, flat: 0.9, pat: DRIFT }); b.rod([x, -0.02, z], [x, 0.14, z], r * 1.3, SNOW * 0.95, { end: 0.7, seg: 9, pat: DRIFT }); if (i % 2) b.rod([x + r, 0, z + 0.4], [x + r, 0.35, z + 0.4], 0.35, 0.4, { end: 0.6, seg: 6, pat: STONE }); }); }
function fence(b) {
  const run = (at, L) => { const n = Math.round(L / 3.4); for (let i = 0; i <= n; i++) { const [x, z] = at((i * L) / n); b.rod([x, 0, z], [x, 2.45, z], 0.07, 0.42, { seg: 6, pat: BARK }); if (i === n) break; const [X, Z] = at(((i + 1) * L) / n); for (const y of [0.15, 0.5, 0.85, 1.25, 1.7, 2.3]) b.rod([x, y, z], [X, y, Z], 0.011, 0.45, { seg: 3 }); for (let k = 1; k < 8; k++) { const t = k / 8; b.rod([x + (X - x) * t, 0.15, z + (Z - z) * t], [x + (X - x) * t, 2.3, z + (Z - z) * t], 0.008, 0.38, { seg: 3 }); } } };
  for (const s of [-1, 1]) { run((u) => [s * (EDGE + 0.05), -u], -NORTH); run((u) => [s * (1.95 + u), 0.05], EDGE - 1.95); run((u) => [s * u, NORTH - 0.05], EDGE); b.rod([s * 2, 0, 0.1], [s * 2, 2.8, 0.1], 0.14, 0.45, { seg: 7, pat: BARK }); for (const y of [0.3, 1.1, 1.9]) b.rod([s * 0.03, y, 0.15], [s * 1.85, y, 0.15], 0.045, 0.5, { seg: 5 }); b.rod([s * 0.05, 0.3, 0.17], [s * 1.8, 1.9, 0.17], 0.035, 0.5, { seg: 5 }); }
}
function wire(b, p, q, sag) { const n = 9, at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sin(t * PI) * sag, p[2] + (q[2] - p[2]) * t]; for (let i = 0; i < n; i++) b.rod(at(i / n), at((i + 1) / n), 0.016, 0.3, { seg: 3 }); }
/** The spans that might be the ones that are cut. Each is there both ways, whole and on the ground, and whichever it is tonight is the one that's seen. */
const MAYBE = JOB.breaks.flat();
function cuts(scene) {
  const spans = MAYBE.map((i) => {
    const p = POLES[i], n = POLES[i + 1], whole = new Batch(), cut = new Batch();
    for (const s of [-1, 1]) {
      wire(whole, [p.x + s * 0.62, 6, p.z], [n.x + s * 0.62, 6, n.z], 0.45);
      // One end hangs off this pole and trails away over the snow, and the other's come down at the next.
      const fall = (at, way, k) => { const [x, z] = [at.x + s * 0.62, at.z], pts = [[x, 6, z], [x + 0.05, 4, z + way * 0.22], [x - 0.04, 2, z + way * 0.42], [x + 0.03, 0.5, z + way * 0.6]]; for (let j = 0; j < 26; j++) pts.push([x + 0.03 + (sin(j * 0.42 + k) - sin(k)) * 0.3 * min(1, j / 6), 0.05, z + way * (0.72 + j * 0.12 + sin(j * 0.84 + k) * 0.05)]); for (let j = 0; j < pts.length - 1; j++) cut.rod(pts[j], pts[j + 1], 0.017, 0.09, { seg: 4 }); const e = pts.at(-1); for (let j = 0; j < 4; j++) cut.rod(e, [e[0] + (speck(j, k) - 0.5) * 0.22, 0.12 + speck(j, k + 3) * 0.12, e[2] + way * (0.08 + speck(j, 5) * 0.1)], 0.008, 0.9, { seg: 3 }); };
      fall(p, -1, s + 2 + i); fall(n, 1, s + 7 + i);
    }
    // The box on the pole, hanging open, where the two ends go.
    cut.box(p.x - 0.13, p.x + 0.13, 1.56, 1.96, p.z + 0.13, p.z + 0.2, 0.12); cut.box(p.x - 0.36, p.x - 0.13, 1.56, 1.96, p.z + 0.2, p.z + 0.22, 0.9); for (const s of [-1, 1]) cut.rod([p.x + s * 0.06, 1.66, p.z + 0.2], [p.x + s * 0.06, 1.86, p.z + 0.2], 0.022, 1.3, { seg: 6 });
    const a = whole.mesh(surfaced(), { cast: false }), c = cut.mesh(surfaced()); a.frustumCulled = c.frustumCulled = false; scene.add(a, c); return { i, a, c };
  });
  const mark = new T.Mesh(new T.BoxGeometry(0.09, 0.09, 0.09), new T.MeshBasicMaterial({ color: grey(1) })), glow = new T.PointLight(0xffffff, 0, 7, 1.2); scene.add(mark, glow);
  return (w, calm) => {
    const { breaks = [], at = null, sparkAt = -9 } = w.mend ?? {}, next = w.back ? null : w.mend?.next;
    for (const { i, a, c } of spans) { const b = breaks.find((one) => one.pole === i), off = Boolean(b && !b.done), t = b?.done ? w.time - b.doneAt : 9; a.visible = !off; c.visible = off; a.position.y = calm || t > 1.2 ? 0 : -0.5 * (1 - t / 1.2) ** 2 * Math.abs(cos(t * 11)); }
    mark.visible = Boolean(next); if (next) { mark.position.set(next.x, 1.36, next.z + 0.24); mark.rotation.y = calm ? 0 : w.time * 1.5; }
    const lit = at && w.time - sparkAt < 0.3; glow.intensity = lit ? (calm ? 2 : 5 * (1 - (w.time - sparkAt) / 0.3)) : 0; if (at) glow.position.set(at.x, 1.8, at.z + 0.6);
  };
}
/** The line itself: poles, two wires, and a dead lamp on each. */
function line(b) {
  POLES.forEach(({ x, z }, i) => {
    b.rod([x, 0, z], [x, 6.4, z], 0.14, 0.44, { end: 0.75, seg: 8, pat: BARK }); b.rod([x, 0, z], [x, 0.14, z], 0.5, SNOW * 0.95, { end: 0.4, seg: 8, pat: DRIFT }); b.box(x - 0.75, x + 0.75, 5.75, 5.87, z - 0.06, z + 0.06, 0.4, PLANK); b.box(x - 0.75, x + 0.75, 5.87, 5.91, z - 0.06, z + 0.06, SNOW, DRIFT); for (const s of [-1, 1]) { b.rod([x + s * 0.62, 5.87, z], [x + s * 0.62, 6.05, z], 0.05, 1.1, { seg: 6 }); const n = POLES[i + 1]; if (n && !MAYBE.includes(i)) wire(b, [x + s * 0.62, 6, z], [n.x + s * 0.62, 6, n.z], 0.45); }
    b.rod([x, 4.05, z], [x - 0.85, 4.25, z], 0.03, 0.35, { seg: 5 }); b.rod([x - 0.85, 4.05, z], [x - 0.85, 4.27, z], 0.26, 0.35, { end: 0.25, seg: 9 }); b.box(x - 0.15, x - 0.1, 1.7, 1.95, z - 0.1, z + 0.1, 0.95);
  });
  const { x, z } = POLES.at(-1); for (const s of [-1, 1]) { wire(b, [x + s * 0.62, 6, z], [s * 0.6 + 0.6, HUT.high + 1.6, HUT.front - 0.1], 0.2); wire(b, [POLES[0].x + s * 0.62, 6, POLES[0].z], [POLES[0].x + s * 0.62 - 1, 6.4, 14], 0.5); }
}
function cabin(b) {
  const { x0, x1, z0, z1, high } = CABIN, mid = (x0 + x1) / 2, up = 1.7, half = (x1 - x0) / 2 + 0.45, tilt = Math.atan2(up, half), long = hypot(half, up);
  for (const s of [-1, 1]) { b.mid(mid + (s * half) / 2, high + 0.1 + up / 2, (z0 + z1) / 2, long, 0.1, z1 - z0 + 0.9, 0.3, PLANK, 0, 0, -s * tilt); b.mid(mid + (s * half) / 2, high + 0.24 + up / 2, (z0 + z1) / 2, long, 0.18, z1 - z0 + 0.8, SNOW, DRIFT, 0, 0, -s * tilt); } for (const z of [z0, z1 - 0.16]) b.cut([[x0, high], [mid, high + up], [x1, high]], z, z + 0.16, 0, "x", 0.4, PLANK);
  b.box(-18.05, -16.55, 0.94, 1.04, z1 - 0.3, z1 + 0.12, 0.75); b.box(-17.33, -17.27, 1, 1.9, z1 - 0.15, z1 - 0.1, 0.6); for (const z of [-52.66, -51.34]) b.box(x1 - 0.3, x1 + 0.06, 0, 2.15, z, z + 0.1, 0.65); b.box(x1 - 0.3, x1 + 0.06, 2.1, 2.2, -52.66, -51.24, 0.65); b.mid(x1 + 0.45, 1.05, -51.1, 1.1, 2.05, 0.06, 0.42, PLANK, 0, -0.5);
  for (let i = 0; i < 9; i++) { b.rod([x0 + 0.6 + i * 0.6, high - 0.02, z1 + 0.42], [x0 + 0.6 + i * 0.6, high - 0.15 - speck(i, 8) * 0.35, z1 + 0.42], 0.03, 1.2, { end: 0.1, seg: 4 }); } b.rod([-19.4, 1.7, z0 + 0.3], [-18.1, 1.7, z0 + 0.3], 0.02, 0.9); b.mid(-18.75, 1.62, z0 + 0.31, 1.2, 0.16, 0.02, 0.8); // a saw on the wall
}
function hut(b) {
  const { x, front, back, high } = HUT, up = 1.7, half = x + 0.4, tilt = Math.atan2(up, half), long = hypot(half, up), mid = (front + back) / 2, d = front - back;
  for (const s of [-1, 1]) { b.mid((s * half) / 2, high + 0.18 + up / 2, mid, long, 0.1, d + 0.7, 0.3, TIN, 0, 0, -s * tilt); b.mid((s * half) / 2, high + 0.32 + up / 2, mid, long, 0.18, d + 0.6, SNOW, DRIFT, 0, 0, -s * tilt); } for (const z of [back, front - 0.35]) b.cut([[-x, high + 0.1], [0, high + 0.1 + up], [x, high + 0.1]], z, z + 0.35, 0, "x", 0.5, STONE);
  b.box(-1.25, 1.25, 2.3, 2.5, front - 0.02, front + 0.08, 0.75, STONE); b.box(-3, -1.7, 0.95, 1.07, front - 0.1, front + 0.12, 0.8, STONE); b.box(-2.38, -2.32, 1.05, 2, front - 0.2, front - 0.15, 0.6); b.box(-0.55, 0.55, 3.05, 3.55, front, front + 0.05, 0.9); b.cut([[0.08, 3.5], [-0.14, 3.28], [-0.02, 3.28], [-0.1, 3.1], [0.14, 3.33], [0.02, 3.33]], front + 0.05, front + 0.07, 0, "x", 0.08);
  b.box(0.55, 0.65, 2.1, high, -125.5, -125.4, 0.4); b.mid(1.9, 0.9, front + 0.2, 0.28, 0.4, 0.05, 0.5, 0, -0.2); b.rod([1.9, 1, front + 0.17], [1.9, 1.75, front + 0.08], 0.025, 0.55, { seg: 5 }); // the shovel somebody cleared the step with
}
/** A lamp for every pole, and the light it throws. */
function lamps(scene) {
  const map = picture(32, 32, (rect) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) rect(x, y, 1, 1, max(0, 1 - hypot(x - 15.5, y - 15.5) / 16) ** 1.5); }), soft = (more) => new T.MeshBasicMaterial({ map, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, ...more }), out = { bulbs: [], pools: [], glows: [] };
  for (const { x, z } of POLES) {
    const bulb = new Batch().rod([x - 0.85, 3.93, z], [x - 0.85, 4.07, z], 0.1, 1, { seg: 7 }).mesh(new T.MeshBasicMaterial({ color: grey(0.14) }), { cast: false, take: false }); scene.add(bulb); out.bulbs.push(bulb);
    const pool = new T.Mesh(new T.PlaneGeometry(11, 11).rotateX(-PI / 2), soft()); pool.position.set(x - 0.85, 0.09, z); pool.visible = false; scene.add(pool); out.pools.push(pool);
    const glow = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false })); glow.position.set(x - 0.85, 3.98, z); glow.scale.setScalar(1.5); glow.visible = false; scene.add(glow); out.glows.push(glow);
  }
  return out;
}
function windows(scene) { const map = picture(12, 10, (rect) => { rect(0, 0, 12, 10, 0.9); rect(5, 0, 2, 10, 0.15); rect(0, 4, 12, 1, 0.15); }), out = []; for (const [x, y, z, w, h, turn] of [[CABIN.x1 + 0.17, 1.5, -54, 0.7, 0.8, PI / 2], [HUT.x + 0.02, 1.7, -120.8, 0.8, 0.8, PI / 2]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, color: grey(0.04) })); m.position.set(x, y, z); m.rotation.y = turn; scene.add(m); out.push(m); } return out; }
/** Four deer, on the line below the hut. They aren't there until there's nobody left to be afraid of. */
function deer(scene) {
  const herd = [[-0.6, -103.4, 1.9, 1], [2.6, -100.6, -1.3, 0], [-3.2, -99.4, 0.7, 0], [1.2, -97.2, 2.7, 0]].map(([x, z, turn, stag], i) => {
    const g = new T.Group(), b = new Batch(), t = 0.62; g.position.set(x + rideAt(z) * 0.6, 0, z); g.rotation.y = turn; if (!stag) g.scale.setScalar(0.86);
    b.rod([0, 1.02, -0.52], [0, 1.06, 0.5], 0.25, t, { end: 0.92, seg: 9, flat: 0.8 }); b.rod([0, 1.06, 0.48], [0, 1.02, 0.66], 0.23, 0.95, { end: 0.4, seg: 8 }); b.rod([0, 1.1, 0.68], [0, 0.96, 0.74], 0.05, 1.2, { seg: 5 });
    for (const s of [-1, 1]) for (const [u, k] of [[-0.42, -0.05], [0.44, 0.09]]) { b.rod([s * 0.13, 0.95, u], [s * 0.13, 0.5, u + k], 0.085, t, { end: 0.5, seg: 6 }); b.rod([s * 0.13, 0.5, u + k], [s * 0.13, 0, u], 0.04, t * 0.8, { end: 0.8, seg: 5 }); }
    const neck = new T.Group(), n = new Batch(); neck.position.set(0, 1.14, -0.44); n.rod([0, -0.04, 0.05], [0, 0.5, -0.26], 0.15, t, { end: 0.62, seg: 8 }); n.rod([0, 0.53, -0.18], [0, 0.43, -0.56], 0.105, t, { end: 0.5, seg: 7 }); n.rod([0, 0.43, -0.55], [0, 0.42, -0.59], 0.05, 0.08, { seg: 6 }); for (const s of [-1, 1]) { n.rod([s * 0.07, 0.58, -0.2], [s * 0.24, 0.68, -0.16], 0.05, t * 1.1, { end: 0.2, seg: 5 }); n.box(s * 0.075, s * 0.1, 0.5, 0.54, -0.36, -0.32, 0.04); if (stag) { const at = [[s * 0.05, 0.6, -0.2], [s * 0.26, 0.9, -0.06], [s * 0.4, 1.2, -0.12], [s * 0.36, 1.45, -0.26]]; for (let k = 0; k < 3; k++) n.rod(at[k], at[k + 1], 0.024, 0.85, { seg: 4 }); for (const k of [1, 2]) n.rod(at[k], [at[k][0] + s * 0.08, at[k][1] + 0.2, at[k][2] - 0.22], 0.018, 0.85, { end: 0.4, seg: 4 }); } }
    neck.add(n.mesh(surfaced({ inside: true }))); g.add(b.mesh(surfaced({ inside: true })), neck); g.visible = false; scene.add(g); return { g, neck, up: 3 + i * 0.75 };
  });
  return (back, calm) => herd.forEach(({ g, neck, up }) => { g.visible = back > 0.9; const t = calm ? 1 : max(0, min(1, (back - up) / 0.7)); neck.rotation.x = -1.75 * (1 - t * t * (3 - 2 * t)); }); // heads down, and then up
}
/** A little snow, coming straight down. It goes with you. With less motion it isn't there. */
function falling(scene) {
  const n = 520, W = 26, H = 9, at = new Float32Array(n * 3), from = Array.from({ length: n }, (_, i) => [speck(i, 1) * W, speck(i, 2) * H, speck(i, 3) * W, 0.5 + speck(i, 4) * 0.4]), g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(at, 3));
  const snow = new T.Points(g, new T.PointsMaterial({ size: 1, sizeAttenuation: false, color: grey(0.5) })); snow.frustumCulled = false; scene.add(snow); const wrap = (v, w) => ((v % w) + w) % w;
  return (w, calm) => { snow.visible = !calm; if (calm) return; const under = (w.z < HUT.front + 0.4 && abs(w.x) < HUT.x) || (w.x > CABIN.x0 && w.x < CABIN.x1 && w.z > CABIN.z0 && w.z < CABIN.z1); snow.visible = !under || Boolean(w.back); const cz = w.back ? -108 : w.z, cx = w.back ? 0 : w.x; from.forEach(([x, y, z, fast], i) => { at[i * 3] = cx - W / 2 + wrap(x + sin(w.time * 0.5 + i) * 0.4 - cx, W); at[i * 3 + 1] = wrap(y - w.time * fast, H); at[i * 3 + 2] = cz - W / 2 + wrap(z - cz, W); }); g.attributes.position.needsUpdate = true; };
}
