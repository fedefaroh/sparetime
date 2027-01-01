// The mast as it's seen, and the valley under it. Everything solid is exactly where blackout-mast.js has it; the rest is only for looking at.
import * as T from "three";
import { CLEAR, DIALS, DISHES, EDGE, HALL, HOLDS, HUNG, LANDINGS, LEAKS, MAST, NORTH, PANES, POLES, REDS, REELS, ROCKS, SHED, SWITCH, TANKS, TOP, boxes, glass, touch, wideAt } from "./blackout-mast.js";
import { leaking } from "./blackout-leaks.js";
import { Batch, CLOTH, DRIFT, PLANK, PLASTER, SHOPS, SLAB, SLAT, STONE, TIN, grey, painted, picture, shade, surfaced } from "./blackout-make.js";
import { sky } from "./blackout-town.js";
const { PI, abs, cos, exp, hypot, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const SNOW = 1.5;
const HOW = { station: PLASTER, block: STONE, hold: STONE };

export function buildHill(scene, wet, before = []) {
  SHOPS.value = 0;
  const b = new Batch();
  for (const q of boxes) if (HOW[q.kind]) b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.tone, HOW[q.kind]); else LEFT[q.kind]?.(b, q);
  fence(b); fittings(b); hall(b); shed(b); rocks(b); mast(b); for (const at of HOLDS) held(b, at); for (const d of DISHES) dish(b, d); for (const r of REELS) reel(b, r); for (const t of TANKS) tank(b, t);
  for (const at of LANDINGS) landing(b, at); for (const at of HOLDS) cable(b, at);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  const g = new Batch(); floor(g); const ground = g.mesh(surfaced(), { cast: false }); ground.frustumCulled = false; scene.add(ground);
  const below = valley(before), panes = windows(scene), clear = sheets(scene), leaks = leaking(scene, { LEAKS, boxes, mark: touch }), strung = lamps(scene), blown = wind(scene), beacons = tops(scene), works = stretches(scene);
  let up = [];
  scene.add(below.g);
  const lever = new T.Group(); lever.position.set(SWITCH.x + 0.3, 13.28, SWITCH.z + 0.02); lever.add(new Batch().rod([0, 0, 0], [0, 0.34, 0.06], 0.022, 0.4).rod([0, 0.3, 0.05], [0, 0.44, 0.075], 0.04, 1.3).mesh(surfaced())); scene.add(lever);
  return {
    ...sky(scene), lever, valley: below.g,
    moon: { from: [34, 54, -30], at: [0, 0, -58], reach: 68, far: 170 }, fog: [0.016, 75, 210], dim: 0.2, home: 0.12,
    shake(w) { panes.forEach((m, i) => { m.userData.out = Boolean(w.broken?.[i]?.down); }); clear.forEach((m, i) => { m.visible = !w.broken?.[PANES + i]?.down; }); leaks.sync(w); },
    /** One of the lamps, by number, out or not: what's hung up, then the landings', then the red ones. */
    lantern(n, out) { const k = n - HUNG.length; if (k < 0) strung.out(n, out); else if (k < 3) works.out(k, out); else Object.assign(beacons[k - 3], { out }); },
    tick(w, dt, calm) { blown(w, calm); up = w.raise ? w.raise.upAt.map((at) => w.time - at) : []; works(w, up, calm); leaks.move(dt, calm); strung.light(w); },
    /** The power coming back: the mast from the bottom up, the station, and then all the way down the road. */
    wake({ back, calm }) {
      const at = (wait, early = 0) => { const t = Math.max(back - wait, early); return t <= 0 ? 0 : t < 0.07 || (t > 0.14 && t < 0.19 && !calm) ? 0.5 : 1; };
      // Each landing brings its own lamp on, further up, before the last switch does the rest.
      strung.show(at, back); beacons.forEach(({ bulb, glow, out }, i) => { bulb.scale.setScalar(out ? 0.6 : 1); const on = out ? 0 : at(1 + i * 0.45, (up[i] ?? 0) - 0.1); bulb.material.color.setScalar(max(0.1, on)); glow.material.opacity = on * 0.75; glow.visible = on > 0; });
      panes.forEach((m, i) => m.material.color.setScalar(m.userData.out ? 0.03 : max(0.05, at(m.userData.wait, (up[0] ?? 0) - 0.6 - i * 0.1) * 0.95)));
      below.wake(back, up);
    },
  };
}

