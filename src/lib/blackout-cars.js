// Cars and the van, as they're seen: hollow, with seats in them, and everything you can shoot off them in a piece of its own. Where it all is comes from blackout-autos.js.
import * as T from "three";
import { Batch, CLOTH, PLANK, grey, painted, shade, surfaced } from "./blackout-make.js";
import { jagged, web } from "./blackout-breaks.js";
import { PARKED } from "./blackout-planes.js";
const { PI, abs, hypot, max, min, round, sin } = Math;
const DOTS = 150;

/** Draws the body into `b`, in its own measurements: across, up, and along. */
function carBody(b, { L, W, tone }) {
  const put = (pts, c0, c1, t, p) => b.cut(pts.map(([a, y]) => [a * L, y]), c0, c1, 0, "z", t, p), q = (a, y0, y1, c0, c1, d, t) => b.box(c0, c1, y0, y1, a * L - d, a * L + d, t);
  put([[0, 0.3], [0, 0.72], [0.02, 0.84], [0.24, 0.93], [0.26, 0.95], [0.8, 0.97], [0.97, 0.88], [1, 0.7], [1, 0.3]], 0.02, W - 0.02, tone);
  // The roof, and what holds it up.
  const up = tone * 0.92; put([[0.33, 1.38], [0.4, 1.44], [0.68, 1.44], [0.74, 1.38]], 0.12, W - 0.12, up); put([[0.34, 1.36], [0.34, 1.382], [0.735, 1.382], [0.735, 1.36]], 0.13, W - 0.13, up * 0.6);
  for (const c of [0.12, W - 0.16]) for (const pts of [[[0.24, 0.94], [0.33, 1.38], [0.345, 1.34], [0.275, 0.99]], [[0.24, 0.93], [0.275, 0.99], [0.785, 0.99], [0.83, 0.95]], [[0.5, 0.94], [0.5, 1.385], [0.53, 1.385], [0.53, 0.94]], [[0.69, 1.34], [0.74, 1.385], [0.83, 0.96], [0.785, 0.99]], [[0.33, 1.385], [0.74, 1.385], [0.69, 1.34], [0.53, 1.36], [0.5, 1.36], [0.345, 1.34]]]) put(pts, c, c + 0.04, up);
  for (const c of [0.12, W - 0.2]) { put([[0.24, 0.94], [0.33, 1.38], [0.336, 1.38], [0.246, 0.94]], c, c + 0.08, up); put([[0.83, 0.96], [0.74, 1.38], [0.734, 1.38], [0.824, 0.96]], c, c + 0.08, up); }
  // Inside.
  put([[0.25, 0.945], [0.25, 0.975], [0.81, 0.975], [0.81, 0.945]], 0.16, W - 0.16, 0.05); put([[0.262, 0.97], [0.3, 1.03], [0.325, 1.02], [0.325, 0.97]], 0.18, W - 0.18, 0.09); // the dashboard
  for (const c of [0.24, W - 0.24 - 0.5]) { put([[0.5, 0.97], [0.515, 1.2], [0.54, 1.2], [0.545, 0.97]], c, c + 0.5, 0.34, CLOTH); put([[0.517, 1.2], [0.521, 1.32], [0.537, 1.32], [0.54, 1.2]], c + 0.13, c + 0.37, 0.3, CLOTH); } put([[0.72, 0.97], [0.735, 1.16], [0.755, 1.16], [0.765, 0.97]], 0.22, W - 0.22, 0.32, CLOTH);
  { const c = W - 0.49, a = 0.355 * L; b.rod([c, 1.02, a - 0.1], [c, 1.08, a], 0.018, 0.1, { seg: 6 }); for (let i = 0; i < 12; i++) { const at = (k) => { const t = (k / 12) * PI * 2; return [c + Math.cos(t) * 0.16, 1.09 + sin(t) * 0.13, a + 0.02 - sin(t) * 0.07]; }; b.rod(at(i), at(i + 1), 0.011, 0.14, { seg: 5 }); } }
  // Bumpers, a grille, plates, doors, and a strip of something bright.
  for (const a of [0, 1]) { q(a, 0.36, 0.48, 0.02, W - 0.02, 0.05, 1.1); for (const c of [0.08, W - 0.38]) q(a, 0.56, 0.78, c, c + 0.3, 0.022, 0.14); } q(0, 0.5, 0.74, 0.5, W - 0.5, 0.02, 0.12); for (let i = 0; i < 5; i++) q(0, 0.53 + i * 0.045, 0.545 + i * 0.045, 0.5, W - 0.5, 0.028, 0.75); q(1, 0.5, 0.62, W / 2 - 0.28, W / 2 + 0.28, 0.03, 0.95); q(0, 0.37, 0.47, W / 2 - 0.26, W / 2 + 0.26, 0.06, 0.95);
  put([[0.515, 0.36], [0.515, 0.95], [0.52, 0.95], [0.52, 0.36]], 0.015, W - 0.015, tone * 0.4); put([[0.45, 0.8], [0.45, 0.83], [0.5, 0.83], [0.5, 0.8]], 0.005, W - 0.005, 1.2); put([[0.3, 0.62], [0.3, 0.65], [0.97, 0.65], [0.97, 0.62]], 0.012, W - 0.012, tone * 1.6);
  for (const a of [0.18, 0.8]) for (const c of [0.012, W - 0.024]) b.rod([c, 0.33, a * L], [c + 0.012, 0.33, a * L], 0.345, 0.03, { seg: 12 });
}
function vanBody(b, { L, W, tone, load }) {
  const put = (pts, c0, c1, t, p) => b.cut(pts, c0, c1, 0, "z", t, p), skin = 0.045, low = 0.32;
  put([[0, low], [0, 1.0], [0.65, 1.16], [0.69, 1.24], [0.78, 1.24], [0.78, low]], 0, W, tone); // the bonnet
  for (const c of [0, W - skin]) for (const pts of [[[0.78, low], [0.78, 1.24], [L, 1.24], [L, low]], [[0.69, 1.24], [1.15, 2.12], [1.4, 2.34], [1.4, 2.02], [1.2, 2.02], [0.78, 1.24]], [[1.3, 2.02], [1.3, 2.345], [L - 0.05, 2.35], [L, 2.28], [L, 2.02]], [[1.9, 1.24], [1.9, 2.02], [L, 2.02], [L, 1.24]]]) put(pts, c, c + skin, tone);
  put([[1.15, 2.12], [1.4, 2.34], [L - 0.05, 2.35], [L, 2.28], [L, 2.25], [L - 0.05, 2.31], [1.42, 2.3], [1.17, 2.08]], 0, W, tone); put([[1.092, 2.05], [1.15, 2.125], [1.18, 2.12], [1.12, 2.05]], 0, W, tone);
  for (const c of [0, W - 0.14]) put([[0.67, 1.24], [1.1, 2.06], [1.13, 2.06], [0.7, 1.24]], c, c + 0.14, tone);
  // The back, round its two windows.
  const back = (c0, c1, y0, y1) => b.box(c0, c1, y0, y1, L - skin, L, tone); back(0, W, low, 1.35); back(0, W, 1.95, 2.3); for (const [c0, c1] of [[0, 0.25], [0.95, 1.2], [1.9, W]]) back(c0, c1, 1.35, 1.95);
  b.box(1.04, 1.06, 0.45, 2.2, L, L + 0.015, 0.2); b.box(0.85, 1, 1, 1.05, L + 0.01, L + 0.05, 0.2);
  // Inside: trays of bread, a few sacks, and two seats. Or cable, if it's that it's for.
  b.box(skin, W - skin, low, 0.42, 0.78, L - skin, 0.2, PLANK); b.box(skin, W - skin, 0.42, 1.1, 0.8, 1.0, 0.1); for (const c of [0.2, 1.3]) { b.box(c, c + 0.58, 0.42, 0.85, 1.25, 1.8, 0.2, CLOTH); b.mid(c + 0.29, 1.25, 1.86, 0.55, 0.85, 0.12, 0.26, CLOTH, 0.12); }
  if (load === "cable") for (const [c, a, r] of [[0.6, 2.6, 0.4], [1.5, 3.1, 0.34], [0.62, 3.7, 0.36], [1.52, 4.1, 0.4]]) { b.rod([c, 0.42, a], [c, 0.47, a], r, 0.55, { seg: 12 }); b.rod([c, 0.47, a], [c, 0.92, a], r * 0.72, 0.14, { seg: 12 }); b.rod([c, 0.92, a], [c, 0.97, a], r, 0.55, { seg: 12 }); }
  else for (const c of [0.1, 1.5]) for (let r = 0; r < 4; r++) { const y = 0.6 + r * 0.4; b.box(c, c + 0.5, y, y + 0.03, 2.2, 4.6, 0.5, PLANK); for (let i = 0; i < 6; i++) if ((i * 7 + r * 3) % 5) b.lump(c + 0.25, y + 0.1, 2.45 + i * 0.39, 0.15, 0.09, 0.13, 0.72); } for (const c of [0.1, 0.57, 1.5, 1.97]) for (const a of [2.2, 4.57]) b.box(c, c + 0.03, 0.42, 2.1, a, a + 0.03, 0.3);
  b.rod([1.6, 1.12, 1.0], [1.6, 1.2, 1.14], 0.02, 0.1, { seg: 6 }); for (let i = 0; i < 12; i++) { const at = (k) => { const t = (k / 12) * PI * 2; return [1.6 + Math.cos(t) * 0.2, 1.21 + sin(t) * 0.1, 1.16 - sin(t) * 0.16]; }; b.rod(at(i), at(i + 1), 0.013, 0.1, { seg: 5 }); }
  // A stripe, bumpers, plates, and a grille.
  for (const c of [-0.015, W]) b.box(c, c + 0.015, 0.5, 0.62, 0, L, 0.2); b.box(0.15, W - 0.15, 0.36, 0.5, -0.1, 0.02, 0.9); b.box(0.15, W - 0.15, 0.34, 0.46, L - 0.02, L + 0.08, 0.5); b.box(0.75, 1.35, 0.66, 0.92, -0.012, 0, 0.1); for (let i = 0; i < 6; i++) b.box(0.75, 1.35, 0.69 + i * 0.04, 0.7 + i * 0.04, -0.025, 0, 0.7); b.box(0.3, 0.78, 0.5, 0.62, L, L + 0.02, 0.95); for (const c of [0.26, W - 0.64]) b.box(c, c + 0.38, 0.66, 0.94, -0.012, 0.01, 0.2);
  for (const c of [-0.006, W - 0.01]) for (const a of [1, 4.2]) b.rod([c, 0.375, a], [c + 0.016, 0.375, a], 0.4, 0.03, { seg: 14 });
  put([[1.95, 0.4], [1.95, 2.2], [1.965, 2.2], [1.965, 0.4]], -0.004, W + 0.004, tone * 0.5); b.box(-0.02, W + 0.02, 1.08, 1.12, 1.66, 1.84, 0.3);
}

