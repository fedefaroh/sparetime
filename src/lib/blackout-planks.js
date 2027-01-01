// The boards across the doorways and windows in Dead Hours, and anything that comes off and has to land somewhere.
import * as T from "three";
import { Batch, surfaced } from "./blackout-make.js";
import { BOARDS, boardsOf } from "./blackout-ways.js";
const { abs, cos, max, min, PI, random, sin } = Math;

/** Things on their way to the ground. Each is a mesh, which way it's going, and how thick it is lying down. */
export function createLoose(scene) {
  const all = [];
  const drop = (one) => { one.m.removeFromParent(); };
  return {
    add(m, v, { thick = 0.05, long = 14, flat = false, floor = 0 } = {}) {
      scene.add(m); all.push({ m, v: [...v], spin: [(random() - 0.5) * 7, (random() - 0.5) * 5, (random() - 0.5) * 9], thick, long, flat, floor, age: 0, down: false });
      if (all.length > 26) drop(all.shift());
    },
    move(dt) {
      for (let i = all.length - 1; i >= 0; i--) {
        const one = all[i], { m, v } = one; one.age += dt;
        if (one.age > one.long) { m.position.y -= dt * 0.12; if (one.age > one.long + 2.5) { drop(one); all.splice(i, 1); } continue; }
        if (one.down) { const ease = 1 - Math.exp(-dt * 12); m.rotation.x += (one.lie[0] - m.rotation.x) * ease; m.rotation.z += (one.lie[1] - m.rotation.z) * ease; m.position.y += (one.floor + one.thick - m.position.y) * ease; continue; }
        v[1] -= 9.4 * dt; m.position.x += v[0] * dt; m.position.y += v[1] * dt; m.position.z += v[2] * dt; m.rotation.x += one.spin[0] * dt; m.rotation.y += one.spin[1] * dt; m.rotation.z += one.spin[2] * dt;
        if (m.position.y > one.floor + one.thick + 0.04 || v[1] > 0) continue;
        if (v[1] < -1.6) { v[1] *= -0.28; v[0] *= 0.5; v[2] *= 0.5; one.spin = one.spin.map((s) => s * 0.4); m.position.y = one.floor + one.thick + 0.05; continue; }
        const near = (a, by) => Math.round(a / by) * by; one.down = true; one.lie = one.flat ? [near(m.rotation.x, PI), near(m.rotation.z, PI)] : [near(m.rotation.x - PI / 2, PI) + PI / 2, near(m.rotation.z, PI)];
      }
    },
    clear() { for (const one of all.splice(0)) drop(one); },
  };
}

