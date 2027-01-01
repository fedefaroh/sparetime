// The hotel as it's seen. Everything solid is exactly where blackout-hotel.js has it; the rest is only for looking at.
import * as T from "three";
import { wideOf, write } from "./high-street-letters.js";
import { clear } from "./blackout-rules.js";
import { BACK, FOUNTAIN, FRONT, HALL, HIGH, LOOSE, PANES, PLINTHS, ROOMS, SIDE, STAIRS, SWITCH, TABLES, boxes, doors, glass } from "./blackout-hotel.js";
import { BRICK, Batch, CARPET, CLOTH, FROST, PAPER, PLANK, PLASTER, SHOPS, SLAB, SLAT, SLATE, STONE, TILE, TIN, grey, picture, surfaced } from "./blackout-make.js";
import { crate, lookingOut, sky } from "./blackout-town.js";
const { PI, abs, cos, exp, hypot, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const TOP = 13.4; // the gutters

export function buildHotel(scene) {
  SHOPS.value = 0;
  const b = new Batch();
  for (const q of boxes) {
    if (q.kind === "wall") b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.62, PAPER);
    else if (q.kind === "stone") b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.6, STONE);
    else if (q.kind === "ceiling") b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.5, PLASTER);
    else if (q.kind === "yard") { b.box(q.x0, q.x1, 0, 2.3, q.z0, q.z1, 0.42, BRICK); b.box(q.x0 - 0.06, q.x1 + 0.06, 2.3, 2.42, q.z0 - 0.06, q.z1 + 0.06, 0.7, STONE); }
    else if (q.kind === "solid") b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.5, BRICK);
  }
  for (const s of [-1, 1]) b.box(s * (SIDE - 0.21), s * (SIDE - 0.2), 0, HIGH, -62, FRONT - 0.2, 0.62, PAPER); // papered on the inside
  face(b); court(b); lobby(b); bar(b); breakfast(b); bedrooms(b); halls(b); ballroom(b); kitchen(b); boilers(b);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  const g = new Batch(), flat = (x0, x1, z0, z1, tone, pat, y = 0) => g.box(x0, x1, y - 0.1, y, z0, z1, tone, pat);
  flat(-60, 60, FRONT, 50, 0.5, FROST); flat(-SIDE, SIDE, FRONT, 0, 0.5, SLAB, 0.004); flat(-2.6, 2.6, FRONT, 0, 0.7, SLAB, 0.008); flat(-13.2, 13.2, -30, FRONT, 0.72, TILE); flat(-3, 3, -30, -14.2, 0.4, CARPET, 0.012); flat(-20, -13.2, -30, FRONT, 0.4, PLANK); flat(13.2, 20, -30, FRONT, 0.46, PLANK);
  for (const s of [-1, 1]) { flat(min(s * 10.6, s * 13.2), max(s * 10.6, s * 13.2), -66.6, -30, 0.44, CARPET); flat(min(s * 13.2, s * 20), max(s * 13.2, s * 20), -62, -30, 0.36, CARPET); }
  flat(-10.6, 10.6, -52, -30, 0.58, PLANK); flat(-10.6, 10.6, -66.6, -52, 0.8, TILE); flat(-6.6, 6.6, BACK, -66.6, 0.36, SLAB);
  const ground = g.mesh(surfaced(), { cast: false }); ground.frustumCulled = false; scene.add(ground);
  const leaves = doors.map((d, n) => leaf(scene, d, n)), panes = windows(scene), sign = board(scene), lights = lamps(scene);
  // The wardrobes, each with two doors; the key, on a hook in one of them; and a small light over the book until it's been read.
  const wardrobes = ROOMS.map(({ s, z, number }) => ({ number, leaves: [-1, 1].map((side) => {
    const g = new T.Group(), l = new Batch(), wide = 0.66, u = (a, c, y0, y1, d0, d1, tone, pat) => l.box(min(s * d0, s * d1), max(s * d0, s * d1), y0, y1, min(-side * a, -side * c), max(-side * a, -side * c), tone, pat);
    u(0.01, wide, 0.1, 2.02, 0, 0.03, 0.42, PLANK); u(0.09, wide - 0.08, 0.24, 1, 0.03, 0.045, 0.56); u(0.09, wide - 0.08, 1.14, 1.88, 0.03, 0.045, 0.56); l.rod([s * 0.03, 1.06, -side * (wide - 0.05)], [s * 0.075, 1.06, -side * (wide - 0.05)], 0.028, 1.2, { seg: 6 });
    g.position.set(s * 14.1, 0, z - 6.7 + side * 0.68); g.add(l.mesh(surfaced())); scene.add(g); return { g, turn: -s * side * 1.9 };
  }) }));
  const mark = () => { const m = new T.Mesh(new T.BoxGeometry(0.07, 0.07, 0.07), new T.MeshBasicMaterial({ color: grey(1) })); m.visible = false; scene.add(m); return m; }, bookMark = mark(), keyMark = mark(); bookMark.position.set(-7.4, 1.52, -25.75);
  const key = new T.Group(); { const k = new Batch(); k.rod([0, 0, 0], [0, 0.012, 0], 0.05, 1.2, { seg: 10 }); k.box(-0.012, 0.012, -0.2, 0, -0.012, 0.012, 1.2); k.box(-0.012, 0.012, -0.2, -0.17, 0, 0.06, 1.2); k.box(-0.012, 0.012, -0.14, -0.11, 0, 0.05, 1.2); k.box(-0.015, 0.015, -0.34, -0.2, -0.05, 0.05, 0.95, PLANK); key.add(k.mesh(surfaced())); key.scale.setScalar(1.35); key.visible = false; scene.add(key); }
  // The lever, and one bulb over it that comes on first.
  const lever = new T.Group(); lever.position.set(SWITCH.x + 0.22, 1.28, SWITCH.z + 0.03); lever.add(new Batch().rod([0, 0, 0], [0, 0.34, 0.06], 0.022, 0.4).rod([0, 0.3, 0.05], [0, 0.44, 0.075], 0.04, 1.3).mesh(surfaced())); scene.add(lever);
  return {
    ...sky(scene), lever,
    moon: { from: [22, 46, 14], at: [0, 0, -34], reach: 54, far: 150 }, fog: [0.006, 30, 122], dim: 0.19, home: 0.25, // there's a roof over nearly all of it
    lantern: lights.lantern,
    /** Which door a hole in the wood belongs on, and which panel of it. */
    nail(i, m) {
      const one = leaves[i].map((p) => { p.g.updateWorldMatrix(true, false); const at = p.g.worldToLocal(m.getWorldPosition(new T.Vector3())); return { p, at, off: abs(at.x - p.mid) }; }).sort((a, c) => a.off - c.off)[0], on = one.p.panels.find((q) => q.mesh.visible && one.at.x > q.u0 && one.at.x < q.u1 && one.at.y > q.y0 && one.at.y < q.y1);
      (on?.mesh ?? one.p.g).attach(m);
    },
    rattle(i) { for (const one of leaves[i]) one.shake = 0.35; },
    /** The doors, as they're pushed. */
    tick(w, dt, calm) {
      const s = w.search;
      if (s) {
        for (const { number, leaves: two } of wardrobes) for (const { g, turn } of two) { const to = s.seen.includes(number) ? turn : 0; g.rotation.y = calm ? to : g.rotation.y + (to - g.rotation.y) * (1 - exp(-dt * 6)); }
        const at = ROOMS.find(({ number }) => number === s.room), out = s.seen.includes(s.room) && !s.got && !w.back; key.visible = keyMark.visible = out; key.position.set(at.s * 13.95, 1.5, at.z - 6.7); keyMark.position.set(at.s * 13.95, 1.82, at.z - 6.7);
        bookMark.visible = !s.read && !s.got && !w.back; bookMark.rotation.y = keyMark.rotation.y = calm ? 0 : w.time * 1.5;
      }
      leaves.forEach((parts, i) => {
        const { open, way, hard } = w.doors[i];
        for (const one of parts) {
          const to = open ? one.side * way * 1.62 : 0, r = one.g.rotation;
          if (calm) { r.y = to; one.v = 0; } else if (open && hard) { one.v += ((to - r.y) * 90 - one.v * 9) * min(dt, 0.03); r.y += one.v * min(dt, 0.03); } else { one.v = 0; r.y += (to - r.y) * (1 - exp(-dt * 11)); } // kicked, it hits the wall and comes back a bit
          if (one.shake > 0) { one.shake -= dt; if (!calm) r.y = one.shake > 0 ? sin(one.shake * 70) * 0.06 * one.shake : to; }
          for (const q of one.panels) { const gone = Boolean(w.broken?.[q.i]?.down); q.mesh.visible = !gone; q.left.visible = gone; }
        }
      });
      panes.forEach((m, i) => { m.userData.out = Boolean(w.broken?.[i]?.down); }); this.home = w.game && !w.back ? 0.12 : 0.25; lights.tick(w, dt, calm);
    },
    /** The power coming back: the sign first, then a floor at a time. */
    wake({ back, calm }) {
      const on = (wait) => { const t = back - wait; return t <= 0 ? 0 : t < 0.07 || (t > 0.14 && t < 0.19 && !calm) ? 0.5 : 1; };
      lights.wake(on(0.35)); sign.material.color.setScalar(max(0.2, on(2.1)));
      panes.forEach((m, i) => m.material.color.setScalar(max(0.05, on(2.5 + m.userData.floor * 0.62 + speck(i, 3) * 0.5) * (m.userData.out ? 0.34 : 0.95))));
    },
  };
}

