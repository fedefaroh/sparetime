// The High Street as it's seen. Everything solid is exactly where blackout-street.js has it; the rest is only for looking at.
import * as T from "three";
import { wideOf, write } from "./high-street-letters.js";
import { SWITCH, boxes, panes, posts } from "./blackout-street.js";
import { BRICK, Batch, CLOTH, COBBLE, PLANK, PLASTER, SHOPS, SLAB, SLAT, SLATE, STONE, TIN, grey, picture, surfaced } from "./blackout-make.js";
const { PI, abs, cos, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// The shops you know, up one side and down the other: [name, what it's built of, roof, open]
const LEFT = [["HATS", PLASTER, "slate"], ["BAKERY", BRICK, "slate", 1], ["CHEESE", PLASTER, "gable", 1], ["CHEMIST", STONE, "flat"], ["POST", BRICK, "slate"], ["RADIOS", PLASTER, "slate", 1], ["IRON", BRICK, "gable"]];
const RIGHT = [["BARBER", BRICK, "slate"], ["HONEY", PLASTER, "gable"], ["BOOKS", STONE, "slate"], ["TEA", BRICK, "gable", 1], ["CLOCKS", STONE, "slate", 1], ["FINCH", BRICK, "slate"], ["REGAL", PLASTER, "flat"]];
export const LOTS = [[-1, LEFT], [1, RIGHT]].flatMap(([s, list]) => list.map(([name, built, roof, open], i) => ({ s, name, built, roof, open: !!open, z: -6 - i * 8 })));
const lotAt = (x, z) => LOTS.find((l) => Math.sign(x) === l.s && z < l.z && z > l.z - 8);

/** What there is to see in a lit window: curtains, a plant, and sometimes somebody waving. */
export const lookingOut = () => [0, 1, 2, 3, 4].map((k) => picture(22, 26, (rect) => {
  rect(0, 0, 22, 26, k === 3 ? 0.7 : 0.92); rect(0, 0, 22, 3, 0.62); for (const s of [0, 1]) for (let i = 0; i < 5; i++) rect(s ? 21 - i : i, 0, 1, 26, i % 2 ? 0.5 : 0.62);
  if (k === 1 || k === 4) { rect(8, 10, 6, 6, 0.08); rect(7, 8, 8, 3, k === 4 ? 0.3 : 0.08); rect(5, 16, 12, 10, 0.1); if (k === 4) { rect(16, 8, 2, 9, 0.1); rect(15, 6, 4, 3, 0.1); } } // somebody looking out, and somebody waving
  if (k === 2) { rect(9, 19, 1, 7, 0.1); rect(6, 13, 7, 6, 0.3); rect(14, 21, 5, 5, 0.12); }
  if (k === 3) { rect(5, 20, 12, 6, 0.2); rect(7, 16, 3, 4, 0.14); rect(12, 14, 3, 6, 0.14); }
}));

export function buildTown(scene, uniforms) {
  SHOPS.value = 1;
  const b = new Batch(), top = (l) => max(...boxes.filter((q) => q.z1 <= l.z + 0.01 && q.z0 >= l.z - 8.01 && Math.sign(q.x0 + q.x1) === l.s && abs(q.x0 + q.x1) > 16 && q.y1 > 5).map((q) => q.y1));
  // Walls, exactly as they stop you.
  for (const q of boxes) {
    if (["car", "van", "wood", "stone", "metal", "door", "sign", "post"].includes(q.kind)) continue;
    const l = lotAt((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2);
    b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.tone * (l ? (l.built === PLASTER ? 1.45 : 1.15) : 1.05), q.kind === "ceiling" ? PLASTER : l ? l.built : BRICK);
  }
  for (const l of LOTS) shopFront(b, l, top(l));
  // The two houses at the bottom, and the wall behind you.
  for (const s of [-1, 1]) { roof(b, s, 0, -6, 6, "slate", 0.34); b.box(s * 7.9, s * 8, 0, 0.5, -6, 0, 0.26, STONE); for (const z of [-1.6, -4.4]) house(b, s, z); }
  b.box(-16, 16, 5, 5.2, -0.15, 1.1, 0.5, STONE);
  yard(b); things(b); overhead(b);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  // Names over the doors.
  const signs = LOTS.map((l) => {
    const dark = speck(l.z, l.s) > 0.45, map = picture(160, 12, (rect) => { rect(0, 0, 160, 12, dark ? 0.1 : 0.86); rect(2, 1, 156, 1, dark ? 0.5 : 0.35); rect(2, 10, 156, 1, dark ? 0.5 : 0.35); write({ rect }, 80 - wideOf(l.name, 1, 4) / 2, 3, l.name, dark ? 0.95 : 0.05, 1, 4); });
    const m = new T.Mesh(new T.PlaneGeometry(7.4, 0.55), new T.MeshLambertMaterial({ map, emissive: grey(1), emissiveMap: map, emissiveIntensity: 0.03 })); m.position.set(l.s * 7.86, 3.025, l.z - 4); m.rotation.y = -l.s * PI / 2; m.receiveShadow = true; scene.add(m); return m;
  });
  // Windows: dark glass, and what's behind it once there's light.
  const kinds = lookingOut();
  const windows = panes.map((p, i) => { const m = new T.Mesh(new T.PlaneGeometry(p.w, p.h), new T.MeshBasicMaterial({ map: kinds[Math.floor(speck(i, 5) * 5)], color: grey(0.05) })); m.position.set(p.x + p.side * 0.005, p.y, p.z); m.rotation.y = -p.side * PI / 2; scene.add(m); return m; });
  // The road's own lamps.
  const lamp = new Batch().box(-0.13, 0.13, -0.17, 0.15, -0.13, 0.13, 1), heads = posts.map(({ x, z }) => { const m = lamp.mesh(new T.MeshBasicMaterial({ color: grey(0.07) }), { cast: false, take: false }); m.position.set(x, 4.28, z); scene.add(m); return m; });
  // Wet ground, with the street upside down in it.
  const g = new Batch(), flat = (x0, x1, z0, z1, y, tone, pat) => g.box(x0, x1, y - 0.1, y, z0, z1, tone, pat);
  flat(-5.2, 5.2, -62, 0, 0, 0.44, COBBLE); for (const s of [-1, 1]) { flat(s * 5.34, s * 8, -62, 0, 0.012, 0.52, SLAB); flat(s * 5.2, s * 5.34, -62, 0, 0.02, 0.72, STONE); flat(s * 8, s * 16, -62, 0, 0.004, 0.42, PLANK); } flat(-16, 16, -80, -62, 0, 0.42, COBBLE);
  const wet = surfaced({ uniforms, head: `uniform sampler2D mirror; uniform vec2 shape; uniform float shine;
    float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(speck(i), speck(i + vec2(1., 0.)), f.x), mix(speck(i + vec2(0., 1.)), speck(i + vec2(1.)), f.x), f.y); }`,
    tail: `if (abs(vAt.x) < 7.98 || vAt.z < -62.) { vec2 w = floor(vAt.xz * 14.) / 14.; float pool = soft(w * vec2(.55, .3) + 4.) * .62 + soft(w * 1.7) * .38; float road = step(abs(vAt.x), 5.2); float wetness = mix(.1, .3, road) + smoothstep(.5, .6, pool) * mix(.35, .6, road);
      float low = 1. - clamp(normalize(vViewPosition).y * 0. + abs(dot(normalize(vViewPosition), normalize(vNormal))), 0., 1.); vec2 at = gl_FragCoord.xy / shape; at.y = 1. - at.y; at += (vec2(speck(floor(vAt.xz * 9.)), speck(floor(vAt.zx * 9.))) - .5) * vec2(.006, .03) * (1.2 - smoothstep(.5, .6, pool));
      outgoingLight = outgoingLight * (1. - wetness * .3) + texture2D(mirror, at).rgb * wetness * (.22 + .78 * low * low) * shine; }` });
  const ground = g.mesh(wet, { cast: false }); ground.frustumCulled = false; scene.add(ground);
  // Pools of light under the lamps, for when they're on.
  const pool = picture(48, 48, (rect) => { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) rect(x, y, 1, 1, max(0, 1 - Math.hypot(x - 23.5, y - 23.5) / 24) ** 1.6); });
  const pools = new T.MeshBasicMaterial({ map: pool, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }); for (const { x, z } of posts) { const m = new T.Mesh(new T.PlaneGeometry(9, 9), pools); m.rotation.x = -PI / 2; m.position.set(x, 0.03, z); scene.add(m); }
  // The clock, stopped when the power went.
  const dial = new T.Mesh(new T.PlaneGeometry(2.7, 2.7), new T.MeshBasicMaterial({ color: grey(0.3), map: picture(40, 40, (rect) => { rect(0, 0, 40, 40, 0.1); for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const d = Math.hypot(x - 19.5, y - 19.5); if (d < 19) rect(x, y, 1, 1, d > 17.4 ? 0.12 : 0.95); } for (let i = 0; i < 12; i++) rect(19 + sin(i * PI / 6) * 15 - (i % 3 ? 0 : 0.5), 19 - cos(i * PI / 6) * 15, i % 3 ? 1.4 : 2.6, i % 3 ? 1.4 : 2.6, 0.08); }) }));
  dial.position.set(0, 14.6, -85.58); scene.add(dial);
  const hands = [[0.66, 0.16], [1.02, 0.09]].map(([long, w]) => { const h = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(w, long), new T.MeshBasicMaterial({ color: grey(0.02) })); m.position.y = long / 2 - 0.12; h.add(m); h.position.set(0, 14.6, -85.55); scene.add(h); return h; });
  // The lever.
  const lever = new T.Group(); lever.position.set(0.22, 1.28, SWITCH.z + 0.03); const arm = new Batch().rod([0, 0, 0], [0, 0.34, 0.06], 0.022, 0.4).rod([0, 0.3, 0.05], [0, 0.44, 0.075], 0.04, 1.3); lever.add(arm.mesh(surfaced())); scene.add(lever);
  const heaven = sky(scene);
  return {
    ...heaven, ground, lever,
    moon: { from: [26, 40, -8], at: [0, 0, -38], reach: 48, far: 120 }, fog: [0, 34, 125],
    /** The power coming back, a few windows at a time. `when` is what the clock says. */
    wake({ back, when, calm }) {
      windows.forEach((m, i) => { const on = back - (0.6 + (77 + m.position.z) * 0.045 + (i % 5) * 0.16); m.material.color.setScalar(on > 0 ? (on < 0.07 || (on > 0.14 && on < 0.19 && !calm) ? 0.5 : 0.95) : 0.05); });
      heads.forEach((m) => m.material.color.setScalar(back > 0.5 + (77 + m.position.z) * 0.045 ? 1 : 0.07)); pools.opacity = min(0.8, max(0, back - 1.6) * 0.4);
      signs.forEach((m) => { m.material.emissiveIntensity = back > 0.9 + (77 + m.position.z) * 0.045 ? 0.62 : 0.03; });
      dial.material.color.setScalar(back > 0.35 ? 1 : 0.24); hands[0].rotation.z = -(when / 12) * PI * 2; hands[1].rotation.z = -(when % 1) * PI * 2;
    },
  };
}