export function createPlanks(scene, place, loose) {
  if (!place.ways) return null;
  const wood = surfaced(), shapes = new Map(), up = new Map(), shakes = new Float32Array(place.ways.length);
  /** One board, a metre and a bit or as wide as a shop window, with its grain and a couple of nails in each end. */
  const shape = (long) => {
    const key = Math.round(long * 10);
    if (!shapes.has(key)) {
      const b = new Batch(), half = long / 2; b.box(-half, half, -0.5, 0.5, -0.016, 0.016, 0.6);
      for (const s of [-1, 1]) {
        for (const [y, a, c] of [[-0.24, -half + 0.1, half * 0.5], [0.08, -half * 0.6, half - 0.08], [0.3, -half * 0.2, half * 0.8]]) b.box(a, c, y - 0.022, y + 0.022, s * 0.0155, s * 0.018, 0.4);
        for (const e of [-1, 1]) for (const y of [-0.2, 0.22]) b.box(e * (half - 0.09) - 0.011, e * (half - 0.09) + 0.011, y - 0.055, y + 0.055, s * 0.016, s * 0.024, 0.1);
      }
      shapes.set(key, b.mesh(wood).geometry);
    }
    return shapes.get(key);
  };
  const made = (way) => {
    if (up.has(way.n)) return up.get(way.n);
    const g = new T.Group(); g.position.set(way.x, 0, way.z); if (way.along === "z") g.rotation.y = PI / 2;
    const planks = boardsOf(way).map((one) => { const m = new T.Mesh(shape(one.long), wood); m.scale.y = one.high; m.castShadow = m.receiveShadow = true; m.visible = false; g.add(m); return { m, ...one }; });
    scene.add(g); up.set(way.n, { g, planks }); return up.get(way.n);
  };
  /** How far out from the middle of the wall they're nailed: past what's on the front of a shop, if they're on the outside. */
  const out = (way, side) => (way.door === undefined ? (way.along === "z" && side * Math.sign(way.x) < 0 ? 0.3 : 0.18) : way.along === "x" ? 0.18 : 0.13);
  const point = (way, one, side) => { const d = side * out(way, side), a = (random() - 0.5) * way.wide * 0.8; return way.along === "z" ? [way.x + d, one.y, way.z + a] : [way.x + a, one.y, way.z + d]; };
  return {
    draw(w, dt, calm) {
      place.ways.forEach((way, n) => {
        const on = w.ways[n]; if (!on.up && !on.nail && !up.has(n)) return;
        const { planks } = made(way); shakes[n] *= Math.exp(-dt * 7);
        // Across the group is along the opening, and its own front is whichever side they went on.
        const d = way.along === "z" ? on.side * out(way, on.side) : on.side * out(way, on.side);
        planks.forEach(({ m, y, turn, k }) => {
          const going = k === on.up && on.nail > 0, there = k < on.up; m.visible = there || going; if (!m.visible) return;
          const t = going ? min(1, on.nail * 4) : 1, last = k === on.up - 1, pull = last ? on.tear : 0, shake = calm ? 0 : shakes[n] * (last ? 1 : 0.3);
          m.position.set(0, y - (1 - t) * 0.35 - pull * 0.03, d + on.side * ((1 - t) * 0.3)); m.rotation.set(shake * 0.09 * sin(w.time * 46 + k), 0, turn + (going ? (1 - t) * 0.12 : 0) + pull * 0.07 + shake * 0.02 * sin(w.time * 39 + k));
        });
      });
    },
    took(event, w, bits, lit, calm) {
      if (!["nail", "nailed", "tear", "snap", "kicked"].includes(event.type)) return;
      const way = place.ways[event.n], on = w.ways[event.n], all = made(way).planks, one = all[min(BOARDS - 1, event.type === "nail" || event.type === "snap" || event.type === "kicked" ? event.left ?? on.up : max(0, on.up - 1))], at = point(way, one, on.side), n = way.along === "z" ? [on.side, 0.1, 0] : [0, 0.1, on.side], v = 0.3 + 0.7 * lit(at);
      if (event.type === "nail" || event.type === "nailed") { bits.puff(at, n, 3, 0.55 * v, 0.8); shakes[event.n] = 0.35; return; }
      shakes[event.n] = 1;
      if (event.type === "tear") { bits.puff(at, n, 3, 0.6 * v, 0.9); bits.splinter(at, n, 4, 0.75 * v, 1.6); return; }
      bits.splinter(at, n, 16, 0.75 * v, 3); bits.puff(at, n, 8, 0.6 * v, 1.6);
      const { m } = one, fell = new T.Mesh(m.geometry, wood), away = event.type === "kicked" ? Math.sign(way.along === "z" ? way.x - w.x : way.z - w.z) : Math.sign(way.along === "z" ? w.x - way.x : w.z - way.z) * (abs(w.x - way.x) < 9 ? 1 : -1) || 1;
      m.updateWorldMatrix(true, false); m.matrixWorld.decompose(fell.position, fell.quaternion, fell.scale); fell.rotation.order = "YXZ"; fell.rotation.setFromQuaternion(fell.quaternion); fell.castShadow = fell.receiveShadow = true;
      const push = 1.5 + random(); loose.add(fell, way.along === "z" ? [away * push, 0.8, (random() - 0.5)] : [(random() - 0.5), 0.8, away * push], { thick: 0.02 + k0(event.n), long: calm ? 6 : 16 });
    },
  };
}
const k0 = (n) => 0.004 + 0.004 * abs(cos(n));
