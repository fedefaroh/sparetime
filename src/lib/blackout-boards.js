// The practice yard as it's seen. Everything solid is exactly where blackout-yard.js has it, and so are the boards.
import * as T from "three";
import { MADE } from "./blackout-guns.js";
import { write } from "./high-street-letters.js";
import { BRICK, Batch, CLOTH, FROST, PLANK, SHOPS, SLAB, SLATE, STONE, TIN, grey, picture, surfaced } from "./blackout-make.js";
import { crate, sack, sky } from "./blackout-town.js";
import { BOARDS, COVER, EDGE, END, LAMPS, MARKS, RACK, SHED, boxes } from "./blackout-yard.js";
const { PI, cos, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

export function buildYard(scene) {
  SHOPS.value = 0;
  const b = new Batch();
  walls(b); shed(b); rack(b); cover(b); rails(b); poles(b); about(b);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  const g = new Batch(); floor(g); const ground = g.mesh(surfaced(), { cast: false }); ground.frustumCulled = false; scene.add(ground);
  numbers(scene);
  const hung = guns(scene);
  { const pane = new T.MeshBasicMaterial({ color: grey(0.62) }); for (const x of [3.4, 6.2]) { const m = new T.Mesh(new T.PlaneGeometry(1.5, 1), pane); m.position.set(x, 1.65, SHED - 0.03); m.rotation.y = PI; scene.add(m); } }
  return {
    ...sky(scene), lever: new T.Group(), dim: 0.17,
    moon: { from: [26, 44, 6], at: [0, 0, -28], reach: 40, far: 130 }, fog: [0.018, 34, 118],
    wake() {},
    /** The two you're holding aren't on the wall. */
    tick(w) { for (const [kind, one] of Object.entries(hung)) one.visible = !w.guns.some((gun) => gun.kind === kind); },
  };
}

function walls(b) {
  for (const s of [-1, 1]) {
    b.box(s * EDGE, s * (EDGE + 0.5), 0, 3.05, END, SHED, 0.5, BRICK); b.box(s * (EDGE - 0.08), s * (EDGE + 0.58), 3.05, 3.2, END, SHED, 0.72, SLAB);
    for (let z = SHED - 3; z > END; z -= 6.5) { b.box(s * (EDGE - 0.16), s * EDGE, 0, 2.9, z - 0.3, z + 0.3, 0.46, BRICK); b.box(s * (EDGE - 0.2), s * EDGE, 2.9, 3.05, z - 0.34, z + 0.34, 0.66, SLAB); }
  }
  b.box(-EDGE - 0.5, EDGE + 0.5, 0, 3.05, END - 0.5, END, 0.5, BRICK); b.box(-EDGE - 0.58, EDGE + 0.58, 3.05, 3.2, END - 0.58, END + 0.08, 0.72, SLAB);
  // The bank, held up with old sleepers, and dug about by everything that's gone into it.
  for (const q of boxes) if (q.kind === "bank") {
    b.box(q.x0, q.x1, q.y0, q.y1 - 0.06, q.z0, q.z1, 0.36, FROST);
    for (let y = q.y0; y < q.y1 - 0.1; y += 0.27) b.box(q.x0, q.x1, y + 0.01, y + 0.25, q.z1 - 0.02, q.z1 + 0.05, 0.3 + speck(y, q.z1) * 0.12, PLANK);
    for (let i = 0; i < 60; i++) { const x = q.x0 + speck(i, q.y1) * (q.x1 - q.x0), s = 0.2 + speck(i, 4) * 0.35; b.mid(x, q.y1 - 0.06, q.z1 - 0.1 - speck(i, 5) * 0.8, s, 0.16, s, 0.34 + speck(i, 6) * 0.14, FROST, 0, speck(i, 7) * 3); }
  }
}
function floor(b) {
  b.box(-60, 60, -0.1, 0, END - 40, 40, 0.55, FROST);
  b.box(-EDGE, EDGE, -0.08, 0.012, -4.6, SHED, 0.44, SLAB);
  b.box(-EDGE, EDGE, 0, 0.02, -0.09, 0.09, 1.1); // the line
  for (let i = 0; i < 46; i++) { const z = -4.7 - i * 1.15; b.box(-0.75 + (speck(i) - 0.5) * 0.2, 0.75 + (speck(i, 1) - 0.5) * 0.2, -0.05, 0.007, z - 1.15, z, 0.36 + speck(i, 2) * 0.05, SLAB); } // the path worn down the middle
  for (let i = 0; i < 260; i++) { const x = (speck(i, 11) - 0.5) * 19, z = -5 - speck(i, 12) * 50; if (Math.abs(x) < 1) continue; const h = 0.1 + speck(i, 13) * 0.2; for (let k = 0; k < 3; k++) b.cut([[-0.04, 0], [0.04, 0], [(k - 1) * 0.08, h]], z + k * 0.05, z + k * 0.05 + 0.01, x + k * 0.05, "x", 0.55 + speck(i, k) * 0.25); }
  for (let i = 0; i < 70; i++) b.mid((speck(i, 21) - 0.5) * 7, 0.025, -0.9 + speck(i, 22) * 2.4, 0.022, 0.022, 0.06, 1.2, 0, 0, speck(i, 23) * 3); // empties
}
/** The back of the shed, with a light on in it. */
function shed(b) {
  b.box(-EDGE, EDGE, 0, 3, SHED, SHED + 0.4, 0.42, PLANK);
  for (let k = 0; k < 9; k++) b.box(-EDGE - 0.3, EDGE + 0.3, 2.9 + k * 0.17, 3.1 + k * 0.17, SHED - 0.45 + k * 0.4, SHED + 0.1 + k * 0.4, 0.3, SLATE);
  b.box(-1.05, 1.05, 0, 2.25, SHED - 0.05, SHED, 0.62); b.box(-0.93, 0.93, 0, 2.14, SHED - 0.07, SHED - 0.04, 0.24, PLANK); for (const y of [0.5, 1.7]) b.box(-0.93, 0.93, y, y + 0.14, SHED - 0.1, SHED - 0.06, 0.36, PLANK); b.rod([0.7, 1.1, SHED - 0.07], [0.7, 1.1, SHED - 0.14], 0.045, 0.95);
  for (const x of [3.4, 6.2]) { b.box(x - 0.86, x + 0.86, 1.05, 2.25, SHED - 0.025, SHED, 0.6); b.box(x - 0.95, x + 0.95, 0.98, 1.07, SHED - 0.14, SHED, 0.72); b.box(x - 0.02, x + 0.02, 1.15, 2.15, SHED - 0.05, SHED - 0.02, 0.4); b.box(x - 0.75, x + 0.75, 1.63, 1.67, SHED - 0.05, SHED - 0.02, 0.4); }
}
const hooks = { rifle: [-7.2, 2.04], smg: [-7.2, 1.7], shotgun: [-7.2, 1.3], long: [-7.2, 0.96], pistol: [-5.15, 1.98], revolver: [-5.15, 1.52], stub: [-5.15, 1.04] };
function rack(b) {
  const { x0, x1, z, high } = RACK;
  for (let x = x0; x < x1 - 0.01; x += 0.25) b.box(x + 0.008, x + 0.242, 0.3, high, z - 0.12, z, 0.13 + speck(x, 3) * 0.04, PLANK);
  for (const y of [0.42, high - 0.16]) b.box(x0, x1, y, y + 0.1, z - 0.16, z - 0.12, 0.3, PLANK);
  for (const x of [x0 - 0.06, x1 - 0.06]) b.box(x, x + 0.12, 0, 3.02, z - 0.16, z + 0.02, 0.42, PLANK);
  // A tin roof over it, on two more posts, so nothing gets wet.
  for (const x of [x0 - 0.06, x1 - 0.06]) { b.box(x, x + 0.12, 0, 2.78, z + 2.0, z + 2.12, 0.42, PLANK); b.rod([x + 0.06, 2.2, z], [x + 0.06, 2.86, z + 0.7], 0.035, 0.42, { seg: 4 }); }
  b.mid((x0 + x1) / 2, 2.98, z + 0.95, x1 - x0 + 0.7, 0.05, 2.7, 0.42, TIN, 0.09);
  for (const [x, y] of Object.values(hooks)) for (const s of [-1, 1]) b.rod([x + s * (x < -6 ? 0.34 : 0.16), y - 0.055, z], [x + s * (x < -6 ? 0.34 : 0.16), y - 0.045, z + 0.13], 0.014, 0.8, { seg: 5 });
  b.box(x0 + 0.15, x1 - 0.15, 0.5, 0.56, z, z + 0.3, 0.5, PLANK); // a shelf of boxes under them
  for (let i = 0; i < 9; i++) { const x = x0 + 0.4 + i * 0.4, w = 0.1 + speck(i, 31) * 0.05; b.box(x - w, x + w, 0.56, 0.66 + speck(i, 32) * 0.08, z + 0.05, z + 0.24, i % 3 === 1 ? 0.92 : 0.6, i % 2 ? 0 : PLANK); b.box(x - w * 0.6, x + w * 0.6, 0.59, 0.63, z + 0.24, z + 0.245, 0.15); }
}
function guns(scene) {
  return Object.fromEntries(Object.entries(hooks).map(([kind, [x, y]]) => {
    const g = new T.Group(), one = new T.Group(); MADE[kind](one, false); one.traverse((m) => { if (m.isMesh) m.receiveShadow = true; });
    const size = new T.Box3().setFromObject(one); one.position.z = -(size.min.z + size.max.z) / 2; g.add(one); g.scale.setScalar(1.6); g.rotation.y = -PI / 2; g.position.set(x, y, RACK.z + 0.1); scene.add(g);
    return [kind, g];
  }));
}
function bags(b, x0, x1, z, high) {
  const rows = Math.round(high / 0.2);
  for (let r = 0; r < rows; r++) for (let i = 0, n = Math.round((x1 - x0) / 0.5) + (r % 2 ? 0 : 1); i < n; i++) for (const s of [-1, 1]) {
    const x = x0 + (r % 2 ? 0.25 : 0) + i * 0.5; b.mid(min(x1 - 0.2, max(x0 + 0.2, x)), r * 0.2 + 0.1, z + s * (0.3 - r * 0.02), 0.49, 0.205, 0.42, 0.5 + speck(i * 3 + r, x0 + s) * 0.16, CLOTH, (speck(i, r) - 0.5) * 0.12, (speck(i, r + 3) - 0.5) * 0.16);
  }
}
function cover(b) {
  for (const [x0, x1, z, kind] of COVER) { if (kind === "bags") bags(b, x0, x1, z, 0.8); else { crate(b, x0, x0 + 1, 0, 0.8, z - 0.5, z + 0.5, 0.46); crate(b, x1 - 1, x1, 0, 0.8, z - 0.5, z + 0.5, 0.54); } }
  const table = boxes.find((q) => q.kind === "table"), tall = boxes.find((q) => q.kind === "wood" && q.y1 > 1);
  b.box(table.x0, table.x1, 0.88, 0.98, table.z0, table.z1, 0.55, PLANK); for (const x of [table.x0 + 0.05, table.x1 - 0.17]) for (const z of [table.z0 + 0.05, table.z1 - 0.17]) b.box(x, x + 0.12, 0, 0.88, z, z + 0.12, 0.4, PLANK); b.box(table.x0 + 0.1, table.x1 - 0.1, 0.24, 0.3, table.z0 + 0.1, table.z1 - 0.1, 0.4, PLANK);
  for (const x of [table.x0 + 0.5, table.x0 + 0.86]) b.mid(x, 0.3 + 0.09, -1.1, 0.3, 0.18, 0.4, 0.55, CLOTH); b.mid(table.x1 - 0.5, 1.06, -1.2, 0.42, 0.16, 0.26, 0.6, CLOTH, 0, 0.2); b.rod([table.x0 + 0.4, 0.98, -0.95], [table.x0 + 0.4, 1.1, -0.95], 0.05, 0.95, { seg: 9 });
  crate(b, tall.x0, tall.x1, 0, 0.88, tall.z0, tall.z1, 0.44); crate(b, tall.x0, tall.x1, 0.88, 1.7, tall.z0, tall.z1, 0.52);
}
/** Two rails across the yard, off the old quarry line, with a wire to pull each board along. */
function rails(b) {
  for (const { z, rail } of BOARDS) if (rail) {
    const far = rail[0] + 0.7;
    for (const s of [-1, 1]) { b.box(-far, far, 0.06, 0.12, z + s * 0.2 - 0.03, z + s * 0.2 + 0.03, 0.5); b.box(s * far - 0.16, s * far + 0.16, 0, 0.5, z - 0.34, z + 0.34, 0.4, PLANK); b.rod([s * far, 0.62, z - 0.05], [s * far, 0.62, z + 0.05], 0.16, 0.6, { seg: 12 }); }
    for (let x = -far + 0.3; x < far; x += 0.62) b.box(x - 0.09, x + 0.09, 0, 0.06, z - 0.36, z + 0.36, 0.26, PLANK);
    b.rod([-far, 0.46, z], [far, 0.46, z], 0.008, 0.6, { seg: 3 });
  }
}
function poles(b) {
  const last = {};
  for (const { x, y, z, hang } of LAMPS.slice(2)) {
    const s = Math.sign(x), wall = s * (EDGE - 0.05); b.rod([wall, 0, z], [wall, 4.7, z], 0.07, 0.36, { seg: 7 }); b.rod([wall, hang, z], [x, hang, z], 0.03, 0.4, { seg: 5 }); b.rod([wall, hang - 0.7, z], [x + s * 0.8, hang, z], 0.02, 0.34, { seg: 4 });
    const top = [wall, 4.6, z]; if (last[s]) for (let k = 0; k < 8; k++) { const at = (t) => [wall, 4.6 - sin(t * PI) * 0.5, last[s][2] + (z - last[s][2]) * t]; b.rod(at(k / 8), at((k + 1) / 8), 0.012, 0.12, { seg: 3 }); } last[s] = top;
    void y;
  }
}
/** What's been left lying about. */
function about(b) {
  for (const [x, z, r] of [[9.2, -6.2, 0.34], [8.7, -6.9, 0.28], [-9.3, -9, 0.3], [9.3, 1.6, 0.3]]) sack(b, x, z, r, 0.5);
  b.rod([-9.25, 0, 1.9], [-9.25, 0.95, 1.9], 0.34, 0.36, { seg: 14 }); for (const y of [0.18, 0.5, 0.8]) b.rod([-9.25, y, 1.9], [-9.25, y + 0.05, 1.9], 0.36, 0.55, { seg: 14 });
  // Boards that have had enough, stacked against the wall.
  for (let i = 0; i < 3; i++) { const x = 9.55 - i * 0.14, z = -12.6 - i * 0.5, turn = new Batch(); figure(turn, i === 1 ? 0.6 : 0.75); const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0, -PI / 2, 0.16 + i * 0.05)).setPosition(x, -0.3, z), v = new T.Vector3(); for (let k = 0; k < turn.at.length; k += 3) { v.set(turn.at[k], turn.at[k + 1], turn.at[k + 2]).applyMatrix4(m); b.at.push(v.x, v.y, v.z); b.tone.push(turn.tone[k], turn.tone[k + 1], turn.tone[k + 2]); b.pat.push(turn.pat[k / 3]); } }
  b.rod([-8.9, 0.02, -13.6], [-8.9, 0.24, -13.6], 0.46, 0.14, { seg: 14 }); b.rod([-8.9, 0.24, -13.6], [-8.9, 0.46, -13.6], 0.45, 0.17, { seg: 14 }); // two tyres
  for (let i = 0; i < 5; i++) b.box(-9.95, -9.1, 0.02 + i * 0.12, 0.13 + i * 0.12, -28 + (speck(i, 8) - 0.5) * 0.2, -26 + (speck(i, 9) - 0.5) * 0.3, 0.4 + speck(i, 10) * 0.12, PLANK);
  b.box(8.9, 9.9, 0, 0.5, -33.2, -32, 0.5, STONE);
}
/** How far it is, in whitewash on the walls. */
function numbers(scene) {
  for (const far of MARKS) for (const s of [-1, 1]) {
    const m = new T.Mesh(new T.PlaneGeometry(2.2, 1.4), new T.MeshLambertMaterial({ transparent: true, alphaTest: 0.5, map: picture(44, 28, (rect, p) => { p.clearRect(0, 0, 44, 28); write({ rect: (x, y, a, c) => { for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) if (speck(x + i + far, y + j) > 0.07) rect(x + i, y + j, 1, 1, 0.8 + speck(x + i, y + j + far) * 0.2); } }, 5, 3, String(far), 1, 3, 1); }) }));
    m.position.set(s * (EDGE - 0.012), 1.7, -far); m.rotation.y = -s * PI / 2; m.receiveShadow = true; scene.add(m);
  }
}

