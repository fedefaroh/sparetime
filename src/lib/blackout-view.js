// Draws Blackout: the place, the people and your gun in real light and shadow, as finely as the screen and the machine allow, in seventeen greys.
import * as T from "three";
import { buildAirfield } from "./blackout-field.js";
import { buildOrchard } from "./blackout-grove.js";
import { buildHotel } from "./blackout-rooms.js";
import { buildForest } from "./blackout-wood.js";
import { buildHill } from "./blackout-hill.js";
import { buildTown } from "./blackout-town.js";
import { board, buildYard } from "./blackout-boards.js";
import { deadFolk } from "./blackout-dead-folk.js";
import { createLantern } from "./blackout-lantern.js";
import { createLoose, createPlanks } from "./blackout-planks.js";
import { createBits } from "./blackout-bits.js";
import { createBreaks, web } from "./blackout-breaks.js";
import { createCars } from "./blackout-cars.js";
import { flare, folk } from "./blackout-folk.js";
import { MADE, fittings } from "./blackout-guns.js";
import { Batch, FINE, PLANK, glowing, painted, shade, surfaced } from "./blackout-make.js";
import { GUNS, HOUR, PULL, eyes, fovOf, held, lightAt, spread, tallOf } from "./blackout-rules.js";
import { createDoorway } from "./blackout-doorway.js";
import { outAt } from "./blackout-out.js";
import { HEFT, createWeight, fired, settle } from "./blackout-weight.js";
import { scaleFor } from "./night-drive-dashboard.js";
import { heldStep } from "./night-drive-share.js";
const PIXELS = [1_300_000, 900_000, 520_000, 330_000, 180_000, 110_000]; // about how many it's drawn with, whatever its size on screen
const PACE = { slow: 24, easy: 17.5, fewest: PIXELS.length - 1 }, COUNT = 40, STOPPED = 250; // ms between pictures, how many pictures to go by, and when it's only been stopped
let settled = { step: 0 }; // how fine it ended up last time
const { cos, exp, hypot, max, min, PI, sin } = Math;
const grey = (v) => new T.Color(v, v, v), mat = (v, more) => new T.MeshLambertMaterial({ color: grey(v), ...more });
const cube = new T.BoxGeometry(1, 1, 1);
const block = (parent, m, x, y, z, w, h, d) => { const b = new T.Mesh(cube, m); b.position.set(x, y, z); b.scale.set(w, h, d); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };

const BUILD = { street: buildTown, orchard: buildOrchard, hotel: buildHotel, airfield: buildAirfield, forest: buildForest, mast: buildHill, yard: buildYard };