function roof(b, s, near, far, h, kind, tone) {
  const at = (d) => s * (8 + d);
  if (kind === "flat") { b.box(at(-0.18), at(0.3), h, h + 0.75, far, near, tone * 1.3, PLASTER); b.box(at(-0.28), at(0.36), h + 0.75, h + 0.88, far, near, tone * 1.8, STONE); return; }
  if (kind === "gable") { // its end to the street
    const mid = (near + far) / 2, up = 2.1; b.cut([[near, h], [mid, h + up], [far, h]], at(0), at(8), 0, "z", tone * 1.25, PLASTER);
    for (const e of [near, far]) { const run = mid - e, tilt = Math.atan2(up, abs(run)), long = Math.hypot(run, up); b.mid(at(3.9), h + up / 2 + 0.06, e + run / 2, 8.5, 0.1, long + 0.12, 0.27, SLATE, (e < mid ? -1 : 1) * tilt); b.mid(at(-0.3), h + up / 2, e + run / 2, 0.08, 0.24, long + 0.1, 0.72, 0, (e < mid ? -1 : 1) * tilt); }
    b.rod([at(-0.02), h + 0.95, mid], [at(-0.06), h + 0.95, mid], 0.3, 0.1, { seg: 10 }); return;
  }
  const up = 1.7, tilt = Math.atan2(up, 4), long = Math.hypot(4, up); for (const [d, t] of [[2, 1], [6, -1]]) b.mid(at(d - 0.06 * t), h + up / 2 + 0.04, (near + far) / 2, long + 0.3, 0.1, near - far, 0.27, SLATE, 0, 0, s * t * tilt);
  b.cut([[0, h], [4 * s, h + up], [8 * s, h]], near - 0.02, far + 0.02, s * 8, "x", tone); b.box(at(3.85), at(4.15), h + up - 0.02, h + up + 0.12, far, near, 0.4);
  b.rod([at(-0.2), h + 0.02, near], [at(-0.2), h + 0.02, far], 0.09, 0.2, { seg: 6 });
}
function chimney(b, s, z, h, tone) { const x = s * 11.4; b.box(x - 0.42, x + 0.42, h, h + 2.7, z - 0.34, z + 0.34, tone, BRICK); b.box(x - 0.5, x + 0.5, h + 2.7, h + 2.84, z - 0.42, z + 0.42, tone * 1.4); for (const o of [-0.2, 0.2]) b.rod([x + o, h + 2.84, z], [x + o, h + 3.3, z], 0.13, 0.5, { end: 0.8 }); }
function upstairs(b, s, z, y) {
  const X = (o) => s * (8 - o), w = 0.55, h = 0.65;
  b.box(X(0), X(0.1), y + h, y + h + 0.2, z - w - 0.16, z + w + 0.16, 0.82, STONE); b.box(X(0), X(0.17), y - h - 0.13, y - h, z - w - 0.14, z + w + 0.14, 0.86, STONE);
  for (const e of [-1, 1]) b.box(X(0), X(0.07), y - h, y + h, z + e * w - 0.05, z + e * w + 0.05, 0.66);
  b.box(X(0.035), X(0.065), y - h, y + h, z - 0.025, z + 0.025, 0.6); b.box(X(0.035), X(0.065), y - 0.03, y + 0.03, z - w, z + w, 0.6);
}
function house(b, s, z) { const X = (o) => s * (8 - o); b.box(X(0), X(0.03), 1.1, 2.5, z - 0.5, z + 0.5, 0.09); upstairs(b, s, z, 1.8); b.box(X(0), X(0.03), 3.6, 4.9, z - 0.5, z + 0.5, 0.07); upstairs(b, s, z, 4.25); }
function shopFront(b, l, h) {
  const { s, z, open } = l, near = z, far = z - 8, X = (o) => s * (8 - o), tone = 0.3 + speck(z, s * 3) * 0.3, wood = 0.2 + speck(z, s) * 0.42;
  const f = (u0, u1, y0, y1, o0, o1, t, p) => b.box(X(o0), X(o1), y0, y1, z - u0, z - u1, t, p);
  roof(b, s, near, far, h, l.roof, tone); chimney(b, s, near - 0.9, h, 0.42); if (speck(z, 9) > 0.4) chimney(b, s, far + 0.7, h, 0.38);
  // The fascia, with its brackets, and the blind rolled up under it.
  f(0.12, 7.88, 2.68, 3.36, 0, 0.13, wood * 0.7); f(0.04, 7.96, 3.36, 3.47, 0, 0.27, wood * 1.5); f(0.14, 7.86, 3.47, 3.54, 0, 0.18, 0.4);
  for (const u of [0.16, 7.84]) { f(u - 0.13, u + 0.13, 0, 3.4, 0, 0.1, wood * 1.15); f(u - 0.15, u + 0.15, 2.62, 3.44, 0.1, 0.25, wood * 1.5); f(u - 0.16, u + 0.16, 0, 0.42, 0, 0.13, 0.36, STONE); }
  for (let i = 0; i < 18; i++) b.rod([X(0.2), 2.66, z - 0.4 - i * 0.4], [X(0.2), 2.66, z - 0.8 - i * 0.4], 0.075, i % 2 ? 0.86 : 0.24, { seg: 6, pat: CLOTH });
  f(0, 8, 3.7, 3.78, 0, 0.06, 0.6, STONE); b.rod([X(0.1), 0, far + 0.05], [X(0.1), h, far + 0.05], 0.05, 0.2, { seg: 6 });
  for (const u of [2, 6]) upstairs(b, s, z - u, 4.2);
  const glass = (u0, u1, y0, blind) => { // a shop window that's still whole
    f(u0, u1, 0.1, y0, 0, 0.045, wood); for (let u = u0 + 0.1; u + 0.5 < u1; u += 0.72) f(u, min(u + 0.6, u1 - 0.08), 0.18, y0 - 0.1, 0.045, 0.07, wood * 1.35);
    f(u0, u1, y0, 2.56, 0.012, 0.03, 0.055); if (blind) f(u0 + 0.05, u1 - 0.05, y0 + blind, 2.52, 0.03, 0.04, 0.42, SLAT);
    f(u0 - 0.02, u1 + 0.02, y0 - 0.05, y0 + 0.03, 0, 0.12, wood * 1.5); f(u0, u1, 2.52, 2.62, 0, 0.08, wood * 1.3); for (let k = 0, n = max(1, Math.round((u1 - u0) / 1.1)); k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n; f(u - 0.03, u + 0.03, y0, 2.56, 0.03, 0.08, wood * 1.4); }
  };
  if (!open) {
    const door = 3.1 + (s < 0 ? 1.4 : 0); if (door - 0.95 > 1) glass(0.42, door - 1.08, 0.62, 0.35 + speck(z) * 0.9); glass(door + 1.08, 7.58, 0.62, 0.2 + speck(z, 4));
    const inn = (u0, u1, y0, y1, d0, d1, t, p) => b.box(s * (8 + d0), s * (8 + d1), y0, y1, z - u0, z - u1, t, p);
    inn(door - 0.55, door + 0.55, 0, 2.2, 1.27, 1.35, wood * 0.75); inn(door - 0.38, door + 0.38, 1.15, 2.02, 1.24, 1.27, 0.05); for (const u of [-0.2, 0.2]) inn(door + u - 0.15, door + u + 0.15, 0.2, 0.95, 1.245, 1.27, wood * 1.1); inn(door + 0.42, door + 0.48, 1, 1.06, 1.18, 1.27, 1.3); inn(door - 0.62, door + 0.62, 2.2, 2.27, 1.25, 1.35, wood * 1.4); inn(door - 0.9, door + 0.9, 0, 0.03, 0.1, 1.3, 0.5, STONE); inn(door - 0.2, door + 0.2, 1.42, 1.68, 1.225, 1.24, 0.9);
    for (const u of [-0.95, 0.95]) f(door + u - 0.05, door + u + 0.05, 0, 2.5, -0.05, 0.05, wood * 1.3);
  } else {
    // The glass is on the floor. What's left of it is still in the frame.
    f(3.05, 7.4, 0.12, 0.8, 0, 0.045, wood); for (let u = 3.2; u < 7.2; u += 0.84) f(u, u + 0.66, 0.2, 0.72, 0.045, 0.07, wood * 1.35); f(3.02, 7.42, 0.83, 0.88, -0.32, 0.1, wood * 1.5);
    f(0.7, 7.4, 2.5, 2.6, -0.02, 0.08, wood * 1.4); for (const u of [0.72, 2.7, 3.04, 7.38]) f(u - 0.035, u + 0.035, 0, 2.55, -0.02, 0.07, wood * 1.4);
    for (let i = 0; i < 13; i++) { const u = 3.1 + speck(i, z) * 4.2, up = i % 2, t = 0.1 + speck(i, z + 1) * 0.3; b.cut([[-0.09, 0], [0.12, 0], [0.02, t]], X(-0.14), X(-0.15), 0, "z", 0.75); const m = b.at.length - 0; const g0 = lastPiece(b, m); for (let k = g0; k < m; k += 3) { b.at[k + 1] = up ? 2.5 - b.at[k + 1] : 0.88 + b.at[k + 1]; b.at[k + 2] += z - u; } }
    for (let i = 0; i < 26; i++) b.mid(X(0.1 + (speck(i, z) - 0.55) * 1.6), 0.018, z - 3 - speck(i, z + 2) * 4.4, 0.05 + speck(i) * 0.06, 0.01, 0.05, 0.95, 0, 0, speck(i, 3) * 3);
    inside(b, l);
  }
}
const lastPiece = (b, end) => { const same = b.pat.length; void same; return end - 24 * 3; }; // a three-sided piece is eight triangles
function inside(b, { s, z, name }) {
  const at = (d) => s * (8 + d), far = z - 8, q = (d0, d1, y0, y1, u0, u1, t, p) => b.box(at(d0), at(d1), y0, y1, far + u0, far + u1, t, p);
  q(2.9, 3.7, 1.0, 1.06, 1.3, 5.1, 0.72, PLANK); q(3.02, 3.58, 0, 1, 1.42, 4.98, 0.42, PLANK); for (let u = 1.6; u < 4.6; u += 0.9) q(2.98, 3.02, 0.15, 0.88, u, u + 0.7, 0.54);
  q(3.15, 3.5, 1.06, 1.3, 4.2, 4.65, 0.24); q(3.2, 3.32, 1.3, 1.42, 4.24, 4.61, 0.5);
  q(6.6, 7.6, 0, 0.08, 2.4, 5.2, 0.3, PLANK); for (const y of [0.55, 1.05, 1.55, 1.96]) q(6.6, 7.6, y, y + 0.05, 2.4, 5.2, 0.55, PLANK); q(7.5, 7.6, 0, 2, 2.4, 5.2, 0.3, PLANK); for (const u of [2.4, 3.78, 5.14]) q(6.6, 7.6, 0, 2, u, u + 0.06, 0.45, PLANK);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const u = 2.56 + i * 0.29 + (r % 2) * 0.05, k = speck(i + r * 9, z), y = [0.08, 0.6, 1.1, 1.6][r], t = 0.25 + speck(i, r + z) * 0.65; if (k < 0.22) continue;
    if (name === "RADIOS") { if (i % 2) q(6.75, 7.2, y, y + 0.26, u, u + 0.42, t * 0.8), q(6.74, 6.75, y + 0.06, y + 0.2, u + 0.05, u + 0.22, 0.12); } else if (name === "CLOCKS") { b.rod([at(6.8), y + 0.17, far + u + 0.1], [at(6.9), y + 0.17, far + u + 0.1], 0.13, 0.95, { seg: 10 }); q(6.82, 7.05, y, y + 0.08, u, u + 0.2, 0.3); } else if (name === "CHEESE") b.rod([at(7), y, far + u + 0.1], [at(7), y + 0.1 + k * 0.15, far + u + 0.1], 0.13, 0.55 + t * 0.4, { seg: 9 }); else if (name === "TEA") { b.rod([at(6.9), y, far + u + 0.1], [at(6.9), y + 0.18, far + u + 0.1], 0.1, t + 0.1, { seg: 8, end: 0.8 }); b.rod([at(6.9), y + 0.18, far + u + 0.1], [at(6.9), y + 0.23, far + u + 0.1], 0.04, 0.9, { seg: 6 }); } else b.rod([at(6.85), y + 0.09, far + u - 0.02], [at(6.85), y + 0.09, far + u + 0.24], 0.1, 0.55 + t * 0.3, { seg: 7 }); }
  // Things knocked about.
  b.mid(at(1.7), 0.16, z - 3.4, 0.42, 0.06, 0.42, 0.5, PLANK, 0.3, 0.6, 0.2); for (const [i, j] of [[0, 0], [0.3, 0], [0, 0.3], [0.3, 0.3]]) b.rod([at(1.5) + s * i, 0.12, z - 3.2 - j], [at(1.4) + s * i, 0.46, z - 3.05 - j], 0.022, 0.4, { seg: 5 });
  b.rod([at(4), 3, z - 4], [at(4), 2.86, z - 4], 0.02, 0.2, { seg: 5 });
}
function wheels(b, xs, ys, r, along) { for (const x of xs) for (const z of ys) { const [a, c] = along ? [[x - 0.1, r, z], [x + 0.1, r, z]] : [[z, r, x - 0.1], [z, r, x + 0.1]]; b.rod(a, c, r, 0.07, { seg: 12 }); const o = 0.115; b.rod(along ? [x - o, r, z] : [z, r, x - o], along ? [x + o, r, z] : [z, r, x + o], r * 0.55, 0.62, { seg: 8 }); } }
export function car(b, x0, x1, z0, z1, along, tone) {
  const [a0, a1, w0, w1] = along ? [z0, z1, x0, x1] : [x0, x1, z0, z1], L = a1 - a0, put = (pts, i, o, t, p) => b.cut(pts.map(([a, y]) => [a0 + a * L, y]), w0 + i, w1 - i + o, 0, along ? "z" : "x", t, p);
  put([[0, 0.3], [0, 0.72], [0.02, 0.84], [0.24, 0.93], [0.26, 0.95], [0.8, 0.97], [0.97, 0.88], [1, 0.7], [1, 0.3]], 0.02, 0, tone); put([[0.24, 0.94], [0.33, 1.38], [0.4, 1.44], [0.68, 1.44], [0.74, 1.38], [0.83, 0.96]], 0.12, 0, tone * 0.92); put([[0.275, 0.99], [0.345, 1.34], [0.5, 1.36], [0.5, 0.99]], 0.105, 0, 0.05); put([[0.53, 0.99], [0.53, 1.36], [0.69, 1.34], [0.785, 0.99]], 0.105, 0, 0.05);
  const q = (a, y0, y1, c0, c1, d, t) => { const u = a0 + a * L; if (along) b.box(c0, c1, y0, y1, u - d, u + d, t); else b.box(u - d, u + d, y0, y1, c0, c1, t); };
  for (const a of [0, 1]) { q(a, 0.36, 0.48, w0 + 0.02, w1 - 0.02, 0.05, 1.1); for (const [c0, c1] of [[w0 + 0.1, w0 + 0.36], [w1 - 0.36, w1 - 0.1]]) q(a, 0.58, 0.76, c0, c1, 0.03, a ? 0.5 : 1.3); } q(0, 0.5, 0.74, w0 + 0.5, w1 - 0.5, 0.02, 0.12); q(1, 0.5, 0.62, w0 + 0.6, w1 - 0.6, 0.03, 0.95);
  put([[0.515, 0.36], [0.515, 0.95], [0.52, 0.95], [0.52, 0.36]], 0.005, 0, tone * 0.4); put([[0.45, 0.8], [0.45, 0.83], [0.5, 0.83], [0.5, 0.8]], 0, 0, 1.2); put([[0.3, 0.62], [0.3, 0.65], [0.97, 0.65], [0.97, 0.62]], 0.008, 0, tone * 1.6);
  wheels(b, [w0 + 0.12, w1 - 0.12], [a0 + L * 0.18, a0 + L * 0.8], 0.31, along);
}
export function crate(b, x0, x1, y0, y1, z0, z1, tone = 0.5) {
  b.box(x0 + 0.03, x1 - 0.03, y0, y1 - 0.03, z0 + 0.03, z1 - 0.03, tone, PLANK); const t = 0.09;
  for (const y of [y0, y1 - t]) { for (const z of [z0, z1 - 0.04]) b.box(x0, x1, y, y + t, z, z + 0.04, tone * 1.5); for (const x of [x0, x1 - 0.04]) b.box(x, x + 0.04, y, y + t, z0, z1, tone * 1.5); }
  for (const x of [x0, x1 - t]) for (const z of [z0, z1 - t]) b.box(x, x + t, y0, y1, z, z + t, tone * 1.4); b.box(x0 + 0.02, x1 - 0.02, y1 - 0.04, y1, z0 + 0.02, z1 - 0.02, tone * 1.15, PLANK);
}
export function sack(b, x, z, r, tone) { b.rod([x, 0, z], [x, r * 0.8, z], r, tone, { end: 0.72, seg: 7, pat: CLOTH }); b.rod([x, r * 0.8, z], [x, r * 1.25, z], r * 0.72, tone, { end: 0.2, seg: 7, pat: CLOTH }); b.rod([x, r * 1.2, z], [x, r * 1.5, z], r * 0.12, tone * 1.2, { end: 2, seg: 6 }); }
function things(b) {
  car(b, 2.1, 3.9, -16.2, -12, true, 0.55); car(b, -5, -0.8, -48.8, -47, false, 0.34);
  for (const q of boxes) { if (q.kind === "wood" && abs(q.x0 + q.x1) < 16 && !(q.x0 === 3.6)) crate(b, q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.tone);
    if (q.kind === "stone") { b.box(q.x0, q.x1, 0, q.y1 - 0.12, q.z0, q.z1, 0.5, STONE); b.box(q.x0 - 0.05, q.x1 + 0.05, q.y1 - 0.12, q.y1, q.z0 - 0.05, q.z1 + 0.05, 0.8, SLAB); } }
  // The crew's van: they borrowed the baker's.
  b.cut([[-32.2, 0.32], [-32.2, 1.0], [-31.55, 1.16], [-31.05, 2.12], [-30.8, 2.34], [-27.05, 2.35], [-27, 2.28], [-27, 0.32]], -3.6, -1.5, 0, "z", 0.78); b.cut([[-31.42, 1.24], [-31.0, 2.02], [-30.3, 2.02], [-30.3, 1.24]], -3.615, -1.485, 0, "z", 0.05); b.cut([[-32.2, 0.5], [-32.2, 0.62], [-27, 0.62], [-27, 0.5]], -3.615, -1.485, 0, "z", 0.2);
  b.box(-3.45, -1.65, 0.36, 0.5, -32.3, -32.18, 0.9); for (const x of [-3.3, -2.1]) b.box(x, x + 0.3, 0.7, 0.9, -32.23, -32.19, 1.3); b.box(-2.56, -2.54, 0.45, 2.2, -27.0, -26.985, 0.2); for (const x of [-3.35, -2.4]) b.box(x, x + 0.7, 1.35, 1.95, -27, -26.985, 0.06); b.box(-2.75, -2.6, 1, 1.05, -26.99, -26.95, 0.2); wheels(b, [-3.45, -1.65], [-31.2, -28], 0.36, true);
  // A market stall, with the cloth pulled over it.
  b.box(3.6, 6.2, 0.94, 1.05, -31.3, -30.1, 0.62, PLANK); for (let i = 0; i < 13; i++) for (const z of [-31.32, -30.09]) b.box(3.6 + i * 0.2, 3.8 + i * 0.2, 0.2, 1.0, z, z + 0.02, i % 2 ? 0.88 : 0.3, CLOTH); for (const x of [3.6, 6.18]) b.box(x, x + 0.02, 0.2, 1, -31.3, -30.1, 0.42, CLOTH); for (const x of [3.68, 6.08]) for (const z of [-31.2, -30.2]) b.box(x, x + 0.05, 0, 0.95, z, z + 0.05, 0.3);
  // What they were taking.
  for (const [x, z, r] of [[-1.05, -27.9, 0.24], [-1.15, -28.5, 0.2], [-4.05, -26.75, 0.23], [-3.2, -26.45, 0.19], [6.9, -70.4, 0.24], [7.4, -70.1, 0.2]]) sack(b, x, z, r, 0.5);
  // Lamp posts, a drain or two, and a cover in the road.
  for (const { x, z } of posts) { b.rod([x, 0, z], [x, 0.5, z], 0.12, 0.2, { end: 0.75 }); b.rod([x, 0.5, z], [x, 4.02, z], 0.052, 0.22, { seg: 8 }); b.rod([x, 3.98, z], [x, 4.12, z], 0.08, 0.26, { end: 2 }); b.rod([x, 4.44, z], [x, 4.66, z], 0.22, 0.2, { end: 0.2, seg: 4 }); for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) b.box(x + i * 0.14 - 0.012, x + i * 0.14 + 0.012, 4.1, 4.46, z + j * 0.14 - 0.012, z + j * 0.14 + 0.012, 0.2); b.box(x - 0.34, x + 0.34, 3.62, 3.66, z - 0.02, z + 0.02, 0.22); }
  for (const [x, z] of [[-4.95, -14], [4.95, -25], [-4.95, -41], [4.95, -55]]) for (let i = 0; i < 6; i++) b.box(x - 0.2, x + 0.2, 0, 0.014, z + i * 0.08, z + i * 0.08 + 0.04, 0.08);
  for (const z of [-22, -44]) { b.rod([0.6, 0, z], [0.6, 0.012, z], 0.36, 0.2, { seg: 14 }); b.rod([0.6, 0.012, z], [0.6, 0.016, z], 0.28, 0.3, { seg: 14 }); }
}
function overhead(b) { // wires across the road, for the lights on high days
  for (const z of [-12, -29, -46, -58]) { let last = null; for (let i = 0; i <= 14; i++) { const t = i / 14, p = [-7.8 + 15.6 * t, 5.1 - sin(t * PI) * 0.75, z + (z % 2 ? 0.6 : -0.6) * t]; if (last) b.rod(last, p, 0.012, 0.14, { seg: 3 }); if (i % 2) b.cut([[-0.15, p[1]], [0.15, p[1]], [0, p[1] - 0.34]], p[2], p[2] + 0.012, p[0], "x", i % 4 === 1 ? 0.85 : 0.26, CLOTH); last = p; } }
}
function yard(b) {
  for (const s of [-1, 1]) { b.box(s * 13.9, s * 15.1, 4, 4.14, -79, -62, 0.6, STONE); for (let i = 0; i < 4; i++) b.box(s * 13.86, s * 14, 0, 4, -64.5 - i * 4, -64 - i * 4, 0.4, BRICK); } b.box(-15, 15, 4, 4.14, -79.1, -77.9, 0.6, STONE);
  for (let x = -13.5; x <= 13.5; x += 0.45) b.cut([[-0.03, 4.14], [0.03, 4.14], [0, 4.52]], -78.4, -78.37, x, "x", 0.25);
  // The generator they brought, and its cable.
  b.box(9, 11.6, 0.18, 1.5, -73, -71, 0.52); b.box(9.1, 11.5, 0, 0.18, -72.9, -71.1, 0.1); b.box(9.15, 10.5, 0.4, 1.25, -70.99, -70.97, 0.22, SLAT); b.box(10.7, 11.45, 0.7, 1.3, -70.99, -70.96, 0.8); for (const x of [10.85, 11.15]) b.rod([x + 0.05, 1.08, -70.97], [x + 0.05, 1.08, -70.94], 0.1, 0.95, { seg: 9 }); b.rod([11.2, 1.5, -72.6], [11.2, 2.05, -72.6], 0.07, 0.2); b.box(8.96, 11.64, 1.5, 1.6, -73.04, -70.96, 0.66); for (const x of [8.2, 8.55]) { b.box(x, x + 0.26, 0, 0.42, -71.6, -71.4, 0.62); b.box(x + 0.05, x + 0.2, 0.42, 0.48, -71.54, -71.46, 0.2); }
  let last = null; for (const p of [[9, 0.03, -71.5], [8.2, 0.03, -70.3], [7.6, 0.03, -69.6], [7.2, 0.03, -69.1]]) { if (last) b.rod(last, p, 0.025, 0.07, { seg: 4 }); last = p; }
  // The hut the valley's power comes through.
  b.box(-12, -7, 0, 2.42, -74.6, -72, 0.56, TIN); b.box(-12.12, -6.88, 2.42, 2.54, -74.72, -71.88, 0.4); b.box(-10, -8.9, 0, 2.05, -72, -71.96, 0.3, PLANK); b.box(-9.75, -9.15, 1.3, 1.75, -71.96, -71.95, 0.92); b.cut([[-9.52, 1.66], [-9.4, 1.66], [-9.45, 1.55], [-9.36, 1.55], [-9.5, 1.36], [-9.47, 1.5], [-9.56, 1.5]], -71.95, -71.94, 0, "x", 0.05);
  for (const x of [-11.6, -11.1, -10.6]) { b.rod([x, 2.54, -73.3], [x, 3, -73.3], 0.09, 0.7, { seg: 7 }); for (const y of [2.62, 2.76, 2.9]) b.rod([x, y, -73.3], [x, y + 0.05, -73.3], 0.15, 0.85, { seg: 8 }); }
  // The switch.
  b.box(-0.8, 0.8, 0.12, 2.1, -78, -77.62, 0.5); b.box(-0.86, 0.86, 2.1, 2.18, -78, -77.56, 0.7); b.box(-0.7, 0.7, 0, 0.12, -78, -77.66, 0.25); b.box(-0.72, 0.72, 0.75, 1.98, -77.62, -77.6, 0.2); b.mid(1.02, 1.36, -77.42, 0.04, 1.24, 0.62, 0.55, 0, 0, 0.5); for (const x of [-0.45, -0.1]) { b.rod([x, 1.66, -77.6], [x, 1.66, -77.56], 0.14, 0.95, { seg: 12 }); b.mid(x, 1.7, -77.555, 0.014, 0.1, 0.01, 0.05, 0, 0, 0, 0.6); } b.box(-0.6, 0.02, 0.9, 1.35, -77.6, -77.585, 0.8); for (let i = 0; i < 4; i++) b.box(-0.54 + i * 0.14, -0.45 + i * 0.14, 1.0, 1.24, -77.585, -77.56, 0.12); b.box(0.1, 0.34, 1.02, 1.86, -77.6, -77.57, 0.72); b.rod([-0.5, 2.18, -77.85], [-0.5, 4.1, -77.85], 0.05, 0.3); b.rod([0.4, 2.18, -77.85], [0.4, 4.1, -77.85], 0.05, 0.3);
  // The clock tower, over the wall.
  b.box(-1.8, 1.8, 0, 12.4, -89.2, -85.8, 0.62, STONE); b.box(-2.05, 2.05, 12.4, 12.8, -89.4, -85.55, 0.85, STONE); b.box(-1.9, 1.9, 12.8, 16.5, -89.3, -85.62, 0.6, STONE); b.box(-2.15, 2.15, 16.5, 16.85, -89.5, -85.45, 0.85, STONE); b.rod([0, 16.85, -87.5], [0, 20.6, -87.5], 2.9, 0.26, { end: 0.02, seg: 4, pat: SLATE }); b.rod([0, 20.4, -87.5], [0, 22, -87.5], 0.04, 0.7); b.box(-0.6, 0.6, 21.3, 21.36, -87.53, -87.47, 0.7); b.box(-0.3, 0.3, 9.3, 10.9, -85.79, -85.77, 0.06);
}
export function sky(scene) {
  const W = 1536, H = 512, paint = (day) => picture(W, H, (rect, p) => {
    rect(0, 0, W, H, 0); // the top of the picture is straight up
    if (day) for (let y = 0; y < H / 2; y += 4) for (let x = 0; x < W; x += 8) { const up = 1 - y / (H / 2), off = abs(((x / W - 0.25 + 1.5) % 1) - 0.5) * 2, sun = Math.exp(-((off / 0.2) ** 2) - ((up / 0.3) ** 2)); rect(x, y, 8, 4, 0.16 + 0.3 * (1 - up) + sun * 0.75); } // light at the bottom of the street first
    if (!day) {
    for (let i = 0; i < 900; i++) { const x = speck(i, 1) * W, y = speck(i, 2) * H * 0.49, v = speck(i, 3); rect(x, y, 1, 1, 0.05 + v * v * 0.5); if (v > 0.985) { rect(x - 1, y, 3, 1, 0.4); rect(x, y - 1, 1, 3, 0.4); } }
    for (let c = 0; c < 26; c++) { const cx = speck(c, 11) * W, cy = H * (0.3 + speck(c, 12) * 0.14), n = 5 + speck(c, 13) * 9; for (let k = 0; k < n; k++) { const w = 20 + speck(c, k + 20) * 70, x = cx + (k - n / 2) * 17, y = cy + (speck(c, k + 40) - 0.5) * 9; rect(x, y, w, 3, 0.022); rect(x + 5, y - 2, w * 0.7, 2, 0.032); } }
    }
    const [back, front] = day ? [0.13, 0.05] : [0.016, 0.007];
    // Hills, two ranges, and the mast on the far one.
    const hill = (x, k) => (k ? 21 + 9 * sin(x / 61) + 6 * sin(x / 23 + 2) + 3 * sin(x / 9) : 36 + 13 * sin(x * PI * 2 / W * 4 + 1) + 8 * sin(x * PI * 2 / W * 11)); for (let x = 0; x < W; x++) { const h = hill(x, 0); rect(x, H / 2 - h, 1, h + 4, back); rect(x, H / 2 - h, 1, 1, back * 2.8); } for (let x = 0; x < W; x++) { const h = hill(x, 1) + (speck(Math.floor(x / 3), 7) > 0.5 ? 3 : 0); rect(x, H / 2 - h, 1, h + 4, front); }
    void p;
  });
  const dome = new T.Mesh(new T.SphereGeometry(132, 48, 24), new T.MeshBasicMaterial({ map: paint(false), side: T.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -2; const round = new T.Group(); round.add(dome); scene.add(round); // it goes with you, so it's never too far off to draw
  const day = new T.Mesh(new T.SphereGeometry(131, 48, 24), new T.MeshBasicMaterial({ map: paint(true), side: T.BackSide, fog: false, depthWrite: false, transparent: true, opacity: 0 })); day.renderOrder = -1; round.add(day);
  const moon = new T.Mesh(new T.PlaneGeometry(11, 11), new T.MeshBasicMaterial({ transparent: true, fog: false, alphaTest: 0.5, map: (() => { const t = picture(22, 22, (rect, p) => { p.clearRect(0, 0, 22, 22); for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) if (Math.hypot(x - 10.5, y - 10.5) < 10.6) rect(x, y, 1, 1, Math.hypot(x - 7, y - 8) < 3 || Math.hypot(x - 14, y - 13) < 2.4 || Math.hypot(x - 13, y - 6) < 1.6 ? 0.62 : 0.95); }); return t; })() })); moon.position.set(56, 84, 66); moon.lookAt(0, 0, 0); round.add(moon);
  return { round, day, moonFace: moon };
}
