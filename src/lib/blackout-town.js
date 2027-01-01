// The High Street as it's seen. Everything solid is exactly where blackout-street.js has it; the rest is only for looking at.
import * as T from "three";
import { LAMPS, SWITCH, boxes, panes, posts } from "./blackout-street.js";
import { BRICK, Batch, CLOTH, COBBLE, PLANK, PLASTER, SHOPS, SLAB, SLAT, SLATE, STONE, TIN, glowing, grey, painted, shade, surfaced } from "./blackout-make.js";
import { sky } from "./blackout-sky.js";
import { lookingOut, nameOver, notice, shopWindow } from "./blackout-windows.js";
export { lookingOut, sky };
const { PI, abs, cos, max, min, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// The shops you know, up one side and down the other: [name, what it's built of, roof, open]
const LEFT = [["HATS", PLASTER, "slate"], ["BAKERY", BRICK, "slate", 1], ["CHEESE", PLASTER, "gable", 1], ["CHEMIST", STONE, "flat"], ["POST", BRICK, "slate"], ["RADIOS", PLASTER, "slate", 1], ["IRON", BRICK, "gable"]];
const RIGHT = [["BARBER", BRICK, "slate"], ["HONEY", PLASTER, "gable"], ["BOOKS", STONE, "slate"], ["TEA", BRICK, "gable", 1], ["CLOCKS", STONE, "slate", 1], ["FINCH", BRICK, "slate"], ["REGAL", PLASTER, "flat"]];
export const LOTS = [[-1, LEFT], [1, RIGHT]].flatMap(([s, list]) => list.map(([name, built, roof, open], i) => ({ s, name, built, roof, open: !!open, z: -6 - i * 8 })));
const lotAt = (x, z) => LOTS.find((l) => Math.sign(x) === l.s && z < l.z && z > l.z - 8);

export function buildTown(scene, uniforms) {
  SHOPS.value = 1;
  const b = new Batch(true), shown = [], top = (l) => max(...boxes.filter((q) => q.z1 <= l.z + 0.01 && q.z0 >= l.z - 8.01 && Math.sign(q.x0 + q.x1) === l.s && abs(q.x0 + q.x1) > 16 && q.y1 > 5).map((q) => q.y1));
  // Walls, exactly as they stop you.
  for (const q of boxes) {
    if (["car", "van", "wood", "stone", "metal", "door", "sign", "post"].includes(q.kind)) continue;
    const l = lotAt((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2);
    b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.tone * (l ? (l.built === PLASTER ? 1.45 : 1.15) : 1.05), q.kind === "ceiling" ? PLASTER : l ? l.built : BRICK);
  }
  for (const l of LOTS) shopFront(b, l, top(l), shown);
  // The two houses at the bottom, and the wall behind you.
  for (const s of [-1, 1]) { roof(b, s, 0, -6, 6, "slate", 0.34); b.box(s * 7.9, s * 8, 0, 0.5, -6, 0, 0.26, STONE); for (const z of [-1.6, -4.4]) house(b, s, z); }
  b.box(-16, 16, 5, 5.2, -0.15, 1.1, 0.5, STONE);
  yard(b); things(b); overhead(b); lived(b);
  const mesh = b.mesh(surfaced()); mesh.frustumCulled = false; scene.add(mesh);
  // Names over the doors.
  const signs = LOTS.map((l) => {
    const map = nameOver(l.name, speck(l.z, l.s) > 0.45, l.z * l.s);
    const m = new T.Mesh(new T.PlaneGeometry(7.4, 0.55), new T.MeshLambertMaterial({ map, emissive: grey(1), emissiveMap: map, emissiveIntensity: 0.03 })); m.position.set(l.s * 7.86, 3.025, l.z - 4); m.rotation.y = -l.s * PI / 2; m.receiveShadow = true; scene.add(m); return m;
  });
  // What's in the windows that weren't broken, and a notice or two.
  const wares = shown.map(({ x, y, z, w, h, s, name }, i) => { const map = shopWindow(name, w, h, i * 0.37), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, color: grey(1.2), emissive: grey(1), emissiveMap: map, emissiveIntensity: 0.05 })); m.position.set(x, y, z); m.rotation.y = -s * PI / 2; m.receiveShadow = true; scene.add(m); return m; });
  for (const [x, y, z, lines, tilt] of [[7.89, 1.62, -6.17, ["POWER CUT", "PLEASE STAY", "INDOORS"], 0.03], [-7.89, 1.6, -38.2, ["DANCE", "SATURDAY", "AT THE HALL"], -0.05], [7.89, 1.66, -46.18, ["LOST CAT", "ANSWERS TO", "BISCUIT"], 0.06]]) { const m = new T.Mesh(new T.PlaneGeometry(0.24, 0.33), new T.MeshLambertMaterial({ map: notice(lines) })); m.position.set(x, y, z); m.rotation.set(0, -Math.sign(x) * PI / 2, tilt); m.receiveShadow = true; scene.add(m); }
  // Windows: dark glass, and what's behind it once there's light.
  const kinds = lookingOut();
  const windows = panes.map((p, i) => { const m = new T.Mesh(new T.PlaneGeometry(p.w, p.h), new T.MeshBasicMaterial({ map: kinds[Math.floor(speck(i, 5) * 5)], color: grey(0.05) })); m.position.set(p.x + p.side * 0.005, p.y, p.z); m.rotation.y = -p.side * PI / 2; scene.add(m); return m; });
  // The road's own lamps.
  const lamp = new Batch().box(-0.13, 0.13, -0.17, 0.15, -0.13, 0.13, 1), heads = posts.map(({ x, z }) => { const m = lamp.mesh(new T.MeshBasicMaterial({ color: grey(0.07) }), { cast: false, take: false }); m.position.set(x, 4.28, z); scene.add(m); return m; });
  // Wet ground, with the street upside down in it.
  const g = new Batch(), flat = (x0, x1, z0, z1, y, tone, pat) => g.box(x0, x1, y - 0.1, y, z0, z1, tone, pat);
  flat(-5.2, 5.2, -62, 0, 0, 0.44, COBBLE); for (const s of [-1, 1]) { flat(s * 5.34, s * 8, -62, 0, 0.012, 0.52, SLAB); flat(s * 5.2, s * 5.34, -62, 0, 0.02, 0.72, STONE); flat(s * 8, s * 16, -62, 0, 0.004, 0.42, PLANK); } flat(-16, 16, -80, -62, 0, 0.42, COBBLE);
  const wet = surfaced({ uniforms, head: "uniform sampler2D mirror; uniform vec2 shape; uniform float shine; float damp, puddle;",
    // Water lies in the gaps first, and then over the stones.
    more: `damp = puddle = 0.; if (abs(vAt.x) < 7.98 || vAt.z < -62.) { float road = step(abs(vAt.x), 5.2), pool = soft(vAt.xz * vec2(.55, .3) + 4.) * .62 + soft(vAt.xz * 1.7) * .38 - own.y * 2.2 + (1. - road) * -.03; puddle = smoothstep(.535, .56, pool); damp = mix(.5, .8, road) * (.7 + .5 * soft(vAt.xz * .9 + 40.)); own.y *= 1. - puddle * .97; own.x *= 1. - damp * .22 - puddle * .2; }`,
    shine: "own.z * damp * (1. - puddle * .4) * .85",
    tail: `if (damp > 0.) { vec3 eye = normalize(vViewPosition); float low = 1. - clamp(dot(eye, normalize(vNormal)), 0., 1.); vec2 at = gl_FragCoord.xy / shape; at.y = 1. - at.y; vec2 bend = (normal - normalize(vNormal)).xy; at += bend * vec2(.05, .16) * (1. - puddle * .6); float smear = mix(.022, .0015, puddle) * (.4 + low);
      float back = 0.; for (int i = 0; i < 5; i++) back += texture2D(mirror, at + vec2(0., (float(i) - 1.6) * smear)).r * .2; outgoingLight += back * mix(damp * .34, .92, puddle) * (.1 + .9 * low * low) * shine; }` });
  const ground = g.mesh(wet, { cast: false }); ground.frustumCulled = false; scene.add(ground);
  // Pools of light under the lamps, for when they're on.
  const pool = glowing();
  const pools = new T.MeshBasicMaterial({ map: pool, blending: T.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }); for (const { x, z } of posts) { const m = new T.Mesh(new T.PlaneGeometry(9, 9), pools); m.rotation.x = -PI / 2; m.position.set(x, 0.03, z); scene.add(m); }
  // The clock, stopped when the power went.
  const dial = new T.Mesh(new T.PlaneGeometry(2.7, 2.7), new T.MeshBasicMaterial({ color: grey(0.3), map: painted(512, 512, (p) => { p.fillStyle = shade(0.1); p.fillRect(0, 0, 512, 512); p.translate(256, 256); for (const [rad, v] of [[246, 0.14], [226, 0.95], [214, 0.2], [210, 0.95]]) { p.fillStyle = shade(v); p.beginPath(); p.arc(0, 0, rad, 0, PI * 2); p.fill(); } p.fillStyle = shade(0.07); for (let i = 0; i < 60; i++) { p.save(); p.rotate((i * PI) / 30); p.fillRect(i % 5 ? -1.5 : -4, -206, i % 5 ? 3 : 8, i % 5 ? 10 : 18); p.restore(); } p.font = '800 46px "Anybody", "Arial Black", sans-serif'; p.textAlign = "center"; p.textBaseline = "middle"; for (let i = 1; i <= 12; i++) p.fillText(["I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][i - 1], sin((i * PI) / 6) * 160, -cos((i * PI) / 6) * 160 + 3, 62); }) }));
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
      signs.forEach((m) => { m.material.emissiveIntensity = back > 0.9 + (77 + m.position.z) * 0.045 ? 0.62 : 0.03; }); wares.forEach((m) => { m.material.emissiveIntensity = back > 0.7 + (77 + m.position.z) * 0.045 ? 0.9 : 0.05; });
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
function shopFront(b, l, h, shown) {
  const { s, z, open, name } = l, near = z, far = z - 8, X = (o) => s * (8 - o), tone = 0.3 + speck(z, s * 3) * 0.3, wood = 0.2 + speck(z, s) * 0.42;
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
    f(u0, u1, y0, 2.56, 0.012, 0.03, 0.055); shown.push({ x: X(0.032), y: (y0 + 2.56) / 2, z: z - (u0 + u1) / 2, w: u1 - u0, h: 2.56 - y0, s, name }); if (blind) f(u0 + 0.05, u1 - 0.05, y0 + blind + 0.75, 2.52, 0.034, 0.042, 0.42, SLAT);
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
/** What people leave about, and what the crew brought with them. None of it's in anybody's way. */
function lived(b) {
  const X = (s, o) => s * (8 - o), cable = (points) => { let last = null; points.forEach((to, n) => { if (!n) { last = [to[0], 0.022, to[1]]; return; } const from = points[n - 1], many = max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.7)); for (let k = 1; k <= many; k++) { const t = k / many, end = k === many, p = [from[0] + (to[0] - from[0]) * t + (end ? 0 : (speck(k, n + from[1]) - 0.5) * 0.16), to[2] && end ? to[2] : 0.022, from[1] + (to[1] - from[1]) * t + (end ? 0 : (speck(k, n + from[0]) - 0.5) * 0.1)]; b.rod(last, p, 0.015, 0.05, { seg: 5 }); last = p; } }); };
  // Cables, from the generator to every lamp they've put up.
  const [west, shopW, east, shopE, mid, yardE, yardW] = LAMPS; cable([[7.2, -69.1], [yardE.x, yardE.z, 0.9]]); cable([[9, -71.5], [0.6, -70.4], [yardW.x, yardW.z, 0.9]]); cable([[7.2, -69.1], [5.9, -62.4], [5.62, -50], [5.7, east.z], [east.x, east.z, 0.9]]); cable([[yardW.x, yardW.z], [-5.9, -62.4], [-5.66, mid.z], [mid.x, mid.z, 0.9]]); cable([[-5.66, mid.z], [-5.7, -36], [-5.64, west.z], [west.x, west.z, 0.9]]); cable([[-5.64, -23.7], [-9, -23.8], [-9.4, -25.2], [shopW.x + 0.7, shopW.z]]); cable([[5.62, -39.7], [9, -39.8], [9.5, -41.4], [shopE.x - 0.7, shopE.z]]);
  for (const [x, z] of [[6.5, -36.6], [-6.6, -51.6]]) for (let i = 0; i < 26; i++) { const a = i * 0.72, r = 0.19 + (i % 5) * 0.012; b.rod([x + sin(a) * r, 0.03 + i * 0.003, z + cos(a) * r], [x + sin(a + 0.72) * r, 0.033 + i * 0.003, z + cos(a + 0.72) * r], 0.014, 0.06, { seg: 5 }); }
  for (const { s, z, name, open } of LOTS) {
    const own = (n) => speck(z * 3 + n, s * 7);
    // Iron brackets with a sign on them, over the doors.
    if (own(1) > 0.35) { const u = z - 7.3, y = 3.95; b.rod([X(s, 0), y, u], [X(s, 0.95), y, u], 0.016, 0.16, { seg: 6 }); b.rod([X(s, 0), y - 0.34, u], [X(s, 0.5), y, u], 0.012, 0.16, { seg: 6 }); b.rod([X(s, 0.95), y, u], [X(s, 1), y + 0.05, u], 0.016, 0.16, { seg: 6 }); for (const o of [0.34, 0.82]) b.rod([X(s, o), y, u], [X(s, o), y - 0.07, u], 0.006, 0.3, { seg: 5 }); b.box(X(s, 0.28), X(s, 0.88), y - 0.47, y - 0.07, u - 0.018, u + 0.018, 0.16); b.box(X(s, 0.305), X(s, 0.855), y - 0.445, y - 0.095, u - 0.021, u + 0.021, own(2) > 0.5 ? 0.78 : 0.34); badge(b, name, X(s, 0.58), y - 0.27, u); }
    // Boxes of flowers under the upstairs windows, gone over.
    for (const u of [2, 6]) if (own(u) > 0.46) { b.box(X(s, 0.17), X(s, 0.4), 3.48, 3.66, z - u - 0.56, z - u + 0.56, 0.3, PLANK); for (let i = 0; i < 15; i++) { const a = z - u - 0.5 + i * 0.071, up = 0.1 + speck(i, z + u) * 0.18, x = 0.2 + speck(i, u) * 0.16; b.rod([X(s, x), 3.64, a], [X(s, x + 0.05), 3.64 + up, a + 0.03], 0.006, 0.25, { seg: 4 }); b.lump(X(s, x + 0.05), 3.65 + up, a + 0.03, 0.045, 0.035, 0.045, i % 3 ? 0.24 : 0.75, CLOTH); if (i % 4 === 0) b.rod([X(s, 0.4), 3.64, a], [X(s, 0.44), 3.42 - up * 0.4, a], 0.009, 0.22, { seg: 4 }); } }
    for (const u of [0.35, 4, 7.65]) b.box(X(s, 0), X(s, 0.12), 4.86, 4.9, z - u - 0.02, z - u + 0.02, 0.2);
    if (!open) { const door = z - (3.1 + (s < 0 ? 1.4 : 0)); for (const [n, o] of [[0, 0.62], [1, 0.74]]) { b.rod([X(s, -0.9), 0, door + o], [X(s, -0.9), 0.19, door + o], 0.042, 0.85, { seg: 9 }); b.rod([X(s, -0.9), 0.19, door + o], [X(s, -0.9), 0.25, door + o], 0.042, 0.85, { seg: 9, end: 0.55 }); b.rod([X(s, -0.9), 0.25, door + o], [X(s, -0.9), 0.262, door + o], 0.027, n ? 0.4 : 1.1, { seg: 8 }); } b.box(X(s, -1.12), X(s, -0.5), 0.03, 0.045, door - 0.38, door + 0.38, 0.2, CLOTH); }
  }
  // Ivy, up the end of the two old houses and round the yard.
  for (const [x, z0, z1, high, s] of [[-7.96, -5.6, -3.2, 4.4, 1], [7.96, -2.6, -0.3, 3.4, -1], [-13.84, -77, -72, 3.8, 1]]) for (let i = 0; i < 210; i++) { const u = speck(i, z0), up = speck(i, z1) ** 1.3 * high * (0.45 + 0.55 * sin(u * 9 + x)), k = 0.05 + speck(i, 7) * 0.05; b.mid(x + s * (0.02 + speck(i, 8) * 0.07), max(0.05, up), z0 + (z1 - z0) * u, 0.012, k * 1.3, k * 1.2, 0.13 + speck(i, 9) * 0.2, 0, speck(i, 4) * 3, s * speck(i, 5) * 0.9, speck(i, 6)); }
  // Leaves in the gutters, and a newspaper that's come apart.
  for (let i = 0; i < 210; i++) { const s = i % 2 ? 1 : -1, gutter = i % 3 ? 5.06 - speck(i, 21) ** 2 * 0.7 : speck(i, 21) * 7.4; b.mid(s * gutter, 0.016 + (i % 3 ? 0 : 0.004), -1 - speck(i, 22) * 60, 0.06, 0.006, 0.042, 0.16 + speck(i, 23) * 0.36, 0, (speck(i, 24) - 0.5) * 0.7, speck(i, 25) * 6, (speck(i, 26) - 0.5) * 0.7); }
  for (const [x, z, turn] of [[1.4, -7.4, 0.4], [1.9, -8.1, 1.3], [-3.4, -18.6, 2.1], [2.6, -45.6, 0.8], [-1.2, -57.4, 2.8]]) { b.mid(x, 0.02, z, 0.36, 0.006, 0.5, 0.82, 0, 0.02, turn, 0.03); for (let k = 0; k < 6; k++) b.mid(x + sin(turn) * (k - 2.5) * 0.075, 0.0255, z + cos(turn) * (k - 2.5) * 0.075, 0.28, 0.002, 0.022, k ? 0.5 : 0.14, 0, 0.02, turn, 0.03); }
  b.rod([-0.55, 0.01, -14], [-0.55, 0.014, -14], 0.3, 0.15, { seg: 14 });
}
/** What's painted on a hanging sign, for anybody who can't read. */
function badge(b, name, x, y, z) {
  const at = (w, h, dx, dy, t) => { for (const f of [-1, 1]) b.box(x + dx - w / 2, x + dx + w / 2, y + dy - h / 2, y + dy + h / 2, z + f * 0.0225 - 0.001, z + f * 0.0225 + 0.001, t); }, t = 0.06;
  if (name === "HATS") { at(0.3, 0.03, 0, -0.06, t); at(0.17, 0.15, 0, 0.03, t); } else if (name === "BOOKS") { at(0.15, 0.2, -0.08, 0, t); at(0.15, 0.2, 0.08, 0, t); at(0.012, 0.22, 0, 0, 0.9); } else if (name === "CHEMIST") { at(0.07, 0.24, 0, 0, t); at(0.24, 0.07, 0, 0, t); } else if (name === "TEA") { at(0.2, 0.13, -0.02, 0, t); at(0.06, 0.07, 0.11, 0.01, t); at(0.28, 0.02, 0, -0.1, t); } else if (name === "IRON") { at(0.05, 0.24, 0, -0.01, t); at(0.2, 0.07, 0, 0.09, t); } else { at(0.22, 0.03, 0, 0.07, t); at(0.28, 0.03, 0, 0, t); at(0.18, 0.03, 0, -0.07, t); }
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