/** A picture taller than it is wide sees more up and down, so it can still see enough to the sides. */
const tallFov = (fov, aspect) => (aspect >= 1 ? fov : max(fov, (Math.atan2(Math.tan((fov * 0.8 * PI) / 360), aspect) * 360) / PI));
export function createView(canvas, w0) {
  const { id, LAMPS } = w0.place, rise = w0.game && w0.place.dead ? w0.place.dead.rise : w0.job?.rise ?? w0.place.rise, face = rise.face ?? PI;
  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  gl.outputColorSpace = T.LinearSRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.autoClear = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(74, 16 / 9, 0.05, 140), own = new T.Scene(), ownCam = new T.PerspectiveCamera(56, 16 / 9, 0.01, 10);
  scene.background = grey(0); scene.fog = new T.Fog(grey(0), 34, 125);
  cam.rotation.order = "YXZ";
  const night = new T.AmbientLight(0xffffff, 0.12), moon = new T.DirectionalLight(0xffffff, 0.34);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.autoUpdate = false; moon.shadow.bias = -0.002; moon.shadow.normalBias = 0.05;
  scene.add(night, moon, moon.target);
  // The place, and a second look at it from underneath where there's a wet road to use it.
  const mirror = new T.WebGLRenderTarget(16, 9, { type: T.HalfFloatType }), under = new T.PerspectiveCamera(74, 16 / 9, 0.05, 140); under.rotation.order = "YXZ";
  const wet = { mirror: { value: mirror.texture }, shape: { value: new T.Vector2(16, 9) }, shine: { value: 1 } }, town = BUILD[id](scene, wet, w0.before), [haze, hazeFrom, hazeTo] = town.fog;
  { const { from, at, reach, far } = town.moon; moon.position.set(...from); moon.target.position.set(...at); Object.assign(moon.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far }); scene.fog.near = hazeFrom; scene.fog.far = hazeTo; }
  // The crew's lamps.
  const haloMap = glowing(128, 2.6), round = new T.SphereGeometry(1, 14, 10);
  const lamps = LAMPS.map((l) => {
    const light = new T.PointLight(0xffffff, 0, l.r * 1.5, 1.5); light.position.set(l.x, l.y - 0.02, l.z); light.castShadow = true; light.shadow.mapSize.set(512, 512); light.shadow.camera.near = 0.2; light.shadow.bias = -0.004; light.shadow.normalBias = 0.04; light.shadow.autoUpdate = false; light.shadow.needsUpdate = true;
    const bulb = new T.Mesh(l.hang ? round : cube, new T.MeshBasicMaterial({ color: grey(1) })); if (l.hang) bulb.scale.setScalar(0.07); else bulb.scale.set(0.34, 0.22, 0.3); bulb.position.set(l.x, l.y, l.z); const halo = new T.Sprite(new T.SpriteMaterial({ map: haloMap, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 })); halo.scale.setScalar(l.hang ? 0.9 : 1.7); halo.position.copy(bulb.position); scene.add(halo);
    const b = new Batch(true);
    if (l.hang) { b.rod([l.x, l.y + 0.1, l.z], [l.x, l.hang, l.z], 0.012, 0.2, { seg: 4 }); b.rod([l.x, l.y + 0.13, l.z], [l.x, l.y + 0.3, l.z], 0.24, 0.3, { seg: 9, end: 0.25 }); }
    else { for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; b.rod([l.x + Math.sin(a) * 0.44, 0, l.z + Math.cos(a) * 0.44], [l.x, 1.1, l.z], 0.018, 0.55, { seg: 5 }); } b.rod([l.x, 0.9, l.z], [l.x, l.y - 0.12, l.z], 0.022, 0.5, { seg: 6 }); b.box(l.x - 0.24, l.x + 0.24, l.y + 0.12, l.y + 0.17, l.z - 0.2, l.z + 0.2, 0.4); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(l.x + i * 0.19 - 0.012, l.x + i * 0.19 + 0.012, l.y - 0.14, l.y + 0.14, l.z + j * 0.17 - 0.012, l.z + j * 0.17 + 0.012, 0.3); }
    scene.add(light, bulb, b.mesh(surfaced(), { cast: false }));
    return { light, bulb, halo };
  });
  const spot = (power, far, wide) => { const s = new T.SpotLight(0xffffff, 0, far, wide, 0.35, 1.1); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 0.15; s.shadow.bias = -0.002; s.shadow.normalBias = 0.03; scene.add(s, s.target); s.power0 = power; return s; };
  const torch = spot(26, 34, 0.36), beams = Array.from({ length: LAMPS.length ? 1 : 4 }, () => spot(24, 28, 0.32)); // where there are no lamps, there's room for more of theirs
  // Out in the dark you can see the light itself, all the way back to whoever's holding it.
  const shafts = beams.map(() => { const long = 13, m = new T.Mesh(new T.CylinderGeometry(0.06, 2.5, long, 20, 1, true).translate(0, -long / 2, 0).rotateX(-PI / 2), new T.ShaderMaterial({ blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: "varying float far; varying vec3 n; varying vec3 v; void main() { far = clamp(position.z / 13., 0., 1.); vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }",
    fragmentShader: `varying float far; varying vec3 n; varying vec3 v; void main() { float soft = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(vec3(.5 * soft * soft * pow(1. - far, 1.3) * smoothstep(.6, 3., length(v)) * ${LAMPS.length ? "0.5" : "1."}), 1.); }` })); scene.add(m); return m; });
  const flash = new T.PointLight(0xffffff, 0, 12, 1.4), theirs = new T.PointLight(0xffffff, 0, 11, 1.4), home = new T.DirectionalLight(0xffffff, 0); home.position.set(-6, 20, 14);
  scene.add(flash, theirs, home);
  // What's thrown: a bottle, and a light that burns where it lands.
  const burn = new T.PointLight(0xffffff, 0, 13, 1.1), glass = new Batch(true); glass.rod([0, -0.1, 0], [0, 0.05, 0], 0.045, 0.75, { seg: 7 }); glass.rod([0, 0.05, 0], [0, 0.15, 0], 0.02, 0.9, { seg: 6 });
  const air = Array.from({ length: 5 }, () => { const m = glass.mesh(surfaced()); m.visible = false; scene.add(m); return m; }), glows = Array.from({ length: 3 }, () => { const m = new T.Mesh(cube, new T.MeshBasicMaterial({ color: grey(1) })); m.visible = false; scene.add(m); return m; });
  const cell = new T.Group(); if (w0.fuse) { const b = new Batch(); b.rod([-0.16, 0.07, 0], [0.16, 0.07, 0], 0.055, 0.9, { seg: 9 }); for (const s of [-1, 1]) b.rod([s * 0.16, 0.07, 0], [s * 0.23, 0.07, 0], 0.07, 0.4, { seg: 9 }); const mark = new T.Mesh(cube, new T.MeshBasicMaterial({ color: grey(1) })); mark.scale.setScalar(0.07); mark.position.y = 0.5; cell.add(b.mesh(surfaced()), mark); cell.position.set(w0.fuse.x, w0.fuse.y, w0.fuse.z); cell.rotation.y = 1.1; }
  scene.add(burn, cell);
  // A low light behind anybody at a window, so they can be made out.
  const lookouts = (w0.place.rooms ? [] : w0.job?.more ?? []).filter((e) => e.y).map((at) => { const m = new T.Mesh(new T.PlaneGeometry(1.06, 1.26), new T.MeshBasicMaterial({ color: grey(0.2) })); m.position.set(Math.sign(at.x) * 7.955, 4.2, at.z); m.rotation.y = at.x > 0 ? -PI / 2 : PI / 2; scene.add(m); return { m, at }; });
  const dead = w0.hours ? deadFolk() : null, person = (e) => { const p = dead ? dead.make(e) : w0.yard ? board(e) : folk(e); scene.add(p.g); return p; };
  let people = new Map(); const folkOf = (e) => { if (!people.has(e)) people.set(e, person(e)); return people.get(e); }; w0.crew.forEach(folkOf);
  // Your guns. They're drawn afterwards, so they never go into a wall. Each is: { g, clip, slide, left, tip, sight, near }.
  const gun = new T.Group(); own.add(gun);
  const ownNight = new T.AmbientLight(0xffffff, 0.5), ownLight = new T.DirectionalLight(0xffffff, 1), ownFlash = new T.PointLight(0xffffff, 0, 3, 1); ownLight.position.set(-0.6, 1.4, 0.7); own.add(ownNight, ownLight); gun.add(ownFlash);
  const mine = Object.fromEntries(Object.entries(MADE).map(([kind, make]) => { const g = new T.Group(); gun.add(g); const m = { g, ...make(g, true) }; for (const k of ["clip", "slide", "left"]) m[`${k}0`] = m[k].position.clone(); m.fit = fittings(g, m); return [kind, m]; }));
  const blast = new T.Group(); gun.add(blast); { const m = new T.Mesh(new T.PlaneGeometry(0.34, 0.34), flare()); blast.add(m); for (const a of [0, PI / 2]) { const side = new T.Mesh(new T.PlaneGeometry(0.34, 0.16).rotateY(PI / 2), flare()); side.rotation.z = a; side.position.z = -0.06; blast.add(side); } }
  // The ones lying about, each with a small light over it so it can be found.
  const lying = w0.loose.map((l) => { const g = new T.Group(); g.position.set(l.x, l.y, l.z); g.scale.setScalar(1.35); g.rotation.set(0, 0.5, PI / 2); scene.add(g); const kinds = Object.fromEntries(Object.entries(MADE).map(([kind, make]) => { const one = new T.Group(), m = make(one, false); if (l.find) one.fit = fittings(one, m); g.add(one); return [kind, one]; })); const mark = new T.Mesh(cube, new T.MeshBasicMaterial({ color: grey(1) })); mark.scale.setScalar(0.06); scene.add(mark); return { g, kinds, mark, l }; });
  // Boxes of rounds, open while there's something in them.
  const lantern = w0.hours ? createLantern(scene, w0.place) : null;
  const loose = createLoose(scene), planks = createPlanks(scene, w0.place, loose);
  const crates = (w0.hours?.boxes ?? []).map((at) => {
    const g = new T.Group(), lid = new T.Group(), b = new Batch(), l = new Batch(), full = new T.Group(), r = new Batch(); g.position.set(at.x, at.y, at.z); g.rotation.y = 0.3 + at.z;
    b.box(-0.27, 0.27, 0, 0.03, -0.17, 0.17, 0.45, PLANK); for (const s of [-1, 1]) { b.box(-0.27, 0.27, 0, 0.22, s * 0.17 - 0.012, s * 0.17 + 0.012, 0.62, PLANK); b.box(s * 0.27 - 0.012, s * 0.27 + 0.012, 0, 0.22, -0.17, 0.17, 0.5, PLANK); b.box(s * 0.2 - 0.02, s * 0.2 + 0.02, 0, 0.225, -0.186, 0.186, 0.2); }
    l.box(-0.28, 0.28, 0, 0.025, 0, 0.36, 0.6, PLANK); l.box(-0.1, 0.1, 0.025, 0.03, 0.12, 0.2, 0.95); lid.position.set(0, 0.22, -0.18);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) r.rod([-0.22 + i * 0.055, 0.06, -0.12 + j * 0.08], [-0.22 + i * 0.055, 0.2, -0.12 + j * 0.08], 0.02, 0.95, { seg: 5, end: 0.55 });
    const mark = new T.Mesh(cube, new T.MeshBasicMaterial({ color: grey(1) })); mark.scale.setScalar(0.07); mark.position.y = 0.62; full.add(r.mesh(surfaced(), { cast: false }), mark); lid.add(l.mesh(surfaced())); g.add(b.mesh(surfaced()), lid, full); scene.add(g);
    return { lid, full, mark };
  });
  // What shots leave behind.
  const bits = createBits(scene), spare = [], holes = [], lines = [];
  const lineOf = (v) => { const m = spare.pop() ?? new T.Mesh(cube, new T.MeshBasicMaterial()); m.material.color.copy(grey(v)); scene.add(m); return m; };
  // A hole's different in everything: [how wide, how tall, what it looks like]. Wood splits up and down, metal's pushed in, plaster comes away, and glass stars.
  // Bark tears off in a strip, up and down, with the pale wood showing in splinters under it.
  const torn = (p, ring) => {
    const strip = (v, wide, top, low, rough, seed) => { p.fillStyle = shade(v); p.beginPath(); for (let i = 0; i <= 8; i++) p.lineTo(64 - wide + (wide * i) / 4, 64 - top * (1 - ((i - 3.5) / 5.4) ** 2) - Math.abs(sin(i * seed)) * rough); for (let i = 8; i >= 0; i--) p.lineTo(64 - wide + (wide * i) / 4, 64 + low * (1 - ((i - 4.6) / 5.4) ** 2) + Math.abs(sin(i * seed + 2)) * rough); p.fill(); };
    strip(0.07, 27, 40, 42, 16, 2.3); strip(0.62, 20, 34, 34, 18, 1.9); strip(0.8, 11, 28, 24, 20, 2.9);
    p.fillStyle = shade(0.34); for (const [x, y, l] of [[49, 40, 30], [56, 70, 32], [60, 24, 24], [71, 34, 26], [76, 62, 24], [67, 78, 26]]) p.fillRect(x, y, 2, l); ring(13, 0.01, 3.1, [0.85, 1.15]);
  };
  const holeOf = ([wide, tall, draw]) => ({ shape: new T.PlaneGeometry(wide, tall), mat: new T.MeshLambertMaterial({ alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, map: painted(128, 128, (p) => { p.clearRect(0, 0, 128, 128); draw(p, (rad, v, n, [x, y] = [1, 1], k0 = 0.78, k1 = 0.34) => { p.fillStyle = shade(v); p.beginPath(); for (let i = 0; i < 27; i++) { const a = (i / 27) * PI * 2, k = rad * (k0 + k1 * Math.abs(sin(i * n))); p.lineTo(64 + sin(a) * k * x, 64 + cos(a) * k * y); } p.fill(); }); }) }) });
  const HOLES = Object.fromEntries(Object.entries({
    stone: [0.11, 0.11, (p, ring) => { ring(58, 0.8, 2.3); ring(42, 0.4, 1.7); ring(24, 0.01, 3.1); }],
    brick: [0.13, 0.11, (p, ring) => { ring(60, 0.92, 2.3); ring(48, 0.5, 1.7); ring(26, 0.01, 3.1); }],
    plaster: [0.17, 0.17, (p, ring) => { ring(60, 1, 1.9, [1, 0.94], 0.66, 0.4); ring(46, 0.34, 2.7); ring(24, 0.01, 3.1); }],
    bark: [0.13, 0.3, torn],
    wood: [0.1, 0.19, (p, ring) => { ring(60, 0.95, 2.9, [0.44, 1], 0.5, 0.56); ring(42, 0.3, 2.1, [0.46, 1], 0.5, 0.5); ring(24, 0.01, 3.1, [0.8, 1]); }],
    metal: [0.07, 0.07, (p, ring) => { ring(60, 0.3, 0.4, [1, 1], 0.9, 0.1); ring(46, 1.0, 0.4, [1, 1], 0.9, 0.1); ring(30, 0.01, 0.7, [1, 1], 0.86, 0.14); }],
    soft: [0.055, 0.055, (p, ring) => { ring(58, 0.22, 2.3); ring(30, 0.01, 1.7); }],
    earth: [0.13, 0.13, (p, ring) => { ring(60, 0.34, 2.3, [1, 1], 0.5, 0.5); ring(36, 0.06, 1.7); }],
    pane: [0.34, 0.34, (p) => web(p, 64, 64, 60, 4, 2.6)],
  }).map(([stuff, one]) => [stuff, holeOf(one)]));
  Object.assign(HOLES.pane.mat, { alphaTest: 0, transparent: true, depthWrite: false }); // cracks are too fine to cut out
  { const all = new T.Group(); all.visible = false; for (const { shape, mat } of Object.values(HOLES)) { const m = new T.Mesh(shape, mat); m.receiveShadow = true; all.add(m); } scene.add(all); } // made ready with everything else
  const hole = (at0, n0, { stuff, out = 0, car, door, face, slip, bare }) => { if (bare) return; const n = face ?? n0, at = slip ? at0.map((v, k) => v + slip[k]) : at0; const { shape, mat } = HOLES[stuff] ?? HOLES.stone, m = new T.Mesh(shape, mat), off = out + (stuff === "pane" ? 0.024 : 0.006); m.position.set(at[0] + n0[0] * out + n[0] * (off - out), at[1] + n0[1] * out + n[1] * (off - out), at[2] + n0[2] * out + n[2] * (off - out)); m.lookAt(at[0] + n[0] * 2, at[1] + n[1] * 2, at[2] + n[2] * 2); m.rotateZ((stuff === "wood" || stuff === "bark") && !n[1] ? (Math.random() - 0.5) * 0.25 + (Math.random() < 0.5 ? PI : 0) : Math.random() * 6); m.scale.setScalar(0.75 + Math.random() * 0.5); m.receiveShadow = true; scene.add(m); if (car !== undefined) cars.attach(car, m); if (door !== undefined) town.nail?.(door, m); holes.push(m); if (holes.length > 90) holes.shift().removeFromParent(); };
  // And so is what comes off it. `much` is less for each of a lot of them at once.
  const litAt = (w, at) => min(1, lightAt(w, ...at) + (w.torch ? 0.45 : 0) + 0.15);
  const strike = (w, at, n, m, much = 1) => {
    const many = (k) => Math.max(1, Math.round(k * much)), p = at.map((v, k) => v + n[k] * ((m.out ?? 0) + 0.01)), lit = 0.3 + 0.7 * litAt(w, p);
    if (m.stuff === "bark") { bits.splinter(p, n, many(8), 0.95 * lit, 3.4); bits.splinter(p, n, many(7), 0.28 * lit, 2.4); bits.puff(p, n, many(3), 0.5 * lit, 1.5); }
    else if (m.stuff === "wood") { bits.splinter(p, n, many(9), 0.75 * lit); bits.puff(p, n, many(2), 0.6 * lit, 1.5); }
    else if (m.stuff === "metal") { bits.spark(p, n, many(11), 6); bits.spark(p, [0, 0.5, 0], many(4), 3); }
    else if (m.stuff === "pane") bits.glass(p, n, many(8), 1.1 * lit, { speed: 2 });
    else if (m.stuff === "plaster") { bits.puff(p, n, many(8), 0.95 * lit, 1.7); for (let i = 0; i < many(2); i++) bits.smoke(p, [n[0] * 0.5, n[1] * 0.5 - 0.15, n[2] * 0.5], { size: 0.06, grow: 0.5, tone: 0.6 * lit, much: 0.3, life: 1.5 }); }
    else if (m.stuff === "soft") bits.puff(p, n, many(3), 0.5 * lit, 0.9);
    else if (m.stuff === "earth") bits.puff([p[0], p[1] + 0.02, p[2]], [n[0], n[1] * 1.3, n[2]], many(13), 0.45 * lit, 2.9);
    else { bits.puff(p, n, many(10), 0.75 * lit); if (Math.random() < 0.4 * much) bits.spark(p, n, 3, 3); }
  };
  const cars = createCars(scene, w0.place), breaks = createBreaks(scene, w0.place, town.smash), weight = createWeight(); let spent = 0, hot = 0, tonight = null, told = null, changed = false;
  const m0 = (w) => mine[held(w).kind], drop = (w, n) => { const [x, y, z] = eyes(w), c = cos(w.yaw), s = sin(w.yaw); for (let i = 0; i < n; i++) bits.shell([x + c * 0.12 - s * 0.35 + (Math.random() - 0.5) * 0.05, y - 0.3, z - s * 0.12 - c * 0.35 + (Math.random() - 0.5) * 0.05], [(Math.random() - 0.5) * 0.4, -0.3, (Math.random() - 0.5) * 0.4], 0.6, 0.013); };
  const shatter = (w, e) => {
    const lit = 0.35 + 0.65 * litAt(w, e.at), back = e.way.map((v) => -v * 0.5), g = w0.place.glass[e.i];
    const mid = [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2], wide = [g.x1 - g.x0, g.y1 - g.y0, g.z1 - g.z0], glass = (many, more) => bits.glass(mid, back, many, lit, { wide, ...more });
    if (e.kind === "bottle") bits.glass([g.x, mid[1], g.z], e.way, 18, 0.9 * lit, { wide: [0.06, g.tall, 0.06], speed: 2.4, big: 0.018 });
    else if (e.kind === "tire") { bits.puff(e.at, back, 5, 0.1, 2); for (let i = 0; i < 9; i++) bits.smoke(e.at, [back[0] * (1 + i * 0.5) + (Math.random() - 0.5) * 0.4, 0.1 + Math.random() * 0.3, back[2] * (1 + i * 0.5) + (Math.random() - 0.5) * 0.4], { size: 0.03, grow: 0.45, tone: 0.45 * lit, much: 0.3, life: 0.7 }); }
    else if (e.kind === "light") glass(16, { speed: 2, big: 0.016 });
    else if (e.kind === "bulb") { glass(9, { speed: 1, big: 0.012 }); if (w.power) bits.spark(mid, [0, -0.3, 0], 5, 2); }
    else if (e.kind === "crate") { bits.splinter(e.at, back, e.down ? 20 : 11, 0.95 * lit, 2.8); bits.puff(e.at, back, 5, 0.9 * lit, 1.8); for (let i = 0; i < (e.down ? 7 : 1); i++) town.roll?.([e.at[0] + back[0] * 0.3, max(0.1, e.at[1] - Math.random() * 0.15), e.at[2] + back[2] * 0.3], [back[0] * (1 + Math.random() * 3) + (Math.random() - 0.5) * 1.4, 0.4 + Math.random() * 1.3, back[2] * (1 + Math.random() * 3) + (Math.random() - 0.5) * 1.4], 0.055); }
    else if (e.kind === "tank") { bits.splinter(e.at, back, 7, 0.7 * lit, 2.4); bits.glass(e.at, back, 14, 1.1 * lit, { speed: 3, big: 0.014 }); }
    else if (e.kind === "drum") { bits.spark(e.at, back, 9, 3); bits.glass(e.at, back, 12, 0.6 * lit, { speed: 2.4, big: 0.013 }); }
    else if (e.kind === "dish") { bits.spark(e.at, back, e.down ? 18 : 9, 3.4); bits.splinter(e.at, back, 5, 0.9 * lit, 2.6); }
    else if (e.kind === "case") { bits.puff(e.at, back, e.down ? 16 : 7, 0.7 * lit, 2); bits.splinter(e.at, back, e.down ? 8 : 4, 0.4 * lit, 2.2); }
    else if (e.kind === "lantern") { glass(26, { speed: 1, big: 0.022 }); bits.smoke(mid, [0, 0.3, 0], { size: 0.05, grow: 0.4, tone: 0.4, much: 0.25, life: 1.4 }); }
    else if (e.kind === "mirror") { glass(8, { speed: 2, big: 0.016 }); bits.splinter(mid, e.way, 5, 0.25, 3); }
    else if (e.kind === "hanging") { town.knock?.(g, (e.way[2] < 0 ? 1 : -1) * 3.6); bits.spark(e.at, back, 6, 4); }
    else if (e.kind === "vase") { glass(26, { speed: 2, big: 0.03 }); bits.puff(mid, back, 8, 0.2 * lit, 1.5); bits.splinter([mid[0], g.y1 + 0.1, mid[2]], back, 7, 0.35 * lit, 1.6); }
    else if (e.kind === "wine") bits.glass([g.x, mid[1], g.z], e.way, 10, 1.1 * lit, { wide: [0.05, 0.15, 0.05], speed: 2, big: 0.014 });
    else if (e.kind === "plates") { glass(28, { speed: 2.4, big: 0.032 }); bits.puff(mid, back, 4, 0.9 * lit, 1.3); }
    else if (e.kind === "bedlamp") { bits.puff(mid, back, 9, 0.8 * lit, 1.6); glass(8, { speed: 1.5, big: 0.014 }); if (w.power) bits.spark(mid, [0, 0.2, 0], 7, 3); }
    else if (e.kind === "panel") { bits.splinter(e.at, back, e.down ? 16 : 6, 0.85 * lit, 2.6); if (e.down) { bits.splinter(mid, e.way.map((v) => v * 0.8), 22, 0.7 * lit, 3.4); bits.puff(mid, e.way, 7, 0.7 * lit, 1.6); } }
    else if (e.kind === "port") { glass(18, { big: 0.026 }); bits.glass(mid, e.way.map((v) => v * 0.8), 18, lit, { wide, big: 0.026 }); }
    else if (e.kind === "picture") { bits.splinter(e.at, back, e.down ? 14 : 7, 0.7 * lit, 2.4); bits.glass(e.at, back, e.down ? 20 : 8, 1.1 * lit, { speed: 1.5, big: 0.02 }); }
    else if (e.kind === "chandelier") { glass(e.down ? 80 : 20, { speed: e.down ? 1.4 : 2, big: 0.02 }); if (w.power) bits.spark(mid, [0, -0.3, 0], e.down ? 22 : 8, 4); }
    else if (e.kind === "piano") { bits.splinter(e.at, back, 9, 0.3 * lit, 2.4); bits.puff(e.at, back, 3, 0.5 * lit, 1.2); }
    else if (e.kind === "clock") bits.glass(e.at, [0, 0, 1], 12, 1, { big: 0.06 });
    else if (e.kind === "sack") { bits.puff(e.at, back, 16, 1.1 * lit, 1.8); for (let i = 0; i < (e.down ? 7 : 3); i++) bits.smoke(e.at, [(Math.random() - 0.5) * 0.6, 0.25 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6], { size: 0.1, grow: 0.7, tone: 0.95 * lit, much: 0.4, life: 1.6 }); }
    else if (e.kind === "flowers") { bits.splinter(e.at, back, 12, 0.5 * lit, 2.6); bits.puff(mid, [-g.s, 0, 0], 14, 0.2, 1.6); bits.glass(mid, [-g.s, 0, 0], 16, 0.45 * lit, { wide, big: 0.03, speed: 1 }); }
    else if (e.kind === "goods") { if (g.what === "radio" || g.what === "clock") { glass(9, { big: 0.015 }); bits.splinter(mid, back, 9, 0.5 * lit); if (g.what === "radio") bits.spark(mid, back, 7, 3); } else if (g.what === "tea") { bits.spark(mid, back, 5, 4); bits.puff(mid, back, 12, 0.12, 1.8); } else bits.puff(mid, back, 14, 0.85 * lit, 2.2); }
    else if (!e.down) bits.glass(e.at, back, 9, 1.1 * lit);
    else if (e.kind === "sheet") bits.glass(mid, g.way.map((v) => v * 0.7), 44, 1.1 * lit, { wide, big: 0.026 });
    else if (g.zs) bits.glass([mid[0], mid[1], g.at + g.zs * 0.06], [back[0] * 0.5, 0, g.clear ? e.way[2] * 0.7 : g.zs * 0.5], 48, 1.1 * lit, { wide: [wide[0], wide[1], 0.05], big: 0.04 });
    else bits.glass([e.at[0] - g.s * 0.06, mid[1], mid[2]], [-g.s * 0.5, 0, 0], g.door ? 30 : e.kind === "pane" || e.kind === "looking" ? 48 : 90, 1.1 * lit, { wide: [0.05, wide[1], wide[2]], big: 0.04 });
  };
  const streak = (from, to, v) => { const a = new T.Vector3(...from), b = new T.Vector3(...to), d = a.distanceTo(b); if (d < 1.5) return; const m = lineOf(v), long = min(2.6, d * 0.4); lines.push({ m, a, b, d, long, t: 0 }); m.scale.set(0.008, 0.008, long); m.lookAt(b); m.visible = false; };
  // What the air and the corners do to it, worked out at half the size: how shut in each spot is, and how much light hangs in the damp on the way there.
  const target = new T.WebGLRenderTarget(16, 9, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(16, 9) }), hands = new T.WebGLRenderTarget(16, 9, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, samples: 4 }), air0 = new T.WebGLRenderTarget(16, 9, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
  const vertexShader = "varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }", lens = { value: new T.Vector2(1, 1) }, deep = { value: target.depthTexture }, near = { value: 0.05 }, FAR = "uniform sampler2D deep; uniform float near; float far(vec2 p){ float z = texture2D(deep, p).r * 2. - 1.; return 280. * near / (140. + near - z * (140. - near)); }";
  const thick = new T.ShaderMaterial({ depthTest: false, vertexShader, uniforms: { deep, near, lens, size: { value: new T.Vector2() }, eye: { value: new T.Vector3() }, seen: { value: new T.Matrix3() }, hang: { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0)) }, tick: { value: 0 } },
    fragmentShader: `${FAR} uniform vec2 lens; uniform vec2 size; uniform vec3 eye; uniform mat3 seen; uniform vec4 hang[8]; uniform float tick; varying vec2 at;
      float speck(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(speck(i), speck(i + vec2(1., 0.)), f.x), mix(speck(i + vec2(0., 1.)), speck(i + vec2(1.)), f.x), f.y); }
      float b2(vec2 a){ a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }
      vec3 spot(vec2 q){ float z = far(q); return vec3((q * 2. - 1.) * lens * z, -z); }
      void main(){ vec2 q = (floor(at * size) + .5) / size, o = 1. / size; vec3 p = spot(q); float z = -p.z, shut = 0., turn = b2(gl_FragCoord.xy * .5) * .25 + b2(gl_FragCoord.xy);
        if (z < 60.) { vec3 r = spot(q + vec2(o.x, 0.)) - p, l = p - spot(q - vec2(o.x, 0.)), u = spot(q + vec2(0., o.y)) - p, d = p - spot(q - vec2(0., o.y)); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
          for (int i = 0; i < 12; i++) { float k = (float(i) + turn) / 12., a = (float(i) + turn) * 2.4; vec3 v = spot(q + vec2(cos(a), sin(a)) * .62 * k / (2. * lens * z)) - p; float m = dot(v, v); shut += max(0., dot(v, n) - .012 * z * .4 - .006) / (m + .012) * (1. - smoothstep(.2, .6, m)); }
          shut = clamp(shut / 12. * 1.15, 0., 1.) * (1. - smoothstep(30., 60., z)); }
        vec3 way = vec3((q * 2. - 1.) * lens, -1.); float stretch = length(way), most = z * stretch, damp = 0.; way = seen * (way / stretch);
        for (int i = 0; i < 8; i++) { if (hang[i].w <= 0.) continue; vec3 from = eye - hang[i].xyz; float b = dot(way, from), s = 1. / sqrt(max(.05, dot(from, from) - b * b)); damp += hang[i].w * s * (atan((most + b) * s) - atan(b * s)); }
        damp *= .72 + .56 * soft(way.xz * 7. + vec2(way.y * 9. - tick * .05, tick * .09)); gl_FragColor = vec4(shut, damp, z, 1.); }` });
  // Then down to seventeen greys, with the light broken into dots rather than smoothed, and a thin dark line round whatever stands in front.
  const post = new T.ShaderMaterial({ depthTest: false, vertexShader, uniforms: { pic: { value: target.texture }, deep, near, mine: { value: hands.texture }, thick: { value: air0.texture }, size: { value: new T.Vector2() }, half0: { value: new T.Vector2() }, hurt: { value: 0 }, up: { value: 1 } },
    fragmentShader: `${FAR} uniform sampler2D pic; uniform sampler2D mine; uniform sampler2D thick; uniform vec2 size; uniform vec2 half0; uniform float hurt; uniform float up; varying vec2 at;
      float b2(vec2 a){ a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }
      float b4(vec2 a){ return b2(a * .5) * .25 + b2(a); }
      void main(){ vec2 p = floor(at * size), q0 = (p + .5) / size, o = 1. / size; float v = texture2D(pic, q0).r;
        float d = far(q0), n1 = min(min(far(q0 + vec2(o.x, 0.)), far(q0 - vec2(o.x, 0.))), min(far(q0 + vec2(0., o.y)), far(q0 - vec2(0., o.y))));
        vec2 air = vec2(0.); float sum = 0.; vec2 c = floor(q0 * half0 - .5); for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) { vec3 t = texture2D(thick, (c + vec2(float(i) - 1., float(j) - 1.) + .5) / half0).rgb; float k = 1. / (.02 + abs(t.z - d) / d); air += t.xy * k; sum += k; } air /= sum;
        v *= 1. - air.x * .8; if (d < 60. && d - n1 > .1 + d * .05) v *= .45; v += air.y;
        vec4 g = texture2D(mine, q0); float rim = max(max(texture2D(mine, q0 + vec2(o.x, 0.)).a, texture2D(mine, q0 - vec2(o.x, 0.)).a), max(texture2D(mine, q0 + vec2(0., o.y)).a, texture2D(mine, q0 - vec2(0., o.y)).a)); v = mix(v * (1. - rim * .75), g.r / max(g.a, .001), g.a);
        v *= up * 1.15; v = v < .72 ? v : .72 + (1. - exp((.72 - v) * 1.6)) * .28; v = pow(clamp(v, 0., 1.), .6);
        vec2 q = abs(at - .5) * 2.; float edge = max(q.x * .92 + q.y * q.y * .3, q.y * .96 + q.x * q.x * .24);
        v *= 1. - smoothstep(1.12 - hurt * .62, 1.3 - hurt * .3, edge) * hurt;
        float n = 16.; v = min(1., floor(v * n + (b4(p) + .03)) / n); gl_FragColor = vec4(vec3(.035 + v * .945), 1.); }` });
  // All of that once for each of its own dots, and only then up to however many the screen has.
  const done = new T.WebGLRenderTarget(16, 9, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }), onto = new T.ShaderMaterial({ depthTest: false, vertexShader, uniforms: { done: { value: done.texture } }, fragmentShader: "uniform sampler2D done; varying vec2 at; void main(){ gl_FragColor = vec4(texture2D(done, at).rgb, 1.); }" });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), post), flatScene = new T.Scene(), flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; flatScene.add(quad);
  const taken = { pace: { ...settled }, sum: 0, count: 0, at: null };
  let wide = "", beat = false, turnOf = 0, handX = 0, handY = 0, shake = 0, boltT = 0, dipT = 0, glow = 0, theirGlow = 0, fell = 0, lastYaw = 0, lastPitch = 0;
  const size = () => {
    const r = canvas.getBoundingClientRect(), W = max(2, Math.round(r.width * devicePixelRatio)), H = max(2, Math.round(r.height * devicePixelRatio)), key = `${W} ${H} ${taken.pace.step}`;
    if (key === wide) return; wide = key;
    const scale = scaleFor(r.width, r.height, PIXELS[taken.pace.step], devicePixelRatio) * devicePixelRatio, across = max(2, Math.round(W / scale)), h = max(2, Math.round(H / scale)), [hw, hh] = [(across + 1) >> 1, (h + 1) >> 1];
    gl.setPixelRatio(1); gl.setSize(W, H, false); target.setSize(across, h); hands.setSize(across, h); done.setSize(across, h); mirror.setSize(hw, hh); air0.setSize(hw, hh); wet.shape.value.set(across, h); post.uniforms.size.value.set(across, h); post.uniforms.half0.value.set(hw, hh); thick.uniforms.size.value.set(hw, hh);
    cam.aspect = ownCam.aspect = W / H; ownCam.fov = tallFov(56, W / H); ownCam.updateProjectionMatrix();
  };
  /** Finer while it keeps up, coarser when it doesn't. */
  const keepUp = () => {
    const now = performance.now(), since = taken.at === null ? STOPPED : now - taken.at; taken.at = now; if (since >= STOPPED || ++taken.count < 0) return; taken.sum += since;
    if (taken.count < COUNT) return; taken.pace = heldStep(taken.pace, taken.sum / taken.count, PACE); settled = { step: taken.pace.step, held: taken.pace.held }; Object.assign(taken, { sum: 0, count: 0 });
  };
  const lose = (p) => { scene.remove(p.g); if (p.shared) return; p.g.traverse((m) => m.geometry && m.geometry.type !== "BoxGeometry" && m.geometry.dispose()); };
  let over = false, doorway = null, leaving = null;
  const empty = (part) => part.traverse((one) => {
    one.geometry?.dispose();
    for (const m of [one.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
    if (one.isLight) one.dispose?.();
  });
  const spotted = new T.Vector3();
  return {
    gl, scene, cam,
    /** Has the graphics chip learn everything there is to draw, with the shed and its `door` if you're coming out of it, without holding anything else up. It's ready once this is done. */
    async prepare(door = false) {
      size(); FINE.value = 1; if (door) doorway ??= createDoorway();
      for (const [all, from] of [[scene, cam], [own, ownCam], ...(door ? [[doorway.scene, doorway.cam]] : [])]) {
        gl.compile(all, from);
        while (!over && gl.info.programs.some((p) => !p.isReady())) await new Promise((done) => { setTimeout(done, 12); });
        if (over) return;
      }
    },
    /** Puts you so many seconds into walking out of the shed, or, with null, outside it. */
    out(t) { leaving = t; },
    reset(w) { for (const p of people.values()) lose(p); people = new Map(); w.crew.forEach(folkOf); lying.forEach((one, i) => { one.l = w.loose[i]; }); },
    took(event, w, calm) {
      for (const m of event.through ?? []) { strike(w, m.at, m.normal, m, 0.7); if (!m.glass) hole(m.at, m.normal, m); }
      if (event.type === "rattle") town.rattle?.(event.i); if (event.type === "door") { changed = true; if (event.kick) { const d = w.place.doors[event.i]; bits.puff([d.x, 1, d.z], [0, 0.3, 0], 10, 0.6, 1.6); if (!calm) shake = min(1, shake + 0.25); } }
      if (event.type === "shot") {
        const [x, y, z] = eyes(w), c = cos(w.yaw), s = sin(w.yaw), from = [x + c * 0.12 * (1 - w.aim) - s * 0.7, y - 0.1, z - s * 0.12 * (1 - w.aim) - c * 0.7];
        event.marks.forEach((m, k) => { if (k < 4) streak(from, m.at, 0.9); if (m.normal) { if (!m.glass) { strike(w, m.at, m.normal, m, event.marks.length > 1 ? 0.4 : 1); hole(m.at, m.normal, m); } } else if (m.who) bits.puff(m.at, w.yard ? [0, 0.2, 1] : [0, 0.3, 0], 3, w.yard ? 0.95 : 0.5, w.yard ? 1.6 : 0.7); });
        fired(weight, event.gun, w.fired % 3 ? 1 : -0.6); spent = { rifle: 0.02, smg: 0.01, pistol: 0.02, long: 0.24, shotgun: 0.36 }[event.gun] ?? 0; hot = min(1.6, hot + (event.marks.length > 1 ? 0.9 : 0.3));
        boltT = 1; if (!calm) shake = min(1, shake + (event.marks.length > 1 ? 0.8 : 0.3)); glow = 1;
      }
      if (event.type === "land" && !calm) dipT = max(dipT, event.hard);
      if (event.type === "theirs") { streak(event.from, event.at, 1); if (event.normal && !event.glass) { strike(w, event.at, event.normal, event, 0.8); hole(event.at, event.normal, event); } theirs.position.set(...event.from); theirGlow = 1; }
      if (event.type === "break") { changed = true; shatter(w, event); }
      if (event.type === "power") changed = true; if (event.type === "branch") { changed = true; town.dust(bits, event, 0.3 + 0.7 * litAt(w, event.at)); }
      if (event.type === "horn") cars.horn(event.n);
      planks?.took(event, w, bits, (at) => litAt(w, at), calm);
      if (event.type === "limb") { const p = people.get(event.e), lit = 0.3 + 0.7 * litAt(w, event.at), [x, z] = event.way; if (p?.shed) { loose.add(p.shed(event.part), [x * 2.2, event.part > 1 ? 1.4 : 2.1, z * 2.2], { long: 9, thick: 0.06, floor: event.e.y ?? 0 }); bits.puff(event.at, [x, 0.3, z], 14, 0.5 * lit, 1.7); bits.smoke(event.at, [x * 0.5, 0.2, z * 0.5], { size: 0.07, grow: 0.5, tone: 0.45 * lit, much: 0.35, life: 1.1 }); } }
      if (event.type === "reload" && held(w).kind === "revolver") drop(w, 6 - held(w).ammo);
      if (event.type === "smash") bits.puff(event.at, event.n, 26, 0.95, 2.8);
      if (event.type === "spark") bits.spark(event.at, [0, 0.3, 0.5], 14);
      if (event.type === "lamp") { bits.glass(event.at, [0, 0.2, 0], 30, 1.3, { wide: [0.3, 0.2, 0.3], speed: 1, big: 0.026 }); bits.smoke(event.at, [0, 0.35, 0], { size: 0.06, grow: 0.5, tone: 0.5, much: 0.3, life: 1.8 }); bits.spark(event.at, [0, 0.4, 0], 18, 5); };
      if (event.type === "hurt" && !calm) shake = 1;
      if ((event.type === "stomp" || event.type === "pound") && !calm) shake = max(shake, (event.type === "pound" ? 1 : 0.55) * max(0, 1 - hypot(event.x - w.x, event.z - w.z) / 13)); // you feel the smith coming
      if (event.type === "cry") bits.smoke([event.x - sin(event.e.yaw) * 0.25, 1.95, event.z - cos(event.e.yaw) * 0.25], [-sin(event.e.yaw) * 0.6, 0.5, -cos(event.e.yaw) * 0.6], { size: 0.12, grow: 0.9, tone: 0.6, much: 0.5, life: 1.6 }); // a cold night
    },
    draw(w, dt, calm) {
      if (!w.posed) keepUp(); size(); // nobody's moving there, so it's drawn slower on purpose
      FINE.value = 1;
      const [ex, ey, ez] = eyes(w), walking = min(1, hypot(w.vx, w.vz) / 4), step = w.stride * PI, sway = calm ? 0 : walking * (1 - w.aim * 0.75);
      shake *= exp(-dt * 9); dipT *= exp(-dt * 8); fell += ((w.state === "down" ? 1 : 0) - fell) * (1 - exp(-dt * 5));
      cam.position.set(ex, ey + Math.abs(sin(step)) * 0.035 * sway * (w.ground ? 1 : 0) - dipT * 0.13 - min(fell * 1.1, w.tall - 0.4), ez);
      cam.rotation.set(w.pitch + w.kick + (calm ? 0 : (Math.random() - 0.5) * shake * 0.012), w.yaw + w.twist, -w.lean * 0.11 + sin(step) * 0.004 * sway + (calm ? 0 : fell * 0.6));
      if (w.back) { // up over the yard, to see it all wake
        const t = min(1, max(0, (w.time - w.back - 0.7) / 3.6)), up = calm ? (t > 0.1 ? 1 : 0) : t * t * (3 - 2 * t); cam.position.set(ex * (1 - up), ey + (rise.y - ey) * (rise.late ? up ** 3 : up), ez + (rise.z - ez) * up); cam.rotation.set(w.pitch * (1 - up) - (rise.look ?? 0.02) * up, calm && up ? face : w.yaw, 0);
      }
      let fade = 1;
      if (w.back && rise.cut) { // too far in to go up and look, so it's seen from outside
        const t = w.time - w.back; fade = t < rise.cut ? min(1, (rise.cut - t) / 0.3) : min(1, (t - rise.cut) / 0.5);
        cam.position.set(ex, ey, ez); cam.rotation.set(w.pitch, w.yaw, 0); if (t >= rise.cut) { cam.position.set(rise.x, rise.y, rise.z); cam.rotation.set(0.1, rise.yaw, 0); }
      }
      cam.fov = w.posed ? w.posed.fov : tallFov(fovOf(w), cam.aspect) + (calm ? 0 : w.run * 5); near.value = 0.05;
      if (leaving !== null && doorway) { // back along the way you've come, and seeing nothing nearer than the door
        const at = outAt(leaving), back = at.z - outAt(99).z, [C, S] = [cos(w.yaw), sin(w.yaw)]; cam.position.set(ex + S * back + C * at.x, ey + at.up, ez + C * back - S * at.x); cam.rotation.set(0, w.yaw, at.roll); near.value = doorway.near(leaving);
        doorway.set(leaving, w.eye - w.y, cam, min(1, w.shine ?? 0.3));
      }
      cam.near = near.value; cam.updateProjectionMatrix();
      // Lamps. One of them has its shadows done again each time, so people cross the light.
      turnOf = (turnOf + 1) % max(2, lamps.length); moon.shadow.needsUpdate = (beat = !beat); // the moon's shadows every other time: nobody moves that fast
      const close = lamps.map((_, i) => i).sort((a, b) => hypot(LAMPS[a].x - ex, LAMPS[a].z - ez) - hypot(LAMPS[b].x - ex, LAMPS[b].z - ez));
      lamps.forEach((one, i) => { const { light, bulb, halo } = one; let on = w.lamps[i].on; if (on) one.out = 0; else if (one.was) one.out = 0.34; one.was = on; one.out = max(0, (one.out ?? 0) - dt); if (one.out && !calm && !w.back) on = sin(one.out * 95) > 0.35; light.intensity = on ? 30 * (LAMPS[i].much ?? 1) : 0; bulb.material.color.copy(grey(on ? 1 : 0.03)); halo.visible = on; });
      if (lamps.length) lamps[close[turnOf % 2]].light.shadow.needsUpdate = true;
      const f = [-sin(cam.rotation.y) * cos(cam.rotation.x), sin(cam.rotation.x), -cos(cam.rotation.y) * cos(cam.rotation.x)], c = cos(w.yaw), s = sin(w.yaw);
      torch.intensity = w.torch ? torch.power0 : 0; torch.position.set(ex - c * 0.22, ey - 0.16, ez + s * 0.22); torch.target.position.set(ex + f[0] * 12, ey + f[1] * 12, ez + f[2] * 12);
      glow *= exp(-dt * 6); theirGlow *= exp(-dt * 6);
      flash.intensity = glow * (calm ? 0 : 5); flash.position.set(ex + f[0] * 1.1, ey + f[1] * 1.1, ez + f[2] * 1.1); theirs.intensity = theirGlow * (calm ? 0 : 6);
      let lit = 0; for (const one of beams) one.intensity = 0; for (const one of shafts) one.visible = false;
      const holding = LAMPS.length ? null : w.crew.filter((e) => e.kind === "lamp" && !e.dead && e.state !== "gone").sort((p, q) => hypot(p.x - ex, p.z - ez) - hypot(q.x - ex, q.z - ez)).slice(0, beams.length);
      w.crew.forEach((e, i) => {
        const p = folkOf(e); p.pose(e, w, dt, i, calm);
        if (e.dead || e.state === "gone") return;
        if (e.kind === "lamp" && (!holding || holding.includes(e))) { const S = sin(e.yaw), C = cos(e.yaw), n = lit++ % beams.length, beam = beams[n]; beam.intensity = beam.power0; beam.position.set(e.x - S * 0.5 - C * 0.26, tallOf(e) - 0.4, e.z - C * 0.5 + S * 0.26); beam.target.position.set(e.x - S * 10, e.state === "fight" ? 1.1 : 0.2, e.z - C * 10); if (shafts[n]) { shafts[n].visible = true; shafts[n].position.copy(beam.position); shafts[n].lookAt(beam.target.position); } }
        p.seen -= dt * (e.moving > 2 ? 1.6 : 1); if (p.seen < 0) { p.seen = 2.6 + (i % 4) * 0.3; if (p.mouth && hypot(e.x - ex, e.z - ez) < 26) p.puffs = 5; }
        if (p.puffs > 0 && (p.gap = (p.gap ?? 0) - dt) <= 0) { p.puffs--; p.gap = 0.07; bits.smoke(p.mouth(e), [-sin(e.yaw) * 0.55 + (Math.random() - 0.5) * 0.15, 0.1, -cos(e.yaw) * 0.55 + (Math.random() - 0.5) * 0.15], { size: 0.03, grow: 0.2, tone: 0.16 + 0.5 * min(1, lightAt(w, e.x, 1.5, e.z)), much: 0.34, life: 1.1 }); }
      });
      for (const { m, at } of lookouts) m.visible = !w.back && !w.power && w.crew.some((e) => e.y && !e.dead && e.z === at.z);
      { const mineUp = w.thrown.filter((t) => !t.light), hot = [...w.thrown.filter((t) => t.light), ...w.flares]; cell.visible = Boolean(w.fuse && !w.fuse.got) && !w.back; if (w.fuse) cell.position.set(w.fuse.x, w.fuse.y, w.fuse.z);
        air.forEach((m, i) => { const t = mineUp[i]; m.visible = Boolean(t); if (t) { m.position.set(t.x, t.y, t.z); m.rotation.set(w.time * 11, 0.4, w.time * 5); } });
        glows.forEach((m, i) => { const t = hot[i]; m.visible = Boolean(t); if (t) { m.position.set(t.x, t.y + 0.05, t.z); m.scale.setScalar(0.1 + (calm ? 0 : sin(w.time * 31 + i) * 0.025)); } });
        const t = hot[0]; burn.intensity = t && !w.back ? (calm ? 9 : 9 + sin(w.time * 23) * 1.2) * (t.until ? min(1, (t.until - w.time) * 1.2) : 0.5) : 0; if (t) burn.position.set(t.x, t.y + 0.55, t.z); }
      lantern?.draw(w, dt, calm); planks?.draw(w, dt, calm); loose.move(dt);
      crates.forEach(({ lid, full, mark }, i) => { const on = w.hours.boxes[i].full; full.visible = on; mark.visible = !w.back; mark.rotation.y = calm ? 0 : w.time * 1.5; lid.rotation.x = on ? -1.9 : 0; });
      for (const [e, p] of people) if (!w.crew.includes(e)) { lose(p); people.delete(e); }
      if (tonight !== w) { tonight = w; bits.clear(); loose.clear(); for (const m of holes.splice(0)) m.removeFromParent(); hot = spent = 0; } // a new night starts clean
      if (told !== w || changed) { told = w; changed = false; breaks.sync(w); cars.sync(w); town.shake?.(w); for (const g of w.place.glass ?? []) if (g.kind === "lantern" || g.kind === "bulb" || g.kind === "chandelier") town.lantern(g.n, Boolean(w.broken?.[g.i])); else if (g.kind === "clock") town.face(w.broken?.[g.i]?.at ?? []); }
      breaks.doors?.(w); cars.move(w, dt, calm); town.swing?.(dt, calm);
      // Spent cases, out of the right side, and smoke off the end of the barrel.
      if (spent > 0 && (spent -= dt) <= 0 && gun.visible) { const right = [c, 0, -s], big = held(w).kind === "shotgun", hipNow = 1 - w.aim; bits.shell([ex + f[0] * 0.42 + right[0] * (0.05 + 0.17 * hipNow), ey + f[1] * 0.42 - 0.07 - 0.1 * hipNow, ez + f[2] * 0.42 + right[2] * (0.05 + 0.17 * hipNow)], [right[0] * 1.7 + w.vx, big ? 1.1 : 1.6, right[2] * 1.7 + w.vz], (big ? 0.35 : 0.85) * (0.35 + 0.65 * min(1, w.shine ?? 0.3)), big ? 0.022 : 0.012); }
      hot = max(0, hot - dt * 0.5); if (hot > 0.25 && !w.run && w.aim < 0.5 && !calm && Math.random() < dt * 16 * hot) { const far = 0.55 - m0(w).tip[2] * 0.75; bits.smoke([ex + f[0] * far + c * 0.17, ey + f[1] * far - 0.13, ez + f[2] * far - s * 0.17], [(Math.random() - 0.5) * 0.1, 0.3, (Math.random() - 0.5) * 0.1], { size: 0.012, grow: 0.07, tone: 0.3, much: 0.12 * min(1, hot), life: 0.8 }); }
      bits.move(dt);
      for (let i = lines.length - 1; i >= 0; i--) { const l = lines[i]; l.t += dt * 160; l.m.visible = true; if (l.t > l.d) { scene.remove(l.m); spare.push(l.m); l.m.rotation.set(0, 0, 0); lines.splice(i, 1); } else l.m.position.lerpVectors(l.a, l.b, min(1, (l.t + l.long / 2) / l.d)); }
      const hours = w.hours?.shown ?? w.time / HOUR, long = w.morning || w.hours, since = long || w.fuse ? w.power : w.game ? w.power || w.back : w.back, back = since ? w.time - since + (w.hours && !w.back ? 2.4 : 0) : 0, dawn = long ? min(1, max(0, (hours - 4.5) / 1.6)) ** 1.5 : 0; // the big switch, thrown for a moment, brings it all on at once
      const when = long ? hours : 20.87 + (back > 1 ? (back - 1) * 0.02 : 0); town.day.material.opacity = dawn; town.day.visible = dawn > 0; town.moonFace.visible = dawn < 0.35; scene.fog.color.setScalar(max(haze, dawn * 0.3)); town.wake({ back, when, calm, over: w.back ? w.time - w.back : 0 }); if (town.drift && !calm) town.drift.value = 3 + w.time * 0.0022; town.tick?.(w, dt, calm); // ten to nine, when it all went off
      { const p = w.pulling && !w.pump ? w.pulling.pull / PULL : 0; town.lever.rotation.x = 0.35 - (since ? 1 - p * p : w.atPump || w.mend?.at || w.raise?.at ? 0 : w.use * w.use) * 2.5; }
      home.intensity = min(long ? 0.5 : 0.9, max(0, back - 0.6) * 0.28) * (town.home ?? 1) + dawn * 0.9; home.position.set(-6, 20 - dawn * 9, 14 + dawn * 22); if (w.posed) { home.intensity = w.posed.light; home.position.set(3, 6, 20); } night.intensity = (town.dim ?? 0.12) + min(long ? 0.2 : 0.3, max(0, back - 0.6) * 0.1) * (town.home ?? 1) + dawn * 0.45;
      // The gun: out to one side, up to your eye, down when you run, and off to the side to load.
      const holding1 = HEFT[held(w).kind], quick = 1 - exp(-dt * (holding1.lag + (12 - holding1.lag) * w.aim)), push = settle(weight, dt);
      handX += (max(-1, min(1, (lastYaw - w.yaw) * 14)) - handX) * quick; handY += (max(-1, min(1, (w.pitch - lastPitch) * 14)) - handY) * quick; lastYaw = w.yaw; lastPitch = w.pitch;
      const a = w.aim * w.aim * (3 - 2 * w.aim), hip = 1 - a, load = w.reload ? 1 - w.reload / w.long : 0, dip = w.reload ? (GUNS[held(w).kind].shell ? 0.6 : min(1, load * 6, (1 - load) * 6)) : 0, k = calm ? 0.4 : 1;
      gun.visible = w.state !== "down" && !w.back && !w.posed;
      const kind = held(w).kind, m = mine[kind], swap = w.swap ? (w.swap > 0.24 ? (0.42 - w.swap) / 0.18 : w.swap / 0.24) : 0, shells = Boolean(GUNS[kind].shell) && w.reload > 0, eased = calm ? 0.5 : 1; m.fit(held(w).fit);
      for (const [name, one] of Object.entries(mine)) one.g.visible = name === kind;
      gun.position.set(0.2 * hip + handX * 0.02 * k * (hip + 0.15) + sin(step) * 0.009 * sway, -0.2 * hip - m.sight * a - w.run * 0.07 - dip * 0.02 - swap * 0.3 + (w.ground ? 0 : 0.012) - dipT * 0.03 + handY * 0.014 * k * hip + Math.abs(cos(step)) * 0.008 * sway, -0.5 * hip - m.near * a + push.back * eased * (1 - a * 0.35) + dip * 0.05 - sin(min(1, w.hush) * PI) * 0.16);
      gun.rotation.set(push.up * eased * hip + dip * 0.24 - w.run * 0.3 - swap * 0.5, w.run * 0.75 + handX * 0.05 * hip * k + dip * 0.28, -dip * 0.55 - w.lean * 0.05 + push.roll * eased * hip);
      const outT = w.reload && !shells ? min(1, max(0, (load - 0.14) * 6)) - min(1, max(0, (load - 0.5) * 5)) : 0;
      m.clip.position.copy(m.clip0); m.clip.position.y -= outT * 0.36; m.clip.visible = outT < 0.97; m.left.position.copy(m.left0);
      if (shells) { const t = sin(load * PI); m.left.position.y -= 0.16 * (1 - t); m.left.position.z += 0.24; } else { m.left.position.y -= outT * 0.36; m.left.position.z += outT ? 0.2 * min(1, outT * 3) : 0; }
      boltT = max(0, boltT - dt * (m.pump ? 1.9 : 12)); const pulled = m.pump ? sin(min(1, max(0, (0.72 - boltT) / 0.55)) * PI) * (boltT > 0 ? 1 : 0) : boltT;
      m.slide.position.copy(m.slide0); m.slide.position.z += pulled * m.back + (w.reload && !shells && load > 0.8 ? sin(min(1, (load - 0.8) * 6) * PI) * 0.06 : 0);
      blast.position.set(...m.tip); ownFlash.position.set(m.tip[0], 0.05, m.tip[2]); blast.visible = w.flash > 0.62 && !calm; blast.rotation.z = w.fired * 1.9; if (blast.visible) blast.children[0].rotation.z = w.fired * 2.3; blast.scale.setScalar((0.62 + (w.fired % 3) * 0.25) * (held(w).fit === "quiet" ? 0.45 : GUNS[kind].shots ? 1.8 : 1));
      for (const one of lying) { for (const [name, g] of Object.entries(one.kinds)) { g.visible = name === one.l.kind; if (g.visible) g.fit?.(one.l.fit); } if (one.l.find) one.g.position.set(one.l.x, one.l.y, one.l.z); one.mark.position.set(one.l.x, one.l.y + 0.42, one.l.z); one.mark.rotation.y = calm ? 0 : w.time * 1.5; one.mark.visible = !w.back; }
      const on = w.shine ?? 0.05; ownNight.intensity = 0.24 + min(0.5, on * 0.4); ownLight.intensity = 0.55 + min(1, on) * 1.6; ownFlash.intensity = calm ? 0 : glow * 0.55;
      ownCam.fov = 56 - 14 * a; ownCam.updateProjectionMatrix();
      post.uniforms.hurt.value = w.state === "down" ? 1.5 : max(0, 1 - w.hp / 100) ** 0.8; post.uniforms.up.value = (w.state === "down" ? 0.5 : 1) * fade;
      town.round.position.set(cam.position.x, 0, cam.position.z); town.valley?.position.copy(cam.position).multiplyScalar(1 - town.valley.scale.x); // far off, by being small and close
      const shut = leaving > 0 && doorway && !outAt(leaving).open; // there's no seeing out yet
      if (town.ground && !shut) {
        under.position.set(cam.position.x, -cam.position.y, cam.position.z); under.rotation.set(-cam.rotation.x, cam.rotation.y, -cam.rotation.z); under.fov = cam.fov; under.near = cam.near; under.aspect = cam.aspect; under.updateProjectionMatrix();
        const shadows = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; town.ground.visible = false; FINE.value = 0; gl.setRenderTarget(mirror); gl.clear(); gl.render(scene, under); FINE.value = 1; gl.shadowMap.autoUpdate = shadows; town.ground.visible = true;
      }
      if (!shut) { gl.setRenderTarget(target); gl.clear(); gl.render(scene, cam); }
      lens.value.set(Math.tan((cam.fov * PI) / 360) * cam.aspect, Math.tan((cam.fov * PI) / 360)); thick.uniforms.eye.value.copy(cam.position); thick.uniforms.seen.value.setFromMatrix4(cam.matrixWorld); thick.uniforms.tick.value = calm ? 0 : w.time;
      thick.uniforms.hang.value.forEach((one, i) => { const l = LAMPS[i], lit = l && w.lamps[i].on ? (l.much ?? 1) * (l.hang ? 0.35 : 1) : 0; if (l) one.set(l.x, l.y, l.z, lit * 0.006); });
      quad.material = thick; gl.setRenderTarget(air0); gl.render(flatScene, flatCam); quad.material = post; gl.setRenderTarget(hands); gl.setClearColor(0, 0); gl.clear(); if (leaving !== null && doorway) { gl.render(doorway.scene, doorway.cam); gl.clearDepth(); } gl.render(own, ownCam); gl.setRenderTarget(done); gl.render(flatScene, flatCam); quad.material = onto; gl.setRenderTarget(null); gl.render(flatScene, flatCam);
    },
    /** Where a spot is in the picture, as [across, down], each 0 to 1, or null if it's behind you. */
    seen(x, y, z) { const at = spotted.set(x, y, z).project(cam); return at.z < 1 ? [(at.x + 1) / 2, (1 - at.y) / 2] : null; },
    /** Half the width of the crosshair's gap, as a share of the picture's height. */
    gap: (w) => (spread(w) / Math.tan((cam.fov * PI) / 360)) * 0.5,
    /** Gives everything back. The canvas can't be used again after this. */
    dispose() {
      over = true;
      for (const part of [scene, own, flatScene, doorway?.scene]) if (part) empty(part);
      for (const m of spare) m.material.dispose();
      dead?.dispose();
      thick.dispose(); post.dispose(); onto.dispose(); for (const t of [mirror, target, hands, air0, done]) { t.depthTexture?.dispose(); t.dispose(); }
      gl.dispose(); gl.forceContextLoss();
    },
  };
}