function floor(b) {
  const flat = (x0, x1, z0, z1, y, tone, pat = DRIFT) => b.box(x0, x1, y - 0.1, y, z0, z1, tone, pat);
  flat(-EDGE - 5, EDGE + 5, NORTH - 5, 9, 0, SNOW);
  for (let i = 0; i < 118; i++) { const z = 8 - i * 0.36, x = 0.7 * sin(z / 9); for (const s of [-1, 1]) { const o = x + s * 0.85 + (speck(i, s) - 0.5) * 0.08; flat(o - 0.17, o + 0.17, z - 0.37, z, 0.006, 0.6, 0); } } // where they drove up
  for (let i = 0; i < 90; i++) { const t = i / 90, x = 8 * t + sin(t * 9) * 0.6, z = -62 - t * 27; flat(x + (i % 2 ? 0.13 : -0.13) - 0.06, x + (i % 2 ? 0.13 : -0.13) + 0.06, z - 0.14, z + 0.14, 0.007, 0.5, 0); }
  for (let i = 0; i < 230; i++) { const x = (speck(i, 1) - 0.5) * 58, z = -2 - speck(i, 2) * 110, r = 0.5 + speck(i, 3) * 1.4; if (abs(x) < HALL.x + 1.4 && z < HALL.front + 1.4 && z > HALL.back - 1.4) continue; if (x > SHED.x0 - 1 && z < SHED.z1 + 1 && z > SHED.z0 - 1) continue; b.rod([x, -0.02, z], [x, 0.05 + speck(i, 4) * 0.08, z], r, SNOW * (0.88 + speck(i, 5) * 0.12), { end: 0.45, seg: 8, pat: DRIFT }); }
  for (let i = 0; i < 90; i++) { const x = (speck(i, 11) - 0.5) * 58, z = -3 - speck(i, 12) * 108; if (abs(x) < 14 && z < -44 && z > -62) continue; for (let k = 0; k < 5; k++) { const a = k * 1.3 + i, l = 0.16 + speck(i, k) * 0.2; b.rod([x, 0, z], [x + cos(a) * l * 0.4 + l * 0.5, l, z + sin(a) * l * 0.4], 0.012, 0.35, { end: 0.4, seg: 3 }); } } // grass, all blown one way
  flat(-HALL.x, HALL.x, HALL.back, HALL.front, 0.012, 0.5, SLAB); flat(SHED.x0, SHED.x1, SHED.z0, SHED.z1, 0.012, 0.42, SLAB); flat(-5.4, 5.4, -100.4, -89.6, 0.05, 0.62, SLAB);
}
/** What's lying about, by kind. */
const LEFT = {
  wall(b, q) { const long = q.x1 - q.x0 > q.z1 - q.z0, L = long ? q.x1 - q.x0 : q.z1 - q.z0; for (let r = 0; r < 4; r++) for (let u = 0, i = 0; u < L - 0.05; i++) { const w = min(L - u, 0.34 + speck(i, r + q.x0) * 0.36), y = r * 0.26, t = 0.36 + speck(i, r + 7) * 0.26, o = speck(r, i) * 0.07; if (long) b.box(q.x0 + u, q.x0 + u + w - 0.03, y, y + 0.25, q.z0 + o, q.z1 - 0.07 + o, t, STONE); else b.box(q.x0 + o, q.x1 - 0.07 + o, y, y + 0.25, q.z0 + u, q.z0 + u + w - 0.03, t, STONE); u += w; } b.box(q.x0 + 0.04, q.x1 - 0.04, 1.03, 1.12, q.z0 + 0.04, q.z1 - 0.04, SNOW, DRIFT); },
  bags(b, q) { const across = q.x1 - q.x0 > q.z1 - q.z0, [a0, a1, c0, c1] = across ? [q.x0, q.x1, q.z0, q.z1] : [q.z0, q.z1, q.x0, q.x1], n = Math.round((a1 - a0) / 0.5), L = (a1 - a0) / n; for (let r = 0; r < 4; r++) for (let i = 0; i < n; i++) for (const o of [0.26, 0.74]) { const u = min(a1 - L / 2, a0 + (i + 0.5 + (r % 2) * 0.3) * L), c = c0 + (c1 - c0) * o, y = 0.14 + r * 0.255, t = 0.5 + speck(i + r * 9, q.x0 + o) * 0.28; b.mid(across ? u : c, y, across ? c : u, across ? L - 0.03 : 0.33, 0.24, across ? 0.33 : L - 0.03, t, CLOTH, 0, (speck(i, r) - 0.5) * 0.14); } b.box(q.x0 + 0.06, q.x1 - 0.06, 1.01, 1.07, q.z0 + 0.06, q.z1 - 0.06, SNOW, DRIFT); },
  rack(b, q) { // the works: tall cabinets, with dials, and rows of lamps that are all out
    const across = q.x1 - q.x0 > q.z1 - q.z0, L = across ? q.x1 - q.x0 : q.z1 - q.z0, n = Math.round(L / 0.8), w = L / n;
    for (let i = 0; i < n; i++) { const a = (across ? q.x0 : q.z0) + i * w; if (across) b.box(a + 0.015, a + w - 0.015, 0.06, 2.1, q.z0 + 0.02, q.z1 - 0.02, 0.4 + (i % 2) * 0.06); else b.box(q.x0 + 0.02, q.x1 - 0.02, 0.06, 2.1, a + 0.015, a + w - 0.015, 0.4 + (i % 2) * 0.06);
      for (const s of [0, 1]) { const put = (u0, u1, y0, y1, out, t, pat) => (across ? b.box(a + u0, a + u1, y0, y1, (s ? q.z1 : q.z0) - out, (s ? q.z1 : q.z0) + out, t, pat) : b.box((s ? q.x1 : q.x0) - out, (s ? q.x1 : q.x0) + out, y0, y1, a + u0, a + u1, t, pat)); put(0.08, w - 0.08, 1.35, 1.95, 0.012, 0.18); for (let k = 0; k < 4; k++) put(0.13 + k * 0.13, 0.19 + k * 0.13, 1.44, 1.5, 0.024, speck(i, k + s) > 0.5 ? 0.6 : 0.35); put(0.1, w - 0.1, 0.25, 0.95, 0.012, 0.3, SLAT); put(w - 0.16, w - 0.12, 1.05, 1.22, 0.035, 0.8); } }
    b.box(q.x0, q.x1, 0, 0.08, q.z0, q.z1, 0.12);
  },
  desk(b, q) { b.box(q.x0, q.x1, q.y1 - 0.07, q.y1, q.z0, q.z1, 0.62, PLANK); for (const x of [q.x0 + 0.06, q.x1 - 0.06]) for (const z of [q.z0 + 0.06, q.z1 - 0.06]) b.box(x - 0.045, x + 0.045, 0, q.y1, z - 0.045, z + 0.045, 0.4); if (q.x0 < -10) { b.cut([[-55, 0.95], [-55, 1.35], [-51, 1.35], [-51, 0.95]], q.x0 + 0.05, q.x0 + 0.4, 0, "z", 0.4); for (let i = 0; i < 8; i++) { b.box(q.x0 + 0.4, q.x0 + 0.42, 1.08, 1.28, -54.8 + i * 0.47, -54.55 + i * 0.47, 0.85); b.box(q.x0 + 0.55, q.x0 + 0.62, 0.95, 1, -54.8 + i * 0.47, -54.6 + i * 0.47, 0.9); } } else b.mid(q.x0 + 0.45, 1.06, -54.9, 0.4, 0.015, 0.3, 1.1, 0, 0, 0.3); },
  engine(b, q) { const x = (q.x0 + q.x1) / 2; b.box(q.x0 + 0.2, q.x1 - 0.2, 0.12, 0.3, q.z0, q.z1, 0.25); b.box(q.x0 + 0.4, q.x1 - 0.4, 0.3, 1.3, q.z0 + 1.7, q.z1 - 0.7, 0.42); for (let i = 0; i < 4; i++) { const z = q.z0 + 2.1 + i * 0.62; b.rod([x, 1.3, z], [x, 1.55, z], 0.2, 0.55, { seg: 8 }); b.rod([x + 0.5, 1.05, z], [x + 0.85, 1.25, z], 0.05, 0.6, { seg: 6 }); } b.rod([x + 0.85, 1.28, q.z0 + 1.8], [x + 0.85, 1.28, q.z1 - 0.7], 0.09, 0.5, { seg: 7 }); b.rod([x + 0.85, 1.28, q.z1 - 0.8], [x + 0.85, 2.9, q.z1 - 0.8], 0.08, 0.35, { seg: 7 }); b.rod([x, 0.85, q.z0 + 0.1], [x, 0.85, q.z0 + 1.5], 0.62, 0.5, { seg: 12 }); for (const z of [0.3, 0.8, 1.3]) b.rod([x, 0.85, q.z0 + z], [x, 0.85, q.z0 + z + 0.07], 0.66, 0.3, { seg: 12 }); b.rod([x, 0.85, q.z1 - 0.6], [x, 0.85, q.z1 - 0.42], 0.6, 0.3, { seg: 14 }); },
  blade(b, q) { for (let k = 0; k < 6; k++) { const y = k * 0.2, o = ((k - 2.5) / 2.5) ** 2 * 0.2; b.mid((q.x0 + q.x1) / 2, y + 0.1, q.z0 + 0.32 - o, q.x1 - q.x0, 0.22, 0.07, k === 5 ? 1.2 : 0.8, 0, (2.5 - k) * -0.12); } for (const x of [q.x0 + 1.1, q.x1 - 1.1]) b.rod([x, 0.5, q.z1], [x, 0.7, q.z1 + 0.5], 0.06, 0.3); b.box(q.x0 - 0.3, q.x1 + 0.3, 0, 0.3, q.z0 - 0.7, q.z0 + 0.05, SNOW, DRIFT); },
  step(b, q) { b.box(q.x0, q.x1, q.y1 - 0.05, q.y1, q.z0, q.z1, 0.75, SLAT); b.box(q.x0, q.x1, q.y1 - 0.045, q.y1 + 0.004, q.z0, q.z0 + 0.03, 1); },
  landing(b, q) { b.box(q.x0, q.x1, q.y1 - 0.06, q.y1, q.z0, q.z1, 0.7, SLAT); b.box(q.x0, q.x1, q.y0 - 0.04, q.y1 - 0.06, q.z0, q.z0 + 0.06, 0.45); b.box(q.x0, q.x1, q.y0 - 0.04, q.y1 - 0.06, q.z1 - 0.06, q.z1, 0.45); },
  grating(b, q) { b.box(q.x0, q.x1, q.y1 - 0.06, q.y1, q.z0, q.z1, 0.66, SLAT); for (let x = q.x0; x <= q.x1; x += 1.15) b.box(x - 0.04, x + 0.04, q.y0 - 0.06, q.y1 - 0.06, q.z0, q.z1, 0.4); },
  rail(b, q) { const across = q.x1 - q.x0 > q.z1 - q.z0, x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; for (const y of [q.y1 - 0.03, q.y1 - 0.5]) b.rod(across ? [q.x0, y, z] : [x, y, q.z0], across ? [q.x1, y, z] : [x, y, q.z1], 0.022, 0.85, { seg: 5 }); for (const t of across ? [[q.x0 + 0.03, z], [q.x1 - 0.03, z]] : [[x, q.z0 + 0.03], [x, q.z1 - 0.03]]) b.rod([t[0], q.y0 + 0.1, t[1]], [t[0], q.y1, t[1]], 0.02, 0.7, { seg: 4 }); },
  plate(b, q) { const across = q.x1 - q.x0 > q.z1 - q.z0, L = across ? q.x1 - q.x0 : q.z1 - q.z0; for (let i = 0; i < 3; i++) { const a = (i * L) / 3, c = a + L / 3 - 0.015, t = 0.42 + speck(i, q.x0 + q.y0) * 0.16, y = q.y1 - speck(i, q.z0 + q.y0) * 0.07; if (across) b.box(q.x0 + a, q.x0 + c, q.y0 + 0.02, y, q.z0, q.z1, t, TIN); else b.box(q.x0, q.x1, q.y0 + 0.02, y, q.z0 + a, q.z0 + c, t, TIN); } },
  leg(b, q) { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; b.box(q.x0, q.x1, 0, q.y1, q.z0 + 0.11, q.z1 - 0.11, 0.5); b.box(q.x0 + 0.11, q.x1 - 0.11, 0, q.y1, q.z0, q.z1, 0.5); b.box(x - 0.5, x + 0.5, 0, 0.35, z - 0.5, z + 0.5, 0.6, STONE); },
  metal(b, q) { const f = q.z1, x = SWITCH.x, y = q.y0; b.box(q.x0, q.x1, y, y + 2.05, q.z0, f - 0.02, 0.5); b.box(q.x0 - 0.05, q.x1 + 0.05, y + 2.05, y + 2.13, q.z0, f + 0.08, 0.7); b.box(q.x0 + 0.08, q.x1 - 0.08, y + 0.7, y + 1.95, f - 0.02, f, 0.2); for (const o of [-0.5, -0.14]) { b.rod([x + o, y + 1.66, f], [x + o, y + 1.66, f + 0.04], 0.14, 0.95, { seg: 12 }); b.mid(x + o, y + 1.7, f + 0.045, 0.014, 0.1, 0.01, 0.05, 0, 0, 0, -0.6); } for (let i = 0; i < 4; i++) b.box(x - 0.58 + i * 0.14, x - 0.49 + i * 0.14, y + 1, y + 1.25, f, f + 0.03, 0.8); b.box(x + 0.17, x + 0.43, y + 1.02, y + 1.88, f, f + 0.03, 0.72); },
};
/** The dials' rims, the poles, and the boards the lamps are wired to. */
function fittings(b) {
  for (const { across, look, u, at } of DIALS) for (const [o, r, t] of [[0.016, 0.155, 0.7], [0.019, 0.13, 0.95]]) b.rod(across ? [u, 1.72, at] : [at, 1.72, u], across ? [u, 1.72, at + look * o] : [at + look * o, 1.72, u], r, t, { seg: 14 });
  for (const { across, look, u, at } of DIALS) { const n = at + look * 0.02, a = (speck(u, at) - 0.5) * 0.14; b.rod(across ? [u, 1.68, n] : [n, 1.68, u], across ? [u + a, 1.8, n] : [n, 1.8, u + a], 0.006, 0.05, { seg: 3 }); }
  for (const [x, z] of POLES) { b.rod([x, 0, z], [x, 3.7, z], 0.09, 0.42, { seg: 8, end: 0.8, pat: PLANK }); b.box(x - 0.16, x + 0.16, 1.3, 1.62, z - 0.14, z + 0.14, 0.55); b.rod([x - 0.3, 0, z], [x - 0.3, 0.12, z], 0.6, SNOW, { seg: 9, end: 0.5, pat: DRIFT }); }
}
function fence(b) {
  const run = (at, n, L) => { for (let i = 0; i <= n; i++) { const [x, z] = at((i * L) / n); b.box(x - 0.06, x + 0.06, 0, 2.4, z - 0.06, z + 0.06, 0.6, STONE); if (i === n) break; const [X, Z] = at(((i + 1) * L) / n); for (const y of [0.1, 0.55, 1, 1.45, 1.9, 2.32]) b.rod([x, y, z], [X, y, Z], 0.012, 0.5, { seg: 3 }); for (let k = 0; k < 7; k++) { const t = k / 7, u = (k + 1) / 7, p = (m, y) => [x + (X - x) * m, y, z + (Z - z) * m]; b.rod(p(t, 0.1), p(u, 1), 0.008, 0.38, { seg: 3 }); b.rod(p(t, 1), p(u, 1.9), 0.008, 0.38, { seg: 3 }); } } };
  for (const s of [-1, 1]) { run((u) => [s * (EDGE + 0.05), -u], 34, -NORTH); run((u) => [s * (2.2 + u), 0.05], 8, EDGE - 2.2); run((u) => [s * u, NORTH - 0.05], 9, EDGE); b.box(s * 2.2 - 0.18, s * 2.2 + 0.18, 0, 2.7, -0.1, 0.26, 0.7, STONE); for (const y of [0.2, 1.1, 2]) b.rod([s * 0.03, y, 0.15], [s * 2, y, 0.15], 0.03, 0.6, { seg: 5 }); for (let i = 0; i < 6; i++) b.rod([s * (0.05 + i * 0.39), 0.2, 0.15], [s * (0.05 + i * 0.39), 2, 0.15], 0.016, 0.55, { seg: 4 }); }
}
function hall(b) {
  const { x, front, back, high, doors } = HALL; b.box(-x - 0.3, x + 0.3, high, high + 0.25, back - 0.3, front + 0.3, 0.42, STONE); b.box(-x - 0.2, x + 0.2, high + 0.25, high + 0.4, back - 0.2, front + 0.2, SNOW, DRIFT);
  doors.forEach(([a, c], i) => { const z = i ? back : front, o = i ? -1 : 1; b.box(a - 0.1, c + 0.1, 2.3, 2.42, z - 0.32 * (o > 0 ? 1 : 0) - 0.04, z + 0.04 + 0.32 * (o < 0 ? 1 : 0), 0.8); b.box(a - 0.4, c + 0.4, 2.7, 2.8, min(z, z + o * 0.9), max(z, z + o * 0.9), 0.55); b.mid(a - 0.05, 1.15, z + o * 0.6, 0.06, 2.2, 1.1, 0.5, PLANK, 0, o * 0.25); });
  for (let u = -x; u < x - 0.1; u += 2) for (const [z, o] of [[front, 1], [back, -1]]) b.box(u + 0.3, u + 1.7, 1.02, 1.1, min(z, z + o * 0.1), max(z, z + o * 0.1), 0.8); // sills
  for (const y of [2.9, 3.15]) b.rod([-x + 0.4, y, back + 0.8], [x - 0.4, y, back + 0.8], 0.06, 0.45, { seg: 6 }); for (let i = 0; i < 6; i++) b.box(-10 + i * 4 - 0.03, -10 + i * 4 + 0.03, 2.85, high, back + 0.76, back + 0.84, 0.35);
  // On the roof: what caught the pictures, and a mast of its own.
  for (const X of [-8, -3.5]) b.rod([X, high + 0.4, -52], [X, high + 1.7, -52], 0.08, 0.45); b.rod([9, high + 0.3, -57], [9, high + 5, -57], 0.05, 0.4, { end: 0.5 }); for (let i = 0; i < 4; i++) b.rod([8.3 + i * 0.08, high + 2 + i * 0.8, -57], [9.7 - i * 0.08, high + 2 + i * 0.8, -57], 0.02, 0.5, { seg: 4 }); b.box(3, 5, high + 0.35, high + 1.2, -56, -54.4, 0.45, SLAT); b.box(3, 5, high + 1.2, high + 1.3, -56, -54.4, SNOW, DRIFT);
}
function dish(b, [x, z]) { b.box(x - 1.2, x + 1.2, 0, 0.35, z - 0.9, z + 0.9, 0.55, STONE); b.rod([x - 0.9, 0.3, z - 0.5], [x + 0.2, 0.9, z], 0.05, 0.5); b.rod([x + 0.9, 0.3, z - 0.5], [x - 0.2, 0.9, z], 0.05, 0.5); }
function reel(b, [x, z]) { for (const s of [-1, 1]) { b.rod([x, 0.85, z + s * 0.5], [x, 0.85, z + s * 0.58], 0.85, 0.55, { seg: 14 }); b.rod([x, 0.85, z + s * 0.58], [x, 0.85, z + s * 0.6], 0.16, 0.15, { seg: 8 }); } b.rod([x, 0.85, z - 0.5], [x, 0.85, z + 0.5], 0.6, 0.18, { seg: 12 }); for (let i = 0; i < 5; i++) b.rod([x, 0.85, z - 0.45 + i * 0.2], [x, 0.85, z - 0.38 + i * 0.2], 0.63, 0.32, { seg: 12 }); b.mid(x, 1.7, z, 0.6, 0.06, 1.1, SNOW, DRIFT); }
function tank(b, [x, z]) { b.rod([x - 2.1, 1.5, z], [x + 2.1, 1.5, z], 0.95, 0.6, { seg: 14 }); for (const o of [-2.15, -1, 0.9, 2.07]) b.rod([x + o, 1.5, z], [x + o + 0.08, 1.5, z], 0.98, 0.42, { seg: 14 }); for (const o of [-1.4, 1.4]) b.box(x + o - 0.2, x + o + 0.2, 0, 0.8, z - 0.8, z + 0.8, 0.5, STONE); b.box(x - 1.9, x + 1.9, 2.4, 2.5, z - 0.4, z + 0.4, SNOW, DRIFT); b.rod([x + 1.2, 0.6, z + 0.9], [x + 1.2, 0.1, z + 1.1], 0.05, 0.4); }
function shed(b) { const { x0, x1, z0, z1 } = SHED; b.box(x0 - 0.3, x1 + 0.3, 2.9, 3.1, z0 - 0.3, z1 + 0.3, 0.4, TIN); b.box(x0 - 0.2, x1 + 0.2, 3.1, 3.25, z0 - 0.2, z1 + 0.2, SNOW, DRIFT); b.box(x0 - 0.05, x0 + 0.3, 2.55, 2.9, -60, -54, 0.6); b.box(x0 - 0.12, x0 - 0.06, 0, 2.6, -62.6, -60, 0.45, SLAT); b.rod([23.05, 3, -55.4], [23.05, 4.3, -55.4], 0.09, 0.3, { seg: 7 }); for (let i = 0; i < 3; i++) { b.rod([25, 0, -61 + i * 0.75], [25, 0.95, -61 + i * 0.75], 0.29, 0.35 + i * 0.08, { seg: 11 }); } }
function rocks(b) { ROCKS.forEach(([x, z, r, y], i) => { b.rod([x, -0.05, z], [x + 0.08, y * 0.62, z], r * 0.98, 0.34, { end: 0.86, seg: 7, flat: 0.88, pat: STONE }); b.rod([x + 0.08, y * 0.6, z], [x + 0.16, y - 0.05, z - 0.05], r * 0.85, 0.42, { end: 0.55, seg: 6, flat: 0.88, pat: STONE }); b.rod([x + 0.14, y - 0.09, z - 0.04], [x + 0.16, y + 0.05, z - 0.05], r * 0.54, SNOW, { end: 0.6, seg: 7, flat: 0.9, pat: DRIFT }); b.rod([x - 0.4, -0.02, z], [x - 0.4, 0.16, z], r * 1.4, SNOW * 0.95, { end: 0.7, seg: 9, pat: DRIFT }); if (i % 2) b.rod([x + r, 0, z + 0.4], [x + r, 0.35, z + 0.4], 0.35, 0.4, { end: 0.6, seg: 6, pat: STONE }); }); }
/** A block with an eye in it, and the wires off up to the mast. */
function held(b, [x, z]) { b.box(x - 0.8, x + 0.8, 1.17, 1.24, z - 0.8, z + 0.8, SNOW, DRIFT); b.rod([x, 1.1, z], [x, 1.5, z], 0.08, 0.7); for (const y of [15, 30, 44]) { const w = wideAt(y) * 0.98, X = Math.sign(x) * w, Z = MAST.z + Math.sign(z - MAST.z) * w; b.rod([x, 1.45, z], [X, y, Z], 0.022, 0.5, { seg: 4 }); } }
function mast(b) {
  const { z, half } = MAST, corner = (y, i) => { const w = wideAt(y); return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => [s * w, y, z + t * w])[i % 4]; };
  // Up as far as the platform: bars across each face, and a cross in each, but not where you come in, or in front of you at the top.
  for (const y of [3, 6, 9, 11.8, 15]) for (let i = 0; i < 4; i++) if (!(y < 4 && i === 3)) b.rod(corner(y, i), corner(y, i + 1), 0.06, 0.5, { seg: 4 });
  for (const [y0, y1] of [[0.4, 6], [6, 11.8]]) for (const i of [0, 1, 2]) { if (i === 0 && y0 < 1) continue; b.rod(corner(y0, i), corner(y1, i + 1), 0.045, 0.42, { seg: 4 }); b.rod(corner(y1, i), corner(y0, i + 1), 0.045, 0.42, { seg: 4 }); }
  const ups = [15]; while (ups.at(-1) < TOP - 1.5) ups.push(min(TOP - 1, ups.at(-1) + 1.3 + wideAt(ups.at(-1)) * 0.9));
  ups.slice(1).forEach((y, k) => { const from = ups[k]; for (let i = 0; i < 4; i++) { b.rod(corner(from, i), corner(y, i), 0.13 - k * 0.003, 1.3, { seg: 4 }); b.rod(corner(y, i), corner(y, i + 1), 0.06, 1.2, { seg: 4 }); b.rod(corner(from, i), corner(y, i + 1), 0.045, 1, { seg: 3 }); b.rod(corner(y, i), corner(from, i + 1), 0.045, 1, { seg: 3 }); } });
  b.rod([0, TOP - 1, z], [0, TOP + 5, z], 0.09, 0.6, { end: 0.4, seg: 6 }); for (let k = 0; k < 4; k++) b.rod([-0.7, TOP + 0.6 + k, z], [0.7, TOP + 0.6 + k, z], 0.03, 0.6, { seg: 4 });
  for (const [y, s] of [[19.5, 1], [23, -1], [27, 1]]) { const w = wideAt(y); b.rod([s * w * 0.9, y, z], [s * (w + 0.5), y, z + 0.3], 0.06, 0.45); }
  b.rod([half - 0.5, 12, z - half + 0.2], [0.5, 40, z - 0.5], 0.05, 0.25, { seg: 5 }); // the cable, going on up
}
/** What's on a landing: a box on the inside post, with its switch and a column for how far it's got, and a lamp out on an arm. */
const facing = ({ post: [x, z], y, turn }) => (side, high, out) => [x + sin(turn) * out + cos(turn) * side, y + high, z + cos(turn) * out - sin(turn) * side];
function landing(b, at) {
  const { turn, lamp: [x, y, z] } = at, put = facing(at), slab = (side, high, out, w, h, d, t, pat) => b.mid(...put(side, high, out), w, h, d, t, pat, 0, turn);
  b.rod(put(0, 0, 0), put(0, 1.72, 0), 0.05, 0.4, { seg: 6 }); slab(0, 1.3, 0.12, 0.42, 0.62, 0.16, 0.5); slab(0, 1.63, 0.14, 0.48, 0.04, 0.24, 0.75); slab(0.09, 1.3, 0.205, 0.16, 0.5, 0.012, 0.72); slab(-0.12, 1.3, 0.205, 0.09, 0.5, 0.012, 0.08);
  b.rod(put(-0.12, 0.98, 0.1), put(-0.12, 0.05, 0.03), 0.02, 0.2, { seg: 5 });
  const s = Math.sign(x), t = Math.sign(z - MAST.z), H = MAST.half + 0.25; b.rod([s * H, y - 0.5, MAST.z + t * H], [x, y + 0.16, z], 0.045, 0.5, { seg: 5 }); b.rod([s * H, y - 1.4, MAST.z + t * H], [x - s * 0.4, y - 0.05, z - t * 0.4], 0.03, 0.42, { seg: 5 }); b.rod([x, y + 0.02, z], [x, y + 0.24, z], 0.36, 0.35, { seg: 10, end: 0.3 });
}
/** The cable from a corner of the yard, over the snow to the foot of the mast, and the post it's plugged into. */
function cable(b, [x, z]) {
  const s = Math.sign(x), t = Math.sign(z - MAST.z), end = [s * 3.9, MAST.z + t * 3.7], px = x - s * 0.55; let was = [px - s * 0.2, 1.3, z];
  b.rod([px, 1.2, z], [px, 2.05, z], 0.05, 0.5, { seg: 6 }); b.box(px - 0.17, px + 0.17, 1.5, 1.92, z - 0.15, z + 0.15, 0.62); b.box(px - 0.2, px + 0.2, 1.92, 1.96, z - 0.18, z + 0.18, 0.85);
  for (const p of [[x - s * 1.05, 0.9, z], [x - s * 1.25, 0.06, z]]) { b.rod(was, p, 0.035, 0.1, { seg: 5 }); was = p; }
  for (let i = 1; i <= 16; i++) { const k = i / 16, slack = sin(k * PI) * sin(k * 9 + x) * 0.9, p = [was[0], 0.05, was[2]]; p[0] = x - s * 1.25 + (end[0] - x + s * 1.25) * k; p[2] = z + (end[1] - z) * k + slack; b.rod(was, p, 0.035, 0.1, { seg: 5 }); was = p; }
  b.rod(was, [end[0], 1.4, end[1]], 0.035, 0.12, { seg: 5 });
}
/** The parts of all that which change: the switches, the columns, the lamps on their arms, and the little one on each post that says its cable's in. */
function stretches(scene) {
  const bulb = (at, w, h, d, turn = 0) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: grey(0.05) })); m.position.set(...at); m.rotation.y = turn; scene.add(m); return m; };
  const all = LANDINGS.map((at) => { const put = facing(at), light = new T.PointLight(0xffffff, 0, 34, 1.1); light.position.set(at.lamp[0], at.lamp[1] - 0.15, at.lamp[2]); scene.add(light); const lever = new T.Group(); lever.position.set(...put(0.09, 1.28, 0.21)); lever.rotation.order = "YXZ"; lever.rotation.y = at.turn; lever.add(new Batch().rod([0, 0, 0], [0, 0.2, 0.05], 0.016, 0.3).rod([0, 0.17, 0.045], [0, 0.26, 0.065], 0.03, 1.3).mesh(surfaced())); scene.add(lever);
    return { light, lever, lamp: bulb([at.lamp[0], at.lamp[1] - 0.06, at.lamp[2]], 0.34, 0.12, 0.34), column: [0, 1, 2, 3, 4].map((i) => bulb(put(-0.12, 1.1 + i * 0.1, 0.215), 0.06, 0.065, 0.02, at.turn)) }; });
  const posts = HOLDS.map(([x, z]) => bulb([x - Math.sign(x) * 0.55, 2.05, z], 0.16, 0.16, 0.16));
  const gone = [false, false, false], move = (w, up, calm) => {
    const r = w.raise; if (!r) { all.forEach(({ light, lamp }, n) => { const on = w.game && w.power && !gone[n] && w.time - w.power > 0.6 + n * 0.3 ? 1 : 0; light.intensity = on * 3.2; lamp.material.color.setScalar(max(0.05, on)); lamp.scale.setScalar(gone[n] ? 0.6 : 1); }); return; } // in a match they're on the one switch
    all.forEach(({ light, lever, lamp, column }, n) => {
      lamp.scale.setScalar(gone[n] ? 0.6 : 1); const t = up[n] ?? 0, k = n >= r.n || gone[n] ? 0 : calm ? 1 : t < 0.08 || (t > 0.16 && t < 0.24) ? 0.45 : 1, live = r.n === n && r.on, full = n < r.n ? 1 : r.n === n ? r.full : 0;
      light.intensity = k * 10 * (w.back ? max(0.35, 1 - (w.time - w.back) / 3) : 1); lamp.material.color.setScalar(max(0.05, k)); lever.rotation.x = 0.35 - (n < r.n || live ? 1 : r.at && r.n === n ? w.use * w.use : 0) * 2.1;
      column.forEach((m, i) => { const on = full >= (i + 1) / 5 - 1e-6, next = live && !on && full >= i / 5; m.material.color.setScalar(on ? 1 : next ? (calm ? 0.45 : 0.3 + 0.3 * sin(w.time * 7)) : r.n === n && !live && !i ? 0.8 : 0.05); }); // one's lit on the box that's waiting for you
    });
    posts.forEach((m, k) => { const pulled = r.feed === k; m.scale.setScalar(pulled ? 1.7 : 1); m.material.color.setScalar(w.back || r.n >= LANDINGS.length ? 0.9 : pulled ? (calm || Math.floor(w.time * 5) % 2 ? 1 : 0.05) : r.on ? 0.75 : 0.06); });
  };
  return Object.assign(move, { out(n, off) { gone[n] = off; } });
}
/** The mast's own lamps, one above another, for anybody flying. */
function tops(scene) {
  const map = picture(32, 32, (rect) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) rect(x, y, 1, 1, max(0, 1 - hypot(x - 15.5, y - 15.5) / 16) ** 1.5); });
  return REDS.map((y) => { const bulb = new T.Mesh(new T.BoxGeometry(0.36, 0.42, 0.36), new T.MeshBasicMaterial({ color: grey(0.1), fog: false })); bulb.position.set(0, y, MAST.z); scene.add(bulb); const glow = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, fog: false })); glow.position.copy(bulb.position); glow.scale.setScalar(4); glow.visible = false; scene.add(glow); return { bulb, glow }; });
}
/** A pane, as a flat piece where the glass is. */
const laid = (g, skin) => { const m = new T.Mesh(new T.PlaneGeometry(g.zs ? g.x1 - g.x0 : g.z1 - g.z0, g.y1 - g.y0), skin); if (g.zs) m.position.set((g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, g.at); else m.position.set(g.s * g.face, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2); m.rotation.y = g.zs ? (g.zs > 0 ? 0 : PI) : (-g.s * PI) / 2; return m; };
function windows(scene) {
  const map = picture(14, 13, (rect) => { rect(0, 0, 14, 13, 0.9); rect(6, 0, 1, 13, 0.15); rect(0, 6, 14, 1, 0.15); });
  return glass.slice(0, PANES).map((g) => { const m = laid(g, new T.MeshBasicMaterial({ map, color: grey(0.05) })); m.userData.wait = g.wait; scene.add(m); return m; });
}
function sheets(scene) {
  const map = painted(128, 64, (p, w, h) => { p.fillStyle = shade(0.75, 0.03); p.fillRect(0, 0, w, h); for (const [x, wide, v] of [[0.15, 0.2, 0.028], [0.5, 0.06, 0.024], [0.74, 0.1, 0.02]]) { p.fillStyle = shade(0.95, v); p.beginPath(); p.moveTo(w * (x + 0.12), 0); p.lineTo(w * (x + 0.12 + wide), 0); p.lineTo(w * (x + wide - 0.1), h); p.lineTo(w * (x - 0.1), h); p.fill(); } });
  const skin = new T.MeshLambertMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false, emissive: grey(1), emissiveMap: map, emissiveIntensity: 0.03 }); return glass.slice(PANES, CLEAR).map((g) => { const m = laid(g, skin); m.renderOrder = 1; scene.add(m); return m; });
}
/** Every lamp that's hung up, with a tin shade on it. In a match the nearest three light whoever's by them. */
function lamps(scene) {
  const tin = new Batch(), map = picture(32, 32, (rect) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) rect(x, y, 1, 1, max(0, 1 - hypot(x - 15.5, y - 15.5) / 16) ** 1.5); }), lit = HUNG.map(() => 0);
  const all = HUNG.map(([x, y, z]) => {
    tin.rod([x, y + 0.2, z], [x, y + 0.42, z], 0.26, 0.4, { seg: 12, end: 0.3 }); tin.rod([x, y + 0.4, z], [x, y + 0.6, z], 0.018, 0.3, { seg: 4 });
    const bulb = new T.Mesh(new T.SphereGeometry(0.11, 10, 7), new T.MeshBasicMaterial({ color: grey(0.14) })), glow = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false })); bulb.position.set(x, y + 0.13, z); glow.position.copy(bulb.position); glow.scale.setScalar(1.5); glow.visible = false; scene.add(bulb, glow); return { bulb, glow, gone: false };
  });
  for (const [x, z] of POLES) { tin.rod([x, 3.58, z], [x + 0.52, 3.58, z], 0.03, 0.45, { seg: 5 }); tin.rod([x, 3.2, z], [x + 0.3, 3.58, z], 0.02, 0.4, { seg: 4 }); } for (const s of [-1, 1]) { tin.rod([s * 2.2, 2.65, 0], [s * 2.2, 3.5, 0], 0.04, 0.45, { seg: 5 }); tin.rod([s * 2.2, 3.5, 0], [s * 2.2, 3.5, -0.37], 0.03, 0.45, { seg: 5 }); }
  const [hx, hy, hz] = HUNG.at(-1); tin.rod([hx, hy + 0.6, hz], [hx, 15, hz], 0.018, 0.3, { seg: 4 }); for (const [x, , z, o] of [[0, 0, HALL.front, 1], [8, 0, HALL.back, -1], [SHED.x0, 0, -57, 0]]) tin.rod([x, 3.45, z], [x - (o ? 0 : 0.5), o ? 3.5 : 3.1, z + o * 0.55], 0.03, 0.45, { seg: 5 }); // an arm out over each door
  const m = tin.mesh(surfaced(), { cast: false }); m.frustumCulled = false; scene.add(m); const near = Array.from({ length: 3 }, () => { const l = new T.PointLight(0xffffff, 0, 16, 1); scene.add(l); return l; });
  return {
    show(at, back) { all.forEach(({ bulb, glow, gone }, n) => { const v = gone ? 0 : back <= 0 ? 0 : at(1.4 + n * 0.14); lit[n] = v; bulb.visible = !gone; bulb.material.color.setScalar(max(0.14, v)); glow.material.opacity = v * 0.9; glow.visible = v > 0; }); },
    out(n, out) { all[n].gone = out; },
    light(w) {
      const by = w.game && w.power && !w.back ? HUNG.map(([x, y, z, r], n) => [hypot(x - w.x, y - 2 - w.y, z - w.z), n, r]).filter(([d, n]) => d < 32 && lit[n]).sort((a, b) => a[0] - b[0]) : [];
      near.forEach((l, k) => { const at = by[k]; l.intensity = 0; if (!at) return; const [x, y, z, reach] = HUNG[at[1]]; l.position.set(x, y - 0.1, z); l.distance = reach; l.intensity = 4.2 * min(1, (32 - at[0]) / 8); }); // there's snow under it, so it doesn't take much
    },
  };
}
/** Snow off the ground, going by on the wind. It goes with you. With less motion it isn't there. */
function wind(scene) {
  const n = 460, W = 28, H = 8, at = new Float32Array(n * 3), from = Array.from({ length: n }, (_, i) => [speck(i, 1) * W, speck(i, 2) ** 1.7 * H, speck(i, 3) * W, 5 + speck(i, 4) * 5]), g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(at, 3));
  const snow = new T.Points(g, new T.PointsMaterial({ size: 1, sizeAttenuation: false, color: grey(0.42) })); snow.frustumCulled = false; scene.add(snow); const wrap = (v, w) => ((v % w) + w) % w, { x: hx, front, back } = HALL;
  return (w, calm) => { snow.visible = !calm && !(abs(w.x) < hx + 0.4 && w.z < front + 0.4 && w.z > back - 0.4 && !w.back); if (!snow.visible) return; const up = w.back ? 50 : w.y; from.forEach(([x, y, z, fast], i) => { at[i * 3] = w.x - W / 2 + wrap(x + w.time * fast - w.x, W); at[i * 3 + 1] = (up > 2 ? up - 3 : 0) + y + sin(w.time * 1.3 + i) * 0.15; at[i * 3 + 2] = (w.back ? -4 : w.z) - W / 2 + wrap(z + w.time * fast * 0.2 - w.z, W); }); g.attributes.position.needsUpdate = true; };
}