/** A flat piece of glass with four corners, as a patch the picture of it can be stretched over. */
function patch(poly, lift) {
  const N = 6, at = [], uv = [], on = [], mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t); // the corners go up the near side, over, and down
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [u, v] = [i / N, j / N], p = mix(mix(poly[0], poly[3], u), mix(poly[1], poly[2], u), v); at.push(...p.map((n, k) => n + lift[k])); uv.push(u, v); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; on.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(on); g.computeVertexNormals(); return g;
}
/** Where on that picture somewhere on the glass is. */
function spotOn(poly, at) {
  let best = [0, 0], near = 1e9; const mix = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) { const p = mix(mix(poly[0], poly[3], i / 40), mix(poly[1], poly[2], i / 40), j / 40), d = hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]); if (d < near) { near = d; best = [i / 40, j / 40]; } }
  return best;
}
const sheen = (p, w, h) => { p.clearRect(0, 0, w, h); p.fillStyle = shade(0.035, 0.6); p.fillRect(0, 0, w, h); for (const [x, wide, v] of [[0.2, 0.16, 0.12], [0.44, 0.05, 0.1], [0.78, 0.1, 0.08]]) { p.fillStyle = shade(0.9, v); p.beginPath(); p.moveTo(w * (x + 0.14), 0); p.lineTo(w * (x + 0.14 + wide), 0); p.lineTo(w * (x + wide - 0.12), h); p.lineTo(w * (x - 0.12), h); p.fill(); } };

