// Where the road splits, drawn: the same light, stone, grass and water as on the roads, and the car really in it. No React.
import * as T from "three";
import { LAID_OVER, MIDDLE, NOTHING, SQUARE, STANDING, lumpOf, manyOf, material, plain, platesOf, shapeOf, sheetsOf, toldOf } from "./night-drive-around-kit.js";
import { bodyOf, drawBody } from "./night-drive-body.js";
import { carOf } from "./night-drive.js";
import { behindOf, drawShine, plateFor } from "./night-drive-draw.js";
import { LIGHTS, STARS, WOODED } from "./night-drive-far.js";
import { SIGNS, TAR } from "./night-drive-fork-surfaces.js";
import { squares, wide } from "./night-drive-letters.js";
import { Light, TONES } from "./night-drive-light.js";
import { roadAir } from "./night-drive-sky.js";
import { COMES, TIDE, depthsOf, edgesOf, lookOn, sheetOf, standingAt, tarOf } from "./night-drive-split.js";
import { windAt } from "./night-drive-weather.js";
import { BEAM, FALLING, GLOW, LAND, LAST, LEAF, MADE, PAINTED, RAIL, SEA_SURFACE, SKY, STAR, STONE } from "./night-drive-surfaces.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const [NEAR, FAR] = [0.25, 6000]; // metres
const TURN = Math.PI * 2;
const [MOON, SUNSET, SUNRISE] = [0.06, 0.42, 0.3]; // whatever's in the sky is out over the water, between the two signs or beside them
const PAINT = [5, 7.6]; // metres from top to bottom of a word on the road, and across the widest
/** How much of the way out to sea a bearing is. There are no hills there. */
const seaward = (turn) => { const at = turn > Math.PI ? turn - TURN : turn; return clamp(Math.min(at + 0.05, 1.25 - at) / 0.25 + 0.5); };
const sheets = new T.Vector2();

/** The name as it's painted on the road, ready to be stretched over it. */
function nameSheet() {
  const [by, gap, across, down] = [8, 2, 31, 18];
  const data = new Uint8Array(across * by * down * by);
  ["NIGHT", "DRIVE"].forEach((word, row) => squares(word, (u, v) => {
    const left = Math.round((u + (across - wide(word)) / 2) * by);
    const top = (row * (7 + gap) + 1 + v) * by;
    for (let y = 0; y < by; y += 1) data.fill(255, (top + y) * across * by + left, (top + y) * across * by + left + by);
  }));
  return plain(data, across * by, down * by, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: 8 });
}

/** When each light is on, as you arrive: a lamp catches, goes, and catches again. */
const catching = (t) => (t < 0 ? 0 : t < 5 ? 0.7 : t < 10 ? 0.1 : t < 14 ? 0.85 : t < 20 ? 0.35 : 1);

/**
 * The place, ready to be looked at: { canvas, draw, close }. Fails where there's nothing to draw it with. `breathe` is waited for between one part of making it and the next.
 * `draw` is told the size of the picture in dots, the car ({ id, state }, see createCarAt), the air, and how to look at it.
 */