/** The valley, with everywhere you've been in it. It's drawn a fifth of the size and that much nearer, before anything else, which comes to the same thing
 *  and keeps it in reach. Nothing in it hides anything, so it goes in from the far side to the near one. */
const SMALL = 0.2;
const WHERE = { airfield: [-205, 215], hotel: [165, 290], street: [-70, 325], forest: [300, 350], orchard: [85, 400] }; // across, and how far south
function valley(before) {
  const g = new T.Group(), flat = () => ({ at: [], tone: [] }), DOWN = -58; g.scale.setScalar(SMALL);
  const tri = (m, a, b, c, t) => { m.at.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) m.tone.push(t, t, t); }, quad = (m, a, b, c, d, t) => { tri(m, a, b, c, t); tri(m, a, c, d, t); };
  const mesh = (m, order) => { const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(m.at, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(m.tone, 3)); const one = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, depthTest: false, side: T.DoubleSide })); one.renderOrder = order; one.frustumCulled = false; g.add(one); return one; };
  // The land, in rings: flat to the foot of the hill, up the side, and over the edge of the top.
  const land = flat(), N = 120, out = [2100, 1500, 1100, 850, 680, 560, 470, 400, 340, 285, 235, 190, 150, 115, 85, 58, 34, 14, 0], edge = (a) => { const x = sin(a), z = cos(a), k = 1 / max(abs(x) / (EDGE + 5), abs(z) / 60); return [x * k, z * k - 53]; };
  const spot = (r, i) => { const a = (i / N) * PI * 2, [ex, ez] = edge(a), d = out[r], x = ex + sin(a) * d, z = ez + cos(a) * d, y = d > 900 ? DOWN + (d - 900) * 0.035 : DOWN * (1 - exp(-((d / 74) ** 1.5))) - 0.1; return [x, y + (d > 90 ? sin(x / 70) * 2 + sin(z / 53 + 1) * 2 : 0), z]; };
  for (let r = 0; r < out.length - 1; r++) for (let i = 0; i < N; i++) { const p = spot(r, i), t = out[r] < 170 ? 0.05 + speck(i, r) * 0.018 : 0.03 + speck(Math.floor(i / 2), r) * 0.03; quad(land, p, spot(r, i + 1), spot(r + 1, i + 1), spot(r + 1, i), t * (1 - min(0.6, out[r] / 3600))); }
  mesh(land, -1.9);
  // Hedges, the river and the road.
  const lines = flat(), strip = (pts, wide, t) => { for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], l = hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = (-(c[1] - a[1]) / l) * wide, nz = ((c[0] - a[0]) / l) * wide, y = (x, z) => high(x, z) + 0.6; quad(lines, [a[0] + nx, y(...a), a[1] + nz], [c[0] + nx, y(...c), c[1] + nz], [c[0] - nx, y(...c), c[1] - nz], [a[0] - nx, y(...a), a[1] - nz], t); } };
  const high = (x, z) => { const dx = max(0, abs(x) - EDGE - 5), dz = max(0, abs(z + 53) - 60), d = hypot(dx, dz); return (d > 900 ? DOWN + (d - 900) * 0.035 : DOWN * (1 - exp(-((d / 74) ** 1.5)))) + (d > 90 ? sin(x / 70) * 2 + sin(z / 53 + 1) * 2 : 0); };
  for (let i = 0; i < 90; i++) { const x = (speck(i, 1) - 0.5) * 1100, z = 130 + speck(i, 2) * 620, a = speck(i, 3) * 3, l = 40 + speck(i, 4) * 80; strip([[x, z], [x + cos(a) * l, z + sin(a) * l * 0.6]], 1.1, 0.014); }
  const curve = (list, n = 14) => { const v = new T.CatmullRomCurve3(list.map(([x, z]) => new T.Vector3(x, 0, z))).getPoints(n * list.length); return v.map((p) => [p.x, p.z]); };
  strip(curve([[-620, 560], [-330, 470], [-120, 500], [60, 470], [230, 520], [430, 450], [700, 520]]), 7, 0.075);
  const roads = [curve([[0, 9], [6, 60], [44, 110], [20, 170], [-46, 220], [-52, 280], [-70, 325]]), curve([[-46, 220], [-120, 226], [-205, 232]]), curve([[-70, 338], [40, 330], [165, 304]]), curve([[165, 304], [240, 330], [300, 352]]), curve([[-60, 345], [10, 390], [85, 405]])];
  for (const r of roads) strip(r, 2.6, 0.085); mesh(lines, -1.8);
  // Each place, a good deal bigger than it ought to be, so you can tell which is which.
  const dots = [], pools = [], solid = flat(), block = (x, z, w, h, d, t = 0.05, y = high(x, z)) => { const [a, c, e, f] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]; quad(solid, [a, y, e], [c, y, e], [c, y + h, e], [a, y + h, e], t); for (const X of x > 0 ? [a] : [c]) quad(solid, [X, y, e], [X, y, f], [X, y + h, f], [X, y + h, e], t * 0.6); quad(solid, [a, y + h, e], [c, y + h, e], [c, y + h, f], [a, y + h, f], t * 2); };
  const dot = (id, x, y, z, wait = 0, v = 1) => dots.push({ id, x, y, z, wait, v }), near = (list) => list.sort((p, q) => q[1] - p[1]), at = (id, u, v) => [WHERE[id][0] + u, WHERE[id][1] + v];
  const MAKE = {
    orchard() { for (let r = 5; r >= 0; r--) for (let i = 0; i < 11; i++) { const [x, z] = at("orchard", (i - 5) * 9, (r - 2.5) * 11); block(x, z, 4, 5, 3, 0.012); if ((i + r) % 3 === 0) dot("orchard", x, high(x, z) + 6, z, i * 0.04, 0.7); } { const [x, z] = at("orchard", 40, -40); block(x, z, 14, 9, 10); dot("orchard", x - 3, high(x, z) + 5, z - 6); dot("orchard", x + 3, high(x, z) + 5, z - 6); } },
    forest() { near(Array.from({ length: 170 }, (_, i) => [WHERE.forest[0] + (speck(i, 1) - 0.5) * 190, WHERE.forest[1] + (speck(i, 2) - 0.5) * 120, i])).forEach(([x, z, i]) => { const y = high(x, z), h = 13 + speck(i, 3) * 9; tri(solid, [x - 5, y, z], [x + 5, y, z], [x, y + h, z], 0.009 + (i % 4) * 0.004); }); for (let i = 0; i < 12; i++) { const [x, z] = at("forest", -88 + i * 15, -34 + sin(i) * 14); dot("forest", x, high(x, z) + 13, z, i * 0.07); } },
    street() { near(Array.from({ length: 26 }, (_, i) => [WHERE.street[0] - 58 + (i % 13) * 9.6, WHERE.street[1] + (i < 13 ? -9 : 11) + speck(i, 6) * 4, i])).forEach(([x, z, i]) => { const h = 8 + speck(i, 7) * 6, y = high(x, z); block(x, z, 8.8, h, 9, 0.045 + speck(i, 8) * 0.03); for (const u of [-2, 2]) for (const v of [0.4, 0.75]) if (speck(i, u + v * 9) > 0.25) dot("street", x + u, y + h * v, z - 5, speck(i, u) * 0.4, 0.95); }); const [x, z] = at("street", 4, -2); block(x, z, 6, 27, 6, 0.07); dot("street", x, high(x, z) + 23, z - 4); for (let i = 0; i < 12; i++) dot("street", x - 60 + i * 10.4, high(x, z) + 2, z - 13, i * 0.04, 0.8); },
    hotel() { const [x, z] = at("hotel", 0, 0), y = high(x, z); block(x, z, 74, 27, 18, 0.05); for (const s of [-1, 1]) { block(x + s * 34, z - 3, 15, 34, 17, 0.06); tri(solid, [x + s * 34 - 9, y + 34, z - 12], [x + s * 34 + 9, y + 34, z - 12], [x + s * 34, y + 46, z - 5], 0.03); } for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) dot("hotel", x - 36 + i * 8, y + 5 + r * 6, z - 13, 0.03 * ((i * 7 + r * 3) % 11)); },
    airfield() { const [x, z] = at("airfield", 0, 0); quad(solid, [x - 74, high(x - 74, z) + 0.8, z - 6], [x + 74, high(x + 74, z) + 0.8, z - 6], [x + 74, high(x + 74, z) + 0.8, z + 8], [x - 74, high(x - 74, z) + 0.8, z + 8], 0.075); for (const s of [-1, 1]) { block(x + s * 30, z + 28, 28, 13, 20, 0.05); for (let i = 0; i < 4; i++) dot("airfield", x + s * 30 - 9 + i * 6, high(x, z) + 7, z + 17, 0.3); } block(x, z + 24, 8, 25, 8, 0.07); for (const u of [-3, 0, 3]) dot("airfield", x + u, high(x, z) + 23, z + 19); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) dot("airfield", x - 70 + i * 10, high(x - 70 + i * 10, z) + 1.4, z + 1 + s * 7, abs(i - 7) * 0.05, 0.85); },
  };
  for (const id of Object.keys(WHERE).sort((p, q) => WHERE[q][1] - WHERE[p][1])) { const pool = flat(), [x, z] = WHERE[id], y = high(x, z) + 0.5, [w, d] = { street: [86, 34], orchard: [66, 46], hotel: [62, 32], airfield: [96, 42], forest: [104, 54] }[id]; for (let i = 0; i < 26; i++) { const p = (i / 26) * PI * 2, q = ((i + 1) / 26) * PI * 2; tri(pool, [x, y, z], [x + cos(p) * w, y, z + sin(p) * d], [x + cos(q) * w, y, z + sin(q) * d], 1); } const one = mesh(pool, -1.7); one.material.color.setScalar(0.09); pools.push({ id, one }); MAKE[id](); }
  mesh(solid, -1.6);
  // The lamps along the roads, and the farms. They're on nobody's switch but this one.
  roads.forEach((r, k) => { let gone = k ? 16 : 0; for (let i = 1; i < r.length; i++) { const l = hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); gone += l; if (i % 2 === 0) dot("road", r[i][0] + 4, high(...r[i]) + 5, r[i][1], 2.6 + (k ? 1.4 : 0) + (gone / 340) * 1.8, 0.75); } });
  for (let i = 0; i < 46; i++) { const x = (speck(i, 31) - 0.5) * 1200, z = 150 + speck(i, 32) * 640; if (Object.values(WHERE).some(([a, c]) => hypot(a - x, (c - z) * 1.6) < 110)) continue; for (let k = 0; k < 1 + (i % 3); k++) dot("road", x + k * 6, high(x, z) + 3, z + k * 2, 3.6 + speck(i, 33) * 2.6, 0.6 + speck(i, k) * 0.35); }
  // Farms on the sides of the hill you can see from each landing, and the lanes between them.
  LANDINGS.forEach(({ turn }, n) => { let from = null; for (let i = 0; i < 9; i++) { const a = turn + (speck(i, n + 40) - 0.5) * 1.5, d = 330 + i * 62 + speck(i, n + 50) * 40, x = sin(a) * d, z = MAST.z + cos(a) * d, wait = 0.5 + i * 0.28; for (let k = 0; k < 5 + (i % 3) * 2; k++) dot(n, x + (speck(k, i + n * 9) - 0.5) * 46, high(x, z) + 3 + (k % 3) * 2.5, z + (speck(i + n * 9, k) - 0.5) * 26, wait + k * 0.05, 0.6 + speck(i, k) * 0.4); if (from) for (let k = 1; k < 9; k++) { const X = from[0] + ((x - from[0]) * k) / 9, Z = from[1] + ((z - from[1]) * k) / 9 + sin(k) * 6; dot(n, X, high(X, Z) + 5, Z, wait - 0.25 + k * 0.025, 0.55); } from = [x, z]; } });
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(dots.flatMap(({ x, y, z }) => [x, y, z]), 3)); geo.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(dots.length * 3), 3));
  const lights = new T.Points(geo, new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, depthTest: false, alphaTest: 0.5 })); lights.renderOrder = -1.5; lights.frustumCulled = false; g.add(lights);
  let was = -1;
  return { g, wake(back, up) { const now = back + up.reduce((sum, t, i) => sum + min(t, 5) + i * 0.001, 0); if (now === was || (was > 9 && back > 9)) return; was = back > 9 ? back : now; const { color } = geo.attributes; dots.forEach(({ id, wait, v }, i) => { const on = id === "road" ? back > wait : typeof id === "number" ? (up[id] ?? 0) > wait : before.includes(id), k = on ? v : 0.012; color.setXYZ(i, k, k, k); }); color.needsUpdate = true; for (const { id, one } of pools) { const on = before.includes(id); one.visible = on; one.material.color.setScalar(on ? 0.12 : 0); } } };
}
