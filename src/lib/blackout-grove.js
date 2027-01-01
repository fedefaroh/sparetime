// The orchard as it's seen. Everything solid is exactly where blackout-orchard.js has it; the rest is only for looking at.
import * as T from "three";
import { apple, layer } from "./blackout-apples.js";
import { growTrees } from "./blackout-branches.js";
import { HIVES, HOUSE, LEAKS, NORTH, PANES, ROWS, SCARE, SPANS, STUMP, SWITCH, TANK, boxes, glass, touch, trees } from "./blackout-orchard.js";
import { BARK, BRICK, Batch, CLOTH, FROST, PLANK, PLASTER, SHOPS, SLAB, SLAT, SLATE, STONE, TIN, grey, picture, surfaced } from "./blackout-make.js";
import { sack, sky } from "./blackout-town.js";
const { PI, abs, cos, hypot, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

export function buildOrchard(scene) {
  SHOPS.value = 0;
  const b = new Batch();
  edges(b); left(b); wall(b); shed(b); tank(b); yard(b); farm(b);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  const grown = growTrees(scene, trees, []), leaks = leaking(scene);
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
  const heads = [-1, 1].map((s) => { const m = new Batch().box(6.42 + s * 0.3 - 0.08, 6.42 + s * 0.3 + 0.08, 0.95, 1.12, -93.62, -93.55, 1.1).mesh(surfaced(), { cast: false }); scene.add(m); return { m, i: glass.findIndex((g) => g.tractor === s) }; });
  let clear = null, lit = () => 0, spin = 0, quick = 0, shownStage = 0, sinceStage = 0;
  return {
    /** The pump, while it's what you're there for. */
    tick(w, dt, calm) {
      const match = w.game && !w.back; this.home = w.game ? 0.3 : 1; grown.move(dt, calm); leaks.move(dt, calm);
      if (w.game) { // in a match, the nearest of what's strung up lights whoever's under it
        const by = match && w.power ? SPANS.map((one) => [hypot((one.p[0] + one.q[0]) / 2 - w.x, (one.p[2] + one.q[2]) / 2 - w.z), one]).filter(([d, one]) => d < 34 && one.i.some((i) => !w.broken?.[i])).sort((a, b) => a[0] - b[0]) : [], picked = [];
        for (const [d, one] of by) { if (picked.length === under.length) break; if (picked.every(([, o]) => hypot(o.p[0] - one.p[0], o.p[2] - one.p[2]) > 8)) picked.push([d, one]); }
        under.forEach(({ light }, k) => { const at = picked[k]; light.intensity = 0; if (!at) return; const [d, one] = at, z = (one.p[2] + one.q[2]) / 2; light.position.set((one.p[0] + one.q[0]) / 2, 2.6, z); light.distance = 15; light.intensity = 5 * lit(z) * min(1, (34 - d) / 8) * one.i.filter((i) => !w.broken?.[i]).length / one.i.length; });
        return;
      }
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
    ...sky(scene), lever, dust: grown.dust, roll: grown.roll,
    /** Makes what's drawn the same as what's been done to it: the trees, the windows, the tractor's lamps and the tank. */
    shake(w) {
      grown.sync(w); panes.forEach((m, i) => { m.userData.out = Boolean(w.broken?.[i]?.down); }); clear ??= sheet(scene); clear.visible = !w.broken?.[PANES]?.down;
      for (const { m, i } of heads) m.visible = !w.broken?.[i]?.down; leaks.sync(w.broken?.[LEAKS]?.at ?? []);
    },
    /** One of the bulbs, by number, out or not. */
    lantern(n, out) { strung.out(n, out); },
    moon: { from: [30, 46, -14], at: [0, 0, -56], reach: 62, far: 150 }, fog: [0.018, 22, 118],
    /** The power coming back: the pump first, then a lamp at a time all the way down to the gate. */
    wake({ back, calm }) {
      const on = (z, i = 0) => { const t = back - (0.7 + (z - NORTH) * 0.035 + (i % 4) * 0.05); return t <= 0 ? 0 : t < 0.07 || (t > 0.14 && t < 0.19 && !calm) ? 0.5 : 1; }; lit = on;
      strung.bulbs.forEach(({ m, z }, i) => m.material.color.setScalar(max(0.17, on(z, i))));
      strung.glow.visible = back > 0;
      if (back > 0 && back < 7) { const { position, color } = strung.glow.geometry.attributes; for (let i = 0; i < position.count; i++) { const v = on(position.getZ(i), Math.floor(i / 3)) * 0.95; color.setXYZ(i, v, v, v); } color.needsUpdate = true; }
      strung.pools.material.opacity = min(0.26, max(0, back - 1.4) * 0.1); strung.pools.visible = back > 1.4;
      panes.forEach((m, i) => m.material.color.setScalar(max(0.05, on(m.position.z, i) * (m.userData.out ? 0.2 : 0.95))));
      wheel.rotation.x = back > 0 ? -(calm ? 0.4 : min(back, 3) ** 2 * 0.7 + max(0, back - 3) * 4.2) : 0;
    },
  };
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
  for (let i = 0; i < 120; i++) { const x = ROWS[i % 8] + (speck(i, 2) - 0.5) * 3.4, z = -7 - speck(i, 3) * 74; if (z < -41 && z > -47) continue; apple(b, x, 0.035, z, 0.042, i % 5 ? 0.3 : 0.75); } // windfalls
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
function ladder(b, x, z, tx, tz, high) { // leaning, narrow at the top
  const [dx, dz] = [tx - x, tz - z], d = hypot(dx, dz) || 1, [px, pz] = [-dz / d, dx / d], at = (t, s) => [x + dx * t + px * s * (0.26 - t * 0.16), high * t, z + dz * t + pz * s * (0.26 - t * 0.16)];
  for (const s of [-1, 1]) b.rod(at(0, s), at(1, s), 0.028, 0.72, { seg: 5 }); for (let i = 1; i < 9; i++) b.rod(at(i / 9, -1), at(i / 9, 1), 0.018, 0.66, { seg: 4 });
}
function left(b) {
  // The cart, loaded and never taken in.
  b.box(0.5, 2.5, 0.62, 0.74, -22.4, -18.6, 0.5, PLANK); for (const x of [0.5, 2.44]) for (const y of [0.82, 1.08]) b.box(x, x + 0.06, y, y + 0.16, -22.4, -18.6, 0.66, PLANK); for (const z of [-22.4, -18.66]) for (const y of [0.82, 1.08]) b.box(0.5, 2.5, y, y + 0.16, z, z + 0.06, 0.62, PLANK);
  for (const x of [0.42, 2.58]) for (const z of [-21.5, -19.5]) { b.rod([x - 0.06, 0.45, z], [x + 0.06, 0.45, z], 0.45, 0.14, { seg: 14 }); b.rod([x - 0.075, 0.45, z], [x + 0.075, 0.45, z], 0.33, 0.55, { seg: 14 }); b.rod([x - 0.09, 0.45, z], [x + 0.09, 0.45, z], 0.1, 0.2, { seg: 8 }); } b.box(0.6, 2.4, 0.42, 0.62, -22, -19, 0.16); b.rod([1.5, 0.5, -18.6], [1.5, 0.08, -16.9], 0.05, 0.4, { seg: 6 });
  // Bees, asleep.
  for (const { x, z } of HIVES) { for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(x + i * 0.28 - 0.035, x + i * 0.28 + 0.035, 0, 0.24, z + j * 0.28 - 0.035, z + j * 0.28 + 0.035, 0.45); b.box(x - 0.36, x + 0.42, 0.22, 0.28, z - 0.36, z + 0.36, 0.7, PLANK); b.box(x - 0.32, x + 0.32, 0.28, 0.62, z - 0.32, z + 0.32, 0.95, PLANK); b.box(x - 0.33, x + 0.33, 0.62, 0.66, z - 0.33, z + 0.33, 0.5); b.box(x - 0.31, x + 0.31, 0.66, 0.98, z - 0.31, z + 0.31, 0.88, PLANK); b.box(x - 0.38, x + 0.38, 0.98, 1.08, z - 0.38, z + 0.38, 0.6, TIN); b.box(x + 0.32, x + 0.33, 0.3, 0.35, z - 0.14, z + 0.14, 0.04); b.mid(x, 1.12, z, 0.24, 0.09, 0.18, 0.45, STONE, 0, z); }
  // The one that came down.
  b.rod([STUMP.x, 0, STUMP.z], [STUMP.x, 0.46, STUMP.z], 0.31, 0.42, { end: 0.9, seg: 9, pat: BARK }); b.rod([STUMP.x, 0.46, STUMP.z], [STUMP.x, 0.5, STUMP.z], 0.27, 0.95, { seg: 9 }); b.rod([9.3, 0.31, -26.8], [13.4, 0.36, -26.8], 0.29, 0.44, { end: 0.62, seg: 8, pat: BARK }); b.rod([9.28, 0.31, -26.8], [9.32, 0.31, -26.8], 0.25, 0.95, { seg: 8 });
  for (let i = 0; i < 9; i++) { const x = 11.6 + i * 0.25, a = i * 2.4; b.rod([x, 0.36, -26.8], [x + 0.7, 0.5 + abs(sin(a)) * 0.95, -26.8 + cos(a) * 0.95], 0.05, 0.5, { end: 0.4, seg: 4, pat: BARK }); }
  // Ladders where they were left, and the baskets under them.
  ladder(b, -8, -13.2, -8.7, -14, 2.5); ladder(b, 4.1, -37.2, 3.3, -37.9, 2.5); ladder(b, -4.2, -67.4, -3.3, -68, 2.5); ladder(b, 14, -61.2, 14.7, -62, 2.5);
  for (const [x, z] of [[-7.6, -13.9], [4.5, -36.6], [-4.7, -68.2], [13.6, -62.4], [-0.6, -8.2]]) { b.rod([x, 0, z], [x, 0.3, z], 0.19, 0.62, { end: 1.25, seg: 9, pat: SLAT }); layer(b, x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0.33, 0.11); for (let k = 0; k < 6; k++) { const a = k * PI / 6, c = a + PI / 6; b.rod([x + cos(a) * 0.23, 0.3 + sin(a) * 0.24, z], [x + cos(c) * 0.23, 0.3 + sin(c) * 0.24, z], 0.014, 0.6, { seg: 4 }); } }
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
  for (const y of [0.05, 0.62, 1.19, 1.7]) b.box(22.6, 23.7, y, y + 0.05, -54.6, -52, 0.62, PLANK); for (const z of [-54.6, -53.3, -52.06]) b.box(22.6, 23.7, 0, 1.75, z, z + 0.06, 0.45, PLANK); for (const y of [0.67, 1.24]) layer(b, 22.7, 23.6, -54.5, -52.1, y + 0.11);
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
  b.box(6, 7, 0.75, 1.3, -93.5, -91.7, 0.66); b.box(6.04, 6.96, 0.8, 1.24, -93.56, -93.5, 0.2, SLAT); b.rod([6.75, 1.3, -92.6], [6.75, 2.15, -92.6], 0.045, 0.3, { seg: 6 }); b.box(5.95, 7.05, 0.5, 0.85, -91.9, -90.3, 0.4); b.box(6.2, 6.8, 1.0, 1.1, -90.9, -90.4, 0.3); b.box(6.2, 6.8, 1.1, 1.5, -90.42, -90.34, 0.3); b.rod([6.5, 1.0, -91.7], [6.5, 1.5, -91.35], 0.025, 0.3, { seg: 5 }); b.mid(6.5, 1.52, -91.34, 0.42, 0.03, 0.42, 0.15, 0, 0.6);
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
  { const z = front - 0.19, [x0, x1, y0, y1] = [-4.9, -2.9, 1.05, 2.5]; for (const X of [x0, -3.93, x1 - 0.06]) b.box(X, X + 0.06, y0, y1, z, z + 0.05, 0.75); for (const y of [y0, 1.75, y1 - 0.06]) b.box(x0, x1, y, y + 0.06, z, z + 0.05, 0.75); b.box(x0 - 0.08, x1 + 0.08, y0 - 0.07, y0, front - 0.1, front + 0.1, 0.8, STONE); }
  b.rod([-3.9, high, -103], [-3.9, 8.4, -103], 0.5, 0.42, { end: 0.85, seg: 10, pat: BRICK }); b.rod([-3.9, 8.4, -103], [-3.9, 8.6, -103], 0.52, 0.65, { seg: 10 });
  // Inside: the pump, its gauges, somebody's chair, and the switch.
  b.box(-4.4, -1.4, 0, 0.25, -108.6, -105.4, 0.4, STONE); b.rod([-4.1, 0.85, -107], [-2.3, 0.85, -107], 0.55, 0.5, { seg: 14 }); for (const o of [-4.1, -3.2, -2.35]) b.rod([o - 0.04, 0.85, -107], [o + 0.04, 0.85, -107], 0.62, 0.72, { seg: 14 }); b.box(-2.3, -1.45, 0.25, 1.05, -107.5, -106.5, 0.44); b.box(-1.36, -1.02, 0, 0.6, -107.2, -106.8, 0.34, STONE); b.rod([-3.2, 1.3, -107], [-3.2, 3.6, -107], 0.13, 0.55, { seg: 8 }); b.rod([-3.2, 3.6, -107], [-5.7, 3.6, -107], 0.13, 0.55, { seg: 8 }); b.rod([-3.6, 0.6, -105.4], [-3.6, 0.6, -103], 0.2, 0.5, { seg: 9 }); b.rod([-3.6, 0.6, -103], [-5.7, 0.6, -102], 0.2, 0.5, { seg: 9 });
  for (const [px, py] of [[-1.3, 1.9], [-0.7, 1.9], [-1, 1.4]]) { b.rod([px, py, back + 0.35], [px, py, back + 0.42], 0.23, 0.35, { seg: 14 }); b.rod([px, py, back + 0.42], [px, py, back + 0.44], 0.19, 0.95, { seg: 14 }); b.mid(px, py + 0.05, back + 0.45, 0.018, 0.15, 0.01, 0.04, 0, 0, 0, px * 3); }
  b.mid(4.6, 0.46, -108.8, 0.44, 0.05, 0.44, 0.6, PLANK, 0, 0.4); b.mid(4.68, 0.8, -109, 0.42, 0.6, 0.05, 0.55, PLANK, -0.1, 0.4); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(4.6 + i * 0.17 - 0.02, 4.6 + i * 0.17 + 0.02, 0, 0.45, -108.8 + j * 0.17 - 0.02, -108.8 + j * 0.17 + 0.02, 0.5);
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
  const put = (x, y, z, w, h, turn, round) => { const m = new T.Mesh(round ? new T.CircleGeometry(w / 2, 20) : new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, color: grey(0.05) })); m.position.set(x, y, z); m.rotation.y = turn; scene.add(m); out.push(m); };
  for (const g of glass.slice(0, PANES)) put(g.zs ? (g.x0 + g.x1) / 2 : -g.face, (g.y0 + g.y1) / 2, g.zs ? g.at : (g.z0 + g.z1) / 2, g.zs ? g.x1 - g.x0 : g.z1 - g.z0, g.y1 - g.y0, g.zs ? (g.zs > 0 ? 0 : PI) : PI / 2, g.round);
  return out;
}
/** The glass in the window you can see in by, which you'd hardly know was there. */
function sheet(scene) {
  const g = glass[PANES], m = new T.Mesh(new T.PlaneGeometry(g.x1 - g.x0, g.y1 - g.y0), new T.MeshLambertMaterial({ color: grey(0.8), transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false })); m.position.set((g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, g.at); m.renderOrder = 1; scene.add(m); return m;
}
/** Water, out of every hole there is in the tank, and the wet it makes underneath. */
function leaking(scene) {
  const all = new T.Group(); scene.add(all); let many = 0, t = 0;
  const jet = (at, n) => {
    const box = boxes.find((q) => q.kind === "tank"), side = [[at[0] - box.x0, [-1, 0, 0]], [box.x1 - at[0], [1, 0, 0]], [at[2] - box.z0, [0, 0, -1]], [box.z1 - at[2], [0, 0, 1]]].sort((a, b) => a[0] - b[0])[0][1], { face, slip, out } = touch(at, side, box), from = at.map((v, k) => v + slip[k] + side[k] * out), push = 1.5 + (6.4 - at[1]) * 0.75, fall = Math.sqrt((2 * from[1]) / 9.8), g = new T.Group();
    for (const k of [0, 1]) { const b = new Batch(); let last = from; for (let i = 1; i <= 9; i++) { const u = (fall * i) / 9, o = (speck(i, n + k * 9) - 0.5) * 0.03 * i * 0.4, p = [from[0] + face[0] * push * u + o, from[1] - 4.9 * u * u, from[2] + face[2] * push * u - o]; b.rod(last, p, 0.016 + i * 0.0012, 1.15, { end: 1.05, seg: 5 }); last = p; } if (!k) b.rod([last[0], 0, last[2]], [last[0], 0.012, last[2]], 0.34, 0.95, { seg: 12, end: 0.94 }); else for (let i = 0; i < 7; i++) { const a = i * 0.9; b.rod([last[0] + cos(a) * 0.05, 0.02, last[2] + sin(a) * 0.05], [last[0] + cos(a) * 0.14, 0.1 + speck(i, n) * 0.07, last[2] + sin(a) * 0.14], 0.009, 1.2, { seg: 3 }); } const m = b.mesh(surfaced(), { cast: false }); m.visible = !k; g.add(m); }
    all.add(g);
  };
  return {
    sync(holes) { if (holes.length < many) { for (const g of [...all.children]) { all.remove(g); for (const m of g.children) m.geometry.dispose(); } many = 0; } for (; many < holes.length; many++) jet(holes[many], many); },
    move(dt, calm) { if (!many || calm) return; t += dt; all.children.forEach((g, i) => { const k = Math.floor(t * 14 + i * 0.6) % 2; g.children[1].visible = Boolean(k); }); },
  };
}
/** The lamps the pickers work by, strung from tree to tree down every row. */
function lights(scene) {
  const wire = new Batch(), lots = new Map(), spots = [], every = [], of = [];
  const bulb = ([x, y, z]) => { every.push(x, y - 0.1, z); const k = Math.round(z / 6); if (!lots.has(k)) lots.set(k, new Batch()); const lot = lots.get(k), from = lot.pat.length; lot.rod([x, y - 0.15, z], [x, y - 0.05, z], 0.05, 1, { end: 0.5, seg: 6 }); of.push([k, from, lot.pat.length]); wire.rod([x, y - 0.06, z], [x, y, z], 0.03, 0.2, { seg: 5 }); };
  for (const { p, q, sag, at } of SPANS) { hang(wire, p, q, sag, 0.017); at.forEach(bulb); spots.push([(p[0] + q[0]) / 2, (p[2] + q[2]) / 2]); }
  scene.add(wire.mesh(surfaced(), { cast: false }));
  const made = new Map(), bulbs = [...lots].map(([k, lot]) => { const m = lot.mesh(new T.MeshBasicMaterial({ color: grey(0.17) }), { cast: false, take: false }); scene.add(m); made.set(k, { m, first: m.geometry.attributes.position.array.slice() }); return { m, z: k * 6 }; });
  const map = picture(32, 32, (rect) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) rect(x, y, 1, 1, max(0, 1 - hypot(x - 15.5, y - 15.5) / 16) ** 1.5); });
  const pools = new T.InstancedMesh(new T.PlaneGeometry(7, 7).rotateX(-PI / 2), new T.MeshBasicMaterial({ map, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }), spots.length), at = new T.Matrix4(); spots.forEach(([x, z], i) => pools.setMatrixAt(i, at.makeTranslation(x, 0.03, z))); pools.frustumCulled = false; pools.visible = false; scene.add(pools);
  const round = new T.BufferGeometry(); round.setAttribute("position", new T.Float32BufferAttribute(every, 3)); round.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(every.length), 3));
  const glow = new T.Points(round, new T.PointsMaterial({ map, size: 0.62, vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); glow.frustumCulled = false; glow.visible = false; scene.add(glow);
  const gone = new Set();
  return {
    bulbs, pools, glow,
    /** A bulb that's been shot out isn't there, and neither is the light round it. */
    out(n, out) {
      if (gone.has(n) === out) return; if (out) gone.add(n); else gone.delete(n);
      const [k, from, to] = of[n], { m, first } = made.get(k), p = m.geometry.attributes.position, a = p.array; for (let i = from * 3; i < to * 3; i++) a[i] = out ? first[from * 3 + (i % 3)] : first[i]; p.needsUpdate = true;
      const at = round.attributes.position; at.setY(n, out ? -50 : every[n * 3 + 1]); at.needsUpdate = true;
      const i = SPANS.findIndex((span) => span.i.includes(glass.find((g) => g.kind === "bulb" && g.n === n).i)), all = SPANS[i].i.map((j) => glass[j].n), [x, z] = spots[i], much = all.filter((j) => !gone.has(j)).length / all.length; pools.setMatrixAt(i, new T.Matrix4().makeScale(much, 1, much).setPosition(x, 0.03, z)); pools.instanceMatrix.needsUpdate = true;
    },
  };
}
