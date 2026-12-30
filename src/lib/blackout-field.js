// The airfield as it's seen. Everything solid is exactly where blackout-airfield.js has it; the rest is only for looking at.
import * as T from "three";
import { BIG, EAVES, EDGE, HANGARS, HUT, JOB, LIGHT, NORTH, OVER, RUNWAY, SHED, SWITCH, TOWER, WAY, WRECK, boxes } from "./blackout-airfield.js";
import { wideOf, write } from "./high-street-letters.js";
import { BRICK, Batch, CLOTH, FROST, PLANK, PLASTER, SHOPS, SLAB, STONE, TIN, grey, picture, surfaced } from "./blackout-make.js";
import { crate, sky } from "./blackout-town.js";
const { PI, abs, cos, hypot, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const HOW = { tin: TIN, brick: BRICK, tower: PLASTER, plank: PLANK, stone: STONE, floor: PLANK, stair: PLANK, desk: PLANK };

export function buildAirfield(scene) {
  SHOPS.value = 0;
  const b = new Batch();
  for (const q of boxes) if (HOW[q.kind]) b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.tone, HOW[q.kind]); else if (q.kind === "ceiling") b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.3, TIN);
  for (const q of boxes) LEFT[q.kind]?.(b, q);
  fence(b); hangars(b); big(b); wreck(b); hut(b); shed(b); tower(b); for (const { x, z, way } of LIGHT) light(b, x, z, way);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  const g = new Batch(); floor(g); const ground = g.mesh(surfaced(), { cast: false }); ground.frustumCulled = false; scene.add(ground);
  const strung = runway(scene), panes = windows(scene);
  // The lever, on the desk. It's worked from behind, so it's the other way round from the rest.
  const post = new T.Group(), lever = new T.Group(); post.position.set(SWITCH.x + 0.26, 5, SWITCH.z); post.rotation.y = PI; post.add(lever); lever.add(new Batch().rod([0, 0, 0], [0, 0.3, 0.05], 0.022, 0.4).rod([0, 0.26, 0.045], [0, 0.4, 0.07], 0.04, 1.3).mesh(surfaced())); scene.add(post);
  const sock = new T.Group(); sock.position.set(-3.4, TOWER.top + 3.3, TOWER.back + 0.6); { const s = new Batch(); for (let i = 0; i < 4; i++) s.rod([i * 0.5, -i * i * 0.05, 0], [(i + 1) * 0.5, -((i + 1) ** 2) * 0.05, 0], 0.27 - i * 0.04, i % 2 ? 0.35 : 1.1, { end: 0.86, seg: 8, pat: CLOTH }); sock.add(s.mesh(surfaced({ inside: true }))); } scene.add(sock);
  // Somebody who has been going round up there, looking for somewhere with its lights on.
  const plane = new T.Group(), body = new Batch(); light(body, 0, 0, -1, true); plane.add((() => { const m = body.mesh(surfaced({ inside: true }), { cast: false }); m.material.emissive = grey(0.16); return m; })()); for (const [x, y, z, s] of [[-5, 2.1, 0, 0.3], [5, 2.1, 0, 0.3], [0, 1.2, 3.5, 0.24], [0, 1, -2.4, 0.4]]) { const m = new T.Mesh(new T.BoxGeometry(s, s, s), new T.MeshBasicMaterial({ color: grey(1), fog: false })); m.position.set(x, y, z); plane.add(m); } plane.rotation.order = "YXZ"; plane.rotation.y = -PI / 2; plane.visible = false; scene.add(plane);
  const search = searchlight(scene);
  return {
    ...sky(scene), lever,
    moon: { from: [-34, 50, -34], at: [0, 0, -64], reach: 70, far: 170 }, fog: [0.018, 42, 136], dim: 0.14,
    tick(w, dt, calm) { sock.rotation.y = 0.5 + (calm ? 0 : sin(w.time * 0.7) * 0.2 + sin(w.time * 2.3) * 0.05); search(w, dt, calm); },
    /** The power coming back: the runway from the middle outwards, then the hangars, and then you're seen from the air. */
    wake({ back, calm }) {
      const at = (wait) => { const t = back - wait; return t <= 0 ? 0 : t < 0.07 || (t > 0.14 && t < 0.19 && !calm) ? 0.5 : 1; }, on = (x) => at(1.5 + abs(x) * 0.035);
      strung.bulbs.forEach(({ m, x }) => m.material.color.setScalar(max(0.14, on(x))));
      strung.glow.visible = back > 0;
      if (back > 0 && back < 7) { const { position, color } = strung.glow.geometry.attributes; for (let i = 0; i < position.count; i++) { const v = on(position.getX(i)) * 0.95; color.setXYZ(i, v, v, v); } color.needsUpdate = true; }
      strung.pools.material.opacity = min(0.3, max(0, back - 1.7) * 0.11); strung.pools.visible = back > 1.7;
      panes.forEach((m, i) => m.material.color.setScalar(max(0.05, at(m.userData.wait + speck(i) * 0.4) * 0.95)));
      plane.visible = back > 3.4;
      if (plane.visible) { const t = calm ? 0.55 : (back - 3.4) / 5.6; plane.position.set(-95 + t * 190, 13.5 + (t - 0.5) ** 2 * 22, -72); plane.rotation.z = calm ? 0 : sin(t * PI * 6) * 0.42 * max(0, 1 - abs(t - 0.5) * 3.4); }
    },
  };
}