/** A door: one leaf, or two if it's wide. Each turns about its own hinge. */
function leaf(scene, { x, z, wide, along, number, box }, n) {
  const two = wide > 1.3, w = two ? wide / 2 : wide, h = wide > 2 ? 2.5 : 2.25;
  return (two ? [-1, 1] : [-1]).map((side) => {
    const g = new T.Group(), b = new Batch(), s = -side, q = (u0, u1, y0, y1, d, tone, pat) => b.box(min(s * u0, s * u1), max(s * u0, s * u1), y0, y1, -d, d, tone, pat); // built along x, from the hinge
    const over = two ? [1.3, h - 0.35, 0.24] : [1.12, h - 0.2, 0.16];
    if (box.iron) { q(0.02, w - 0.015, 0.02, h - 0.02, 0.03, 0.34, TIN); for (const y of [0.2, 1.05, 1.95]) q(0.05, w - 0.05, y, y + 0.1, 0.042, 0.46); for (const d of [-0.046, 0.046]) for (const y of [0.25, 1.1, 2]) for (let k = 0; k < 5; k++) b.rod([s * (0.1 + (k * (w - 0.2)) / 4), y, d * 0.8], [s * (0.1 + (k * (w - 0.2)) / 4), y, d * 1.1], 0.018, 0.7, { seg: 6 }); }
    else for (const [u0, u1, y0, y1] of [[0.02, w - 0.015, 0.02, 0.2], [0.02, w - 0.015, 0.92, over[0]], [0.02, w - 0.015, over[1], h - 0.02], [0.02, 0.16, 0.2, 0.92], [w - 0.16, w - 0.015, 0.2, 0.92], [0.02, over[2], over[0], over[1]], [w - over[2], w - 0.015, over[0], over[1]]]) q(u0, u1, y0, y1, 0.03, 0.42, PLANK);
    for (const d of [-0.075, 0.075]) b.rod([s * (w - 0.1), 1.02, 0], [s * (w - 0.1), 1.02, d], 0.035, 1.2, { seg: 7 });
    g.add(b.mesh(surfaced({ inside: true }))); const panels = glass.filter((o) => o.leaf === n && o.side === side).map((o) => panel(g, o, s, w, h, two));
    if (number) { const map = picture(18, 12, (rect) => { rect(0, 0, 18, 12, 0.92); rect(1, 1, 16, 10, 0.12); rect(2, 2, 14, 8, 0.92); write({ rect }, 9 - wideOf(String(number), 1, 1) / 2, 2.5, String(number), 0.05, 1, 1); }); for (const f of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(0.27, 0.18), new T.MeshLambertMaterial({ map })); m.position.set(s * w / 2, 1.66, f * 0.056); if (f < 0) m.rotation.y = PI; panels[1].mesh.add(m); } }
    const hold = new T.Group(); hold.position.set(along === "x" ? x + side * wide / 2 : x, 0, along === "x" ? z : z - side * wide / 2); if (along === "z") hold.rotation.y = PI / 2; hold.add(g); scene.add(hold);
    return { g, side, panels, v: 0, shake: 0, mid: (s * w) / 2 };
  });
}
/** The front, and all the floors nobody's been up to since the lights went. */
function face(b) {
  const z = FRONT + 0.2, across = [-18, -14, -10, -6, -2, 2, 6, 10, 14, 18];
  b.box(-SIDE, SIDE, HIGH + 0.3, TOP, -29.6, z - 0.02, 0.62, STONE); for (const y of [HIGH + 0.2, 6.45, 9.35]) b.box(-SIDE - 0.1, SIDE + 0.1, y, y + 0.2, z - 0.3, z + 0.16, 0.85, STONE); b.box(-SIDE - 0.3, SIDE + 0.3, TOP - 0.25, TOP + 0.15, -29.8, z + 0.36, 0.85, STONE);
  for (const x of across) for (const y of [5, 7.9, 10.8]) { b.box(x - 0.78, x + 0.78, y - 1.02, y - 0.86, z - 0.05, z + 0.2, 0.9, STONE); b.box(x - 0.74, x + 0.74, y + 0.84, y + 1.02, z - 0.05, z + 0.14, 0.86, STONE); for (const s of [-1, 1]) { b.box(x + s * 0.62, x + s * 0.74, y - 0.86, y + 0.84, z - 0.05, z + 0.08, 0.8, STONE); b.box(x + s * 0.78, x + s * 1.2, y - 0.84, y + 0.82, z - 0.02, z + 0.06, 0.3, SLAT); } }
  for (const x of [11, 14.2, 17.4]) for (const s of [-1, 1]) { b.box(s * x - 0.78, s * x + 0.78, 0.62, 0.78, z - 0.05, z + 0.2, 0.9, STONE); b.box(s * x - 0.74, s * x + 0.74, 2.46, 2.62, z - 0.05, z + 0.12, 0.86, STONE); }
  for (const s of [-1, 1]) { // what's left of the lobby windows
    b.box(s * 7 - 1.4, s * 7 + 1.4, 0.68, 0.82, z - 0.45, z + 0.16, 0.85, STONE); b.box(s * 7 - 1.35, s * 7 + 1.35, 2.5, 2.68, z - 0.05, z + 0.12, 0.85, STONE); b.box(s * 7 - 0.03, s * 7 + 0.03, 1.9, 2.5, z - 0.22, z - 0.18, 0.5);
    for (let i = 0; i < 9; i++) { const x = s * 7 - 1.1 + i * 0.27, h = 0.08 + speck(i, s) * 0.3; b.mid(x, i % 2 ? 2.5 - h / 2 : 0.82 + h / 2, z - 0.2, 0.13, h, 0.012, 1, 0, 0, 0, 0.25 * (speck(i) - 0.5)); } for (let i = 0; i < 12; i++) b.mid(s * 7 - 1.2 + speck(i, 4 + s) * 2.4, 0.015, z + 0.3 + speck(i, 6) * 0.9, 0.07, 0.01, 0.05, 1, 0, 0, i);
    // a tower on each end
    b.box(s * 17 - 2.7, s * 17 + 2.7, TOP, TOP + 3, -20, z + 0.1, 0.62, STONE); b.box(s * 17 - 2.95, s * 17 + 2.95, TOP + 3, TOP + 3.25, -20.2, z + 0.35, 0.85, STONE); b.rod([s * 17, TOP + 3.25, -17], [s * 17, TOP + 8, -17], 3.9, 0.28, { end: 0.02, seg: 4, pat: SLATE }); b.rod([s * 17, TOP + 7.9, -17], [s * 17, TOP + 9.4, -17], 0.05, 0.7);
  }
  b.cut([[-14.2, TOP], [-13.1, TOP + 2.2], [13.1, TOP + 2.2], [14.2, TOP]], -28, z - 0.6, 0, "x", 0.28, SLATE); for (const x of [-9, -3, 3, 9]) { b.box(x - 0.45, x + 0.45, TOP + 2, TOP + 4, -24, -23, 0.42, BRICK); for (const o of [-0.22, 0.22]) b.rod([x + o, TOP + 4, -23.5], [x + o, TOP + 4.5, -23.5], 0.14, 0.5, { end: 0.85 }); }
  // The porch, held up by two posts, and the doors stood open.
  b.box(-2.3, 2.3, 2.86, 3.1, z, z + 1.9, 0.8, STONE); b.box(-2.4, 2.4, 3.1, 3.18, z, z + 2, 0.4, TIN); for (const x of [-2.05, 2.05]) { b.rod([x, 0.2, z + 0.12], [x, 2.86, z + 0.12], 0.14, 0.85, { seg: 10 }); b.box(x - 0.2, x + 0.2, 0, 0.22, z - 0.02, z + 0.3, 0.8, STONE); } for (const s of [-1, 1]) { b.box(s * 1.3, s * 1.42, 0, 2.72, z - 0.4, z + 0.05, 0.8); b.box(s * 1.32, s * 1.4, 0.05, 2.6, z - 1.7, z - 0.44, 0.34, PLANK); } b.box(-1.42, 1.42, 2.68, 2.82, z - 0.4, z + 0.05, 0.85); b.box(-1.1, 1.1, 0, 0.03, z + 0.15, z + 1.3, 0.22, CARPET);
}
function court(b) {
  for (const x of [-1.95, 1.95]) { b.box(x - 0.3, x + 0.3, 0, 2.7, -0.05, 0.55, 0.55, STONE); b.rod([x, 2.7, 0.25], [x, 3.1, 0.25], 0.26, 0.75, { seg: 9 }); } for (let i = 0; i < 22; i++) b.rod([-1.6 + i * 0.152, 0.1, 0.22], [-1.6 + i * 0.152, 2.05 + sin((i / 21) * PI) * 0.4, 0.22], 0.016, 0.3, { seg: 4 }); for (const y of [0.3, 1.8]) b.box(-1.65, 1.65, y, y + 0.05, 0.2, 0.24, 0.3);
  { const { x, z } = FOUNTAIN; b.rod([x, 0, z], [x, 0.62, z], 1.72, 0.55, { seg: 14, pat: STONE }); b.rod([x, 0.62, z], [x, 0.75, z], 1.82, 0.85, { seg: 14 }); b.rod([x, 0.745, z], [x, 0.76, z], 1.5, 0.2, { seg: 14 }); b.rod([x, 0.7, z], [x, 1.5, z], 0.2, 0.65, { seg: 9, end: 1.2 }); b.rod([x, 1.5, z], [x, 1.68, z], 0.4, 0.8, { seg: 12, end: 1.7 }); b.rod([x, 1.68, z], [x, 2.05, z], 0.1, 0.75, { seg: 7 }); b.rod([x, 2.05, z], [x, 2.22, z], 0.14, 0.8, { seg: 8 }); for (let i = 0; i < 9; i++) { const a = i * 0.7; b.rod([x + cos(a) * 0.66, 1.66, z + sin(a) * 0.66], [x + cos(a) * 0.66, 1.5 - speck(i) * 0.4, z + sin(a) * 0.66], 0.03, 1.15, { end: 0.05, seg: 4 }); } } // frozen
  for (const q of boxes) if (q.kind === "planter") { b.box(q.x0, q.x1, 0, 0.5, q.z0, q.z1, 0.55, STONE); for (let i = 0, n = (q.x1 - q.x0) / 0.35; i < n; i++) b.mid(q.x0 + 0.17 + i * 0.35, 0.78 + speck(i, q.x0) * 0.06, (q.z0 + q.z1) / 2, 0.42, 0.52, 0.72, 0.26 + speck(i) * 0.08, FROST, 0, speck(i, 5) * 0.4); }
  for (const q of boxes) if (q.kind === "trunk") luggage(b, q);
}
function luggage(b, q) { // cases, left where whoever was carrying them put them down
  const n = 3, h = q.y1 / n; for (let i = 0; i < n; i++) { const in0 = speck(i, q.x0) * 0.12, in1 = speck(i, q.z0) * 0.12, t = 0.3 + speck(i, q.x0 + q.z0) * 0.4; b.box(q.x0 + in0, q.x1 - in1, i * h + 0.01, (i + 1) * h - 0.01, q.z0 + in1, q.z1 - in0, t, i % 2 ? CLOTH : PLANK); for (const f of [0.28, 0.72]) { const x = q.x0 + (q.x1 - q.x0) * f; b.box(x - 0.03, x + 0.03, i * h, (i + 1) * h, q.z0 + in1 - 0.012, q.z1 - in0 + 0.012, t * 0.5); } b.box((q.x0 + q.x1) / 2 - 0.09, (q.x0 + q.x1) / 2 + 0.09, (i + 0.55) * h, (i + 0.62) * h, q.z1 - in0, q.z1 - in0 + 0.04, 0.9); }
}
const column = (b, q) => { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2, r = (q.x1 - q.x0) / 2; b.box(q.x0, q.x1, 0, 0.3, q.z0, q.z1, 0.7, STONE); b.rod([x, 0.3, z], [x, q.y1 - 0.3, z], r * 0.92, 0.75, { seg: 12, end: 0.9 }); b.box(q.x0, q.x1, q.y1 - 0.3, q.y1, q.z0, q.z1, 0.85, STONE); };
function sofa(b, q) { const z = q.z0; b.box(q.x0, q.x1, 0.12, 0.45, q.z0, q.z1, 0.42, CLOTH); b.box(q.x0, q.x1, 0.45, 0.98, z, z + 0.24, 0.46, CLOTH); for (const x of [q.x0, q.x1 - 0.2]) b.box(x, x + 0.2, 0.45, 0.68, q.z0, q.z1, 0.5, CLOTH); for (const f of [0.06, 0.52]) b.mid(q.x0 + (q.x1 - q.x0) * (f + 0.21), 0.52, (q.z0 + q.z1) / 2 + 0.1, (q.x1 - q.x0) * 0.4, 0.14, 0.58, 0.55, CLOTH); }
function lobby(b) {
  for (const q of boxes) { if (q.kind === "pillar") column(b, q); if (q.kind === "sofa") sofa(b, q);
    if (q.kind === "desk") { b.box(q.x0, q.x1, 0, 1.02, q.z0, q.z1, 0.36, PLANK); b.box(q.x0 - 0.08, q.x1 + 0.08, 1.02, 1.1, q.z0 - 0.08, q.z1 + 0.08, 0.78); } }
  for (let x = -9.4; x < -4.8; x += 0.9) b.box(x, x + 0.7, 0.18, 0.88, -25.4, -25.37, 0.5); b.rod([-6, 1.1, -25.7], [-6, 1.17, -25.7], 0.08, 1.2, { seg: 10, end: 0.4 }); b.mid(-7.4, 1.13, -25.75, 0.62, 0.04, 0.42, 0.3, 0, 0, 0.1); // the bell, and the book everybody signs, open at tonight
  for (const s of [-1, 1]) { b.mid(-7.4 + s * 0.145, 1.16, -25.75 - s * 0.015, 0.28, 0.03, 0.38, 1.25, 0, 0, 0.1); for (let i = 0; i < 6; i++) b.mid(-7.4 + s * 0.145 - (i % 3) * 0.012, 1.178, -25.9 + i * 0.055 - s * 0.015, 0.2 - (i % 3) * 0.04, 0.004, 0.014, 0.2, 0, 0, 0.1); }
  // Keys, all forty hooks, and hardly one of them empty.
  b.box(-9.2, -4.8, 1.25, 2.55, -29.88, -29.8, 0.3, PLANK); for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) { const x = -8.9 + i * 0.43, y = 1.42 + r * 0.29; b.box(x, x + 0.34, y - 0.07, y - 0.05, -29.8, -29.7, 0.6, PLANK); if (speck(i, r) > 0.12) { b.box(x + 0.13, x + 0.2, y, y + 0.12, -29.8, -29.77, 1.1); b.box(x + 0.155, x + 0.175, y - 0.045, y, -29.8, -29.775, 0.9); } }
  b.box(-8.4, -5.6, 2.62, 2.95, -29.88, -29.82, 0.75, PLANK); // a clock, stopped with the rest
  b.rod([3.4, 2.2, -29.88], [3.4, 2.2, -29.8], 0.42, 0.3, { seg: 16 }); b.rod([3.4, 2.2, -29.8], [3.4, 2.2, -29.78], 0.36, 0.95, { seg: 16 }); b.mid(3.31, 2.23, -29.77, 0.2, 0.03, 0.01, 0.04, 0, 0, 0, -0.3); b.mid(3.4, 2.32, -29.77, 0.02, 0.27, 0.01, 0.04);
  { const { x0, x1 } = STAIRS; for (const q of boxes) if (q.kind === "stair") { b.box(x0, x1, 0, q.y1, q.z0, q.z1, 0.45, PLANK); b.box(x0 + 0.6, x1 - 0.6, q.y1, q.y1 + 0.012, q.z1 - 0.32, q.z1 + 0.012, 0.3, CARPET); } b.box(x0, x1, 0, HIGH, -28.6, -27.6, 0.4, PLANK); for (let i = 0; i < 19; i++) b.rod([x0 - 0.1, 0, -22.7 - i * 0.32], [x0 - 0.1, 1.02, -22.7 - i * 0.32], 0.03, 0.6, { seg: 5 }); b.box(x0 - 0.18, x0 - 0.02, 1.02, 1.1, -28.6, -22.6, 0.4); b.rod([x0 - 0.1, 0, -22.6], [x0 - 0.1, 1.3, -22.6], 0.09, 0.5, { seg: 8 });
    for (let i = 0; i < 16; i++) { const y = 0.95 + i * 0.145, x = x0 + 0.75 + speck(i, 1) * 1.5, z = -24.65 - speck(i, 2) * 0.6; if (i % 3 === 0) b.mid(x, y, z, 1.7, 0.2, 0.75, 0.8, CLOTH, 0.3, speck(i, 4), 0.5 * (speck(i, 3) - 0.5)); else if (i % 3 === 1) crate(b, x - 0.35, x + 0.35, y - 0.25, y + 0.3, z - 0.35, z + 0.35, 0.4); else { b.mid(x, y, z, 1.5, 0.06, 0.09, 0.55, PLANK, 0.4, speck(i, 5) * 3, 0.7); b.mid(x, y + 0.2, z, 0.9, 0.6, 0.06, 0.45, PLANK, 0.5, speck(i, 6), 0.4); } } b.box(x0 + 0.05, x1 - 0.05, 0.7, HIGH, -25.9, -25.2, 0.24, CLOTH); }
  for (const x of PLINTHS) { b.box(x - 0.18, x + 0.18, 0, 0.1, -29.78, -29.42, 0.7, STONE); b.box(x - 0.14, x + 0.14, 0.1, 0.93, -29.74, -29.46, 0.62, STONE); b.box(x - 0.18, x + 0.18, 0.93, 1, -29.78, -29.42, 0.8, STONE); }
  for (const g of glass) if (g.kind === "looking") surround(b, g);
  plant(b, -12.4, -15); plant(b, 12.4, -15); plant(b, 12.4, -29.2);
}
function plant(b, x, z) { b.rod([x, 0, z], [x, 0.45, z], 0.2, 0.6, { end: 1.35, seg: 9 }); for (let i = 0; i < 11; i++) { const a = i * 2.4, l = 0.5 + speck(i, x) * 0.5; b.rod([x, 0.42, z], [x + cos(a) * l * 0.5, 0.75 + l * 0.9, z + sin(a) * l * 0.5], 0.03, 0.34, { seg: 3, end: 2.6, flat: 0.3 }); } }
/** A chandelier, hung from the top of it: the brass, and the lights, which are another colour altogether. */
function chandelier(b, c, r) {
  b.rod([0, -0.2, 0], [0, -r * 0.9, 0], 0.02, 0.5, { seg: 5 }); b.rod([0, -r * 0.55, 0], [0, -r * 0.7, 0], 0.05, 0.9, { seg: 9, end: 1.8 }); b.rod([0, -r * 0.9, 0], [0, -r * 1.2, 0], 0.09, 0.8, { seg: 9, end: 0.5 }); const many = r > 0.7 ? 14 : 10;
  for (let i = 0; i < many; i++) { const a = (i * PI * 2) / many, e = a + (PI * 2) / many, h = -r * 1.05, x = cos(a) * r, z = sin(a) * r;
    b.rod([x, h, z], [cos(e) * r, h, sin(e) * r], 0.025, 0.8, { seg: 5 }); b.rod([x, h, z], [x, h + 0.05, z], 0.03, 0.8, { seg: 7, end: 1.5 }); c.rod([x, h + 0.05, z], [x, h + 0.17, z], 0.026, 1, { seg: 7, end: 0.6 }); if (i % 2) b.rod([0, h, 0], [x, h, z], 0.015, 0.7, { seg: 4 }); b.rod([0, -r * 0.6, 0], [x, h, z], 0.008, 1.1, { seg: 4 });
    for (const f of [1, 0.55]) b.rod([x * f, h, z * f], [x * f * 0.96, h - 0.16, z * f * 0.96], 0.022, 1.3, { seg: 5, end: 0.1 }); }
}
function turned(b, q) { // a table on its side, for getting behind
  const wide = q.x1 - q.x0 > q.z1 - q.z0; if (wide) { b.box(q.x0, q.x1, 0, q.y1, q.z1 - 0.08, q.z1, 0.55, PLANK); for (const x of [q.x0 + 0.1, q.x1 - 0.17]) for (const y of [0.1, q.y1 - 0.17]) b.box(x, x + 0.07, y, y + 0.07, q.z0, q.z1, 0.4); } else { b.box(q.x0, q.x0 + 0.08, 0, q.y1, q.z0, q.z1, 0.55, PLANK); for (const z of [q.z0 + 0.1, q.z1 - 0.17]) for (const y of [0.1, q.y1 - 0.17]) b.box(q.x0, q.x1, y, y + 0.07, z, z + 0.07, 0.4); }
}
const stool = (b, x, z) => { b.rod([x, 0, z], [x, 0.72, z], 0.03, 0.5, { seg: 6 }); b.rod([x, 0, z], [x, 0.03, z], 0.17, 0.4, { seg: 9 }); b.rod([x, 0.72, z], [x, 0.8, z], 0.18, 0.35, { seg: 10 }); };
function chair(b, x, z, turn, down) { const p = (u, y, v, w, h, d, t) => { const c = cos(turn), s = sin(turn); if (down) b.mid(x + v * s + (y - 0.4) * c, 0.03 + u + 0.2, z + v * c - (y - 0.4) * s, h, w, d, t, 0, 0, turn); else b.mid(x + u * c + v * s, y, z - u * s + v * c, w, h, d, t, 0, 0, turn); }; for (const u of [-0.17, 0.17]) for (const v of [-0.17, 0.17]) p(u, v < 0 ? 0.45 : 0.22, v, 0.035, v < 0 ? 0.9 : 0.44, 0.035, 0.5); p(0, 0.45, 0, 0.42, 0.05, 0.42, 0.62); for (const y of [0.62, 0.76, 0.88]) p(0, y, -0.18, 0.34, 0.05, 0.025, 0.55); }
function bar(b) {
  b.box(-18.4, -17.6, 0, 1.04, -26.6, -19, 0.34, PLANK); b.box(-18.46, -17.5, 1.04, 1.12, -26.66, -18.94, 0.75); for (let z = -26.4; z < -19.4; z += 0.95) b.box(-17.6, -17.57, 0.2, 0.9, z, z + 0.75, 0.52); b.rod([-17.42, 0.2, -26.6], [-17.42, 0.2, -19], 0.03, 1, { seg: 6 });
  for (const y of [0, 0.7, 1.2, 1.7, 2.15]) b.box(-19.8, -19.3, y, y + 0.05, -26.4, -19.2, 0.5, PLANK); b.box(-19.8, -19.74, 0, 2.2, -26.4, -19.2, 0.75);
  for (const z of [-25.4, -24, -21, -19.6]) stool(b, -16.95, z); for (const q of boxes) if (q.kind === "turned") turned(b, q); for (const z of [-25.2, -20.4]) { b.rod([-18, 1.12, z], [-18, 1.24, z], 0.035, 1.1, { seg: 6, end: 1.3 }); }
  chair(b, -15.6, -18.6, 0.8, true); chair(b, -14.4, -24.4, 2.2); chair(b, -16.2, -27.6, 0.4, true);
}
function breakfast(b) {
  for (const q of boxes) if (q.kind === "table") { b.rod([15, 0.7, -26], [15, 0.75, -26], 0.62, 0.95, { seg: 14 }); b.rod([15, 0.3, -26], [15, 0.7, -26], 0.6, 0.85, { seg: 12, pat: CLOTH }); b.rod([15, 0, -26], [15, 0.4, -26], 0.06, 0.4); for (const a of [0, 2, 4]) { b.rod([15 + cos(a) * 0.36, 0.75, -26 + sin(a) * 0.36], [15 + cos(a) * 0.36, 0.77, -26 + sin(a) * 0.36], 0.13, 0.7, { seg: 10 }); } }
  b.box(17.6, 19.6, 0, 0.95, -29.4, -28.7, 0.4, PLANK); b.box(17.55, 19.65, 0.95, 1, -29.45, -28.65, 0.75);
  chair(b, 14.2, -26, PI / 2); chair(b, 15.8, -26.2, -PI / 2); chair(b, 16.6, -21.4, 1.1, true); chair(b, 14.6, -19, 2.6, true); chair(b, 18.8, -17.2, 0.3); plant(b, 19.4, -15); }
