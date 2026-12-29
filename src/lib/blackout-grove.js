// The orchard as it's seen. Everything solid is exactly where blackout-orchard.js has it; the rest is only for looking at.
import * as T from "three";
import { HIVES, HOUSE, NORTH, ROWS, SCARE, STUMP, SWITCH, TANK, boxes, trees } from "./blackout-orchard.js";
import { BARK, BRICK, Batch, CLOTH, FROST, PLANK, PLASTER, SHOPS, SLAB, SLAT, SLATE, STONE, TIN, grey, picture, surfaced } from "./blackout-make.js";
import { crate, sack, sky } from "./blackout-town.js";
const { PI, abs, cos, hypot, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const HANG = 2.78; // how high the pickers' lamps are strung

export function buildOrchard(scene) {
  SHOPS.value = 0;
  const b = new Batch();
  edges(b); left(b); wall(b); shed(b); tank(b); yard(b); farm(b);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  // The trees go in a few lots, so the ones behind you needn't be drawn.
  const lots = new Map(); for (const t of trees) { const k = Math.floor(-t.z / 19); if (!lots.has(k)) lots.set(k, new Batch()); tree(lots.get(k), t); }
  for (const lot of lots.values()) { const m = lot.mesh(surfaced()); m.geometry.computeBoundingSphere(); scene.add(m); }
  const g = new Batch(); floor(g); const ground = g.mesh(surfaced(), { cast: false }); ground.frustumCulled = false; scene.add(ground);
  const strung = lights(scene), panes = windows(scene);
  // The lever, and the wheel that goes round once there's power.
  const lever = new T.Group(); lever.position.set(SWITCH.x + 0.22, 1.28, SWITCH.z + 0.03); lever.add(new Batch().rod([0, 0, 0], [0, 0.34, 0.06], 0.022, 0.4).rod([0, 0.3, 0.05], [0, 0.44, 0.075], 0.04, 1.3).mesh(surfaced())); scene.add(lever);
  const wheel = new T.Group(); wheel.position.set(-1.12, 1.35, -107); const w = new Batch();
  for (let i = 0; i < 18; i++) { const a = i * PI / 9, c = (i + 1) * PI / 9; w.rod([0, cos(a) * 1.05, sin(a) * 1.05], [0, cos(c) * 1.05, sin(c) * 1.05], 0.1, 0.62, { seg: 6 }); } for (let i = 0; i < 6; i++) { const a = i * PI / 3; w.rod([0, 0, 0], [0, cos(a) * 1.0, sin(a) * 1.0], 0.05, 0.42, { seg: 5 }); } w.rod([-0.3, 0, 0], [0.16, 0, 0], 0.14, 0.75, { seg: 8 });
  wheel.add(w.mesh(surfaced())); scene.add(wheel);
  // The pressure, on a dial you can read from anywhere in the house, and the light there is under the trees that the pump has lit.
  const dial = new Batch(), needle = new T.Group(), DIAL = [-0.35, 2.85, HOUSE.back + 0.36]; dial.rod(DIAL, [DIAL[0], DIAL[1], DIAL[2] + 0.1], 0.62, 0.3, { seg: 20 }); dial.rod([DIAL[0], DIAL[1], DIAL[2] + 0.1], [DIAL[0], DIAL[1], DIAL[2] + 0.12], 0.54, 1, { seg: 20 });
  for (let i = 0; i <= 8; i++) { const a = -2.2 + i * 0.55; dial.mid(DIAL[0] + sin(a) * 0.45, DIAL[1] + cos(a) * 0.45, DIAL[2] + 0.125, i % 2 ? 0.02 : 0.035, i % 2 ? 0.07 : 0.12, 0.01, 0.04, 0, 0, 0, -a); } scene.add(dial.mesh(surfaced(), { cast: false }));
  { const n = new T.Mesh(new T.BoxGeometry(0.05, 0.42, 0.02).translate(0, 0.17, 0), new T.MeshBasicMaterial({ color: grey(0.02) })); needle.add(n); needle.position.set(DIAL[0], DIAL[1], DIAL[2] + 0.14); scene.add(needle); }
  const under = [[0, -86, 1], [-13, -80, 1], [13, -80, 1], [0, -62, 2]].map(([x, z, n]) => { const light = new T.PointLight(0xffffff, 0, 26, 1); light.position.set(x, 3.4, z); scene.add(light); return { light, n }; });
  let spin = 0, quick = 0, shownStage = 0, sinceStage = 0;
  return {
    /** The pump, while it's what you're there for. */
    tick(w, dt, calm) {
      const p = w.pump; if (!p) return;
      if (p.stage !== shownStage) { shownStage = p.stage; sinceStage = 0; } sinceStage += dt;
      quick += ((p.on || w.back ? 2 + p.full * 4 : w.atPump ? w.use * 1.2 : 0) - quick) * (1 - Math.exp(-dt * (p.on ? 1.2 : 0.7))); spin -= quick * dt * (calm ? 0.12 : 1); wheel.rotation.x = spin;
      needle.rotation.z = 2.2 - p.full * 4.4 + (p.on && !calm ? sin(w.time * 23) * 0.025 : 0);
      if (!p.stage) { for (const { light } of under) light.intensity = 0; return; }
      const edge = w.place.litTo(p.stage), was = w.place.litTo(p.stage - 1), run = calm ? 1 : min(1, sinceStage / 1.1), far = was + (edge - was) * run, on = (z) => (z < far ? 1 : 0), since = w.back ? w.time - w.back : 0;
      strung.bulbs.forEach(({ m, z }) => { if (!w.back) m.material.color.setScalar(max(0.17, on(z))); else if (on(z)) m.material.color.setScalar(1); }); strung.glow.visible = true;
      { const { position, color } = strung.glow.geometry.attributes; for (let i = 0; i < position.count; i++) { const v = on(position.getZ(i)) * 0.95; if (v || !w.back) color.setXYZ(i, v, v, v); } color.needsUpdate = since < 7; }
      for (const { light, n } of under) light.intensity = p.stage >= n ? 9 * (p.stage > n ? 1 : run) * max(0, 1 - since / 2.5) : 0;
    },
    ...sky(scene), lever,
    moon: { from: [30, 46, -14], at: [0, 0, -56], reach: 62, far: 150 }, fog: [0.018, 22, 118],
    /** The power coming back: the pump first, then a lamp at a time all the way down to the gate. */
    wake({ back, calm }) {
      const on = (z, i = 0) => { const t = back - (0.7 + (z - NORTH) * 0.035 + (i % 4) * 0.05); return t <= 0 ? 0 : t < 0.07 || (t > 0.14 && t < 0.19 && !calm) ? 0.5 : 1; };
      strung.bulbs.forEach(({ m, z }, i) => m.material.color.setScalar(max(0.17, on(z, i))));
      strung.glow.visible = back > 0;
      if (back > 0 && back < 7) { const { position, color } = strung.glow.geometry.attributes; for (let i = 0; i < position.count; i++) { const v = on(position.getZ(i), Math.floor(i / 3)) * 0.95; color.setXYZ(i, v, v, v); } color.needsUpdate = true; }
      strung.pools.material.opacity = min(0.26, max(0, back - 1.4) * 0.1); strung.pools.visible = back > 1.4;
      panes.forEach((m, i) => m.material.color.setScalar(max(0.05, on(m.position.z, i) * 0.95)));
      wheel.rotation.x = back > 0 ? -(calm ? 0.4 : min(back, 3) ** 2 * 0.7 + max(0, back - 3) * 4.2) : 0;
    },
  };
}

/** An old apple tree, cut every winter to an open cup, so the limbs go out before they go up. */
function tree(b, { x, z, r, turn }) {
  const s = (k) => speck(x * 3.1 + k, z * 1.7), up = 1.35 + s(1) * 0.35, lx = (s(2) - 0.5) * 0.24, lz = (s(3) - 0.5) * 0.24, top = [x + lx, up, z + lz];
  b.rod([x, -0.02, z], [x + lx * 0.3, 0.3, z + lz * 0.3], r * 1.35, 0.44, { end: 0.8, seg: 8, pat: BARK }); b.rod([x + lx * 0.3, 0.28, z + lz * 0.3], top, r * 1.08, 0.46, { end: 0.82, seg: 8, pat: BARK });
  const limbs = 4 + (s(4) > 0.5 ? 1 : 0);
  for (let i = 0; i < limbs; i++) {
    const a = turn + (i * PI * 2) / limbs + (s(i + 5) - 0.5) * 0.7, out = 0.75 + s(i + 11) * 0.35, rise = 0.5 + s(i + 17) * 0.35, m = [top[0] + cos(a) * out, up + rise, top[2] + sin(a) * out];
    b.rod([top[0], up - 0.1, top[2]], m, r * 0.62, 0.46, { end: 0.7, seg: 6, pat: BARK });
    const a2 = a + (s(i + 23) - 0.5) * 0.8, tip = [m[0] + cos(a2) * 0.65, m[1] + 0.85 + s(i + 29) * 0.4, m[2] + sin(a2) * 0.65]; b.rod(m, tip, r * 0.42, 0.5, { end: 0.55, seg: 5, pat: BARK });
    for (let k = 0; k < 5; k++) { // and the year's new shoots, straight up out of them
      const from = k < 2 ? m : k < 4 ? [(m[0] + tip[0]) / 2, (m[1] + tip[1]) / 2, (m[2] + tip[2]) / 2] : tip, c = a2 + (s(i * 7 + k + 31) - 0.5) * 3.4, long = 0.55 + s(i * 7 + k + 41) * 0.6, end = [from[0] + cos(c) * long * 0.62, from[1] + long * 0.8, from[2] + sin(c) * long * 0.62];
      b.rod(from, end, 0.036, 0.56, { end: 0.4, seg: 3 }); if (k % 2) b.rod([(from[0] + end[0]) / 2, (from[1] + end[1]) / 2, (from[2] + end[2]) / 2], [end[0] + cos(c + 1.4) * 0.3, end[1] + 0.12, end[2] + sin(c + 1.4) * 0.3], 0.024, 0.58, { end: 0.4, seg: 3 });
    }
  }
}
function floor(b) {
  const flat = (x0, x1, z0, z1, y, tone, pat = FROST) => b.box(x0, x1, y - 0.1, y, z0, z1, tone, pat);
  flat(-60, 60, NORTH - 30, 40, 0, 0.62); // frost on grass, and two wheel tracks up the middle
  for (let i = 0; i < 28; i++) for (const s of [-1, 1]) { const z = -i * 3.05, o = 0.82 + (speck(i, s) - 0.5) * 0.08; flat(s * o - 0.2, s * o + 0.2, z - 3.06, z, 0.006, 0.27 + speck(i, s + 5) * 0.06, SLAB); }
  flat(-5.4, 9, -99.6, -86, 0.008, 0.36, SLAB); flat(-HOUSE.x, HOUSE.x, HOUSE.back, HOUSE.front, 0.012, 0.5, SLAB); flat(16.6, 24, -58, -51, 0.01, 0.42, PLANK);
  for (const x of ROWS) for (let i = 0; i < 84; i++) { // the grass is left long along the rows, where the mower can't get
    const z = -5 - i * 0.92 - speck(i, x) * 0.5, X = x + (speck(i, x + 1) - 0.5) * 1.1; if (z > -47.5 && z < -41) continue; if (X > 16 && z < -50 && z > -59) continue;
    for (let k = 0; k < 3; k++) { const h = 0.14 + speck(i * 3 + k, x) * 0.2; b.cut([[-0.05, 0], [0.05, 0], [(k - 1) * 0.09, h]], X + k * 0.07, X + k * 0.07 + 0.012, z, k % 2 ? "x" : "x", 0.6 + speck(i, k) * 0.25); }
  }
  for (let i = 0; i < 120; i++) { const x = ROWS[i % 8] + (speck(i, 2) - 0.5) * 3.4, z = -7 - speck(i, 3) * 74; if (z < -41 && z > -47) continue; b.mid(x, 0.04, z, 0.08, 0.075, 0.08, i % 5 ? 0.3 : 0.75, 0, 0, speck(i) * 3); } // windfalls
}
function edges(b) {
  for (const q of boxes) if (q.kind === "hedge") {
    b.box(q.x0, q.x1, 0, q.y1 - 0.25, q.z0, q.z1, 0.25, FROST);
    const long = max(q.x1 - q.x0, q.z1 - q.z0), across = q.x1 - q.x0 > q.z1 - q.z0, [mx, mz] = [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2], s = across ? (mz > -50 ? -1 : 1) : mx > 0 ? -1 : 1, half = across ? (q.z1 - q.z0) / 2 : (q.x1 - q.x0) / 2;
    const at = (t, o) => (across ? [mx + t * long, mz + o] : [mx + o, mz + t * long]);
    for (let i = 0, n = Math.round(long / 0.3); i < n; i++) { // laid hawthorn: rough on top, and all twigs
      const t = (i + 0.5) / n - 0.5, [x, z] = at(t, (speck(i, 5) - 0.5) * 0.6), y = q.y1 - 0.26, w = 0.3 + speck(i, 6) * 0.3; b.mid(x, y, z, w, 0.22 + speck(i, 3) * 0.3, w, 0.25 + speck(i, 7) * 0.1, FROST, 0, speck(i, 9) * 3, 0);
      const [x1, z1] = at(t + ((speck(i, 15) - 0.5) * 0.5) / long, (speck(i, 14) - 0.5) * 0.7); b.rod([x, y, z], [x1, y + 0.35 + speck(i, 12) * 0.4, z1], 0.022, 0.4, { end: 0.4, seg: 3 });
      const lo = 0.1 + speck(i, 11) * 1.5, [fx, fz] = at(t, s * (half + 0.01)), [gx, gz] = at(t + ((speck(i, 13) - 0.5) * 1.4) / long, s * (half + 0.05 + speck(i, 16) * 0.1)); b.rod([fx, lo, fz], [gx, lo + 0.5 + speck(i, 17) * 0.4, gz], 0.03, 0.3 + speck(i, 18) * 0.2, { end: 0.5, seg: 3 });
    }
  }
  // The gate, shut behind you.
  for (const x of [-1.8, 1.8]) { b.box(x - 0.12, x + 0.12, 0, 1.75, 0.28, 0.52, 0.5, PLANK); b.box(x - 0.15, x + 0.15, 1.75, 1.82, 0.25, 0.55, 0.8); }
  for (const y of [0.25, 0.55, 0.85, 1.15, 1.42]) b.box(-1.68, 1.68, y, y + 0.11, 0.37, 0.43, 0.62, PLANK); b.mid(0, 0.84, 0.35, 3.5, 0.09, 0.04, 0.55, PLANK, 0, 0, 0.33); b.box(-0.5, 0.5, 0.9, 1.2, 0.3, 0.33, 0.9); for (const [x, w] of [[-0.36, 0.12], [-0.18, 0.2], [0.08, 0.1], [0.24, 0.16]]) b.box(x, x + w, 1.02, 1.08, 0.29, 0.3, 0.08);
}
const apples = (b, x0, x1, z0, z1, y) => { for (let x = x0 + 0.07; x < x1; x += 0.13) for (let z = z0 + 0.07; z < z1; z += 0.13) { const s = speck(x * 9, z * 9); if (s > 0.2) b.mid(x, y + s * 0.045, z, 0.1, 0.09, 0.1, 0.42 + speck(z * 7, x) * 0.5, 0, 0, s * 3); } };
function ladder(b, x, z, tx, tz, high) { // leaning, narrow at the top
  const [dx, dz] = [tx - x, tz - z], d = hypot(dx, dz) || 1, [px, pz] = [-dz / d, dx / d], at = (t, s) => [x + dx * t + px * s * (0.26 - t * 0.16), high * t, z + dz * t + pz * s * (0.26 - t * 0.16)];
  for (const s of [-1, 1]) b.rod(at(0, s), at(1, s), 0.028, 0.72, { seg: 5 }); for (let i = 1; i < 9; i++) b.rod(at(i / 9, -1), at(i / 9, 1), 0.018, 0.66, { seg: 4 });
}
function left(b) {
  for (const q of boxes) if (q.kind === "wood" && q.z0 > -100 && !(q.x0 > 22 && q.z0 < -50 && q.z0 > -56)) {
    const wide = q.x1 - q.x0, deep = q.z1 - q.z0, rows = Math.round(q.y1 / 0.575), h = q.y1 / rows, nx = Math.round(wide / 1.2), nz = Math.round(deep / 1.2);
    for (let r = 0; r < rows; r++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) crate(b, q.x0 + (i * wide) / nx, q.x0 + ((i + 1) * wide) / nx, r * h, (r + 1) * h, q.z0 + (k * deep) / nz, q.z0 + ((k + 1) * deep) / nz, 0.42 + speck(i + r * 2, q.z0 + k) * 0.18);
    apples(b, q.x0 + 0.08, q.x1 - 0.08, q.z0 + 0.08, q.z1 - 0.08, q.y1 - 0.02);
  }
  // The cart, loaded and never taken in.
  b.box(0.5, 2.5, 0.62, 0.74, -22.4, -18.6, 0.5, PLANK); for (const x of [0.5, 2.44]) for (const y of [0.82, 1.08]) b.box(x, x + 0.06, y, y + 0.16, -22.4, -18.6, 0.66, PLANK); for (const z of [-22.4, -18.66]) for (const y of [0.82, 1.08]) b.box(0.5, 2.5, y, y + 0.16, z, z + 0.06, 0.62, PLANK);
  for (let i = 0; i < 3; i++) for (const x of [0.62, 1.54]) crate(b, x, x + 0.86, 0.76, i === 1 ? 1.75 : 1.4, -22.25 + i * 1.22, -21.15 + i * 1.22, 0.5); apples(b, 0.66, 2.36, -22.2, -21.2, 1.38); apples(b, 0.66, 2.36, -21, -20, 1.73); apples(b, 0.66, 2.36, -19.8, -18.8, 1.38);
  for (const x of [0.42, 2.58]) for (const z of [-21.5, -19.5]) { b.rod([x - 0.06, 0.45, z], [x + 0.06, 0.45, z], 0.45, 0.14, { seg: 14 }); b.rod([x - 0.075, 0.45, z], [x + 0.075, 0.45, z], 0.33, 0.55, { seg: 14 }); b.rod([x - 0.09, 0.45, z], [x + 0.09, 0.45, z], 0.1, 0.2, { seg: 8 }); } b.box(0.6, 2.4, 0.42, 0.62, -22, -19, 0.16); b.rod([1.5, 0.5, -18.6], [1.5, 0.08, -16.9], 0.05, 0.4, { seg: 6 });
  // Bees, asleep.
  for (const { x, z } of HIVES) { for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(x + i * 0.28 - 0.035, x + i * 0.28 + 0.035, 0, 0.24, z + j * 0.28 - 0.035, z + j * 0.28 + 0.035, 0.45); b.box(x - 0.36, x + 0.42, 0.22, 0.28, z - 0.36, z + 0.36, 0.7, PLANK); b.box(x - 0.32, x + 0.32, 0.28, 0.62, z - 0.32, z + 0.32, 0.95, PLANK); b.box(x - 0.33, x + 0.33, 0.62, 0.66, z - 0.33, z + 0.33, 0.5); b.box(x - 0.31, x + 0.31, 0.66, 0.98, z - 0.31, z + 0.31, 0.88, PLANK); b.box(x - 0.38, x + 0.38, 0.98, 1.08, z - 0.38, z + 0.38, 0.6, TIN); b.box(x + 0.32, x + 0.33, 0.3, 0.35, z - 0.14, z + 0.14, 0.04); b.mid(x, 1.12, z, 0.24, 0.09, 0.18, 0.45, STONE, 0, z); }
  // The one that came down.
  b.rod([STUMP.x, 0, STUMP.z], [STUMP.x, 0.46, STUMP.z], 0.31, 0.42, { end: 0.9, seg: 9, pat: BARK }); b.rod([STUMP.x, 0.46, STUMP.z], [STUMP.x, 0.5, STUMP.z], 0.27, 0.95, { seg: 9 }); b.rod([9.3, 0.31, -26.8], [13.4, 0.36, -26.8], 0.29, 0.44, { end: 0.62, seg: 8, pat: BARK }); b.rod([9.28, 0.31, -26.8], [9.32, 0.31, -26.8], 0.25, 0.95, { seg: 8 });
  for (let i = 0; i < 9; i++) { const x = 11.6 + i * 0.25, a = i * 2.4; b.rod([x, 0.36, -26.8], [x + 0.7, 0.5 + abs(sin(a)) * 0.95, -26.8 + cos(a) * 0.95], 0.05, 0.5, { end: 0.4, seg: 4, pat: BARK }); }
  // Ladders where they were left, and the baskets under them.
  ladder(b, -8, -13.2, -8.7, -14, 2.5); ladder(b, 4.1, -37.2, 3.3, -37.9, 2.5); ladder(b, -4.2, -67.4, -3.3, -68, 2.5); ladder(b, 14, -61.2, 14.7, -62, 2.5);
  for (const [x, z] of [[-7.6, -13.9], [4.5, -36.6], [-4.7, -68.2], [13.6, -62.4], [-0.6, -8.2]]) { b.rod([x, 0, z], [x, 0.3, z], 0.19, 0.62, { end: 1.25, seg: 9, pat: SLAT }); apples(b, x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0.27); for (let k = 0; k < 6; k++) { const a = k * PI / 6, c = a + PI / 6; b.rod([x + cos(a) * 0.23, 0.3 + sin(a) * 0.24, z], [x + cos(c) * 0.23, 0.3 + sin(c) * 0.24, z], 0.014, 0.6, { seg: 4 }); } }
  // Somebody's old coat and hat, on a pole. He's been here longer than any of them.
  { const { x, z } = SCARE; b.rod([x, 0, z], [x, 1.75, z], 0.045, 0.5, { seg: 6 }); b.rod([x - 0.72, 1.36, z], [x + 0.72, 1.3, z], 0.035, 0.5, { seg: 5 }); b.rod([x, 0.72, z], [x, 1.42, z], 0.27, 0.3, { end: 0.75, seg: 8, flat: 0.7, pat: CLOTH }); for (const s of [-1, 1]) { b.rod([x + s * 0.12, 1.36, z], [x + s * 0.6, 1.31, z], 0.09, 0.3, { seg: 6, pat: CLOTH }); for (let k = 0; k < 4; k++) b.rod([x + s * 0.6, 1.32, z], [x + s * 0.76, 1.25 + k * 0.05, z + (k - 1.5) * 0.04], 0.012, 0.95, { seg: 3 }); }
    b.rod([x, 1.44, z], [x, 1.72, z], 0.13, 0.85, { seg: 8, pat: CLOTH }); b.rod([x, 1.69, z], [x, 1.72, z], 0.27, 0.55, { seg: 10 }); b.rod([x, 1.72, z], [x, 1.88, z], 0.15, 0.55, { end: 0.75, seg: 8 }); b.box(x - 0.2, x + 0.2, 1.4, 1.47, z - 0.13, z + 0.13, 0.9, CLOTH); for (const s of [-1, 1]) b.box(x + s * 0.05 - 0.015, x + s * 0.05 + 0.015, 1.6, 1.63, z + 0.12, z + 0.14, 0.04); }
  sack(b, 3.1, -21.6, 0.24, 0.5); sack(b, 3.35, -21, 0.2, 0.55);
}
function wall(b) {
  for (const q of boxes) if (q.kind === "stone") {
    b.box(q.x0, q.x1, 0, q.y1 - 0.14, q.z0 + 0.04, q.z1 - 0.04, 0.5, STONE); for (let x = q.x0, i = 0; x < q.x1 - 0.05; i++) { const w = min(0.26 + speck(i, q.x0) * 0.16, q.x1 - x); b.mid(x + w / 2, q.y1 - 0.07, (q.z0 + q.z1) / 2, w * 0.9, 0.22 + speck(i, 4) * 0.07, 0.56, 0.55 + speck(i, 6) * 0.25, 0, 0, 0, (speck(i, 8) - 0.5) * 0.3); x += w; }
    if (q.z1 < -60) continue; for (const [x, s] of [[q.x0, -1], [q.x1, 1]]) if (abs(x) < 26) for (let i = 0; i < 9; i++) b.mid(x + s * speck(i, x) * 1.1, 0.09, -44.2 + (speck(i, x + 2) - 0.5) * 1.5, 0.3, 0.2, 0.26, 0.45 + speck(i) * 0.25, 0, 0.3, speck(i, 9) * 3, 0.2); // what fell
  }
}
function shed(b) {
  for (const q of boxes) if (q.kind === "shed") b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.46, PLANK);
  b.box(16.4, 24.2, 2.8, 2.95, -58.4, -50.8, 0.28, PLANK); const tilt = Math.atan2(1.3, 3.8), long = hypot(3.8, 1.3); for (const s of [-1, 1]) b.mid(20.3 + s * 2.05, 3.58, -54.6, long + 0.35, 0.08, 8, 0.3, TIN, 0, 0, -s * tilt); for (const z of [-58.3, -50.95]) b.cut([[16.5, 2.94], [20.3, 4.25], [24.1, 2.94]], z, z + 0.12, 0, "x", 0.42, PLANK);
  for (const [x0, x1, z] of [[18.1, 18.25, -51], [20.35, 20.5, -51]]) b.box(x0, x1, 0, 2.3, z - 0.24, z + 0.05, 0.75); b.box(18.1, 20.5, 2.2, 2.34, -51.24, -50.94, 0.75); for (const z of [-55.05, -52.7]) b.box(16.55, 16.86, 0, 2.3, z, z + 0.14, 0.75); b.box(16.55, 16.86, 2.2, 2.34, -55.05, -52.56, 0.75);
  b.box(19.4, 22.2, 0.92, 1.0, -56, -55, 0.7, PLANK); for (const x of [19.5, 22]) for (const z of [-55.9, -55.2]) b.box(x, x + 0.1, 0, 0.92, z, z + 0.1, 0.4); b.box(19.5, 22.1, 0.25, 0.3, -55.9, -55.1, 0.45, PLANK);
  b.rod([19.9, 1, -55.6], [19.9, 1.16, -55.6], 0.09, 0.75, { seg: 9 }); for (const x of [21.4, 21.65]) b.rod([x, 1, -55.3], [x, 1.1, -55.3], 0.045, 0.95, { seg: 8 }); // a teapot and two cups, still out
  for (const y of [0.05, 0.62, 1.19, 1.7]) b.box(22.6, 23.7, y, y + 0.05, -54.6, -52, 0.62, PLANK); for (const z of [-54.6, -53.3, -52.06]) b.box(22.6, 23.7, 0, 1.75, z, z + 0.06, 0.45, PLANK); for (const y of [0.67, 1.24]) apples(b, 22.7, 23.6, -54.5, -52.1, y + 0.03);
  for (let i = 0; i < 4; i++) { b.rod([17.4 + i * 0.5, 2.2, -57.95], [17.4 + i * 0.5, 2.3, -57.8], 0.02, 0.3, { seg: 4 }); if (i !== 2) b.rod([17.4 + i * 0.5, 1.3, -57.9], [17.4 + i * 0.5, 2.2, -57.88], 0.15, 0.3 + i * 0.14, { end: 0.5, seg: 7, flat: 0.5, pat: CLOTH }); }
}
function tank(b) {
  const { x, z, r } = TANK; for (const i of [-1, 1]) for (const j of [-1, 1]) b.rod([x + i * 1.72, 0, z + j * 1.72], [x + i * 1.5, 4, z + j * 1.5], 0.12, 0.42, { seg: 6 });
  for (const s of [-1, 1]) { b.rod([x - 1.7, 0.6, z + s * 1.66], [x + 1.55, 3.5, z + s * 1.55], 0.035, 0.36, { seg: 4 }); b.rod([x + s * 1.66, 3.5, z - 1.55], [x + s * 1.6, 0.6, z + 1.7], 0.035, 0.36, { seg: 4 }); }
  b.box(x - 2.1, x + 2.1, 3.92, 4.08, z - 2.1, z + 2.1, 0.45, PLANK); b.rod([x, 4.08, z], [x, 6.4, z], r, 0.6, { seg: 14, pat: PLANK }); for (const y of [4.4, 5.2, 6]) b.rod([x, y, z], [x, y + 0.07, z], r * 1.02, 0.25, { seg: 14 }); b.rod([x, 6.4, z], [x, 7.5, z], r * 1.12, 0.3, { end: 0.04, seg: 14, pat: SLATE }); b.rod([x, 0, z], [x, 4, z], 0.11, 0.3, { seg: 8 });
  for (let i = 0; i < 10; i++) b.rod([x + 2.02, 0.4 + i * 0.45, z - 0.2], [x + 2.02, 0.4 + i * 0.45, z + 0.2], 0.015, 0.6, { seg: 4 }); for (const o of [-0.2, 0.2]) b.rod([x + 2.02, 0, z + o], [x + 2.02, 5.4, z + o], 0.02, 0.6, { seg: 4 });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; b.rod([x + cos(a) * 1.7, 3.94, z + sin(a) * 1.7], [x + cos(a) * 1.7, 3.6 - speck(i, 2) * 0.35, z + sin(a) * 1.7], 0.035, 1.1, { end: 0.05, seg: 4 }); } // it leaks, so there's ice
}
function yard(b) {
  for (const q of boxes) if (q.kind === "logs") for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r > 2 ? 1 : 0); i++) { const y = 0.16 + r * 0.29, z = q.z0 + 0.14 + i * 0.25 + (r % 2) * 0.08; b.rod([q.x0 + speck(i, r) * 0.2, y, z], [q.x1 - speck(r, i) * 0.2, y, z], 0.155, 0.4, { seg: 7, pat: BARK }); for (const x of [q.x0 + speck(i, r) * 0.2, q.x1 - speck(r, i) * 0.2]) b.rod([x - 0.01, y, z], [x + 0.01, y, z], 0.13, 0.9, { seg: 7 }); }
  // The tractor. It wouldn't start, so nobody took it.
  b.box(6, 7, 0.75, 1.3, -93.5, -91.7, 0.66); b.box(6.04, 6.96, 0.8, 1.24, -93.56, -93.5, 0.2, SLAT); for (const x of [6.12, 6.72]) b.box(x, x + 0.16, 0.95, 1.12, -93.62, -93.55, 1.1); b.rod([6.75, 1.3, -92.6], [6.75, 2.15, -92.6], 0.045, 0.3, { seg: 6 }); b.box(5.95, 7.05, 0.5, 0.85, -91.9, -90.3, 0.4); b.box(6.2, 6.8, 1.0, 1.1, -90.9, -90.4, 0.3); b.box(6.2, 6.8, 1.1, 1.5, -90.42, -90.34, 0.3); b.rod([6.5, 1.0, -91.7], [6.5, 1.5, -91.35], 0.025, 0.3, { seg: 5 }); b.mid(6.5, 1.52, -91.34, 0.42, 0.03, 0.42, 0.15, 0, 0.6);
  for (const x of [5.72, 7.28]) { b.rod([x - 0.16, 0.72, -90.9], [x + 0.16, 0.72, -90.9], 0.72, 0.13, { seg: 16 }); b.rod([x - 0.18, 0.72, -90.9], [x + 0.18, 0.72, -90.9], 0.4, 0.7, { seg: 12 }); b.rod([x - 0.1, 0.4, -93], [x + 0.1, 0.4, -93], 0.4, 0.13, { seg: 14 }); b.rod([x - 0.12, 0.4, -93], [x + 0.12, 0.4, -93], 0.2, 0.7, { seg: 10 }); b.box(x - 0.2, x + 0.2, 1.46, 1.52, -91.6, -90.3, 0.6); }
  // The big pipe.
  const pipe = (p, q) => { b.rod(p, q, 0.42, 0.5, { seg: 12 }); const d = hypot(q[0] - p[0], q[2] - p[2]), n = Math.floor(d / 2.6); for (let i = 0; i <= n; i++) { const t = n ? i / n : 0, m = [p[0] + (q[0] - p[0]) * t, 0.6, p[2] + (q[2] - p[2]) * t], u = [(q[0] - p[0]) / d * 0.05, 0, (q[2] - p[2]) / d * 0.05]; b.rod([m[0] - u[0], 0.6, m[2] - u[2]], [m[0] + u[0], 0.6, m[2] + u[2]], 0.52, 0.72, { seg: 12 }); b.mid(m[0], 0.12, m[2], 0.7, 0.24, 0.7, 0.4, STONE); } };
  pipe([-27, 0.6, -93], [-7.8, 0.6, -93]); pipe([-7.8, 0.6, -93], [-7.8, 0.6, -102]); pipe([-7.8, 0.6, -102], [-6, 0.6, -102]);
  // The pump house.
  const { x, front, back, high } = HOUSE; for (const q of boxes) if (q.kind === "brick") b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.5, BRICK);
  b.box(-x, x, high, high + 0.2, back, front, 0.3, PLASTER); b.box(-x - 0.12, x + 0.12, high - 0.1, high + 0.12, front, front + 0.14, 0.8, STONE); for (const s of [-1, 1]) b.box(s * x, s * (x + 0.14), high - 0.1, high + 0.12, back, front, 0.75, STONE);
  { const mid = (front + back) / 2, run = (front - back) / 2 + 0.3, up = 2.5, tilt = Math.atan2(up, x + 0.3), long = hypot(x + 0.3, up); for (const s of [-1, 1]) b.mid(s * (x + 0.3) / 2, high + 0.16 + up / 2, mid, long, 0.12, run * 2, 0.3, SLATE, 0, 0, -s * tilt); for (const z of [front - 0.35, back]) b.cut([[-x, high + 0.1], [0, high + up], [x, high + 0.1]], z, z + 0.35, 0, "x", 0.5, BRICK); b.box(-0.16, 0.16, high + up + 0.1, high + up + 0.26, back - 0.3, front + 0.3, 0.45); }
  b.rod([0, high + 1.25, front - 0.02], [0, high + 1.25, front + 0.03], 0.52, 0.85, { seg: 16 }); b.rod([0, high + 1.25, front], [0, high + 1.25, front + 0.05], 0.4, 0.06, { seg: 16 }); // a round window, up in the end
  b.box(-1.95, 1.95, 3, 3.24, front - 0.02, front + 0.08, 0.85, STONE); for (const s of [-1, 1]) { b.box(s * 1.7, s * 1.92, 0, 3, front, front + 0.06, 0.75, STONE); b.box(s * 1.98, s * 3.5, 0.08, 2.92, front + 0.1, front + 0.18, 0.42, PLANK); for (const y of [0.4, 2.3]) b.box(s * 1.98, s * 3.4, y, y + 0.14, front + 0.18, front + 0.21, 0.24); }
  b.rod([-3.9, high, -103], [-3.9, 8.4, -103], 0.5, 0.42, { end: 0.85, seg: 10, pat: BRICK }); b.rod([-3.9, 8.4, -103], [-3.9, 8.6, -103], 0.52, 0.65, { seg: 10 });
  // Inside: the pump, its gauges, somebody's chair, and the switch.
  b.box(-4.4, -1.4, 0, 0.25, -108.6, -105.4, 0.4, STONE); b.rod([-4.1, 0.85, -107], [-2.3, 0.85, -107], 0.55, 0.5, { seg: 14 }); for (const o of [-4.1, -3.2, -2.35]) b.rod([o - 0.04, 0.85, -107], [o + 0.04, 0.85, -107], 0.62, 0.72, { seg: 14 }); b.box(-2.3, -1.45, 0.25, 1.05, -107.5, -106.5, 0.44); b.box(-1.36, -1.02, 0, 0.6, -107.2, -106.8, 0.34, STONE); b.rod([-3.2, 1.3, -107], [-3.2, 3.6, -107], 0.13, 0.55, { seg: 8 }); b.rod([-3.2, 3.6, -107], [-5.7, 3.6, -107], 0.13, 0.55, { seg: 8 }); b.rod([-3.6, 0.6, -105.4], [-3.6, 0.6, -103], 0.2, 0.5, { seg: 9 }); b.rod([-3.6, 0.6, -103], [-5.7, 0.6, -102], 0.2, 0.5, { seg: 9 });
  for (const [px, py] of [[-1.3, 1.9], [-0.7, 1.9], [-1, 1.4]]) { b.rod([px, py, back + 0.35], [px, py, back + 0.42], 0.23, 0.35, { seg: 14 }); b.rod([px, py, back + 0.42], [px, py, back + 0.44], 0.19, 0.95, { seg: 14 }); b.mid(px, py + 0.05, back + 0.45, 0.018, 0.15, 0.01, 0.04, 0, 0, 0, px * 3); }
  for (const q of boxes) if (q.kind === "wood" && q.z0 < -100) crate(b, q.x0, q.x1, 0, q.y1, q.z0, q.z1, 0.5); b.mid(4.6, 0.46, -108.8, 0.44, 0.05, 0.44, 0.6, PLANK, 0, 0.4); b.mid(4.68, 0.8, -109, 0.42, 0.6, 0.05, 0.55, PLANK, -0.1, 0.4); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(4.6 + i * 0.17 - 0.02, 4.6 + i * 0.17 + 0.02, 0, 0.45, -108.8 + j * 0.17 - 0.02, -108.8 + j * 0.17 + 0.02, 0.5);
  { const X = SWITCH.x, z = back + 0.35; b.box(X - 0.8, X + 0.8, 0.12, 2.1, z, z + 0.38, 0.5); b.box(X - 0.86, X + 0.86, 2.1, 2.18, z, z + 0.44, 0.7); b.box(X - 0.7, X + 0.7, 0, 0.12, z, z + 0.34, 0.25); b.box(X - 0.72, X + 0.72, 0.75, 1.98, z + 0.38, z + 0.4, 0.2); for (const o of [-0.45, -0.1]) { b.rod([X + o, 1.66, z + 0.4], [X + o, 1.66, z + 0.44], 0.14, 0.95, { seg: 12 }); b.mid(X + o, 1.7, z + 0.445, 0.014, 0.1, 0.01, 0.05, 0, 0, 0, 0.6); } b.box(X - 0.6, X + 0.02, 0.9, 1.35, z + 0.4, z + 0.415, 0.8); for (let i = 0; i < 4; i++) b.box(X - 0.54 + i * 0.14, X - 0.45 + i * 0.14, 1, 1.24, z + 0.415, z + 0.44, 0.12); b.box(X + 0.1, X + 0.34, 1.02, 1.86, z + 0.4, z + 0.43, 0.72); for (const o of [-0.5, 0.4]) b.rod([X + o, 2.18, z + 0.15], [X + o, 4.4, z + 0.15], 0.05, 0.3); }
  // Poles bringing the line in from the road.
  let last = null; for (const p of [[15, 6.6, -99], [22.5, 6.6, -80], [29.5, 6.6, -58], [31, 6.6, -30], [31, 6.6, 2]]) { b.rod([p[0], 0, p[2]], [p[0], 7.1, p[2]], 0.11, 0.36, { seg: 6 }); b.box(p[0] - 0.7, p[0] + 0.7, 6.55, 6.66, p[2] - 0.06, p[2] + 0.06, 0.36); if (last) hang(b, last, p, 0.9, 0.014); last = p; } hang(b, [5.9, 4.6, -102], [15, 6.6, -99], 0.4, 0.014);
}
function hang(b, p, q, sag, r) { let last = p; for (let i = 1; i <= 8; i++) { const t = i / 8, at = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sin(t * PI) * sag, p[2] + (q[2] - p[2]) * t]; b.rod(last, at, r, 0.14, { seg: 3 }); last = at; } }
function farm(b) { // the farmhouse, over the hedge behind you
  b.box(5, 17, 0, 5.4, 12, 20, 0.6, PLASTER); const up = 2.8, tilt = Math.atan2(up, 4.4), long = hypot(4.4, up); for (const s of [-1, 1]) b.mid(11, 5.4 + up / 2, 16 + s * 2.2, 12.6, 0.14, long, 0.3, SLATE, s * tilt); for (const x of [5, 16.8]) b.cut([[12, 5.3], [16, 8.05], [20, 5.3]], x, x + 0.2, 0, "z", 0.6, PLASTER);
  for (const x of [5.9, 15.6]) { b.box(x - 0.45, x + 0.45, 6, 9.4, 15.6, 16.4, 0.45, BRICK); b.box(x - 0.52, x + 0.52, 9.4, 9.55, 15.5, 16.5, 0.65); }
}
function windows(scene) {
  const map = picture(22, 26, (rect) => { rect(0, 0, 22, 26, 0.92); rect(0, 0, 5, 26, 0.6); rect(17, 0, 5, 26, 0.6); rect(10, 0, 1, 26, 0.2); rect(0, 12, 22, 1, 0.2); }), out = [];
  const put = (x, y, z, w, h, turn) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, color: grey(0.05) })); m.position.set(x, y, z); m.rotation.y = turn; scene.add(m); out.push(m); };
  for (const x of [6.8, 9.4, 12.6, 15.2]) put(x, 4, 11.97, 1.2, 1.4, PI); for (const x of [6.8, 9.4, 15.2]) put(x, 1.7, 11.97, 1.2, 1.4, PI);
  for (const z of [-102.6, -109.6]) put(HOUSE.x + 0.02, 2.2, z, 1.4, 1.8, PI / 2); put(0, HOUSE.high + 1.25, HOUSE.front + 0.06, 0.7, 0.7, 0);
  return out;
}
/** The lamps the pickers work by, strung from tree to tree down every row. */
function lights(scene) {
  const wire = new Batch(), lots = new Map(), spots = [], every = [];
  const bulb = (x, y, z) => { every.push(x, y - 0.1, z); const k = Math.round(z / 6); if (!lots.has(k)) lots.set(k, new Batch()); lots.get(k).rod([x, y - 0.15, z], [x, y - 0.05, z], 0.05, 1, { end: 0.5, seg: 6 }); wire.rod([x, y - 0.06, z], [x, y, z], 0.03, 0.2, { seg: 5 }); };
  const span = (p, q, sag, n) => { hang(wire, p, q, sag, 0.017); for (let i = 1; i <= n; i++) { const t = (i - 0.5) / n; bulb(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sin(t * PI) * sag, p[2] + (q[2] - p[2]) * t); } spots.push([(p[0] + q[0]) / 2, (p[2] + q[2]) / 2]); };
  for (let r = 0; r < ROWS.length; r++) { const row = trees.filter((t) => abs(t.x - ROWS[r]) < 1); row.forEach((t, i) => { const n = row[i + 1], d = n && t.z - n.z; if (n && d < 14) span([t.x, HANG, t.z], [n.x, HANG, n.z], d > 8 ? 0.4 : 0.26, d > 8 ? 5 : 3); }); }
  for (const s of [-1, 1]) { const t = trees.filter((one) => abs(one.x - s * 3) < 1).at(-1); span([t.x, HANG, t.z], [s * 2.4, 3.6, HOUSE.front + 0.1], 0.35, 7); }
  scene.add(wire.mesh(surfaced(), { cast: false }));
  const bulbs = [...lots].map(([k, lot]) => { const m = lot.mesh(new T.MeshBasicMaterial({ color: grey(0.17) }), { cast: false, take: false }); scene.add(m); return { m, z: k * 6 }; });
  const map = picture(32, 32, (rect) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) rect(x, y, 1, 1, max(0, 1 - hypot(x - 15.5, y - 15.5) / 16) ** 1.5); });
  const pools = new T.InstancedMesh(new T.PlaneGeometry(7, 7).rotateX(-PI / 2), new T.MeshBasicMaterial({ map, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }), spots.length), at = new T.Matrix4(); spots.forEach(([x, z], i) => pools.setMatrixAt(i, at.makeTranslation(x, 0.03, z))); pools.frustumCulled = false; pools.visible = false; scene.add(pools);
  const round = new T.BufferGeometry(); round.setAttribute("position", new T.Float32BufferAttribute(every, 3)); round.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(every.length), 3));
  const glow = new T.Points(round, new T.PointsMaterial({ map, size: 0.62, vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); glow.frustumCulled = false; glow.visible = false; scene.add(glow);
  return { bulbs, pools, glow };
}