const disc = (b, y, r, z0, z1, tone, pat) => b.rod([0, y, z0], [0, y, z1], r, tone, { seg: 18, pat });
/** Somebody cut out of an old door, and painted: a hat, a cross face, a coat with the buttons done up wrong. */
function figure(b, light = 1) {
  const [f, k] = [0.02, -0.02];
  disc(b, 1.59, 0.19, k, f, 1.6 * light); disc(b, 1.21, 0.3, k, f, 1.15 * light, PLANK); disc(b, 0.67, 0.25, k, f, 0.8 * light, PLANK); b.box(-0.2, 0.2, 0.72, 1.06, k, f, 1.15 * light, PLANK);
  b.cut([[-0.186, 1.63], [0.186, 1.63], [0.15, 1.71], [0.07, 1.775], [-0.07, 1.775], [-0.15, 1.71]], f, f + 0.006, 0, "x", 0.22); b.box(-0.2, 0.2, 1.61, 1.66, k, f + 0.012, 0.4); // hat
  for (const s of [-1, 1]) { b.mid(s * 0.07, 1.565, f + 0.003, 0.04, 0.035, 0.006, 0.05); b.mid(s * 0.07, 1.6, f + 0.003, 0.075, 0.016, 0.006, 0.05, 0, 0, 0, s * 0.35); } b.mid(0, 1.48, f + 0.003, 0.1, 0.017, 0.006, 0.08);
  b.box(-0.15, 0.15, 1.385, 1.44, k, f + 0.008, 0.3); b.mid(0.09, 1.31, f + 0.005, 0.07, 0.17, 0.008, 0.3, 0, 0, 0, 0.12); // scarf
  b.box(-0.008, 0.008, 0.74, 1.37, f, f + 0.004, 0.2); for (const [x, y] of [[0.045, 1.25], [0.05, 1.1], [0.04, 0.95]]) b.mid(x, y, f + 0.004, 0.035, 0.035, 0.006, 0.12);
  b.box(-0.24, 0.24, 0.86, 0.91, k, f + 0.006, 0.18); b.mid(0, 0.885, f + 0.008, 0.07, 0.065, 0.006, 1.1); b.box(-0.01, 0.01, 0.43, 0.8, f, f + 0.004, 0.12); // belt, legs
  b.box(-0.035, 0.035, 0.05, 0.5, k - 0.05, k, 0.4, PLANK);
}
let made = null;
const paint = surfaced({ inside: true });
/** One board on its foot, that goes over backwards when it's had enough. */
export function board(e) {
  const g = new T.Group(), hinge = new T.Group(), foot = new Batch();
  made ??= (() => { const b = new Batch(); figure(b); return b; })();
  foot.box(-0.3, 0.3, 0, 0.05, -0.12, 0.12, 0.34, PLANK); foot.box(-0.09, 0.09, 0.05, 0.16, -0.12, -0.02, 0.45); if (e.rail) for (const i of [-1, 1]) for (const j of [-1, 1]) foot.rod([i * 0.22, 0.1, j * 0.17], [i * 0.22, 0.1, j * 0.23], 0.07, 0.6, { seg: 8 });
  const base = foot.mesh(paint); base.position.y = e.rail ? 0.1 : 0;
  hinge.add(made.mesh(paint)); g.add(base, hinge); g.position.set(e.x, 0, e.z);
  const holes = [], dark = new T.MeshBasicMaterial({ color: grey(0.02) }), pale = new T.MeshBasicMaterial({ color: grey(0.9) }), spot = new T.BoxGeometry(1, 1, 1);
  return {
    g, seen: 1e9,
    pose(one, w) {
      g.position.x = one.x;
      hinge.rotation.x = -((1 - one.up) ** 1.4) * 1.5 - one.hurt * 0.07 * cos(w.time * 60);
      while (holes.length < min(40, one.holes.length)) { const { u, v } = one.holes[holes.length], h = new T.Group(), edge = new T.Mesh(spot, pale), hole = new T.Mesh(spot, dark); edge.scale.set(0.05, 0.05, 0.004); hole.scale.set(0.032, 0.032, 0.006); hole.position.z = 0.002; h.add(edge, hole); h.position.set(u, v, 0.034); hinge.add(h); holes.push(h); }
      while (holes.length > one.holes.length) hinge.remove(holes.pop());
    },
  };
}
