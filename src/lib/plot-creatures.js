// Draws what's alive in Plot, what's lying about and what's in the air. It's handed the scene by plot-view.
import * as T from "three";
import { BEASTS } from "./plot-beasts.js";
import { BODIES } from "./plot-bodies.js";
import { kindOf, pictureOf } from "./plot-items.js";
import { litAt } from "./plot-beyond.js";
import { M, cell } from "./plot-land.js";
import { meshOf } from "./plot-mesh.js";
const { floor, max, min, sin, cos } = Math;

export function createCreatures(scene, { cube, map, shape }) {
  const drawn = new Map(), lying = new Map(), flights = [], shapes = new Map();
  /** How bright something is where it's standing, against the light there is outside. */
  const bright = (w, x, y, z, sky, lamps) => { const up = (litAt(w, "sky", floor(x), floor(y), floor(z)) / 15) ** 2, lamp = (litAt(w, "lamp", floor(x), floor(y), floor(z)) / 15) ** 3; return 0.05 + 0.95 * up + (lamp * 1.25 * lamps) / max(0.2, sky); };
  const build = (id) => {
    const spec = BODIES[id], g = new T.Group(), parts = [], put = ([v, x, y, z, a, b, c], to, tag) => { const shines = v > 1, m = new T.Mesh(cube, shines ? new T.MeshBasicMaterial({ color: new T.Color(v, v, v), fog: false }) : new T.MeshLambertMaterial()); m.position.set(x, y, z); m.scale.set(a, b, c); m.castShadow = !shines; to.add(m); parts.push({ m, v, shines, tag }); return m; };
    const limb = (one) => { const p = new T.Group(); p.position.set(...one.at); g.add(p); one.boxes.forEach((b) => put(b, p)); return { p, ...one }; }, trunk = new T.Group(); g.add(trunk);
    spec.body.forEach((b) => put(b, trunk, "coat")); spec.bare?.forEach((b) => put(b, trunk, "bare")); const head = spec.head && limb(spec.head), out = { g, parts, trunk, head, legs: (spec.legs ?? []).map(limb), arms: (spec.arms ?? []).map(limb), swells: spec.swells }; scene.add(g); return out;
  };
  const gone = ({ g, parts }) => { scene.remove(g); for (const { m } of parts) m.material.dispose(); };
  const looks = (id) => { if (!shapes.has(id)) { const { tiles, flat } = pictureOf(id); shapes.set(id, shape(meshOf(null, 0, 0, flat || kindOf(id).item ? { tile: tiles[0] } : cell(M[id])).solid)); } return shapes.get(id); };
  const line = new T.Line(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(27), 3)), new T.LineBasicMaterial({ color: new T.Color(0.6, 0.6, 0.6), fog: false })), float = new T.Group(); for (const [v, y] of [[0.95, 0.05], [0.12, -0.03]]) { const m = new T.Mesh(cube, new T.MeshBasicMaterial({ color: new T.Color(v, v, v) })); m.scale.set(0.1, 0.08, 0.1); m.position.y = y; float.add(m); } line.frustumCulled = false; scene.add(line, float);
  return {
    looks,
    draw(w, dt, calm, sky, lamps, tip) {
      const here = new Set();
      for (const b of w.beasts) {
        if (Math.hypot(b.x - w.x, b.z - w.z) > 70) continue; here.add(b.n); let d = drawn.get(b.n); if (!d) { d = build(b.id); drawn.set(b.n, d); }
        const k = BEASTS[b.id], s = b.small > 0 ? 0.55 : 1, walk = b.stride * (b.id === "hen" ? 16 : b.id === "stoneman" ? 2.2 : b.id === "crawler" ? 9 : 5.4), going = min(1, Math.hypot(b.vx, b.vz) / 1.2) * (calm ? 0.4 : 1), k2 = bright(w, b.x, b.y + k.tall * 0.5, b.z, sky, lamps) + (k.bad ? 0.2 : 0.07) / max(0.2, sky) + (b.hurt > 0 ? 0.9 : 0);
        d.g.position.set(b.x, b.y, b.z); d.g.rotation.set(0, b.yaw, b.gone ? (1 - b.gone / 0.7) * 1.5 : 0); d.g.scale.setScalar(s * (b.gone ? min(1, b.gone / 0.3) : 1));
        for (const p of d.parts) { if (p.tag === "bare") p.m.visible = Boolean(b.shorn); else if (p.tag === "coat" && b.id === "sheep") p.m.visible = !b.shorn; if (!p.shines) p.m.material.color.setScalar(min(1.6, (p.v + (b.hurt > 0 ? 0.25 : 0)) * k2)); else p.m.visible = !b.asleep; }
        for (const l of d.legs) l.p.rotation[l.side ? "y" : "x"] = sin(walk) * l.swing * (l.side ? 0.4 : 0.65) * going;
        const hit = b.swung > 0 ? sin((b.swung / 0.35) * Math.PI) : 0; for (const a of d.arms) { if (a.wing) a.p.rotation.z = b.ground ? 0 : a.wing * (0.9 + sin(w.time * 30) * 0.5); else a.p.rotation.x = b.angry && a.reach ? 1.35 + hit * 0.8 + (calm ? 0 : sin(w.time * 2.2 + a.swing) * 0.07) : sin(walk) * a.swing * 0.5 * going; }
        if (d.head) { d.nod = (d.nod ?? 0) + ((!k.bad && !b.go && !b.scared && b.n % 2 === floor(w.time / 7) % 2 ? 1 : 0) - (d.nod ?? 0)) * min(1, dt * 3); d.head.p.position.y = d.head.at[1] - (b.id === "hen" ? 0.12 : b.id === "stoneman" || k.bad ? 0 : k.tall * 0.32) * d.nod; d.head.p.rotation.x = -0.7 * d.nod; }
        if (b.asleep) { d.g.scale.y = 0.72; d.trunk.rotation.x = -0.25; } else d.trunk.rotation.x = 0;
        if (d.swells) { const much = b.lit > 0 ? 1 + b.lit * 0.24 + (calm ? 0 : sin(b.lit * 30) * 0.04) : 1; d.trunk.scale.setScalar(much); if (b.lit > 0) for (const p of d.parts) if (!p.shines) p.m.material.color.setScalar(p.v * k2 + (calm ? b.lit * 0.3 : max(0, sin(b.lit * b.lit * 16)) * 0.7)); }
      }
      for (const [n, d] of drawn) if (!here.has(n)) { gone(d); drawn.delete(n); }
      const seen = new Set(); // lying about
      for (const q of w.drops) { let m = lying.get(q); if (!m) { m = new T.Mesh(looks(q.id), new T.MeshLambertMaterial({ map, alphaTest: 0.5 })); m.castShadow = true; scene.add(m); lying.set(q, m); } seen.add(q); const s = q.pack ? 0.5 : pictureOf(q.id).flat ? 0.36 : 0.25; m.scale.setScalar(s); const turn = calm ? 0.5 : w.time * 1.3 + q.x; m.position.set(q.x - (cos(turn) + sin(turn)) * s * 0.5, q.y + 0.08 + (calm ? 0 : sin(w.time * 2.4 + q.z) * 0.05), q.z - (cos(turn) - sin(turn)) * s * 0.5); m.rotation.y = turn; m.material.color.setScalar(min(1.6, bright(w, q.x, q.y + 0.3, q.z, sky, lamps) + (q.pack ? 0.35 : 0.05))); }
      for (const [q, m] of lying) if (!seen.has(q)) { scene.remove(m); m.material.dispose(); lying.delete(q); }
      while (flights.length < w.flying.length) { const m = new T.Mesh(cube, new T.MeshLambertMaterial()); scene.add(m); flights.push(m); }
      flights.forEach((m, i) => { const f = w.flying[i]; m.visible = Boolean(f); if (!f) return; m.position.set(f.x, f.y, f.z); if (f.id === "arrow") { m.scale.set(0.035, 0.035, 0.7); m.lookAt(f.x + f.vx, f.y + f.vy, f.z + f.vz); m.material.color.setScalar(0.55); } else { m.scale.setScalar(f.id === "egg" ? 0.13 : 0.17); m.material.color.setScalar(f.id === "egg" ? 0.95 : 0.3); } });
      line.visible = float.visible = Boolean(w.cast); if (w.cast) { const q = w.cast, dipped = q.bite > 0 ? -0.13 : calm ? 0 : sin(w.time * 1.7) * 0.015; float.position.set(q.x, q.y + dipped, q.z); const p = line.geometry.attributes.position; for (let i = 0; i < 9; i++) { const t = i / 8; p.setXYZ(i, tip[0] + (q.x - tip[0]) * t, tip[1] + (q.y + 0.08 + dipped - tip[1]) * t - sin(t * Math.PI) * (q.bite > 0 ? 0 : 0.3), tip[2] + (q.z - tip[2]) * t); } p.needsUpdate = true; }
    },
    dispose() { for (const g of shapes.values()) g.dispose(); },
  };
}
