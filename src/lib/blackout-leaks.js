// What runs out of a tank or a drum once it's been shot, for any place with some. Where the holes are is on the night, and how each is shaped comes from its own map.
import * as T from "three";
import { Batch, grey, surfaced } from "./blackout-make.js";
const { PI, abs, max, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Fuel, out of every hole there is in a drum or the tanker, until it's down to the hole, and the dark wet it leaves. */
export function leaking(scene, { LEAKS, boxes, mark }) {
  const all = new T.Group(), jets = new Map(), wet = new T.MeshLambertMaterial({ color: grey(0.03), emissive: grey(0.012), transparent: true, opacity: 0.86, depthWrite: false }), disc = new T.CircleGeometry(1, 26).rotateX(-PI / 2), skin = surfaced(); scene.add(all); let t = 0;
  const jet = (g, at, n) => {
    const big = g.kind !== "drum";
    const box = boxes.find((q) => q.kind === (g.kind === "drum" ? "drums" : g.of ?? "tank") && at[0] >= q.x0 - 0.1 && at[0] <= q.x1 + 0.1 && at[2] >= q.z0 - 0.1 && at[2] <= q.z1 + 0.1); if (!box || at[1] > g.y1 - 0.03) return null;
    const [near, side] = [[abs(at[0] - box.x0), [-1, 0, 0]], [abs(box.x1 - at[0]), [1, 0, 0]], [abs(at[2] - box.z0), [0, 0, -1]], [abs(box.z1 - at[2]), [0, 0, 1]]].sort((a, b) => a[0] - b[0])[0]; if (near > 0.2) return null;
    const made = { face: side, slip: [0, 0, 0], ...mark(at, side, box) }; if (made.bare) return null; const { face, slip, out } = made, from = at.map((v, k) => v + slip[k] + side[k] * out), group = new T.Group(), deep = (big ? 2.5 : 0.95) - at[1], push = 0.7 + deep * 1.1, fall = Math.sqrt((2 * from[1]) / 9.8);
    const run = [0, 1].map((k) => { const b = new Batch(); let last = [0, 0, 0]; for (let i = 1; i <= 8; i++) { const u = (fall * i) / 8, o = (speck(i, n + k * 9) - 0.5) * 0.01 * i, p = [face[0] * push * u + o, -4.9 * u * u, face[2] * push * u - o]; b.rod(last, p, 0.011 + i * 0.0008, 0.5, { end: 1.05, seg: 5 }); last = p; } const m = b.mesh(skin, { cast: false }); m.position.set(...from); m.visible = !k; group.add(m); return m; });
    const pool = new T.Mesh(disc, wet); pool.receiveShadow = true; pool.position.set(from[0] + face[0] * push * fall * 0.8, 0.026 + (n % 9) * 0.0008, from[2] + face[2] * push * fall * 0.8); pool.scale.setScalar(0.05); pool.renderOrder = 1; group.add(pool); all.add(group); return { group, run, pool, t: 0, lasts: big ? 60 : 4 + deep * 22, wide: big ? 2.3 : 0.45 + deep * 0.9 };
  };
  return {
    sync(w) {
      const now = new Set(); for (const g of LEAKS) (w.broken?.[g.i]?.at ?? []).forEach((at, n) => { const key = `${g.i} ${n}`; now.add(key); if (!jets.has(key)) jets.set(key, jet(g, at, g.i + n)); });
      for (const [key, one] of jets) if (!now.has(key)) { if (one) { all.remove(one.group); for (const m of one.run) m.geometry.dispose(); } jets.delete(key); }
    },
    move(dt, calm) {
      t += dt; let n = 0; for (const one of jets.values()) { if (!one) continue; n++; one.t += dt; const left = max(0, 1 - one.t / one.lasts), flick = calm ? 0 : Math.floor(t * 13 + n * 0.6) % 2; one.run.forEach((m, k) => { m.visible = left > 0 && k === flick; m.scale.set(0.25 + left * 0.75, 1, 0.25 + left * 0.75); }); const r = one.wide * Math.sqrt(1 - left * left * 0.96); one.pool.scale.set(r, 1, r * 0.82); }
    },
  };
}
