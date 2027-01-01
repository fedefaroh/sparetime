// What breaks: shop windows that crack and then come down, the ones upstairs and in the doors, bottles, what's on the shelves, flower boxes and sacks. (Cars have their own, in blackout-cars.js.) The rules keep what's broken; this only draws it.
import * as T from "three";
import { dish } from "./blackout-dishes.js";
import { crate, spilled } from "./blackout-apples.js";
import { inSight, loose } from "./blackout-shopfit.js";
import { Batch, CLOTH, PLANK, painted, shade, surfaced } from "./blackout-make.js";
const { PI, abs, cos, hypot, max, min, round, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const DOTS = 150; // to a metre

/** The cracks round one hole: lines out from it, and a few rings between them. */
export function web(p, x, y, size, seed, thick = 1) {
  const many = 9 + round(speck(seed) * 5), arms = Array.from({ length: many }, (_, i) => { const a = ((i + speck(i, seed) * 0.8) / many) * PI * 2, long = size * (0.45 + speck(i, seed + 1) * 0.75), bend = (speck(i, seed + 2) - 0.5) * 0.35; return (t) => [x + cos(a + bend * t) * long * t, y + sin(a + bend * t) * long * t]; });
  p.lineCap = "round"; p.strokeStyle = shade(0.92, 0.85);
  for (const arm of arms) { p.lineWidth = 1.5 * thick; p.beginPath(); p.moveTo(x, y); for (let k = 1; k <= 5; k++) p.lineTo(...arm(k / 5)); p.stroke(); }
  for (const t of [0.14, 0.27, 0.46]) arms.forEach((arm, i) => { if (speck(i, seed + t * 50) < t) return; p.lineWidth = thick; p.beginPath(); p.moveTo(...arm(t)); p.lineTo(...arms[(i + 1) % many](t * (0.9 + speck(i, seed) * 0.2))); p.stroke(); });
  p.fillStyle = shade(1, 0.9); p.beginPath(); p.arc(x, y, size * 0.05 + 2, 0, PI * 2); p.fill(); p.fillStyle = shade(0.01); p.beginPath(); p.arc(x, y, size * 0.025 + 1.5, 0, PI * 2); p.fill();
}
/** What's left in the frame once a window's gone. */
export function jagged(p, w, h, seed) {
  const edge = (long, put) => { let u = -4; for (let i = 0; u < long; i++) { const wide = 9 + speck(i, seed) * 30, tall = speck(i, seed + 1) ** 2.2 * min(w, h) * 0.34 + 3; p.fillStyle = shade(0.62 + speck(i, seed + 2) * 0.3, 0.55); p.beginPath(); p.moveTo(...put(u, 0)); p.lineTo(...put(u + wide * (0.2 + speck(i, seed + 3) * 0.6), tall)); p.lineTo(...put(u + wide, 0)); p.fill(); p.strokeStyle = shade(1, 0.8); p.lineWidth = 1; p.stroke(); u += wide * 0.86; } };
  edge(w, (u, v) => [u, v]); edge(w, (u, v) => [u, h - v]); edge(h, (u, v) => [v, u]); edge(h, (u, v) => [w - v, u]);
}

export function createBreaks(scene, place, smash) {
  const glass = place.glass ?? []; if (!glass.length) return { sync() {} };
  const clear = (map) => new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, emissive: new T.Color(1, 1, 1), emissiveMap: map, emissiveIntensity: 0.05 }), ready = new T.Mesh(new T.PlaneGeometry(0.01, 0.01), clear(painted(4, 4, () => {}))); ready.visible = false; ready.receiveShadow = true; scene.add(ready); // so there's nothing new to work out when the first one goes
  const skin = surfaced({ inside: true, shine: "own.z * .8" }), panes = new Map(); let litter = null, heap = new Batch(), done = new Set(), was = null, key = null;
  // What's still standing, a shelf at a time, so only that shelf is done again when something goes off it.
  const sets = new Map(); glass.forEach((g) => { const set = g.set ?? (g.kind === "bottle" ? "bottles" : null); if (set) sets.set(set, [...(sets.get(set) ?? []), g]); });
  const stood = new Map(), WRECKS = new Set(["crate", "dish"]), DRAW = {
    crate, dish,
    bottle(b, { i, x, z, r, y0: y, tall }) {
      const tone = [0.85, 0.34, 0.6][round(speck(i, 3) * 2)], neck = r < 0.055, up = (k) => [x, y + tall * k, z];
      b.rod(up(0), up(neck ? 0.68 : 0.84), r, tone, { seg: 9 }); b.rod(up(neck ? 0.68 : 0.84), up(0.93), r, tone, { seg: 9, end: neck ? 0.42 : 0.8 }); b.rod(up(0.93), up(1), r * (neck ? 0.46 : 0.86), neck ? 1.1 : 0.3, { seg: 8 });
    },
    goods(b, g) {
      if (g.loose) { loose(b, g); return; } const { what, s, y, at: z, tone: t, luck } = g;
      const q = (d0, d1, y0, y1, z0, z1, v) => b.box(s * (8 + d0), s * (8 + d1), y0, y1, z0, z1, v), r = (d0, d1, up0, up1, a0, a1, wide, v, o) => b.rod([s * (8 + d0), y + up0, z + a0], [s * (8 + d1), y + up1, z + a1], wide, v, o);
      if (what === "radio") { q(6.75, 7.2, y, y + 0.26, z, z + 0.42, t * 0.8); q(6.74, 6.75, y + 0.06, y + 0.2, z + 0.05, z + 0.22, 0.12); q(6.742, 6.75, y + 0.14, y + 0.2, z + 0.26, z + 0.38, 0.9); r(6.72, 6.75, 0.08, 0.08, 0.32, 0.32, 0.03, 0.85, { seg: 8 }); }
      else if (what === "clock") { r(6.8, 6.9, 0.17, 0.17, 0.1, 0.1, 0.13, 0.4, { seg: 12 }); r(6.79, 6.81, 0.17, 0.17, 0.1, 0.1, 0.112, 0.95, { seg: 12 }); q(6.784, 6.79, y + 0.165, y + 0.25, z + 0.095, z + 0.105, 0.05); q(6.784, 6.79, y + 0.165, y + 0.175, z + 0.095, z + 0.16, 0.05); q(6.82, 7.05, y, y + 0.08, z, z + 0.2, 0.3); }
      else if (what === "cheese") r(7, 7, 0, 0.1 + luck * 0.15, 0.1, 0.1, 0.13, 0.55 + t * 0.4, { seg: 9 });
      else if (what === "tea") { r(6.9, 6.9, 0, 0.18, 0.1, 0.1, 0.1, t + 0.1, { seg: 8, end: 0.8 }); r(6.9, 6.9, 0.18, 0.23, 0.1, 0.1, 0.04, 0.9, { seg: 6 }); }
      else r(6.85, 6.85, 0.09, 0.09, -0.02, 0.24, 0.1, 0.55 + t * 0.3, { seg: 7 });
    },
    vase(b, { i, x, z, r, y0: y, tall }) { // and whatever was in it when everybody went
      const t = 0.5 + speck(i, 2) * 0.55, up = (k) => [x, y + tall * k, z], ring = (k, e, a, c, v = t) => b.rod(up(k), up(e), r * a, v, { seg: 12, end: c / a });
      ring(0, 0.06, 0.6, 0.56); ring(0.06, 0.42, 0.56, 1); ring(0.42, 0.5, 1, 0.98, t * 0.45); ring(0.5, 0.78, 0.98, 0.46); ring(0.78, 0.9, 0.46, 0.44); ring(0.9, 1, 0.44, 0.66); ring(0.995, 1.002, 0.55, 1, 0.05);
      for (let k = 0; k < 7; k++) { const a = k * 2.4 + i, far = (0.12 + speck(k, i) * 0.2) * (tall * 2 + 0.3), top = y + tall + 0.16 + speck(k, i + 1) * tall * 0.8; b.rod([x, y + tall * 0.9, z], [x + cos(a) * far, top, z + sin(a) * far], 0.005, 0.26, { seg: 4 }); b.rod([x + cos(a) * far, top, z + sin(a) * far], [x + cos(a) * far * 1.06, top - 0.045, z + sin(a) * far * 1.06], 0.014, 0.42 + speck(k, i) * 0.3, { seg: 6, end: 2 }); }
    },
    wine(b, { x, z, y0: y }) { b.rod([x, y, z], [x, y + 0.008, z], 0.036, 1.05, { seg: 10 }); b.rod([x, y, z], [x, y + 0.08, z], 0.006, 1.1, { seg: 5 }); b.rod([x, y + 0.08, z], [x, y + 0.17, z], 0.022, 1, { seg: 10, end: 1.7 }); b.rod([x, y + 0.168, z], [x, y + 0.171, z], 0.032, 0.25, { seg: 10 }); },
    plates(b, { i, x, z, r, y0: y, tall }) { const n = round(tall / 0.03); for (let k = 0; k < n; k++) { const o = (speck(k, i) - 0.5) * 0.012; b.rod([x + o, y + k * 0.03, z], [x + o, y + k * 0.03 + 0.026, z], r * 0.72, 0.8 + (k % 2) * 0.25, { seg: 12, end: 1.38 }); } b.rod([x, y + n * 0.03 - 0.004, z], [x, y + n * 0.03 - 0.002, z], r * 0.62, 0.7, { seg: 12 }); },
    bedlamp(b, { x, z, y0: y }) { b.rod([x, y, z], [x, y + 0.03, z], 0.08, 0.6, { seg: 10 }); b.rod([x, y + 0.03, z], [x, y + 0.2, z], 0.03, 0.75, { seg: 8 }); b.rod([x, y + 0.2, z], [x, y + 0.43, z], 0.17, 0.85, { seg: 12, end: 0.6, pat: CLOTH }); b.rod([x, y + 0.43, z], [x, y + 0.45, z], 0.02, 0.9, { seg: 6 }); },
    picture(b, g, hit) { // somewhere else, in a frame. One shot and it hangs by a corner
      const [ox, oz] = g.out, wide = ox ? g.z1 - g.z0 : g.x1 - g.x0, high = g.y1 - g.y0, c = [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2 - hit * 0.05, (g.z0 + g.z1) / 2], turn = hit ? (g.i % 2 ? 0.3 : -0.3) : 0, t = g.tone;
      const q = (u0, u1, v0, v1, d, v, p = 0) => { const u = (u0 + u1) / 2, w = (v0 + v1) / 2, a = u * cos(turn) - w * sin(turn), y = c[1] + u * sin(turn) + w * cos(turn), deep = 0.05 + d; if (ox) b.mid(c[0] + ox * (d / 2 - 0.005), y, c[2] + a, deep, v1 - v0, u1 - u0, v, p, -turn, 0, 0); else b.mid(c[0] + a, y, c[2] + oz * (d / 2 - 0.005), u1 - u0, v1 - v0, deep, v, p, 0, 0, turn); };
      const [W, H] = [wide / 2, high / 2], lie = -H * 0.5 + speck(g.i, 4) * H * 0.5; q(-W, W, -H, H, 0, 0.78); q(-W + 0.07, W - 0.07, -H + 0.07, H - 0.07, 0.008, t + 0.3); q(-W + 0.07, W - 0.07, -H + 0.07, lie, 0.012, t * 0.5);
      for (let k = 0; k < 3; k++) { const u = (speck(k, g.i) - 0.5) * (wide - 0.4), far = 0.05 + speck(k, g.i + 2) * 0.09; if (g.i % 3) q(u - far, u + far, lie, lie + far * 1.4, 0.014, t * 0.35); else q(u - 0.012, u + 0.012, lie, lie + far * 2, 0.014, t * 0.3); } q(W * 0.3, W * 0.3 + 0.07, H * 0.35, H * 0.35 + 0.07, 0.014, 1);
    },
    looking(b, g) { // silvered, with the light lying across it
      const wide = g.zs ? g.x1 - g.x0 : g.z1 - g.z0, high = g.y1 - g.y0, a0 = g.zs ? g.x0 : g.z0, at = g.zs ? g.at : g.s * g.face, n = g.zs ?? -g.s, front = at + n * 0.002;
      const q = (pts, v, d) => { const [f, h] = [front, front + n * d].sort((p, r) => p - r); b.cut(pts.map(([u, y]) => [a0 + u * wide, g.y0 + y * high]), f, h, 0, g.zs ? "x" : "z", v); };
      q([[0, 0], [1, 0], [1, 1], [0, 1]], 0.2, 0.003); for (const [u, w, v] of [[0.08, 0.2, 0.36], [0.34, 0.07, 0.32], [0.62, 0.14, 0.28]]) q([[u, 0], [u + w, 0], [min(1, u + w + 0.24), 1], [u + 0.24, 1]], v, 0.005);
    },
    case(b, g, hit) { // somebody's, strapped and labelled. One shot and the lid's up, and it's anybody's
      const x = (g.x0 + g.x1) / 2, z = (g.z0 + g.z1) / 2, [W, D] = [0.78, 0.5], y = 0.48, h = g.tall, t = g.tone, o = g.side, q = (a, c, y0, y1, d, e, v, p) => b.box(x + a, x + c, y0, y1, z + d, z + e, v, p);
      q(-W / 2, W / 2, y, y + h - 0.1, -D / 2, D / 2, t, CLOTH); for (const s of [-1, 1]) q(s * 0.22 - 0.02, s * 0.22 + 0.02, y, y + h - 0.1, -D / 2 - 0.008, D / 2 + 0.008, t * 0.45); for (const a of [-1, 1]) for (const c of [-1, 1]) q(a * (W / 2 - 0.04) - 0.045, a * (W / 2 - 0.04) + 0.045, y, y + 0.09, c * (D / 2 - 0.04) - 0.045, c * (D / 2 - 0.04) + 0.045, t * 1.7);
      q(-0.07, 0.07, y + h * 0.5, y + h * 0.5 + 0.03, o * (D / 2 + 0.01) - 0.012, o * (D / 2 + 0.01) + 0.012, 0.14); q(0.1, 0.24, y + 0.1, y + 0.2, o * (D / 2) - 0.006, o * (D / 2) + 0.006, 1.05);
      if (hit) { q(-W / 2 + 0.03, W / 2 - 0.03, y + h - 0.16, y + h - 0.11, -D / 2 + 0.03, D / 2 - 0.03, 0.05); for (let k = 0; k < 4; k++) b.lump(x + (k - 1.5) * 0.17, y + h - 0.09, z + (speck(k, g.i) - 0.5) * 0.2, 0.11, 0.05, 0.15, [0.95, 0.4, 0.75, 0.2][k], CLOTH); b.mid(x, y + h + 0.06, z - o * (D / 2 - 0.04), W, 0.1, D * 0.9, t * 1.15, CLOTH, o * 1.15); }
      else { q(-W / 2 - 0.005, W / 2 + 0.005, y + h - 0.1, y + h, -D / 2 - 0.005, D / 2 + 0.005, t * 1.15, CLOTH); for (const s of [-1, 1]) q(s * 0.22 - 0.02, s * 0.22 + 0.02, y + h - 0.1, y + h + 0.006, -D / 2 - 0.012, D / 2 + 0.012, t * 0.45); }
    },
    flowers(b, { s, z, u }) {
      const X = (o) => s * (8 - o); b.box(X(0.17), X(0.4), 3.48, 3.66, z - u - 0.56, z - u + 0.56, 0.3, PLANK);
      for (let i = 0; i < 15; i++) { const a = z - u - 0.5 + i * 0.071, up = 0.1 + speck(i, z + u) * 0.18, x = 0.2 + speck(i, u) * 0.16; b.rod([X(x), 3.64, a], [X(x + 0.05), 3.64 + up, a + 0.03], 0.006, 0.25, { seg: 4 }); b.lump(X(x + 0.05), 3.65 + up, a + 0.03, 0.045, 0.035, 0.045, i % 3 ? 0.24 : 0.75, CLOTH); if (i % 4 === 0) b.rod([X(0.4), 3.64, a], [X(0.44), 3.42 - up * 0.4, a], 0.009, 0.22, { seg: 4 }); }
    },
    sack(b, { x, z, r }, hit) { // it goes down as it empties
      const t = 0.5, k = 1 - hit * 0.24; b.rod([x, 0, z], [x, r * 0.8 * k, z], r * (1 + hit * 0.07), t, { end: 0.72, seg: 7, pat: CLOTH }); b.rod([x, r * 0.8 * k, z], [x, r * 1.25 * k, z], r * 0.74, t, { end: 0.2, seg: 7, pat: CLOTH }); b.rod([x, r * 1.2 * k, z], [x, r * 1.5 * k, z], r * 0.12, t * 1.2, { end: 2, seg: 6 });
      if (hit) b.rod([x + r * 0.7, 0, z + r * 0.5], [x + r * 0.7, 0.02 + hit * 0.02, z + r * 0.5], r * (0.5 + hit * 0.3), 1.2, { seg: 10, end: 0.1 });
    },
  };
  const standing = (broken) => {
    for (const [set, list] of sets) {
      const now = list.map((g) => (broken?.[g.i] ? `${g.i}:${broken[g.i].down ? "x" : broken[g.i].at.length}` : "")).join(""), had = stood.get(set); if (had?.now === now) continue;
      const b = new Batch(true); for (const g of list) { const one = broken?.[g.i]; if (!one?.down) DRAW[g.kind](b, g, g.kind === "crate" ? one : one?.at.length ?? 0, one); else if (WRECKS.has(g.kind)) DRAW[g.kind](b, g, g.kind === "crate" ? one : 3, one); }
      if (had?.m) { scene.remove(had.m); had.m.geometry.dispose(); } const m = b.at.length ? b.mesh(skin) : null; if (m) scene.add(m); stood.set(set, { now, m, r: list[0].loose ? place.rooms.find((r) => list[0].x > r.x0 && list[0].x < r.x1 && list[0].z > r.z0 && list[0].z < r.z1) : null });
    }
  };
  // Where it all ended up. It's only ever added to, until there's a new night.
  const BITS = { window: 46, pane: 22, bulb: 4, sheet: 26, bottle: 7, light: 7, lantern: 16, mirror: 5, looking: 30, vase: 10, wine: 4, plates: 11, bedlamp: 3, port: 14, case: 0, drum: 0, dish: 0, picture: 9, chandelier: 60 };
  const swept = (broken, first) => {
    if (first) { heap = new Batch(); done = new Set(); } let more = first; const b = heap;
    for (const [i, one] of Object.entries(broken ?? {})) {
      if (!one.down || done.has(i)) continue; done.add(i); more = true; const g = glass[i], n = +i, mid = [(g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2], any = (k, o) => speck(k, n + o) - 0.5;
      for (let k = 0; k < (BITS[g.kind] ?? 0); k++) {
        const far = speck(k, n) ** 1.6, big = (g.kind === "window" || g.kind === "pane" ? 0.03 : 0.022) * (0.5 + speck(k, n + 1)); let x, z, y = 0.018;
        if (g.kind === "bottle") { x = g.x + any(k, 2) * 0.3; z = g.z + any(k, 3) * 0.3; y = g.y0 + 0.006; }
        else if (g.zs) { x = g.x0 + (g.x1 - g.x0) * (speck(k, n + 3) * 1.16 - 0.08); z = g.at + g.zs * (0.05 + far * 1.7) * (g.clear && k % 2 ? -1 : 1); if (g.up && k % 2) y += g.up; }
        else if (g.kind === "window" || g.kind === "pane" || g.face) { x = g.s * ((g.face ?? 7.95) - 0.05 - far * (g.door ? 0.9 : g.kind === "pane" ? 1.7 : 1.1) * (g.clear && k % 2 ? -1 : 1)); if (g.up && k % 2) y += g.up; z = g.z0 + (g.z1 - g.z0) * (speck(k, n + 3) * 1.16 - 0.08); }
        else if (g.kind === "sheet") { const o = 0.12 + far * 0.7, flat = hypot(g.way[0], g.way[2]) || 1, car = place.autos[g.auto]; x = mid[0] + (g.way[0] / flat) * o + any(k, 2) * (g.x1 - g.x0); z = mid[1] + (g.way[2] / flat) * o + any(k, 3) * (g.z1 - g.z0); if (x > car.x0 && x < car.x1 && z > car.z0 && z < car.z1) { if (car.kind !== "car" || car.along !== abs(g.way[2]) > abs(g.way[0])) continue; y = (car.along ? z - car.z0 : x - car.x0) / car.L < 0.5 ? 0.925 : 0.955; } }
        else { const o = g.kind === "lantern" ? 1.1 : g.kind === "chandelier" ? g.r * 3.4 : g.leaf !== undefined ? 1.1 : 0.5; x = mid[0] + any(k, 2) * o; z = mid[1] + any(k, 3) * o; }
        b.mid(x, y, z, big * 2, 0.005, big * 1.3, 0.55 + speck(k, n + 4), 0, any(k, 5) * 0.25, speck(k, n + 6) * 6, any(k, 7) * 0.25);
      }
      if (g.kind === "crate") spilled(b, g, one);
      if (g.kind === "dish") { const x = g.at[0] + g.way[0] * (1 + g.r), z = g.at[2] + g.way[2] * (1 + g.r); b.rod([x - 0.2, 0.09, z], [x - 0.02, 0.09, z + 0.05], 0.09, 0.9, { seg: 7 }); b.rod([x, 0.05, z + 0.05], [x + 0.5, 0.03, z + 0.2], 0.025, 0.6, { seg: 4 }); }
      if (g.kind === "case") { // what was packed, over the ground, and the case on its side in the middle of it
        const x = mid[0], z = mid[1] + g.side * 0.95; b.mid(x, 0.13, z, 0.78, 0.24, 0.5, g.tone, CLOTH, 0, n, 0.04); b.mid(x + 0.1, 0.17, z + g.side * 0.42, 0.78, 0.07, 0.48, g.tone * 1.15, CLOTH, g.side * 0.5, n + 0.2, 0);
        for (let k = 0; k < 9; k++) b.lump(x + any(k, 1) * 2, 0.025, z + any(k, 2) * 1.1 + g.side * 0.35, 0.1 + speck(k, n) * 0.12, 0.03 + speck(k, 4) * 0.03, 0.08 + speck(k, n + 1) * 0.1, [0.95, 0.35, 0.7, 0.16][k % 4], CLOTH, 0, speck(k, n + 3) * 6, 0); for (const s of [-1, 1]) { b.mid(x - 0.7 + s * 0.08, 0.04, z + g.side * 0.5 + s * 0.1, 0.09, 0.07, 0.25, 0.09, 0, 0, 0.4 * s); } b.mid(x + 0.75, 0.02, z + g.side * 0.2, 0.17, 0.035, 0.24, 0.45, 0, 0, 0.7); b.mid(x + 0.75, 0.039, z + g.side * 0.2, 0.15, 0.003, 0.22, 1.05, 0, 0, 0.7); // shoes, and a book
      }
      if (g.kind === "panel") { const d = place.doors[g.leaf]; for (let k = 0; k < 6; k++) { const o = any(k, 1) * 1.5, u = any(k, 2) * 0.7; b.mid(mid[0] + (d.along === "x" ? u : o), 0.016 + k * 0.003, mid[1] + (d.along === "x" ? o : u), 0.05 + speck(k, n) * 0.09, 0.016, 0.16 + speck(k, n + 3) * 0.26, 0.45 + speck(k, n + 4) * 0.35, PLANK, any(k, 3) * 0.1, speck(k, n + 6) * 6, any(k, 4) * 0.1); } }
      if (g.kind === "picture") { const [ox, oz] = g.out, x = mid[0] + ox * 0.42, z = mid[1] + oz * 0.42, a = 0.3 + speck(n, 2), wide = max(g.x1 - g.x0, g.z1 - g.z0); b.mid(x, 0.028, z, g.y1 - g.y0, 0.03, wide, 0.3, PLANK, 0.02, ox ? a : a + PI / 2, 0.03); }
      if (g.kind === "vase") for (let k = 0; k < 7; k++) b.mid(g.x + any(k, 11) * 0.8, 0.014, g.z + any(k, 12) * 0.8, 0.012, 0.012, 0.3, 0.3, 0, 0, speck(k, n + 13) * 6, 0);
      if (g.kind === "bedlamp") b.rod([g.x - g.x / abs(g.x) * 0.55, 0.13, g.z], [g.x - g.x / abs(g.x) * 0.75, 0.1, g.z + 0.1], 0.17, 0.85, { seg: 12, end: 0.6, pat: CLOTH });
      if (g.kind === "goods" && g.loose) for (let k = 0; k < 5; k++) { const x = g.x + any(k, 2) * 0.9, z = g.z + any(k, 3) * 0.9, soft = g.what === "hat" || g.what === "parcel" || g.what === "book"; b.mid(x, (g.y0 > 2.9 ? 2.95 : 0) + 0.015, z, 0.05 + speck(k, n) * (soft ? 0.16 : 0.06), 0.014, soft ? 0.14 : 0.05, k % 3 ? g.tone : 0.95, soft && g.what !== "book" ? CLOTH : 0, any(k, 7) * 0.3, speck(k, n + 6) * 6, any(k, 8) * 0.3); }
      else if (g.kind === "goods") for (let k = 0; k < 7; k++) { const x = g.s * (14.35 - speck(k, n) * 0.6), z = g.at + any(k, 2) * 0.8, t = speck(k, n + 3) * 6, v = g.tone * (0.5 + speck(k, n + 4) * 0.6); if (g.what === "cheese" || g.what === "loaf") b.lump(x, 0.03, z, 0.035 + speck(k, 5) * 0.04, 0.03, 0.04, 0.6 + v * 0.3); else if (g.what === "tea") k ? b.mid(x, 0.012, z, 0.05, 0.012, 0.04, 0.1, 0, 0, t) : b.rod([x, 0.09, z], [x + 0.14, 0.09, z + 0.1], 0.085, g.tone + 0.1, { seg: 8 }); else b.mid(x, 0.02, z, 0.05 + speck(k, 6) * 0.1, 0.02, 0.05, k % 3 ? v : 0.95, 0, any(k, 7) * 0.3, t, any(k, 8) * 0.3); }
      if (g.kind === "flowers") { const x = g.s * 7.3, z = g.z - g.u; b.lump(x, 0.02, z, 0.34, 0.07, 0.42, 0.1); for (let k = 0; k < 5; k++) b.mid(x + any(k, 1) * 0.8, 0.05, z + any(k, 2) * 1.1, 0.16, 0.02, 0.34, 0.3, PLANK, any(k, 3) * 0.4, speck(k, n) * 6, any(k, 4) * 0.5); for (let k = 0; k < 12; k++) b.lump(x + any(k, 5) * 0.9, 0.06, z + any(k, 6) * 1.1, 0.045, 0.03, 0.045, k % 3 ? 0.24 : 0.8, CLOTH); }
      if (g.kind === "sack") { b.rod([g.x, 0, g.z], [g.x, 0.05, g.z], g.r * 1.5, 1.25, { seg: 12, end: 0.3 }); b.mid(g.x, 0.055, g.z, g.r * 1.5, 0.02, g.r * 1.1, 0.5, CLOTH, 0.05, n, 0.08); for (let k = 0; k < 9; k++) b.lump(g.x + any(k, 1) * g.r * 4, 0.01, g.z + any(k, 2) * g.r * 4, 0.05, 0.012, 0.05, 1.2); }
    }
    if (!more) return; if (litter) { scene.remove(litter); litter.geometry.dispose(); } litter = b.at.length ? b.mesh(skin, { cast: false }) : null; if (litter) scene.add(litter);
  };
  const show = (i, one) => {
    const g = glass[i]; if (one.down && g.kind === "window") smash?.(g, true); const across = g.zs ? g.x1 - g.x0 : g.z1 - g.z0, high = g.y1 - g.y0, w = round(across * DOTS), h = round(high * DOTS), old = panes.get(i); if (old) { scene.remove(old); old.geometry.dispose(); old.material.map.dispose(); old.material.dispose(); }
    const map = painted(w, h, (p) => {
      p.clearRect(0, 0, w, h); const spot = (at) => [(g.zs ? (g.zs > 0 ? at[0] - g.x0 : g.x1 - at[0]) : g.s > 0 ? (at[2] - g.z0) : (g.z1 - at[2])) * DOTS, (g.y1 - at[1]) * DOTS];
      if (g.round) { p.beginPath(); p.arc(w / 2, h / 2, w / 2, 0, PI * 2); p.clip(); }
      if (one.down && g.clear) jagged(p, w, h, i); else if (one.down) { const far = p.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, hypot(w, h) / 2); far.addColorStop(0, shade(0.01, g.door ? 0.75 : g.kind === "pane" ? 0.5 : 0.22)); far.addColorStop(1, shade(0.01, 0.1)); p.fillStyle = far; p.fillRect(0, 0, w, h); jagged(p, w, h, i); }
      else for (const at of one.at) { const [x, y] = spot(at); web(p, x, y, 95, i + at[1]); }
    });
    const m = new T.Mesh(new T.PlaneGeometry(across, high), clear(map)); if (g.clear) m.material.side = T.DoubleSide; if (g.zs) m.position.set((g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, g.at + g.zs * 0.012); else m.position.set(g.s * (g.face ?? (g.kind === "pane" ? 7.955 : 7.951)), (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2); m.rotation.y = g.zs ? (g.zs > 0 ? 0 : PI) : (-g.s * PI) / 2; m.receiveShadow = true; m.renderOrder = 2; if (g.door) m.visible = !w0?.doors?.[g.leaf]?.open; scene.add(m); panes.set(i, m); m.name = one.at.length + String(one.down);
  };
  let w0 = null;
  return {
    /** The one in a door goes with the door. */
    doors(w) { for (const { m, r } of stood.values()) if (m && r) m.visible = inSight(w, r); for (const [i, m] of panes) if (glass[i].leaf !== undefined) m.visible = !w.doors[glass[i].leaf].open; },
    /** Makes what's drawn the same as what's broken. */
    sync(w) {
      w0 = w; const broken = w.broken, now = `${Boolean(w.power || w.back)}` + (broken ? Object.entries(broken).map(([i, one]) => `${i}${one.down ? "x" : one.at.length}`).join() : ""); if (was === broken && now === key) return;
      const first = was !== broken; was = broken; key = now;
      if (first) { for (const [i, m] of panes) { if (m.name.endsWith("true") && glass[i].kind === "window") smash?.(glass[i], false); scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } panes.clear(); }
      for (const [i, one] of Object.entries(broken ?? {})) if ((glass[i].kind === "window" || glass[i].kind === "pane" || glass[i].kind === "looking") && panes.get(+i)?.name !== one.at.length + String(one.down)) show(+i, one);
      for (const [i, m] of panes) if (glass[i].lit) m.material.emissiveIntensity = w.back || w.power ? 0.7 : 0.05;
      standing(broken); swept(broken, first);
    },
  };
}