export async function createFork(breathe = async () => {}) {
  const canvas = document.createElement("canvas");
  const gl = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
  gl.outputColorSpace = T.LinearSRGBColorSpace;
  gl.autoClear = false;
  gl.info.autoReset = false;
  const scene = new T.Scene();
  scene.matrixWorldAutoUpdate = false;
  const cam = new T.Camera();
  cam.matrixAutoUpdate = false;
  const kept = [];
  const keep = (one) => { kept.push(one); return one; };
  await breathe();
  const lump = lumpOf();
  await breathe();
  const plates = platesOf(false, false);
  keep(plates.texture);
  await breathe();
  const ridges = Float32Array.from(WOODED.flatMap(([line]) => [...line].map((high, at) => mix(high * 0.8, -9, seaward((at / 4096) * TURN)))));
  const u = { ...toldOf(keep, { lump, plates, sheets: keep(sheetsOf()), ridges, tide: TIDE }), curve: { value: 0.3 }, painted: { value: new T.Vector3() }, name: { value: keep(nameSheet()) }, bulbs: { value: 1 }, board: { value: 1 } };
  await breathe();
  const dress = (surface, more) => keep(material(surface, { uniforms: u, ...more }));
  const looks = { tar: dress(TAR), land: dress(LAND), sea: dress(SEA_SURFACE), stone: dress(STONE), rail: dress(RAIL), leaf: dress(LEAF), made: dress(MADE), signs: dress(SIGNS), glow: dress(GLOW, LAID_OVER), beam: dress(BEAM, LAID_OVER), sky: dress(SKY, { depthWrite: false }), star: dress(STAR, LAID_OVER), falling: dress(FALLING, LAID_OVER) };
  const hold = (made, look, order = 0) => {
    const mesh = new T.Mesh(made, look);
    made.boundingSphere ??= new T.Sphere(new T.Vector3(), Infinity);
    Object.assign(mesh, { frustumCulled: false, renderOrder: order, matrixAutoUpdate: false });
    scene.add(mesh);
    return mesh;
  };
  const add = (made, look, order) => hold(keep(made), look, order);
  add(shapeOf({ corner: [SQUARE, 2] }, [0, 1, 2, 0, 2, 3]), looks.sky, 3);
  const stars = new T.Points(keep(shapeOf({ root: [[...STARS.flatMap(([turn, up, bright]) => [turn, 0.335 * (1 - (0.01 + up * 0.84)), bright]), ...LIGHTS.filter(([turn]) => seaward(turn) < 0.05).flatMap(([turn, up, big]) => [turn, up / 260, -big])], 3] })), looks.star);
  Object.assign(stars, { frustumCulled: false, renderOrder: 4 });
  scene.add(stars);
  const beams = [1, -1].map((side) => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, y]) => [x, y, side])).flat();
  add(shapeOf({ corner: [beams.flatMap(([x, y]) => [x, y]), 2], side: [beams.map(([, , side]) => side), 1] }, [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]), looks.beam, 6);
  const some = (n) => { const h = Math.sin(n * 12.9898) * 43758.5453; return h - Math.floor(h); };
  const falling = add(manyOf([-1, 0, 1, 0, 1, 1, -1, 1], { seed: [Array.from({ length: 2600 * 4 }, (_, n) => some(n + 1)), 4] }), looks.falling, 8);

  // The car, painted as it always is, on a card that stands where it is.
  const own = { picture: { value: null }, dots: { value: new T.Vector2() }, box: { value: new T.Vector4() }, flatAt: { value: 0 }, share: { value: 1 } };
  const card = { light: null, mesh: add(shapeOf({ corner: [SQUARE, 2] }, [0, 1, 2, 0, 2, 3]), keep(material(PAINTED, { uniforms: { ...u, ...own }, ...LAID_OVER, depthTest: true })), 7) };

  const target = keep(new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true, samples: 4, generateMipmaps: false }));
  const lastUniforms = { picture: { value: target.texture }, over: { value: null }, size: u.size, horizon: u.horizon, wet: u.wet, tick: u.tick, g: u.g, tones: { value: TONES }, covered: { value: 0 } };
  const flat = new T.Scene();
  const lastMesh = new T.Mesh(keep(shapeOf({ corner: [SQUARE, 2] }, [0, 1, 2, 0, 2, 3])), keep(material(LAST, { uniforms: lastUniforms, depthTest: false, depthWrite: false })));
  lastMesh.frustumCulled = false;
  lastMesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
  flat.add(lastMesh);

  // How wide the roads part goes by the shape of the picture, so both signs are always whole.
  let laid = null; // { key, meshes, standing, flare, glow }
  const laying = (v) => {
    const key = [v.spread, v.one, v.tall, v.paintAt].map((part) => Number(part).toFixed(2)).join();
    if (laid?.key === key) return laid;
    for (const mesh of laid?.meshes ?? []) { scene.remove(mesh); mesh.geometry.dispose(); }
    const standing = standingAt(v, 0.95);
    const meshes = [];
    const put = (...of) => { const mesh = hold(...of); meshes.push(mesh); return mesh; };
    const sheet = sheetOf(v);
    const ground = shapeOf({ place: [sheet.place, 3], wild: [sheet.wild, 1] }, sheet.index);
    ground.computeVertexNormals();
    put(ground, looks.land, 1);
    const [x0, x1, z0] = sheet.box;
    const [l, r, n, d] = [-5000, 5000, -5000, 5000];
    const level = (boxes, y) => shapeOf({ place: [boxes.flatMap(([a, b, c, e]) => [a, y, c, b, y, c, b, y, e, a, y, c, b, y, e, a, y, e]), 3], wild: [Array(boxes.length * 6).fill(1), 1], normal: [boxes.flatMap(() => Array(6).fill([0, 1, 0]).flat()), 3] });
    put(level([[l, x0, n, d], [x0, x1, n, z0], [x1, r, n, 300]], 3), looks.land, 1);
    put(level([[l, r, n, d]], TIDE), looks.sea, 2);
    const { place, index } = tarOf(v);
    put(shapeOf({ place: [place, 3] }, index), looks.tar);
    const { wall, fence } = edgesOf(v);
    for (const [part, look] of [[wall, looks.stone], [fence, looks.rail]]) put(shapeOf({ place: [part.place, 3], lay: [part.lay, 4], sort: [part.sort, 2] }, part.index), look);
    const { pile, squares: lit, growing, beacon, middle, half } = standing;
    put(shapeOf({ place: [pile.place, 3], normal: [pile.normal, 3], lay: [pile.lay, 2], sort: [pile.sort, 3] }), looks.made);
    put(shapeOf({ place: [lit.place, 3], lay: [lit.lay, 2], sort: [lit.sort, 2] }), looks.signs);
    put(manyOf(STANDING, { root: [growing.flatMap(({ x, y, z, tall }) => [x, y, z, tall]), 4], sort: [growing.flatMap(({ kind, which, dim, near }) => [plates.layerOf(kind, which), Math.abs(which) % 3 === 1 ? 1 : 0, dim, near]), 4] }), looks.leaf);
    put(manyOf(MIDDLE, { root: [pile.glows.flatMap(([x, y, z, size]) => [x, y, z, size]), 4], sort: [pile.glows.flatMap(([, , , , much, most]) => [much, most]), 2] }), looks.glow, 6);
    const flare = put(manyOf(MIDDLE, { root: [[beacon.x, beacon.y, beacon.z, 8], 4], sort: [[0.5, 300], 2] }), looks.glow, 6);
    const glow = put(manyOf(MIDDLE, { root: [[...middle, half * 1.7], 4], sort: [[0.3, 900], 2] }), looks.glow, 6);
    const depths = depthsOf(v);
    u.depths.value?.dispose();
    u.depths.value = plain(depths.data, depths.wide, depths.deep, { minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    u.depthsAt.value.set(...depths.at);
    u.lantern.value.set(beacon.x, beacon.y, beacon.z, 1);
    u.curve.value = v.k;
    u.painted.value.set(v.paintAt - 1, PAINT[1] * (31 / 27), (PAINT[0] * 18) / 7);
    standing.shines.forEach((light, k) => u.harbour.value[k].set(...light));
    for (let k = standing.shines.length; k < 12; k += 1) u.harbour.value[k].w = 0;
    laid = { key, meshes, standing, flare, glow };
    return laid;
  };

  const projection = new T.Matrix4();
  const looking = new T.Matrix4();
  const post = { a: (FAR + NEAR) / (FAR - NEAR), b: (-2 * FAR * NEAR) / (FAR - NEAR) };

  function draw({ width, height, car, state, air: given, blink = 0, still = false, part = 0 }) {
    const { tall, name } = carOf(car);
    const v = lookOn(width, height, tall);
    const { standing, flare, glow } = laying(v);
    const { since, chase } = state;
    const tick = state.tick;
    const back = part - 1; // drawn between the step before and this one
    const [x, z] = [state.x + Math.sin(state.yaw) * state.speed * back, state.z + Math.cos(state.yaw) * state.speed * back];
    const g = Math.max(1, Math.sqrt((width * height) / 57600));
    const broad = g * Math.min(1.25, Math.sqrt(width / g / 320), (height / g / 180) * 1.05);
    const reach = mix(v.eye.reach, 174 * broad, chase);
    const horizon = mix(v.eye.horizon, height * (0.4 + clamp((height / width - 1) * 0.17, 0, 0.14)), chase);
    const behind = mix(v.carAt, behindOf(carOf(car)), chase);
    const up = mix(v.eye.up, 2.3 + clamp((tall - 1.46) * 0.75, 0, 0.6), chase);
    const turn = state.look;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const [ex, ez] = [x - behind * sin, z - behind * cos];

    // Everything comes up out of the dark as you get there: your lamps, the sky, the letters, and the board.
    const come = clamp((since - COMES.sky) / 60) ** 1.5;
    const air = roadAir(given);
    u.eye.value.set(ex, up, ez);
    projection.set((2 * reach) / width, 0, 0, 0, 0, (2 * reach) / height, 1 - (2 * horizon) / height, 0, 0, 0, post.a, post.b, 0, 0, 1, 0);
    looking.set(cos, 0, -sin, -(ex * cos - ez * sin), 0, 1, 0, -up, sin, 0, cos, -(ex * sin + ez * cos), 0, 0, 0, 1);
    u.seen.value.multiplyMatrices(projection, looking);
    cam.projectionMatrix.copy(u.seen.value);
    cam.projectionMatrixInverse.copy(u.seen.value).invert();
    u.car.value.set(x, 0, z);
    const aim = state.yaw + state.lean * 0.3 * (1 - chase); // at rest your headlights go the way you point
    u.way.value.set(Math.sin(aim), Math.cos(aim));
    const lamps = catching(since - COMES.lamps);
    u.lampOn.value.set(lamps, lamps);
    const kind = carOf(car);
    [u.beamed.value, u.spreadBy.value, u.row.value] = [kind.beam, kind.spread, kind.row ?? 0];
    u.dark.value = (air.dark + air.eyes * 0.8) * (0.12 + come * 0.88);
    for (const key of ["haze", "low", "moon", "stars", "sun"]) u[key].value = air[key] * (0.06 + come * 0.94);
    for (const key of ["snow", "wet", "sunUp", "rain"]) u[key].value = air[key];
    u.clear.value = air.clear > 90 ? air.clear * 1.7 : Math.max(62, air.clear); // you can always make out both signs
    u.topLight.value = air.top * (0.06 + come * 0.94);
    u.lit.value = air.lit;
    u.sunAt.value = air.sunAt > 3 ? SUNSET : SUNRISE;
    u.moonAt.value = MOON;
    u.moonWay.value.set(Math.sin(MOON), Math.cos(MOON));
    const turnover = Math.abs(air.sunUp * 2 - 1);
    [u.shine.value, u.shineAt.value] = air.sunUp > 0.5 ? [Math.min(1, air.sun * 3) * turnover * come, u.sunAt.value] : [air.moon * 0.75 * turnover * come, MOON];
    u.tick.value = still ? 0 : tick + part;
    u.g.value = g;
    u.size.value.set(width, height);
    [u.reach.value, u.horizon.value, u.facing.value, u.calm.value] = [reach, horizon, turn, still ? 1 : 0];
    u.swell.value = (air.clear < 90 ? 0.4 : 0.62) + Math.min(1.1, air.rain * 0.42) + air.snow * 0.15;
    u.wind.value = windAt(tick, air);
    u.blink.value = still || tick % 100 < 60 ? 1 : 0;
    u.cut.value = 2.2;
    u.bulbs.value = catching(since - COMES.letters) * (state.lean > 0 ? 1 - state.lean * 0.28 : 1);
    u.board.value = clamp((since - COMES.board) / 24) * (0.72 + clamp(state.lean) * 0.5 - clamp(-state.lean) * 0.2);
    const lit = glow.geometry.getAttribute("sort");
    lit.array[0] = 0.3 * u.bulbs.value;
    lit.needsUpdate = true;
    const near = [...standing.lights, [standing.middle[0], 3.6, standing.middle[2] - 1, 0.5 * u.bulbs.value]].map((light) => [(light[0] - x) ** 2 + (light[2] - z) ** 2, light]).sort((a, b) => a[0] - b[0]);
    u.lights.value.forEach((light, n) => light.set(...(near[n]?.[1] ?? [0, 0, 0, 0])));
    { // the lighthouse, and for a moment it's looking straight at you
      const round = still ? 2.2 : (tick + part) * 0.02;
      u.sweep.value.set(Math.cos(round), Math.sin(round));
      const [dx, dz] = [ex - standing.beacon.x, ez - standing.beacon.z];
      const met = Math.abs(dx * Math.cos(round) + dz * Math.sin(round)) / (Math.hypot(dx, dz) || 1);
      const [sort, root] = [flare.geometry.getAttribute("sort"), flare.geometry.getAttribute("root")];
      sort.array[0] = 0.42 + 0.5 * met ** 60;
      root.array[3] = 6 + 9 * met ** 60;
      sort.needsUpdate = root.needsUpdate = true;
    }
    falling.visible = !still && (air.rain > 0.05 || air.snow > 0.05);
    u.many.value = air.snow > air.rain ? air.snow * 0.8 : Math.min(1, 0.62 * air.rain);
    u.moving.value.set(Math.sin(state.yaw) * state.speed * 60, 0, Math.cos(state.yaw) * state.speed * 60);

    { // you
      const [dx, dz] = [x - ex, z - ez];
      const [cx, cz] = [dx * cos - dz * sin, dx * sin + dz * cos];
      const metre = reach / Math.max(0.8, cz - 1.5);
      const [mx, my] = [width / 2 + (cx * reach) / cz, horizon + (up * reach) / cz];
      const [a, b, c, e] = [Math.max(0, Math.floor(mx - 3.7 * metre)), Math.max(0, Math.floor(my - 2.9 * metre)), Math.min(width, Math.ceil(mx + 3.7 * metre)), Math.min(height, Math.ceil(my + 2.3 * metre))];
      const [w, h] = [Math.ceil(Math.max(1, c - a) / 32) * 32, Math.ceil(Math.max(1, e - b) / 32) * 32];
      if (!card.light || card.light.width !== w || card.light.height !== h) {
        own.picture.value?.dispose();
        card.light = new Light(w, h);
        own.picture.value = plain(card.light.level, w, h);
        own.dots.value.set(w, h);
      }
      const p = card.light;
      p.level.fill(NOTHING);
      const from = { middle: width / 2 - a, horizon: horizon - b, reach, up, g };
      const yaw = state.yaw - turn;
      const pose = { soft: true, x: cx, z: cz, ground: 0, yaw, roll: state.roll, pitch: state.pitch, heave: 0, steer: state.wheel, light: 0.44 + Math.min(0.5, u.dark.value * 0.6), braking: state.coming ? state.speed < 0.19 : !state.gone && !state.driven, reversing: state.speed < -0.005, lamps: [lamps > 0.5, lamps > 0.5], tick, fine: g > 2, words: g > 2 ? plateFor(name) : "" };
      drawBody(p, car, from, pose);
      if (air.wet > 0.3) drawShine(p, from, pose, tick, Math.min(1.2, air.wet));
      if (blink) {
        const half = bodyOf(car).half ?? 0.85;
        const s = reach / cz;
        const [bx, by] = [from.middle + cx * s + blink * half * 0.86 * s * Math.cos(yaw), from.horizon + (up - 0.86) * s];
        p.rect(bx - 0.13 * s, by - 0.1 * s, Math.max(2, 0.26 * s), Math.max(2, 0.2 * s), 1.3);
        p.glow(bx, by, 1.3 * s, 0.6);
      }
      own.picture.value.needsUpdate = true;
      own.box.value.set(a, b, w, h);
      own.flatAt.value = post.a + post.b / Math.max(0.5, cz - 2.7);
    }

    if (gl.getSize(sheets).x !== width || sheets.y !== height) {
      gl.setPixelRatio(1);
      gl.setSize(width, height, false);
      target.setSize(width, height);
    }
    gl.setRenderTarget(target);
    gl.clear(true, true, false);
    gl.render(scene, cam);
    gl.setRenderTarget(null);
    gl.render(flat, cam);
    return canvas;
  }
  return {
    canvas, draw,
    /** Makes what depends on the shape of the picture, and has the graphics chip ready to draw it. */
    async ready(width, height, car) {
      laying(lookOn(width, height, carOf(car).tall));
      await breathe();
      await gl.compileAsync(scene, cam);
      await gl.compileAsync(flat, cam);
      await breathe();
    },
    close() {
      for (const one of kept) one.dispose();
      for (const mesh of laid?.meshes ?? []) mesh.geometry.dispose();
      own.picture.value?.dispose();
      u.depths.value?.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