const wheel = (b, x, y, z, r, wide = 0.12) => { b.rod([x - wide, y, z], [x + wide, y, z], r, 0.08, { seg: 12 }); b.rod([x - wide - 0.02, y, z], [x + wide + 0.02, y, z], r * 0.5, 0.6, { seg: 8 }); };
/** What's lying about, by kind. */
const LEFT = {
  bags(b, q) {
    const across = q.x1 - q.x0 > q.z1 - q.z0, [a0, a1, c0, c1] = across ? [q.x0, q.x1, q.z0, q.z1] : [q.z0, q.z1, q.x0, q.x1], n = Math.round((a1 - a0) / 0.5), L = (a1 - a0) / n;
    for (let r = 0; r < 4; r++) for (let i = 0; i < n + (r % 2); i++) for (const o of [0.26, 0.74]) { const from = max(a0, a0 + (i - (r % 2) / 2) * L) + 0.015, to = min(a1, a0 + (i + 1 - (r % 2) / 2) * L) - 0.015, c = c0 + (c1 - c0) * o, y = 0.14 + r * 0.255, p = (u) => (across ? [u, y, c] : [c, y, u]); const [bx, by, bz] = p((from + to) / 2), long = to - from, t = 0.5 + speck(i + r * 9, q.x0 + o) * 0.28, turn = (speck(i, r + o) - 0.5) * 0.12, bag = (l, h, d) => b.mid(bx, by, bz, across ? l : d, h, across ? d : l, t, CLOTH, 0, turn); bag(long, 0.17, 0.27); bag(long * 0.72, 0.245, 0.35); }
  },
  wood(b, q) { const n = q.x1 - q.x0 > 2 ? 2 : 1, m = q.z1 - q.z0 > 2 ? 2 : 1; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const w = (q.x1 - q.x0) / n, d = (q.z1 - q.z0) / m; crate(b, q.x0 + i * w, q.x0 + (i + 1) * w, 0, q.y1, q.z0 + k * d, q.z0 + (k + 1) * d, 0.42 + speck(i, k + q.x0) * 0.12); } },
  drums(b, q) { const n = Math.round((q.x1 - q.x0) / 0.6), m = Math.round((q.z1 - q.z0) / 0.6); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const x = q.x0 + (i + 0.5) * 0.6, z = q.z0 + (k + 0.5) * 0.6, t = 0.26 + speck(i, k + q.z0) * 0.3; b.rod([x, 0, z], [x, 0.95, z], 0.28, t, { seg: 11 }); for (const y of [0.02, 0.32, 0.62, 0.92]) b.rod([x, y, z], [x, y + 0.04, z], 0.3, t * 1.5, { seg: 11 }); b.rod([x + 0.12, 0.96, z], [x + 0.12, 0.985, z], 0.05, 0.9, { seg: 6 }); } },
  bench(b, q) { b.box(q.x0, q.x1, 0.86, 0.95, q.z0, q.z1, 0.6, PLANK); for (const z of [q.z0 + 0.1, (q.z0 + q.z1) / 2, q.z1 - 0.1]) b.box(q.x0 + 0.08, q.x1 - 0.08, 0, 0.86, z - 0.05, z + 0.05, 0.35); b.box(q.x0 + 0.1, q.x1 - 0.1, 0.25, 0.3, q.z0, q.z1, 0.4, PLANK); for (let i = 0; i < 9; i++) { const z = q.z0 + 0.3 + i * (q.z1 - q.z0 - 0.5) / 8; if (abs(z + 96) < 0.7) continue; if (i % 3) b.mid(q.x0 + 0.3 + speck(i) * 0.4, 0.98, z, 0.32, 0.03, 0.06, 1, 0, 0, speck(i, 3) * 3); else b.rod([q.x0 + 0.45, 0.95, z], [q.x0 + 0.45, 1.14, z], 0.09, 0.5 + speck(i, 4) * 0.4, { seg: 8 }); } },
  table(b, q) { b.box(q.x0, q.x1, q.y1 - 0.07, q.y1, q.z0, q.z1, 0.6, PLANK); for (const x of [q.x0 + 0.05, q.x1 - 0.05]) for (const z of [q.z0 + 0.05, q.z1 - 0.05]) b.box(x - 0.04, x + 0.04, 0, q.y1, z - 0.04, z + 0.04, 0.4); b.rod([q.x0 + 0.2, q.y1, q.z0 + 0.2], [q.x0 + 0.2, q.y1 + 0.11, q.z0 + 0.2], 0.045, 1, { seg: 7 }); b.mid(q.x0 + 0.5, q.y1 + 0.01, q.z0 + 0.4, 0.4, 0.01, 0.3, 1.1, 0, 0, 0.3); },
  bowser(b, q) {
    const x = (q.x0 + q.x1) / 2; b.rod([x, 1.62, -57.1], [x, 1.62, -53.3], 1.02, 0.62, { seg: 14, flat: 0.92 }); for (const z of [-57, -55.8, -54.6, -53.45]) b.rod([x, 1.62, z], [x, 1.62, z + 0.08], 1.06, 0.4, { seg: 14, flat: 0.92 }); b.box(q.x0 + 0.1, q.x1 - 0.1, 0.55, 0.72, -59.4, -53.2, 0.22); b.rod([x, 2.5, -55.2], [x, 2.7, -55.2], 0.22, 0.5, { seg: 8 });
    b.cut([[-59.6, 0.5], [-59.6, 1.35], [-59, 1.45], [-58.8, 2.35], [-57.5, 2.4], [-57.5, 0.5]], q.x0 + 0.12, q.x1 - 0.12, 0, "z", 0.5); b.cut([[-58.93, 1.5], [-58.76, 2.22], [-58.6, 2.22], [-58.6, 1.5]], q.x0 + 0.24, q.x1 - 0.24, -0.02, "z", 0.05); b.cut([[-58.7, 1.5], [-58.6, 2.2], [-57.75, 2.2], [-57.75, 1.5]], q.x0 + 0.11, q.x1 - 0.11, 0, "z", 0.05);
    for (const s of [-1, 1]) { b.rod([x + s * 0.8, 0.95, -59.6], [x + s * 0.8, 0.95, -59.68], 0.14, 1.3, { seg: 9 }); for (const z of [-58.5, -55, -54]) wheel(b, x + s * 0.92, 0.45, z, 0.45, 0.14); b.box(x + s * 1.12, x + s * 1.2, 0.7, 0.95, -57, -53.4, 0.75); }
  },
  tug(b, q) { const y = 0.42, x0 = q.x0, x1 = q.x1, z = (q.z0 + q.z1) / 2; b.box(x0, x0 + 1.3, y, 1.12, z - 0.5, z + 0.5, 0.6); b.box(x0 - 0.02, x0 + 0.05, 0.5, 1.05, z - 0.4, z + 0.4, 0.15); b.box(x0 + 1.2, x1, y, 0.66, z - 0.6, z + 0.6, 0.45); b.box(x1 - 0.7, x1 - 0.1, 0.66, 0.8, z - 0.35, z + 0.35, 0.2); b.box(x1 - 0.16, x1, 0.66, 1.28, z - 0.35, z + 0.35, 0.24); b.rod([x0 + 1.25, 1.05, z], [x0 + 1.5, 1.26, z], 0.02, 0.3); b.rod([x0 + 1.49, 1.24, z], [x0 + 1.52, 1.28, z], 0.19, 0.15, { seg: 10 }); for (const [x, r] of [[x0 + 0.35, 0.3], [x1 - 0.45, 0.4]]) for (const s of [-1, 1]) { b.rod([x, r, z + s * 0.52], [x, r, z + s * 0.78], r, 0.08, { seg: 12 }); b.rod([x, r, z + s * 0.5], [x, r, z + s * 0.8], r * 0.5, 0.65, { seg: 8 }); } b.rod([x0, 0.45, z], [-2, 0.45, -62], 0.03, 0.35); },
  trolley(b, q) { b.box(q.x0, q.x1, 0.38, 0.48, q.z0, q.z1, 0.45, PLANK); for (const x of [q.x0 + 0.4, q.x1 - 0.4]) for (const z of [q.z0 + 0.06, q.z1 - 0.06]) b.rod([x, 0.2, z - 0.05], [x, 0.2, z + 0.05], 0.2, 0.08, { seg: 9 }); for (let i = 0; i < 9; i++) { const x = q.x0 + 0.42 + (i % 3) * 0.86, z = q.z0 + 0.3 + Math.floor(i / 3) * 0.3, t = 0.3 + speck(i, 8) * 0.45, h = 0.42 + speck(i, 9) * 0.26; b.box(x - 0.36, x + 0.36, 0.48, 0.48 + h, z - 0.12, z + 0.14, t, i % 2 ? CLOTH : PLANK); b.box(x - 0.09, x + 0.09, 0.48 + h, 0.53 + h, z - 0.02, z + 0.03, 0.9); } },
  coil(b, q) { const x = (q.x0 + q.x1) / 2; for (let z = q.z0 + 0.2; z < q.z1; z += 0.34) for (let k = 0; k < 9; k++) { const a = (i) => { const t = (i / 9) * PI * 2; return [x + cos(t) * 0.42, 0.5 + sin(t) * 0.48, z + (i / 9) * 0.34]; }; b.rod(a(k), a(k + 1), 0.016, 0.55, { seg: 3 }); } for (let z = q.z0 + 1; z < q.z1; z += 3.2) for (const s of [-1, 1]) b.rod([x - s * 0.6, 0, z], [x + s * 0.5, 1.3, z], 0.05, 0.4, { seg: 5 }); },
};
function fence(b) {
  const run = (at, n, L) => { for (let i = 0; i <= n; i++) { const [x, z] = at((i * L) / n); b.box(x - 0.06, x + 0.06, 0, 2.4, z - 0.06, z + 0.06, 0.6, STONE); if (i === n) break; const [X, Z] = at(((i + 1) * L) / n); for (const y of [0.1, 0.55, 1, 1.45, 1.9, 2.32]) b.rod([x, y, z], [X, y, Z], 0.012, 0.5, { seg: 3 }); for (let k = 0; k < 7; k++) { const t = k / 7, u = (k + 1) / 7, p = (m, y) => [x + (X - x) * m, y, z + (Z - z) * m]; b.rod(p(t, 0.1), p(u, 1), 0.008, 0.38, { seg: 3 }); b.rod(p(t, 1), p(u, 1.9), 0.008, 0.38, { seg: 3 }); b.rod(p(u, 0.1), p(t, 1), 0.008, 0.38, { seg: 3 }); b.rod(p(u, 1), p(t, 1.9), 0.008, 0.38, { seg: 3 }); } } };
  for (const s of [-1, 1]) { run((u) => [s * (EDGE + 0.05), -u], 16, 53); run((u) => [s * (EDGE + 0.05), -71 - u], 17, abs(NORTH) - 71); run((u) => [s * (2 + u), 0.05], 10, EDGE - 2); run((u) => [s * u, NORTH - 0.05], 11, EDGE); b.box(s * 2 - 0.2, s * 2 + 0.2, 0, 2.7, -0.15, 0.25, 0.7, STONE); }
  for (const s of [-1, 1]) { for (const y of [0.2, 1.1, 2]) b.rod([s * 0.03, y, 0.15], [s * 1.8, y, 0.15], 0.03, 0.6, { seg: 5 }); for (let i = 0; i < 6; i++) b.rod([s * (0.05 + i * 0.35), 0.2, 0.15], [s * (0.05 + i * 0.35), 2, 0.15], 0.016, 0.55, { seg: 4 }); }
}
function hangars(b) {
  for (const { x0, x1, z0, z1, open, number } of HANGARS) {
    const mid = (x0 + x1) / 2, half = (x1 - x0) / 2 + 0.35, face = open > 0 ? z1 : z0, arc = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [mid - half + t * half * 2, EAVES + 0.18 + sin(t * PI) ** 0.8 * 3]; });
    b.cut(arc, z0 - 0.3, z1 + 0.3, 0, "x", 0.34, TIN); for (let i = 0; i < 14; i++) for (const z of [z0 - 0.32, z1 + 0.32]) b.rod([...arc[i], z], [...arc[i + 1], z], 0.09, 0.8, { seg: 5 });
    b.box(mid - WAY - 3, mid + WAY + 3, OVER, OVER + 0.18, face - open * 0.1, face + open * 0.5, 0.6); // the rail, and the doors run back along it
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const a = mid + s * (WAY - 0.4 + k * 0.5), c = a + s * 2.6, z = face + open * (0.24 + k * 0.12); b.box(a, c, 0.05, OVER, z - 0.05, z + 0.05, 0.52, TIN); for (const y of [0.1, 2.2, OVER - 0.2]) b.box(a, c, y, y + 0.14, z - 0.07, z + 0.07, 0.72); b.rod([a, 0.15, z + open * 0.06], [c, 2.2, z + open * 0.06], 0.05, 0.72, { seg: 4 }); }
    write({ rect: (x, y, w, h) => { const S = 0.27, W = (wideOf(String(number), 1, 1) * S) / 2, f = face + open * 0.33, a = -W + x * S, c = -W + (x + w) * S; b.box(mid + open * a, mid + open * c, 7.75 - (y + h) * S, 7.75 - y * S, f, f + open * 0.03, 1.2); } }, 0, 0, String(number), 1, 1, 1);
    for (let i = 1; i < 6; i++) { const z = z0 + ((z1 - z0) * i) / 6; b.box(x0, x1, EAVES - 0.45, EAVES - 0.36, z - 0.05, z + 0.05, 0.5); for (let k = 0; k < 10; k++) { const x = x0 + ((x1 - x0) * k) / 10, X = x + (x1 - x0) / 10; b.rod([x, k % 2 ? EAVES - 0.05 : EAVES - 0.4, z], [X, k % 2 ? EAVES - 0.4 : EAVES - 0.05, z], 0.03, 0.5, { seg: 4 }); } for (const s of [-1, 1]) b.box(s > 0 ? x1 - 0.42 : x0 + 0.15, s > 0 ? x1 - 0.15 : x0 + 0.42, 0, EAVES, z - 0.09, z + 0.09, 0.55); }
  }
  // Up on trestles in the second one, with its engine out.
  b.rod([14.6, 1, -101.6], [14.6, 1, -100.6], 0.42, 0.5, { seg: 10 }); for (let i = 0; i < 7; i++) { const a = (i * PI * 2) / 7; b.rod([14.6, 1, -101.1], [14.6 + cos(a) * 0.62, 1 + sin(a) * 0.62, -101.1], 0.12, 0.35 + (i % 2) * 0.2, { seg: 7 }); } for (const s of [-1, 1]) b.rod([14.6 + s * 0.6, 0, -101.1], [14.6, 0.9, -101.1], 0.05, 0.6, { seg: 5 });
}
/** A small one. It's the same on the ground or in the air. */
function light(b, x, z, way, up) {
  const p = (u) => z + way * u, tone = up ? 0.8 : 0.78;
  b.rod([x, 1.15, p(-0.9)], [x, 1.15, p(1.7)], 0.54, tone, { seg: 10 }); b.rod([x, 1.15, p(-0.9)], [x, 1.42, p(-3.5)], 0.54, tone, { seg: 10, end: 0.28 }); b.rod([x, 1.15, p(1.7)], [x, 1.12, p(2.75)], 0.52, 0.45, { seg: 10, end: 0.72 }); b.rod([x, 1.12, p(2.75)], [x, 1.12, p(3)], 0.13, 1, { seg: 8, end: 0.2 });
  const c0 = min(p(-0.7), p(1.2)), c1 = max(p(-0.7), p(1.2)); b.box(x - 0.44, x + 0.44, 1.5, 2.06, c0, c1, 0.08); for (const s of [-1, 1]) for (const u of [-0.7, 0.25, 1.2]) b.box(x + s * 0.42, x + s * 0.47, 1.5, 2.06, p(u) - 0.04, p(u) + 0.04, tone);
  b.box(x - 5, x + 5, 2.06, 2.2, z - 0.72, z + 0.72, tone * 1.1); b.box(x - 5.02, x + 5.02, 2.09, 2.17, z - 0.8, z + 0.8, tone * 0.8); for (const s of [-1, 1]) { b.rod([x + s * 0.5, 0.85, p(0.3)], [x + s * 2.9, 2.08, p(0.3)], 0.045, 0.7, { seg: 5 }); b.box(x + s * 3.4, x + s * 4.3, 2.2, 2.21, z - 0.5, z + 0.5, 0.25); b.rod([x + s * 0.4, 0.8, p(0.95)], [x + s * 0.85, 0.32, p(0.95)], 0.05, 0.6, { seg: 5 }); wheel(b, x + s * 0.9, 0.3, p(0.95), 0.3, 0.08); }
  b.box(x - 1.5, x + 1.5, 1.42, 1.49, min(p(-3.55), p(-2.9)), max(p(-3.55), p(-2.9)), tone); b.cut([[way * -2.7, 1.45], [way * -3.3, 2.35], [way * -3.7, 2.35], [way * -3.7, 1.35]], x - 0.04, x + 0.04, z, "z", tone); wheel(b, x, 0.95, p(-3.4), 0.12, 0.04);
  if (up) b.rod([x, 1.12, p(2.9)], [x, 1.12, p(2.92)], 0.95, 0.35, { seg: 14 }); else b.mid(x, 1.12, p(2.88), 1.85, 0.13, 0.04, 0.3, PLANK, 0, 0, 0.35);
  for (const s of [-1, 1]) b.box(x + s * 0.5, x + s * 0.56, 1.05, 1.17, min(p(-1), p(1.6)), max(p(-1), p(1.6)), 0.2);
}
function big(b) {
  const { x, nose, tail, engines } = BIG, y = 2.42, r = 1.24;
  b.rod([x, y, -48.4], [x, y, -41.4], r, 0.72, { seg: 16 }); b.rod([x, y, -41.4], [x, y + 0.45, tail], r, 0.72, { seg: 16, end: 0.2 }); b.rod([x, y, -48.4], [x, y - 0.12, -49.7], r, 0.7, { seg: 16, end: 0.66 }); b.rod([x, y - 0.12, -49.7], [x, y - 0.2, nose], r * 0.66, 0.3, { seg: 16, end: 0.4 });
  for (const s of [-1, 1]) { b.mid(x + s * 0.46, y + 0.72, -49.02, 0.78, 0.5, 0.42, 0.05, 0, -0.62, s * -0.32); for (let i = 0; i < 6; i++) { const z = -47.2 + i * 1.12; if (s < 0 && i === 5) continue; b.box(x + s * 1.18, x + s * 1.235, y + 0.12, y + 0.56, z - 0.2, z + 0.2, 0.06); b.box(x + s * 1.19, x + s * 1.22, y + 0.06, y + 0.62, z - 0.26, z + 0.26, 0.9); } b.box(x + s * 1.2, x + s * 1.255, y - 0.28, y - 0.12, -48.4, -41.4, 0.16); }
  b.box(x - 1.27, x - 1.2, y - 0.75, y + 0.75, -41.9, -41.1, 0.05); b.box(x - 1.9, x - 1.24, y - 0.72, y + 0.76, -41.05, -40.98, 0.7); // the door's been left open
  b.box(x - 13, x + 13, 2.4, 2.62, -45.3, -43.1, 0.78); b.box(x - 8, x + 8, 2.36, 2.66, -45.75, -42.85, 0.72); for (const s of [-1, 1]) { b.rod([x + s * 13, 2.51, -45.2], [x + s * 13, 2.51, -43.2], 0.13, 0.9, { seg: 6 }); b.box(x + s * 9, x + s * 12.6, 2.62, 2.64, -43.6, -43.1, 0.45); }
  for (const e of engines) { b.rod([e, y, -47.4], [e, y, -45], 0.62, 0.6, { seg: 14 }); b.rod([e, y, -45], [e, y + 0.02, -42.9], 0.62, 0.6, { seg: 14, end: 0.3 }); b.rod([e, y, -47.5], [e, y, -47.38], 0.54, 0.08, { seg: 14 }); b.rod([e, y, -47.4], [e, y, -47.95], 0.17, 0.95, { seg: 9, end: 0.2 }); for (let k = 0; k < 3; k++) { const a = PI / 2 + (k * PI * 2) / 3; b.mid(e + cos(a) * 0.62, y + sin(a) * 0.62, -47.72, 1.2, 0.17, 0.05, 0.28, 0, 0, 0, a); } wheel(b, e, 0.57, -44.65, 0.57, 0.24); for (const s of [-1, 1]) b.rod([e + s * 0.32, 0.57, -44.65], [e + s * 0.2, 2, -44.6], 0.06, 0.8, { seg: 6 }); }
  wheel(b, x, 0.42, -48.65, 0.42, 0.18); b.rod([x, 0.5, -48.65], [x, 1.5, -48.6], 0.08, 0.8, { seg: 6 });
  b.box(x - 4.2, x + 4.2, 2.92, 3.04, -37.5, -36.1, 0.76); b.cut([[-38.6, 3], [-36.9, 5.7], [-35.7, 5.7], [-35.6, 2.8]], x - 0.09, x + 0.09, 0, "z", 0.76); b.cut([[-37.25, 4.6], [-36.95, 5.1], [-35.72, 5.1], [-35.7, 4.6]], x - 0.1, x + 0.1, 0, "z", 0.25);
}
function wreck(b) {
  const { x, z } = WRECK; b.rod([x, 0.45, z - 1.7], [x + 0.1, 1.15, z + 0.3], 0.55, 0.6, { seg: 10 }); b.rod([x + 0.1, 1.15, z + 0.3], [x + 0.3, 2.9, z + 3], 0.54, 0.62, { seg: 10, end: 0.3 }); b.rod([x, 0.42, z - 1.7], [x, 0.2, z - 2.4], 0.5, 0.25, { seg: 10, end: 0.7 });
  b.mid(x + 0.1, 1.35, z - 0.35, 0.8, 0.5, 1.4, 0.06, 0, -0.35); b.mid(x + 2.1, 1.75, z - 0.6, 4.4, 0.13, 1.4, 0.75, 0, -0.35, 0, 0.12); b.mid(x - 2.5, 0.36, z - 1, 3.3, 0.14, 1.35, 0.7, 0, 0.12, 0.12, -0.12); b.mid(x + 0.28, 2.85, z + 2.8, 2.7, 0.08, 0.6, 0.72, 0, -0.55, 0.1, 0.1); b.cut([[z + 2.4, 2.8], [z + 2.3, 3.8], [z + 2.7, 3.95], [z + 3.3, 3]], x + 0.24, x + 0.32, 0, "z", 0.72);
  b.mid(x - 0.5, 0.3, z - 2.5, 1.1, 0.13, 0.04, 0.3, 0, 0.4, 0.2, 0.5); for (let i = 0; i < 26; i++) b.mid(x + (speck(i, 1) - 0.5) * 7, 0.04, z + (speck(i, 2) - 0.45) * 6, 0.12 + speck(i) * 0.4, 0.04, 0.08 + speck(i, 3) * 0.2, 0.3 + speck(i, 4) * 0.5, 0, 0, i); for (const s of [-1, 1]) b.box(x + s * 0.7 - 0.1, x + s * 0.7 + 0.1, 0.003, 0.012, z - 1, z + 8, 0.12);
}
function hut(b) { const { x0, x1, z0, z1 } = HUT; b.cut([[x0 - 0.3, 2.62], [(x0 + x1) / 2, 3.5], [x1 + 0.3, 2.62]], z0 - 0.3, z1 + 0.3, 0, "x", 0.3, TIN); b.box(x0 - 0.05, x1 + 0.05, 0.92, 1.02, z0 - 0.1, z0 + 0.2, 0.8); b.box((x0 + x1) / 2 - 0.04, (x0 + x1) / 2 + 0.04, 1, 2, z0 + 0.05, z0 + 0.1, 0.8); b.box(x0 - 0.05, x0 + 0.2, 0, 2.2, -8.36, -8.28, 0.8); b.box(x0 - 0.05, x0 + 0.2, 0, 2.2, -7.02, -6.94, 0.8); b.box(x1 - 0.22, x1 - 0.15, 1.3, 2, -8.6, -7.2, 1); for (let i = 0; i < 9; i++) b.box(x1 - 0.24, x1 - 0.21, 1.4 + (i % 3) * 0.18, 1.5 + (i % 3) * 0.18, -8.5 + Math.floor(i / 3) * 0.42, -8.2 + Math.floor(i / 3) * 0.42, 0.3);
  b.box(-5.3, -4.9, 0, 1.15, -5.15, -4.75, 0.6, STONE); for (let i = 0; i < 9; i++) b.rod([-5.1 + i * 0.2, 1.05 + i * 0.62, -4.95], [-4.9 + i * 0.2, 1.67 + i * 0.62, -4.95], 0.055, i % 2 ? 0.2 : 1, { seg: 5 }); } // the barrier, stuck up