export function createCars(scene, place) {
  const autos = place.autos ?? []; if (!autos.length) return { sync() {}, move() {}, attach() {}, horn() {} };
  const clear = (map) => new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide, emissive: grey(1), emissiveMap: map, emissiveIntensity: 0.05 }), whole = clear(painted(192, 96, sheen)), skin = surfaced({ inside: true, shine: "own.z * .55" }), rubber = surfaced({ inside: true });
  const all = autos.map((one) => {
    // Everything that leans when a tire goes is in here, by its middle, on the ground.
    const group = new T.Group(), { L, W, kind, made } = one; group.position.set(one.x, 0, one.z); if (!one.along) group.rotation.order = "YXZ";
    const local = (p) => [p[0] - one.x, p[1], p[2] - one.z], b = new Batch(true); const own = PARKED[kind]; (own ?? (kind === "van" ? vanBody : carBody))(b, one);
    const body = b.mesh(skin), turned = new T.Group(); if (own) body.position.set(-one.x, 0, -one.z); else body.position.set(-W / 2, 0, -L / 2); turned.add(body); if (!one.along) turned.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); // across and along change places
    group.add(turned); scene.add(group);
    const at = one.glass.map((g) => {
      const mid = local([(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2]);
      if (g.kind === "sheet") { const poly = g.poly.map(local), m = new T.Mesh(patch(poly, g.way.map((v) => v * 0.006)), whole); m.receiveShadow = true; m.renderOrder = 2; group.add(m); return { g, poly, m, name: "" }; }
      if (g.kind === "light") { const wide = one.along ? g.x1 - g.x0 : g.z1 - g.z0, m = new T.Mesh(new T.BoxGeometry(...(one.along ? [wide - 0.05, g.y1 - g.y0 - 0.05, 0.05] : [0.05, g.y1 - g.y0 - 0.05, wide - 0.05])), new T.MeshLambertMaterial({ color: grey(g.front ? 1 : 0.4), emissive: grey(1), emissiveIntensity: 0.06 })); m.position.set(...mid); group.add(m); return { g, m }; }
      if (g.kind === "mirror") { const n = new Batch(true).mid(...mid, one.along ? 0.16 : 0.07, 0.12, one.along ? 0.07 : 0.16, 0.16), s = one.along ? Math.sign(mid[0]) : Math.sign(mid[2]), back = one.along ? [mid[0] - s * 0.15, mid[1] - 0.06, mid[2]] : [mid[0], mid[1] - 0.06, mid[2] - s * 0.15]; n.rod(mid, back, 0.014, 0.2, { seg: 6 }); n.mid(...(one.along ? [mid[0], mid[1], mid[2] + 0.037] : [mid[0] + 0.037, mid[1], mid[2]]), one.along ? 0.13 : 0.004, 0.09, one.along ? 0.004 : 0.13, 1.1); const m = n.mesh(skin); group.add(m); return { g, m }; }
      // A wheel stays where it is, and goes flat where it stands.
      const wheel = new T.Group(), r = g.r, o = (g.wide ?? made.wheels.c[0]) + 0.006, ends = (d) => (one.along ? [[-d, 0, 0], [d, 0, 0]] : [[0, 0, -d], [0, 0, d]]), tire = new Batch(true).rod(...ends(o), r, 0.15, { seg: 14 }).mesh(rubber), hub = new Batch(true).rod(...ends(o + 0.01), r * 0.6, 0.5, { seg: 12 }).rod(...ends(o + 0.016), r * 0.46, 0.16, { seg: 12 }).rod(...ends(o + 0.024), r * 0.2, 0.75, { seg: 10 });
      for (let i = 0; i < 5; i++) { const t = (i / 5) * PI * 2, u = Math.cos(t) * r * 0.34, v = sin(t) * r * 0.34; hub.rod(...ends(o + 0.021).map((p) => (one.along ? [p[0], v, u] : [u, v, p[2]])), r * 0.055, 0.9, { seg: 6 }); }
      const rim = hub.mesh(skin); wheel.add(tire, rim); wheel.position.set(g.hub[0], r, g.hub[2]); scene.add(wheel); return { g, wheel, tire, rim, down: 0 };
    });
    return { one, group, at, lean: [0, 0, 0], go: [0, 0, 0], flash: 0, wheels: made.wheels };
  });
  let was;
  return {
    /** Makes them the same as what's been done to them. */
    sync(w) {
      const fresh = was !== w; was = w;
      for (const car of all) for (const p of car.at) {
        const one = w.broken?.[p.g.i];
        if (p.wheel) { if (fresh) p.down = one ? 1 : 0; p.flat = Boolean(one); continue; }
        if (p.g.kind === "mirror") { p.m.visible = !one; continue; }
        if (p.g.kind === "light") { p.out = Boolean(one); p.m.scale.setScalar(one ? 0.72 : 1); continue; }
        const name = one ? `${one.at.length}${one.down}` : ""; if (name === p.name) continue; p.name = name;
        if (p.m.material !== whole) { p.m.material.map.dispose(); p.m.material.dispose(); } if (!one) { p.m.material = whole; continue; }
        const [a, , c, d] = p.g.poly, w0 = round(hypot(a[0] - d[0], a[1] - d[1], a[2] - d[2]) * DOTS), h0 = round(hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) * DOTS);
        p.m.material = clear(painted(w0, h0, (g) => { if (one.down) { g.clearRect(0, 0, w0, h0); jagged(g, w0, h0, p.g.i); } else { sheen(g, w0, h0); for (const at of one.at) { const [u, v] = spotOn(p.g.poly, at); web(g, u * w0, (1 - v) * h0, min(70, h0 * 0.95), p.g.i + at[1], 1.2); } } }));
      }
    },
    /** Tires going down, the car going down after them, and its lights if it's making a fuss. */
    move(w, dt, calm) {
      for (const car of all) {
        car.flash = max(0, car.flash - dt); const drop = [[0, 0], [0, 0]];
        for (const p of car.at) {
          if (p.wheel) { p.down += ((p.flat ? 1 : 0) - p.down) * (1 - Math.exp(-dt * 3.2)); const [i, j] = p.g.wheel, k = p.down; if (j === null) drop[i] = [k * 0.1, k * 0.1]; else drop[i][j] += k * 0.1 * (p.g.share ?? 1); p.wheel.position.y = p.g.r - k * 0.11; const flat = 1 - (k * 0.11) / p.g.r; p.tire.scale.set(car.one.along ? 1 + k * 0.16 : 1 + k * 0.1, flat, car.one.along ? 1 + k * 0.1 : 1 + k * 0.16); p.rim.scale.set(car.one.along ? 1 + k * 0.16 : 1, 1, car.one.along ? 1 : 1 + k * 0.16); /* and the hubcap stays proud of it */ }
          else if (p.g.kind === "light") p.m.material.emissiveIntensity = p.out ? 0 : car.flash > 0 ? (calm ? 0.5 : 1.3) : 0.06, p.m.material.color.setScalar(p.out ? 0.05 : p.g.front ? 1 : 0.4);
        }
        const { a, c } = car.wheels, [[fl, fr], [bl, br]] = drop, to = [(fl + fr + bl + br) / 4, (bl + br - fl - fr) / 2 / (a[1] - a[0]), (fr + br - fl - bl) / 2 / (c[1] - c[0])];
        for (let k = 0; k < 3; k++) { let left = min(dt, 0.1); while (left > 0) { const h = min(left, 1 / 120); left -= h; car.go[k] += ((to[k] - car.lean[k]) * 140 - car.go[k] * 11) * h; car.lean[k] += car.go[k] * h; } if (calm) { car.lean[k] = to[k]; car.go[k] = 0; } if (abs(car.go[k]) < 1e-5 && abs(to[k] - car.lean[k]) < 1e-5) car.go[k] = 0; }
        const [y, tip, roll] = car.lean; car.group.position.y = -y; if (car.one.along) car.group.rotation.set(car.one.flip ? -tip : tip, 0, car.one.flip ? roll : -roll); else car.group.rotation.set(-roll, 0, -tip);
      }
    },
    /** A mark on one goes wherever it goes. */
    attach(n, m) { all[n]?.group.attach(m); },
    /** It's been knocked. */
    shake(n, by) { const car = all[n]; if (car) { car.go[2] += by; } },
    horn(n) { if (all[n]) all[n].flash = 0.32; },
  };
}