function bedrooms(b) {
  for (const { s, z, number } of ROOMS) {
    const X = (d) => s * (13.3 + d), q = (d0, d1, y0, y1, z0, z1, t, p) => b.box(min(X(d0), X(d1)), max(X(d0), X(d1)), y0, y1, z - z0, z - z1, t, p); // d is in from the corridor, z back from the near wall
    q(4.3, 6.4, 0.18, 0.36, 3, 1.4, 0.4, PLANK); q(4.35, 6.35, 0.36, 0.58, 2.95, 1.45, 0.85, CLOTH); q(4.3, 5.7, 0.56, 0.63, 3.02, 1.38, 0.38, CARPET); q(5.85, 6.3, 0.58, 0.72, 2.75, 2.25, 1, CLOTH); q(5.85, 6.3, 0.58, 0.72, 2.12, 1.65, 1, CLOTH); q(6.4, 6.47, 0, 1.25, 3.05, 1.35, 0.35, PLANK);
    q(5.9, 6.4, 0, 0.55, 3.75, 3.25, 0.4, PLANK);
    q(0.2, 0.24, 0, 2.1, 7.4, 6, 0.045); q(0.2, 0.8, 0, 2.1, 7.4, 7.35, 0.34, PLANK); q(0.2, 0.8, 0, 2.1, 6.05, 6, 0.34, PLANK); q(0.2, 0.8, 0, 0.12, 7.4, 6, 0.3, PLANK); q(0.2, 0.8, 2.04, 2.1, 7.4, 6, 0.3, PLANK); q(0.15, 0.86, 2.1, 2.18, 7.46, 5.94, 0.55);
    b.rod([X(0.5), 1.84, z - 7.35], [X(0.5), 1.84, z - 6.05], 0.018, 0.9, { seg: 5 }); // the rail, with coats left on it or only what they hung from
    for (let i = 0; i < 6; i++) {
      const at = z - 6.16 - i * 0.21; if (i === 3) continue;
      if (number % 2) b.rod([X(0.5), 0.75 + speck(i, z) * 0.35, at], [X(0.5), 1.72, at], 0.13, 0.1 + ((i * 2) % 5) * 0.085, { end: 0.55, seg: 6, flat: 0.5, pat: CLOTH });
      else for (const [d0, y0, d1, y1] of [[0.32, 1.66, 0.5, 1.78], [0.68, 1.66, 0.5, 1.78], [0.32, 1.66, 0.68, 1.66]]) b.rod([X(d0), y0, at], [X(d1), y1, at], 0.012, 0.95, { seg: 4 });
    }
    q(6.44, 6.5, 0.9, 2.4, 5.7, 4.5, 0.05); q(6.36, 6.5, 0.8, 0.9, 5.85, 4.35, 0.8); for (const [a, c] of [[4.2, 4.6], [5.6, 6]]) q(6.3, 6.42, 0.3, 2.6, c, a, 0.5, SLAT); q(6.3, 6.42, 2.55, 2.68, 6.1, 4.1, 0.4); // the window, with nothing in it but night
    b.box(min(X(2), X(4)), max(X(2), X(4)), 0.004, 0.016, z - 4.4, z - 2.6, 0.62, CARPET);
  }
  for (const q of boxes) { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2; if (q.kind === "mattress") { b.box(q.x0, q.x1, 0, q.y1, q.z0, q.z1, 0.85, CLOTH); for (let i = 1; i < 5; i++) b.box(q.x0 + i * (q.x1 - q.x0) / 5, q.x0 + i * (q.x1 - q.x0) / 5 + 0.03, 0, q.y1 + 0.005, q.z0 - 0.006, q.z1 + 0.006, 0.45); }
    if (q.kind === "drawers") { b.box(q.x0, q.x1, 0, q.y1 - 0.05, q.z0, q.z1, 0.42, PLANK); b.box(q.x0 - 0.04, q.x1 + 0.04, q.y1 - 0.05, q.y1, q.z0 - 0.04, q.z1 + 0.04, 0.65); for (let i = 0; i < 3; i++) { b.box(q.x0 + 0.06, q.x1 - 0.06, 0.1 + i * 0.28, 0.33 + i * 0.28, q.z1, q.z1 + 0.02, 0.58); b.rod([x, 0.22 + i * 0.28, q.z1], [x, 0.22 + i * 0.28, q.z1 + 0.05], 0.025, 1.1, { seg: 6 }); } } void z; }
  // Where they've knocked through.
  for (const [x, z] of [[-18.4, -38], [-18.4, -54], [18.4, -46]]) { for (let i = 0; i < 18; i++) b.mid(x + (speck(i, z) - 0.5) * 1.9, 0.06, z + (speck(i, x) - 0.5) * 1.6, 0.2, 0.1, 0.12, 0.45 + speck(i) * 0.3, BRICK, 0, i, speck(i, 2) * 0.5); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.box(x + s * 0.6, x + s * (0.44 + speck(i, s) * 0.16), i * 0.3, i * 0.3 + 0.22, z - 0.09, z + 0.09, 0.5, BRICK); }
  for (const { kind, x, z } of LOOSE) if (kind === "smg") b.mid(x, 0.64, z, 0.9, 0.02, 0.5, 0.9, CLOTH, 0, 0.3);
}
function halls(b) {
  for (const d of doors) { const h = d.wide > 2 ? 2.5 : 2.25, u = d.wide / 2, put = (a, c, y0, y1, f) => (d.along === "x" ? b.box(d.x + a, d.x + c, y0, y1, d.z - f, d.z + f, 0.82) : b.box(d.x - f, d.x + f, y0, y1, d.z + a, d.z + c, 0.82)); put(-u - 0.11, -u, 0, h + 0.1, 0.135); put(u, u + 0.11, 0, h + 0.1, 0.135); put(-u - 0.11, u + 0.11, h, h + 0.12, 0.14); }
  for (const s of [-1, 1]) { // skirting, a rail, sconces, and pictures of nowhere in particular
    for (let i = 0; i < 8; i++) { const z = -32 - i * 4; b.box(s * 13.1, s * 12.98, 1.75, 1.98, z - 0.07, z + 0.07, 0.8); }
    for (const y of [3.02]) b.box(s * 13.1, s * 13.04, y, y + 0.12, -62, -30.1, 0.8);
  }
  for (const q of boxes) if (q.kind === "trolley") { const x = (q.x0 + q.x1) / 2; for (const y of [0.18, 0.95]) b.box(q.x0, q.x1, y, y + 0.06, q.z0, q.z1, 0.75); for (const z of [q.z0 + 0.04, q.z1 - 0.04]) for (const X of [q.x0 + 0.04, q.x1 - 0.04]) { b.rod([X, 0.1, z], [X, 1.3, z], 0.02, 1, { seg: 5 }); b.rod([X - 0.02, 0.07, z], [X + 0.02, 0.07, z], 0.07, 0.15, { seg: 8 }); } b.box(q.x0 + 0.05, q.x1 - 0.05, 0.24, 0.92, q.z0 + 0.1, q.z1 - 0.1, 0.9, CLOTH); for (let i = 0; i < 4; i++) b.box(x - 0.2, x + 0.2, 1.01 + i * 0.07, 1.07 + i * 0.07, q.z0 + 0.2, q.z0 + 0.65, i % 2 ? 0.7 : 1, CLOTH); }
}
function ballroom(b) {
  for (const [x, z, over] of TABLES) if (over) { b.rod([x, 0.72, z - 0.05], [x, 0.72, z + 0.05], 0.8, 0.6, { seg: 16, pat: PLANK }); b.rod([x, 0.72, z + 0.05], [x, 0.72, z + 0.75], 0.05, 0.4); b.box(x - 0.25, x + 0.25, 0.7, 0.76, z + 0.72, z + 0.78, 0.4); b.mid(x + 0.5, 0.02, z + 0.7, 1.3, 0.02, 0.9, 0.95, CLOTH, 0, x); chair(b, x + 1.3, z + 0.5, x, true); }
    else { b.rod([x, 0.7, z], [x, 0.75, z], 0.74, 1, { seg: 16, pat: CLOTH }); b.rod([x, 0.28, z], [x, 0.7, z], 0.78, 0.86, { seg: 14, end: 0.94, pat: CLOTH }); b.rod([x, 0, z], [x, 0.3, z], 0.07, 0.4); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; b.rod([x + cos(a) * 0.46, 0.75, z + sin(a) * 0.46], [x + cos(a) * 0.46, 0.77, z + sin(a) * 0.46], 0.14, 0.72, { seg: 10 }); if (i) chair(b, x + cos(a) * 1.02, z + sin(a) * 1.02, -a - PI / 2); } b.rod([x, 0.75, z], [x, 1.05, z], 0.02, 0.8); b.rod([x, 1.05, z], [x, 1.2, z], 0.018, 1.2); }
  // The piano, with its lid up.
  b.box(6.8, 8.7, 0.62, 0.98, -51, -49.6, 0.12); b.box(6.8, 8.7, 0.66, 0.74, -49.6, -49.3, 0.12); for (let i = 0; i < 26; i++) b.box(6.86 + i * 0.07, 6.92 + i * 0.07, 0.74, 0.76, -49.56, -49.32, i % 7 === 2 || i % 7 === 5 ? 0.98 : 1.1); b.mid(7.75, 1.5, -50.75, 1.9, 0.04, 1.35, 0.16, 0, -0.9); for (const [x, z] of [[6.95, -49.8], [8.55, -49.8], [7.75, -50.8]]) b.rod([x, 0, z], [x, 0.62, z], 0.06, 0.16); b.box(7.3, 8.2, 0.4, 0.5, -48.9, -48.5, 0.3); for (const x of [7.36, 8.14]) b.box(x - 0.03, x + 0.03, 0, 0.4, -48.75, -48.65, 0.2);
  // Curtains, a gallery rail, and streamers that have started to come down.
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const z = -31.6 - i * 3.6; if (abs(z - (s < 0 ? -36 : -46)) < 1.6) continue; for (let k = 0; k < 7; k++) b.rod([s * 10.4, 0.05, z - k * 0.2], [s * 10.4, 4.7, z - k * 0.2], 0.1, k % 2 ? 0.3 : 0.44, { seg: 6, pat: CLOTH }); b.box(s * 10.5, s * 10.24, 4.7, 4.95, z - 1.5, z + 0.3, 0.6); } b.box(s * 10.5, s * 10.38, 5.2, 5.4, -51.9, -30.1, 0.85); }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const t = i / 14, n = (i + 1) / 14, z = -33 - r * 5.4, y = (k) => 5.3 - sin(k * PI) * (0.7 + r * 0.25); b.rod([-10.3 + t * 20.6, y(t), z], [-10.3 + n * 20.6, y(n), z + 0.3], 0.018, 0.6, { seg: 3 }); if (i % 2) b.cut([[-0.13, y(t)], [0.13, y(t)], [0, y(t) - 0.3]], z, z + 0.012, -10.3 + t * 20.6, "x", i % 4 === 1 ? 0.95 : 0.35, CLOTH); }
}
function kitchen(b) {
  for (const q of boxes) if (q.kind === "steel") { if (q.y1 > 1.5) { b.box(q.x0, q.x1, 0, q.y1, q.z0, q.z1, 0.85); for (const f of [0, 0.5]) { const d = q.z1 - q.z0; b.box(q.x0 - 0.03, q.x0, 0.1, 2, q.z0 + d * f + 0.05, q.z0 + d * (f + 0.5) - 0.05, 0.7); b.box(q.x0 - 0.08, q.x0 - 0.03, 0.9, 1.3, q.z0 + d * f + 0.14, q.z0 + d * f + 0.18, 1.2); } continue; }
    b.box(q.x0, q.x1, 0.92, 1, q.z0, q.z1, 1); b.box(q.x0 + 0.06, q.x1 - 0.06, 0.12, 0.92, q.z0 + 0.06, q.z1 - 0.06, 0.6); for (let x = q.x0 + 0.1; x < q.x1 - 0.8; x += 0.98) for (const z of [q.z0 + 0.03, q.z1 - 0.06]) b.box(x, x + 0.9, 0.2, 0.86, z, z + 0.03, 0.78);
    for (let i = 0; i < 5; i++) { const x = q.x0 + 0.5 + i * 0.95, z = (q.z0 + q.z1) / 2 + (speck(i, q.x0) - 0.5) * 0.3; if (x > q.x1 - 0.2) break; if (speck(i, q.z0) > 0.5) b.rod([x, 1, z], [x, 1.2, z], 0.17, 0.55, { seg: 10 }); } }
  b.box(-10.4, -9.6, 0, 1, -62.6, -54, 0.28); for (let i = 0; i < 6; i++) { const z = -62.2 + i * 1.42; b.box(-9.6, -9.57, 0.2, 0.8, z, z + 1.1, 0.42); b.box(-9.57, -9.52, 0.84, 0.88, z + 0.1, z + 1, 1); for (const x of [-10.15, -9.85]) b.rod([x, 1, z + 0.5], [x, 1.03, z + 0.5], 0.12, 0.12, { seg: 9 }); if (i % 2) b.rod([-10, 1.03, z + 0.5], [-10, 1.36, z + 0.5], 0.22, 0.6, { seg: 11 }); } b.cut([[-62.6, 2.2], [-62.2, 2.9], [-54.4, 2.9], [-54, 2.2]], -10.5, -9.4, 0, "z", 0.6);
  for (const z of [-56.1, -60.6]) for (const s of [-1, 1]) { b.box(s * 2.6, s * 7.2, 2.35, 2.39, z - 0.02, z + 0.02, 0.7); for (let i = 0; i < 7; i++) { const x = s * (2.9 + i * 0.66), r = 0.1 + speck(i, z + s) * 0.1; b.rod([x, 2.35, z], [x, 2.12, z], 0.012, 0.8, { seg: 4 }); b.rod([x, 2.12, z - 0.03], [x, 2.12, z + 0.05], r, 0.45 + speck(i, s) * 0.4, { seg: 10 }); } }
}
function boilers(b) {
  b.rod([-5.3, 1.15, -76.4], [-5.3, 1.15, -72.6], 0.95, 0.42, { seg: 14 }); for (const z of [-76.2, -74.8, -73.4, -72.65]) b.rod([-5.3, 1.15, z], [-5.3, 1.15, z + 0.08], 1.02, 0.65, { seg: 14 }); b.box(-6.1, -4.5, 0, 0.35, -76.3, -72.7, 0.4, BRICK); b.rod([-5.3, 0.95, -72.6], [-5.3, 0.95, -72.45], 0.42, 0.7, { seg: 12 }); b.box(-5.55, -5.05, 0.85, 1.02, -72.45, -72.42, 0.1); b.rod([-5.3, 1.75, -72.6], [-5.3, 1.75, -72.5], 0.16, 1, { seg: 10 }); b.rod([-5.3, 2, -75], [-5.3, HIGH, -75], 0.24, 0.45, { seg: 9 });
  for (const [y, r] of [[2.7, 0.12], [2.95, 0.07]]) { b.rod([-5.3, y, -74], [6.5, y, -74], r, 0.55, { seg: 8 }); for (let x = -4; x < 6; x += 2) b.rod([x, y, -74], [x + 0.1, y, -74], r * 1.35, 0.8, { seg: 8 }); } b.rod([3, 2.7, -74], [3, 2.7, -66.8], 0.1, 0.5, { seg: 7 });
  for (let i = 0; i < 60; i++) { const x = -2.1 + speck(i, 1) * 2.2, z = -71.75 + speck(i, 2) * 0.7, y = speck(i, 3) * 0.95 * (1 - abs(x + 1) * 0.3); b.mid(x, y, z, 0.24, 0.2, 0.22, 0.09 + speck(i, 4) * 0.12, 0, i, i * 2, 0.4); } b.box(-2.2, 0.2, 0, 0.7, -71.8, -71.72, 0.45, PLANK); b.rod([0.4, 0, -71.2], [0.7, 1.1, -71.6], 0.02, 0.6, { seg: 5 });
  { const X = SWITCH.x, z = -77.8; b.box(X - 0.8, X + 0.8, 0.12, 2.1, z, z + 0.38, 0.5); b.box(X - 0.86, X + 0.86, 2.1, 2.18, z, z + 0.44, 0.7); b.box(X - 0.7, X + 0.7, 0, 0.12, z, z + 0.34, 0.25); b.box(X - 0.72, X + 0.72, 0.75, 1.98, z + 0.38, z + 0.4, 0.2); for (const o of [-0.45, -0.1]) { b.rod([X + o, 1.66, z + 0.4], [X + o, 1.66, z + 0.44], 0.14, 0.95, { seg: 12 }); b.mid(X + o, 1.7, z + 0.445, 0.014, 0.1, 0.01, 0.05, 0, 0, 0, 0.6); } b.box(X - 0.6, X + 0.02, 0.9, 1.35, z + 0.4, z + 0.415, 0.8); for (let i = 0; i < 4; i++) b.box(X - 0.54 + i * 0.14, X - 0.45 + i * 0.14, 1, 1.24, z + 0.415, z + 0.44, 0.12); b.box(X + 0.1, X + 0.34, 1.02, 1.86, z + 0.4, z + 0.43, 0.72); for (const o of [-0.5, 0.4]) b.rod([X + o, 2.18, z + 0.15], [X + o, HIGH, z + 0.15], 0.05, 0.3); }
  for (let i = 0; i < 5; i++) { b.box(5.9, 6.5, 0.4 + i * 0.5, 0.44 + i * 0.5, -71.6, -68, 0.4, PLANK); } // for the jars
}
/** Forty windows, and who's at them. */
function windows(scene) {
  const kinds = lookingOut();
  return glass.slice(0, PANES).map((g, i) => { const m = new T.Mesh(new T.PlaneGeometry(1.24, 1.7), new T.MeshBasicMaterial({ map: kinds[Math.floor(speck(i, 5) * 5)], color: grey(0.05) })); m.position.set((g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, g.at); m.userData.floor = g.floor; scene.add(m); return m; });
}
/** What goes round a mirror, and the board that's behind it. */
function surround(b, g) {
  const a0 = g.zs ? g.x0 : g.z0, a1 = g.zs ? g.x1 : g.z1, at = g.zs ? g.at : g.s * g.face, n = g.zs ?? -g.s, t = a1 - a0 > 1 ? 0.1 : 0.06;
  const q = (u0, u1, y0, y1, d0, d1, v, p) => (g.zs ? b.box(u0, u1, y0, y1, min(at + n * d0, at + n * d1), max(at + n * d0, at + n * d1), v, p) : b.box(min(at + n * d0, at + n * d1), max(at + n * d0, at + n * d1), y0, y1, u0, u1, v, p));
  q(a0, a1, g.y0, g.y1, -0.05, 0, 0.16, PLANK); for (const [u0, u1, y0, y1] of [[a0 - t, a1 + t, g.y0 - t, g.y0], [a0 - t, a1 + t, g.y1, g.y1 + t], [a0 - t, a0, g.y0, g.y1], [a1, a1 + t, g.y0, g.y1]]) { q(u0, u1, y0, y1, -0.05, 0.035, 0.72); } q((a0 + a1) / 2 - t * 1.6, (a0 + a1) / 2 + t * 1.6, g.y1 + t, g.y1 + t * 1.9, -0.05, 0.03, 0.8);
}
/** One panel of a door: what's there, and what's left round the edge once it's gone. */
function panel(g, { i, up, y0, y1, kind }, s, w) {
  const edge = kind === "port" ? 0.24 : 0.16, b = new Batch(), left = new Batch(), q = (u0, u1, a, c, d, tone, pat) => b.box(min(s * u0, s * u1), max(s * u0, s * u1), a, c, -d, d, tone, pat);
  if (kind === "port") { q(edge, w - edge, y0, y1, 0.012, 0.14); for (const d of [-0.014, 0.014]) for (const o of [0.1, 0.3]) b.cut([[s * (edge + (w - edge * 2) * o), y0], [s * (edge + (w - edge * 2) * (o + 0.12)), y0], [s * (edge + (w - edge * 2) * (o + 0.5)), y1], [s * (edge + (w - edge * 2) * (o + 0.38)), y1]], d - 0.001, d + 0.001, 0, "x", 0.3); }
  else { q(edge, w - edge, y0, y1, 0.042, 0.62); q(edge + 0.06, w - edge - 0.06, y0 + 0.06, y1 - 0.06, 0.048, 0.36, PLANK); }
  for (let k = 0; k < 14; k++) { const u = edge + 0.02 + ((w - edge * 2 - 0.04) * (k >> 1)) / 6, long = (0.03 + speck(k, i) ** 2 * 0.16) * (k % 2 ? 1 : 0.8), c = k % 2 ? y0 : y1, e = k % 2 ? y0 + long : y1 - long; left.cut([[s * (u - 0.045), c], [s * (u + 0.045), c], [s * (u + (speck(k, 2) - 0.5) * 0.06), e]], -0.01, 0.01, 0, "x", kind === "port" ? 0.95 : 0.7, kind === "port" ? 0 : PLANK); }
  const mesh = b.mesh(surfaced({ inside: true })), rest = left.mesh(surfaced({ inside: true }), { cast: false }); rest.visible = false; g.add(mesh, rest);
  return { i, up, mesh, left: rest, u0: min(s * edge, s * (w - edge)), u1: max(s * edge, s * (w - edge)), y0, y1 };
}
/** Everything that lights the place, and what becomes of each once it's shot. Four real lights go round between whichever you can see. */
function lamps(scene) {
  const all = glass.filter((g) => g.kind === "lantern" || g.kind === "chandelier"), small = all.filter((g) => g.kind === "lantern"), out = [], M = new T.Matrix4(), cords = new Batch();
  for (const g of small) if (g.hung) { cords.rod([g.x, g.hung, g.z], [g.x, g.y + 0.3, g.z], 0.012, 0.3, { seg: 4 }); cords.rod([g.x, g.y + 0.3, g.z], [g.x, g.y + 0.13, g.z], 0.06, 0.4, { seg: 12, end: 4 }); } else cords.rod([g.x, g.y - 0.08, g.z], [g.x, g.y, g.z], 0.035, 0.9, { seg: 7, end: 1.9 });
  scene.add(cords.mesh(surfaced(), { cast: false }));
  const glow = new T.MeshBasicMaterial({ color: grey(0.12) }), bulbs = new T.InstancedMesh(new T.CylinderGeometry(0.095, 0.065, 0.17, 10), glow, small.length); bulbs.frustumCulled = false; scene.add(bulbs);
  const big = all.filter((g) => g.kind === "chandelier").map((g) => { const hold = new T.Group(), b = new Batch(), c = new Batch(); chandelier(b, c, g.r); hold.position.set(g.x, g.top, g.z); const body = b.mesh(surfaced(), { cast: false }), lit = c.mesh(glow, { cast: false, take: false }); hold.add(body, lit); scene.add(hold); const rope = new Batch().rod([g.x, g.top, g.z], [g.x, g.top - 0.22, g.z], 0.02, 0.4, { seg: 4 }).mesh(surfaced(), { cast: false }); scene.add(rope); return { g, hold, lit, v: 0, down: false, low: g.r * 1.24 }; });
  const near = Array.from({ length: 4 }, () => { const l = new T.PointLight(0xffffff, 0, 12, 1.2); scene.add(l); return { l, g: null, k: 0 }; }); let on = 0, next = 0, fresh = true;
  return {
    lantern(n, gone) { if (out[n] === gone) return; out[n] = gone; fresh = true; if (n >= small.length) { const one = big[n - small.length]; one.down = gone; one.lit.visible = !gone; if (!gone) { one.hold.position.y = one.g.top; one.hold.rotation.set(0, 0, 0); one.v = 0; } } },
    tick(w, dt, calm) {
      if (fresh) { fresh = false; small.forEach((g, i) => bulbs.setMatrixAt(i, M.makeScale(out[i] ? 0 : 1, out[i] ? 0 : 1, out[i] ? 0 : 1).setPosition(g.x, g.y + 0.09, g.z))); bulbs.instanceMatrix.needsUpdate = true; }
      for (const one of big) if (one.down && one.hold.position.y > one.low) { if (calm) one.hold.position.y = one.low; else { one.v += 9.8 * dt; one.hold.position.y = max(one.low, one.hold.position.y - one.v * dt); one.hold.rotation.z = min(0.16, one.hold.rotation.z + dt * 0.3); } }
      const want = w.game && w.power && !w.back; next -= dt;
      if (next <= 0) { next = 0.15;
        const list = want ? all.filter((g) => !out[g.n]).map((g) => [hypot(g.x - w.x, g.z - w.z), g]).filter(([d, g]) => d < 24 && (d < 2.5 || clear(w.x, w.eye, w.z, g.x + Math.sign(w.x - g.x) * 0.15, g.y - 0.05, g.z + Math.sign(w.z - g.z) * 0.15))).sort((a, c) => a[0] - c[0]).slice(0, 4).map(([, g]) => g) : [];
        for (const one of near) one.keep = list.includes(one.g); const spare = list.filter((g) => !near.some((o) => o.g === g)); for (const one of near) if (!one.keep && one.k < 0.02) { one.g = spare.shift() ?? null; one.keep = Boolean(one.g); if (one.g) { const { x, y, z } = one.g; one.l.position.set(x - Math.sign(x) * (abs(x) > 13 && abs(x) < 13.2 ? 0.25 : 0), y - 0.1, z); } }
      }
      for (const one of near) { const gone = one.g && out[one.g.n]; one.k += ((one.keep && !gone ? 1 : 0) - one.k) * (gone ? 1 : 1 - exp(-dt * 9)); one.l.intensity = one.g ? one.k * on * (one.g.kind === "chandelier" ? (one.g.r > 0.7 ? 15 : 8) : 4.2) : 0; one.l.distance = one.g?.kind === "chandelier" ? 17 : 11; }
    },
    wake(k) { on = k; glow.color.setScalar(max(0.12, k)); },
  };
}
/** The name, along the roof. */
function board(scene) {
  const b = new Batch(), size = 0.3, long = wideOf("HOTEL", 1, 3); write({ rect: (x, y, w, h) => b.box((x - long / 2) * size, (x - long / 2 + w) * size, TOP + 3.1 - (y + h) * size, TOP + 3.1 - y * size, FRONT + 0.1, FRONT + 0.3, 1) }, 0, 0, "HOTEL", 1, 1, 3);
  const m = b.mesh(new T.MeshBasicMaterial({ color: grey(0.2) }), { cast: false, take: false }); m.frustumCulled = false; scene.add(m);
  const frame = new Batch(); for (let i = 0; i < 8; i++) { const x = (i / 7 - 0.5) * long * size; frame.rod([x, TOP, FRONT - 0.1], [x, TOP + 3.2, FRONT + 0.05], 0.03, 0.3, { seg: 4 }); } for (const y of [1, 2.9]) frame.box(-long * size / 2, long * size / 2, TOP + y, TOP + y + 0.05, FRONT, FRONT + 0.06, 0.3); scene.add(frame.mesh(surfaced())); return m;
}