function shed(b) {
  const { x0, x1, z0, z1 } = SHED; b.box(x0 - 0.3, x1 + 0.3, 3.3, 3.9, z1, z1 + 0.15, 0.7, PLASTER); for (const s of [0, 1]) b.box(s ? -21.5 : -30.8, s ? -21.25 : -30.55, 0, 3.2, z1, z1 + 2.2, 0.5, PLANK);
  const a = -29.8, c = -27.6, m = (a + c) / 2; b.box(a, c, 0.5, 1.5, -99.8, -95.6, 0.4); b.cut([[-95.7, 0.5], [-95.7, 2.3], [-94.9, 2.3], [-94.65, 1.5], [-94.4, 1.4], [-94.4, 0.5]], a + 0.05, c - 0.05, 0, "z", 0.44); b.cut([[-94.92, 1.55], [-95.1, 2.18], [-95.3, 2.18], [-95.3, 1.55]], a + 0.15, c - 0.15, 0.03, "z", 0.05); for (const s of [-1, 1]) { for (const z of [-98.6, -95.2]) wheel(b, m + s * 0.92, 0.45, z, 0.45, 0.14); b.rod([m + s * 0.7, 0.95, -94.4], [m + s * 0.7, 0.95, -94.3], 0.15, 1.3, { seg: 9 }); b.rod([m + s * 0.3, 2.42, -100.3], [m + s * 0.3, 2.42, -94.6], 0.05, 0.9, { seg: 5 }); b.box(m + s * 1.09, m + s * 1.13, 0.7, 1.3, -99.4, -96.2, 0.7); } for (let i = 0; i < 13; i++) b.rod([m - 0.3, 2.42, -100 + i * 0.42], [m + 0.3, 2.42, -100 + i * 0.42], 0.03, 0.9, { seg: 4 }); b.rod([m, 2.3, -95.3], [m, 2.46, -95.3], 0.12, 1.1, { seg: 8 }); b.box(a + 0.1, c - 0.1, 1.5, 1.95, -99.6, -96, 0.25);
  for (let i = 0; i < 5; i++) { b.rod([x1 - 3.8 + i * 0.7, 2.1, z0 + 0.26], [x1 - 3.8 + i * 0.7, 2.1, z0 + 0.4], 0.04, 0.8); b.mid(x1 - 3.8 + i * 0.7, 1.5, z0 + 0.38, 0.42, 1.1, 0.12, 0.25, CLOTH); b.rod([x1 - 3.8 + i * 0.7, 2.2, z0 + 0.4], [x1 - 3.8 + i * 0.7, 2.36, z0 + 0.4], 0.16, 0.8, { seg: 8, end: 0.6 }); }
}
function tower(b) {
  const { x, front, back, floor: f, sill, head, top } = TOWER, w = x + 0.02;
  for (const y of [0, f - 0.2, sill - 0.12]) b.box(-x - 0.08, x + 0.08, y, y + 0.16, y ? back - 0.08 : back - 0.1, y ? back + 0.05 : back, 0.95, STONE);
  for (const y of [f - 0.25, sill - 0.14, head]) { b.box(-x - 0.1, x + 0.1, y, y + 0.16, front - 0.02, front + 0.12, 0.95, STONE); for (const s of [-1, 1]) b.box(s * (x - 0.02), s * (x + 0.12), y, y + 0.16, back, front, 0.95, STONE); }
  for (let i = -2; i <= 2; i++) { if (i) for (const z of [front - 0.12, back + 0.12]) b.box((i - Math.sign(i) * 0.5) * 1.6 - 0.035, (i - Math.sign(i) * 0.5) * 1.6 + 0.035, sill, head, z - 0.05, z + 0.05, 0.5); for (const s of [-1, 1]) b.box(s * (x - 0.17), s * (x - 0.07), sill, head, (front + back) / 2 + i * 1.25 - 0.035, (front + back) / 2 + i * 1.25 + 0.035, 0.5); }
  b.box(0.75, 2.65, 2.42, 2.55, front, front + 0.9, 0.8, STONE); for (const X of [0.94, 2.4]) b.box(X, X + 0.08, 0, 2.36, front - 0.27, front + 0.04, 0.35); // over the door
  b.box(-3.1, -1.3, 1.1, 2.3, front - 0.01, front + 0.05, 0.9); b.box(-3, -1.4, 1.2, 2.2, front + 0.02, front + 0.06, 0.05);
  // Up on the roof: a rail, the aerials, and the pole for the sock.
  for (const s of [-1, 1]) { b.box(s * w, s * (w - 0.04), top + 0.95, top + 1, back, front, 0.7); b.box(-w, w, top + 0.95, top + 1, s > 0 ? front - 0.04 : back, s > 0 ? front : back + 0.04, 0.7); for (let i = 0; i <= 6; i++) b.rod([s * x, top + 0.2, back + (i * (front - back)) / 6], [s * x, top + 1, back + (i * (front - back)) / 6], 0.025, 0.65, { seg: 4 }); }
  for (let i = 0; i <= 6; i++) for (const z of [front, back]) b.rod([-x + (i * x) / 3, top + 0.2, z], [-x + (i * x) / 3, top + 1, z], 0.025, 0.65, { seg: 4 });
  b.rod([-3.4, top, back + 0.6], [-3.4, top + 3.7, back + 0.6], 0.05, 0.75, { seg: 6 }); b.rod([2.6, top, back + 1], [2.6, top + 5, back + 1], 0.04, 0.6, { seg: 5, end: 0.4 }); for (const y of [2.6, 3.4, 4.2]) b.rod([1.9, top + y, back + 1], [3.3, top + y, back + 1], 0.02, 0.6, { seg: 4 }); b.rod([0, top + 0.2, -114], [0, top + 0.8, -114], 0.3, 0.6, { seg: 10 }); b.rod([0, top + 0.8, -114], [0, top + 1.2, -114], 0.24, 0.3, { seg: 10 });
  // The stairs' rail, and the desk: the switch, dials, a telephone off its hook, and the strips with who's due in.
  for (let i = 0; i < 9; i++) b.rod([-2.8 + i * 0.8, f, -116.35], [-2.8 + i * 0.8, f + 0.95, -116.35], 0.025, 0.6, { seg: 4 }); b.box(-2.85, x - 0.25, f + 0.9, f + 0.97, -116.4, -116.3, 0.5, PLANK);
  const d = f + 0.85; b.box(-2.65, 2.65, d - 0.04, d, -111, front - 0.22, 0.62, PLANK); b.box(-0.2, 0.2, d, d + 0.42, SWITCH.z - 0.14, SWITCH.z + 0.16, 0.5); b.box(-0.14, 0.14, d + 0.06, d + 0.36, SWITCH.z - 0.16, SWITCH.z - 0.13, 0.85); b.rod([0.18, 5, SWITCH.z], [0.3, 5, SWITCH.z], 0.06, 0.8, { seg: 8 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const X = s * (0.75 + i * 0.42); b.box(X - 0.18, X + 0.18, d, d + 0.3, SWITCH.z - 0.02, SWITCH.z + 0.22, 0.28); b.rod([X, d + 0.15, SWITCH.z - 0.02], [X, d + 0.15, SWITCH.z - 0.045], 0.11, 0.95, { seg: 12 }); b.mid(X + 0.02, d + 0.18, SWITCH.z - 0.05, 0.015, 0.09, 0.01, 0.04, 0, 0, 0, i); }
  b.box(-2.4, -2.05, d, d + 0.1, -110.9, -110.6, 0.12); b.mid(-1.75, d + 0.03, -110.8, 0.26, 0.06, 0.08, 0.12, 0, 0, 0.7); b.mid(1.5, d + 0.008, -110.82, 0.5, 0.012, 0.22, 1.1); b.rod([2.3, d, -110.7], [2.3, d + 0.1, -110.7], 0.05, 1, { seg: 7 });
  b.box(-3.74, -3.7, f + 0.1, f + 0.8, -114.6, -112.6, 0.85); for (let i = 0; i < 7; i++) b.box(-3.7, -3.69, f + 0.2 + i * 0.08, f + 0.24 + i * 0.08, -114.5, -113 - speck(i) * 0.8, 0.3);
}
function floor(b) {
  const flat = (x0, x1, z0, z1, y, tone, pat = SLAB) => b.box(x0, x1, y - 0.1, y, z0, z1, tone, pat), { z0, z1 } = RUNWAY, mid = (z0 + z1) / 2;
  flat(-130, 130, NORTH - 60, 50, 0, 0.6, FROST); flat(-130, 130, z0, z1, 0.012, 0.36); flat(-29, 27, z1, -34, 0.008, 0.42); flat(12, 29, -85, z0, 0.008, 0.42); flat(-2.6, 2.6, -34, 6, 0.008, 0.4); flat(-3.4, 3.4, -110, z0, 0.008, 0.44); flat(-28, -21, -93, z0, 0.008, 0.38);
  for (let x = -126; x < 126; x += 9) flat(x, x + 5, mid - 0.18, mid + 0.18, 0.02, 1, 0); for (const z of [z0 + 0.7, z1 - 0.9]) flat(-130, 130, z, z + 0.16, 0.02, 0.85, 0);
  for (let i = 0; i < 6; i++) flat(-31, -26, z0 + 1.7 + i * 2.2, z0 + 2.8 + i * 2.2, 0.021, 0.9, 0); for (const x of [-20.5, 20.5]) flat(x - 0.09, x + 0.09, x < 0 ? z1 : -85, x < 0 ? -34 : z0, 0.02, 0.8, 0);
  for (const h of HANGARS) flat(h.x0, h.x1, h.z0, h.z1, 0.014, 0.5); flat(-TOWER.x, TOWER.x, TOWER.back, TOWER.front, 0.014, 0.55, PLANK); flat(HUT.x0, HUT.x1, HUT.z0, HUT.z1, 0.014, 0.45, PLANK); flat(SHED.x0, SHED.x1, SHED.z0, SHED.z1, 0.014, 0.42);
  for (let i = 0; i < 40; i++) { const x = (speck(i, 1) - 0.5) * 50, z = -36 - speck(i, 2) * 46; flat(x, x + 0.3 + speck(i, 3) * 1.2, z, z + 0.2 + speck(i, 4) * 0.8, 0.016 + i * 0.00005, 0.2, 0); } // oil, over the years
  const hard = (x, z) => (z < z1 + 0.5 && z > z0 - 0.5) || (z > -54.5 && z < -33.5 && x > -29.5 && x < 27.5) || abs(x) < 3.8 || (z < z0 && z > -110 && x > 11.5 && x < 30.5) || (x < -20.5 && z > -102 && z < z0) || (x < -10.6 && x > -30.6 && z > -35 && z < -12) || (x > 5 && x < 9.8 && z > -10);
  for (let i = 0; i < 1100; i++) { const x = (speck(i, 11) - 0.5) * 66, z = -1 - speck(i, 12) * 124; if (hard(x, z)) continue; for (let k = 0; k < 3; k++) { const h = 0.1 + speck(i, k + 13) * 0.2; b.cut([[-0.05, 0], [0.05, 0], [(k - 1) * 0.09, h]], z, z + 0.012, x + k * 0.07, "x", 0.6 + speck(i, k) * 0.25); } }
}
/** The searchlight, on its own stand on the tower's roof: the light on the ground, the light in the air, and the lamp itself. */
function searchlight(scene) {
  const { x, y, z, half } = JOB.sweep, long = 74, { top } = TOWER, stand = new Batch(), head = new T.Group(), h = new Batch();
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const at = (t) => [x + i * (0.8 - t * 0.35), top + 0.2 + t * (y - top - 0.95), z + j * (0.8 - t * 0.35)]; stand.rod(at(0), at(1), 0.05, 0.55, { seg: 5 }); const [I, J] = i === j ? [-i, j] : [i, -j]; for (let k = 0; k < 3; k++) { const a = at(k / 3), t = (k + 1) / 3; stand.rod(a, [x + I * (0.8 - t * 0.35), top + 0.2 + t * (y - top - 0.95), z + J * (0.8 - t * 0.35)], 0.025, 0.42, { seg: 4 }); } }
  stand.box(x - 0.6, x + 0.6, y - 0.8, y - 0.7, z - 0.6, z + 0.6, 0.6); for (const s of [-1, 1]) stand.box(x + s * 0.56 - 0.04, x + s * 0.56 + 0.04, y - 0.7, y + 0.1, z - 0.08, z + 0.08, 0.5);
  const base = stand.mesh(surfaced()); base.frustumCulled = false; scene.add(base);
  h.rod([0, 0, -0.45], [0, 0, 0.3], 0.44, 0.4, { seg: 14 }); h.rod([0, 0, 0.3], [0, 0, 0.4], 0.5, 0.9, { seg: 14 }); h.rod([0, 0, -0.62], [0, 0, -0.45], 0.24, 0.5, { seg: 10 }); head.add(h.mesh(surfaced(), { cast: false }));
  const face = new T.Mesh(new T.CircleGeometry(0.43, 14), new T.MeshBasicMaterial({ color: grey(1), fog: false })); face.position.z = 0.42; head.add(face); head.position.set(x, y, z); scene.add(head);
  const light = new T.SpotLight(0xffffff, 0, 150, half * 1.08, 0.18, 0); light.position.set(x, y, z); light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.camera.near = 4; light.shadow.bias = -0.0015; light.shadow.normalBias = 0.04; scene.add(light, light.target);
  const shaft = new T.Mesh(new T.CylinderGeometry(0.4, Math.tan(half) * long, long, 28, 1, true).translate(0, -long / 2, 0).rotateX(-PI / 2), new T.ShaderMaterial({ blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { much: { value: 1 } },
    vertexShader: `varying float far; varying vec3 n; varying vec3 v; void main() { far = clamp(position.z / ${long}., 0., 1.); vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: "uniform float much; varying float far; varying vec3 n; varying vec3 v; void main() { float soft = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(vec3(much * .42 * soft * soft * pow(1. - far, .7) * smoothstep(1., 9., length(v))), 1.); }" })); shaft.position.set(x, y, z); shaft.frustumCulled = false; scene.add(shaft);
  const map = picture(32, 32, (rect) => { for (let v = 0; v < 32; v++) for (let u = 0; u < 32; u++) rect(u, v, 1, 1, max(0, 1 - hypot(u - 15.5, v - 15.5) / 16) ** 2); }), glare = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); glare.position.set(x, y, z); scene.add(glare);
  const to = new T.Vector3(...[JOB.sweep.route[0][0], 0, JOB.sweep.route[0][1]]);
  return (w, dt, calm) => {
    const s = w.sweep, on = Boolean(s?.on), back = w.back ? w.time - w.back : 0;
    if (s) to.set(s.at[0], 0, s.at[1]); if (back) to.y += (calm ? 1 : min(1, back / 4)) * 60; // when it's all over somebody turns it up to the sky
    light.target.position.copy(to); head.lookAt(to); shaft.lookAt(to);
    light.intensity = on ? 5.5 : 0; light.castShadow = on; shaft.visible = on; shaft.material.uniforms.much.value = s?.in && !back ? 0.45 : 1; // less of it when you're the one it's on, so you can see out face.material.color.setScalar(on ? 1 : 0.03);
    glare.visible = on; glare.scale.setScalar(s?.got ? 7 : s?.in ? 5 : 2.6);
  };
}
/** The lamps down both sides of the runway, on past the fence and off into the dark. */
function runway(scene) {
  const { z0, z1 } = RUNWAY, foot = new Batch(), every = [], bulbs = [], spots = [];
  for (let x = -115; x <= 115; x += 5) { const one = new Batch(); for (const z of [z0 - 0.5, z1 + 0.5]) { foot.rod([x, 0, z], [x, 0.2, z], 0.12, 0.6, { seg: 7, end: 0.6 }); one.rod([x, 0.2, z], [x, 0.34, z], 0.075, 1, { seg: 7, end: 0.6 }); every.push(x, 0.34, z); spots.push([x, z]); } const m = one.mesh(new T.MeshBasicMaterial({ color: grey(0.14) }), { cast: false, take: false }); scene.add(m); bulbs.push({ m, x }); }
  const f = foot.mesh(surfaced(), { cast: false }); f.frustumCulled = false; scene.add(f);
  const map = picture(32, 32, (rect) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) rect(x, y, 1, 1, max(0, 1 - hypot(x - 15.5, y - 15.5) / 16) ** 1.5); });
  const pools = new T.InstancedMesh(new T.PlaneGeometry(7, 7).rotateX(-PI / 2), new T.MeshBasicMaterial({ map, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }), spots.length), at = new T.Matrix4(); spots.forEach(([x, z], i) => pools.setMatrixAt(i, at.makeTranslation(x, 0.03, z))); pools.frustumCulled = false; pools.visible = false; scene.add(pools);
  const round = new T.BufferGeometry(); round.setAttribute("position", new T.Float32BufferAttribute(every, 3)); round.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(every.length), 3));
  const glow = new T.Points(round, new T.PointsMaterial({ map, size: 1.5, vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); glow.frustumCulled = false; glow.visible = false; scene.add(glow);
  return { bulbs, pools, glow };
}
/** Glass up the sides of the hangars, over their doors, and in the hut and the shed. */
function windows(scene) {
  const map = picture(24, 10, (rect) => { rect(0, 0, 24, 10, 0.9); for (let x = 0; x < 24; x += 6) rect(x, 0, 1, 10, 0.12); rect(0, 5, 24, 1, 0.12); }), out = [];
  const put = (x, y, z, w, h, turn, wait) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, color: grey(0.05) })); m.position.set(x, y, z); m.rotation.y = turn; m.userData.wait = wait; scene.add(m); out.push(m); };
  HANGARS.forEach(({ x0, x1, z0, z1, open }, k) => { for (let i = 0; i < 5; i++) { const z = z0 + ((i + 0.5) * (z1 - z0)) / 5; put(x0 - 0.17, 4.1, z, 2.6, 1.1, -PI / 2, 2.6 + k * 0.5); put(x1 + 0.17, 4.1, z, 2.6, 1.1, PI / 2, 2.6 + k * 0.5); } for (const s of [-1, 1]) put((x0 + x1) / 2 + s * 4.6, 6.6, (open > 0 ? z1 : z0) + open * 0.33, 3, 0.9, open > 0 ? 0 : PI, 2.6 + k * 0.5); if (open < 0) for (let i = 0; i < 4; i++) put(x0 + 3 + i * 4.3, 4.1, z1 + 0.17, 2.6, 1.1, 0, 2.6); else for (let i = 0; i < 4; i++) put(x0 + 3 + i * 4.3, 4.1, z0 - 0.17, 2.6, 1.1, PI, 3); });
  put((HUT.x0 + HUT.x1) / 2, 1.75, HUT.z1 + 0.02, 1.4, 0.8, 0, 3.6); put(SHED.x1 + 0.02, 2.6, -95, 1.4, 0.7, PI / 2, 3.2);
  return out;
}
