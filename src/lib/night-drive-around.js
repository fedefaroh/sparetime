// A road you can look all the way round on. It's a real place, made once, with the car really in it; the driving is
// the same as ever, and this only shows where it's got to. The graphics chip draws it, down to the same grays. No React.
import * as T from "three";
import { drawBody, seatOver } from "./night-drive-body.js";
import { behindOf, plateFor, drawInside, drawShine, drawSpray } from "./night-drive-draw.js";
import { LIGHTS, MOON, WOODED, STARS, lumpsAt } from "./night-drive-far.js";
import { createWoods } from "./night-drive-around-woods.js";
import { createField } from "./night-drive-around-field.js";
import { createPeak } from "./night-drive-around-peak.js";
import { createMade, groundCode } from "./night-drive-around-made.js";
import { astray, fieldMap, hasField } from "./night-drive-field.js";
import { beyondOf, farOff, nearestTo } from "./night-drive-endless.js";
import { growingOn } from "./night-drive-growing.js";
import { FRONT, signsOf } from "./night-drive-fronts.js";
import { EDGE, NOISE, homeward, landOf, sheetSteps } from "./night-drive-land.js";
import { Light, TONES } from "./night-drive-light.js";
import { blinking, drawHazards, shadeUnder } from "./night-drive-pulled-over.js";
import { drawPlace } from "./night-drive-places.js";
import { SEG, along, findRoad, slopeAt } from "./night-drive-roads.js";
import { plant, stoneSheets } from "./night-drive-scenery.js";
import { lightningAt, roadAir } from "./night-drive-sky.js";
import { postsOn, standingOn, wheelPile } from "./night-drive-standing.js";
import { MARKS, about, facingOf } from "./night-drive-seen.js";
import { SEA, SEAWARD, depthsOf } from "./night-drive-shore.js";
import { KERB, dataOf, hasStreets, lineAt, pavedAt, spillAt, waterOf } from "./night-drive-streets.js";
import { drawStrip, stripTall } from "./night-drive-strip.js";
import { BANKS, BEAM, CANAL, FALLING, GLOW, LAND, LAST, LEAF, MADE, MARK, PAINTED, RAIL, ROAD, SEA_SURFACE, SKY, SPRAY, STAR, STONE, STUD, TURF, VERTEX_HEAD, WATER_SURFACE } from "./night-drive-surfaces.js";
import { hasWoods } from "./night-drive-woods.js";
import { flashAt, lightened, windAt } from "./night-drive-weather.js";
import { carOf, milesAnHour, speedOf } from "./night-drive.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const [NEAR, FAR] = [0.25, 6000]; // metres
const PIECE = 40; // readings of road to a piece, so what's behind you is never drawn
const NOTHING = -100; // a dot nobody has painted: anything added to it is light laid on what's behind
const TAIL = 1.9; // metres from the middle of a car to the back of it
// Where you stand when you've pulled over: how far round to the side, how far back, how high, and how far to one side of the middle the car is. Its hazard lights blink.
const PULLED_OVER = Object.freeze({ round: 0.5, back: 7.4, up: 1.9, aside: 0.16, blinks: true });
const LEAST = 4.7; // metres the view keeps behind the car, however close its back is to something

// ---- making the place
const material = ({ vertex, fragment }, more = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: vertex.startsWith("in ") ? `precision highp float;\n${vertex}` : vertex, fragmentShader: fragment, side: T.DoubleSide, ...more });
const LAID_OVER = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
function shapeOf(parts, index = null) {
  const made = new T.BufferGeometry();
  for (const [name, [list, size]] of Object.entries(parts)) made.setAttribute(name, new T.BufferAttribute(list instanceof Float32Array ? list : Float32Array.from(list), size));
  if (!made.getAttribute("position")) made.setAttribute("position", made.getAttribute("place") ?? made.getAttribute("root") ?? made.getAttribute("corner")); // how many there are is counted from this
  if (index) made.setIndex(new T.BufferAttribute(index instanceof Uint32Array ? index : Uint32Array.from(index), 1));
  return made;
}
/** The same small shape many times over, each with something of its own. */
function manyOf(corners, own) {
  const made = new T.InstancedBufferGeometry();
  made.setAttribute("corner", new T.BufferAttribute(Float32Array.from(corners), 2));
  made.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, [list, size]] of Object.entries(own)) made.setAttribute(name, new T.InstancedBufferAttribute(list instanceof Float32Array ? list : Float32Array.from(list), size));
  return made;
}
const SQUARE = [0, 0, 1, 0, 1, 1, 0, 1];
const STANDING = [-0.5, 0, 0.5, 0, 0.5, 1, -0.5, 1];
const MIDDLE = [-1, -1, 1, -1, 1, 1, -1, 1];
/** How much of the way out to sea this bearing is, from 0 to 1. There are no hills there. */
function seaward(turn) {
  const [from, to] = SEAWARD;
  const at = turn > Math.PI ? turn - Math.PI * 2 : turn;
  return clamp(Math.min(at - from, to - at) / 0.3 + 0.5);
}
/** Where a piece of the place is, so it's left out when it's out of sight. */
function bounded(made, places, spare = 0) {
  const box = new T.Box3();
  for (let i = 0; i < places.length; i += 3) box.expandByPoint(new T.Vector3(places[i], places[i + 1], places[i + 2]));
  made.boundingSphere = box.getBoundingSphere(new T.Sphere());
  made.boundingSphere.radius += spare;
  return made;
}

const SHAPES = ["trail", "broadleaf", "conifer", "bush", "flowers", "grass", "fern"];
const PLATE = 144; // dots across a sheet, and with pines on one
const PINES = 262;
const EYES = { sheep: { side: 0.6, up: 0.82, out: [-0.07, 0.08] }, deer: { side: 0.72, up: 1.77, out: [-0.06, 0.11] } };
/** Every plant and animal on a sheet each: how bright each dot is and whether there's one. */
function platesOf(pines) {
  const SHEET = pines ? PINES : PLATE;
  const kinds = pines ? [...SHAPES, "pine"] : SHAPES;
  const list = kinds.flatMap((kind) => [0, 1, 2, 3].map((n) => ({ kind, n, ...plant(kind, n, true)[0] })));
  for (const [kind, tall] of [["sheep", 1.05], ["deer", 2.7]]) for (const turn of [-1, 1]) {
    // Painted by hand at two brightnesses, to tell its own coat from the light on it.
    const size = kind === "deer" ? 46 : 80;
    const [width, height] = [Math.round(size * (kind === "deer" ? 2.1 : 1.6)), Math.round(size * tall)];
    const p = new Light(width, height);
    p.level.fill(NOTHING);
    drawPlace(p, kind, [width / 2, height, size], 0.5, Infinity, 0, turn);
    list.push({ kind, n: turn > 0 ? 1 : 0, width, height, tones: p.level.map((tone) => (tone < -50 ? -1 : tone)) });
  }
  const data = new Uint8Array(SHEET * SHEET * 2 * list.length);
  list.forEach(({ width, height, tones }, layer) => {
    for (let y = 0; y < Math.min(height, SHEET); y += 1) for (let x = 0; x < Math.min(width, SHEET); x += 1) {
      const tone = tones[y * width + x];
      if (tone < 0) continue;
      const at = (layer * SHEET * SHEET + y * SHEET + x) * 2;
      data[at] = Math.min(255, tone * 210);
      data[at + 1] = 210;
    }
  });
  const texture = new T.DataArrayTexture(data, SHEET, SHEET, list.length);
  Object.assign(texture, { format: T.RGFormat, type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
  return { texture, shapes: Array.from({ length: 64 }, (_, i) => new T.Vector2(list[i]?.width ?? 1, list[i]?.height ?? 1)), layerOf: (kind, which) => (kind === "deer" ? kinds.length * 4 + 3 : kind === "sheep" ? kinds.length * 4 + which : kinds.indexOf(kind) * 4 + (Math.abs(which) % 4)) };
}
function sheetsOf() {
  const { cut, wall } = stoneSheets();
  const data = new Uint8Array(256 * 128 * 2);
  [cut, wall].forEach(({ tones }, layer) => tones.forEach((tone, i) => { data[layer * 256 * 128 + i] = Math.min(255, tone * 255); }));
  const texture = new T.DataArrayTexture(data, 256, 128, 2);
  Object.assign(texture, { format: T.RedFormat, type: T.UnsignedByteType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.NearestFilter, generateMipmaps: true, anisotropy: 8, unpackAlignment: 1, needsUpdate: true });
  return texture;
}
const plain = (data, width, height, more = {}) => Object.assign(new T.DataTexture(data, width, height, T.RedFormat, data instanceof Uint8Array ? T.UnsignedByteType : T.FloatType), { minFilter: T.NearestFilter, magFilter: T.NearestFilter, unpackAlignment: 1, needsUpdate: true, ...more });

/** The road, what it's cut into and what stops you, a piece at a time. */
function* stripsOf(road, land) {
  const { count } = road;
  const step = 2; // to a reading
  const town = hasStreets(road);
  const isCanal = (i) => town || Boolean(land.made && land.canal && i >= land.canal.first - 1 && i <= land.canal.last);
  const lined = town || (land.made && road.beside.includes("street")); // with a street on it somewhere
  const beyond = beyondOf(road);
  for (let first = -beyond; first < count + beyond; first += PIECE) {
    const last = Math.min(count + beyond, first + PIECE);
    const off = Math.floor(first / count) * road.length; // what's drawn on it is measured from the start of its own stretch
    const way = { place: [], spotM: [], kinds: [], bays: [], index: [] };
    const shoulder = { place: [], wild: [], index: [] };
    const [stone, turf, rail] = [0, 1, 2].map(() => ({ place: [], lay: [], sort: [], index: [] }));
    const face = (into, a, b, c, d, lays, sort) => {
      const n = into.place.length / 3;
      for (const point of [a, b, c, d]) into.place.push(...point);
      for (const lay of lays) into.lay.push(...lay);
      for (let k = 0; k < 4; k += 1) into.sort.push(...sort);
      into.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    for (let n = first * step; n <= last * step; n += 1) {
      const on = n / step;
      const i = land.round(Math.floor(on));
      const t = on % 1;
      const next = land.round(i + 1);
      const wide = [0, 1].map((which) => (road.wide ? mix(road.wide[which][i], road.wide[which][next], t) : 0));
      const grassy = [0, 1].map((which) => (road.grassy?.[which][i] ? 1 : 0));
      const paved = pavedAt(road, i);
      const ms = lined ? [-(EDGE + wide[0] + 0.7), -EDGE, -6.2, -(KERB + 0.1), -KERB, -5.9, 0, 5.9, KERB, KERB + 0.1, 6.2, EDGE, EDGE + wide[1] + 0.7] : [-(EDGE + wide[0] + 0.7), -EDGE, -5.9, 0, 5.9, EDGE, EDGE + wide[1] + 0.7];
      const spill = paved ? [0, 1].map((which) => spillAt(road, which, on)) : null;
      const row = way.spotM.length / 2;
      for (const m of ms) {
        const { x, y, z } = land.placeAt(on * SEG, m);
        way.place.push(x, y, z);
        way.spotM.push(on * SEG - off, m);
        way.kinds.push(road.beside[i] === "houses" ? 1 : 0, road.beside[i] === "wood" ? 1 : 0, paved ? 1 : 0, land.made ? groundCode(road, i) : 0);
        if (paved) way.bays.push(spill[0][0], spill[1][0], spill[0][1], spill[1][1]); else way.bays.push(...wide, ...grassy);
      }
      if (n < last * step) for (let k = 0; k < ms.length - 1; k += 1) way.index.push(row + k, row + k + 1, row + k + 1 + ms.length, row + k, row + k + 1 + ms.length, row + k + ms.length);
      // The first few metres beyond the edge, laid over the coarser ground.
      const bend = Math.abs(road.bend[i]);
      for (const which of [0, 1]) {
        const side = which ? 1 : -1;
        const edge = EDGE + wide[which];
        const inner = Math.sign(road.bend[i]) === side && bend > 0.004;
        const most = inner ? Math.max(0.4, 0.92 / bend - edge) : 99;
        const bank = mix(land.banks[which][i], land.banks[which][next], t);
        const steep = road.beside[i] === "bridge" || road.beside[next] === "bridge" ? -1.2 : mix(road.land[which][i], road.land[which][next], t);
        const at = shoulder.wild.length;
        for (const [k, out] of [0, 1.2, 3.2, 6, 8.7].entries()) {
          const beyond = Math.min(out, most);
          const { x, y, z } = land.placeAt(on * SEG, side * (edge + beyond));
          const rise = land.turf?.[i] && bank > 0.4 ? bank * clamp(((beyond - (road.beside[i] === "open" ? 0 : 0.55)) / 0.45 - 1.1) / 6.2) - 0.3 * clamp(5 - beyond) : land.craggy?.[i] && bank > 0.4 ? [-0.5, -0.5, -0.5, bank - 0.4, bank][k] : bank;
          const fall = steep > 0 ? steep * 0.26 * beyond : steep * 0.75 * beyond;
          if (road.over?.[i] || road.over?.[next]) { shoulder.place.push(x, Math.min(y - 3, land.groundAt(x, z).y - 1.1), z); shoulder.wild.push(0); continue; } // and another part of the road is there
          if (isCanal(i) && (road.beside[i] === "bridge" || road.beside[next] === "bridge")) { shoulder.place.push(x, y - 9, z); shoulder.wild.push(0); continue; } // the canal's there
          if (land.shore && (road.sea[which][i] || road.sea[which][next])) {
            // Down to the sea, or straight down where it's the side of the causeway.
            const bridged = road.beside[i] === "bridge" || road.beside[next] === "bridge";
            shoulder.place.push(x, bridged ? y - 16 : k === 4 ? land.groundAt(x, z).y - 1.1 : k === 0 && !land.shore.wall[i] ? y - 0.07 : mix(land.shore.fallsTo(i, beyond), land.shore.fallsTo(next, beyond), t), z);
            shoulder.wild.push(0);
            continue;
          }
          shoulder.place.push(x, k === 4 ? land.groundAt(x, z).y - 1.1 : y + rise + fall - 0.05 - (k === 0 && bank < 0.4 ? 0.02 : 0), z);
          shoulder.wild.push(0);
        }
        if (n < last * step) for (let k = 0; k < 4; k += 1) shoulder.index.push(at + k, at + k + 1, at + k + 11, at + k, at + k + 11, at + k + 10);
      }
    }
    // The square, and the yard in front of the station, are paved right across.
    if (lined) for (let n = first * step; n < last * step; n += 1) for (const which of [0, 1]) {
      const line = lineAt(road, which, land.round(Math.floor(n / step)));
      if (!line || line < EDGE + 1) continue;
      const side = which ? 1 : -1;
      const row = way.spotM.length / 2;
      for (const on of [n / step, (n + 1) / step]) for (let k = 0; k <= 4; k += 1) {
        const m = side * mix(EDGE + 0.65, line + 0.2, k / 4);
        const { x, y, z } = land.placeAt(on * SEG, m);
        way.place.push(x, y - 0.004, z);
        way.spotM.push(on * SEG, m);
        way.kinds.push(0, 0, 1, 0);
        way.bays.push(0, 0, 9, 9);
      }
      for (let k = 0; k < 4; k += 1) way.index.push(row + k, row + k + 1, row + k + 6, row + k, row + k + 6, row + k + 5);
    }
    // And at the foot of a bank, level ground that's only seen when you're looking from inside it.
    for (const side of [-1, 1]) for (let i = first; i < last && !beyond; i += 1) {
      const which = side > 0 ? 1 : 0;
      if (road.over?.[i] || (Math.max(land.banks[which][i], land.banks[which][land.round(i + 1)]) < 0.4 && road.land[which][i] < 0.5)) continue;
      const at = shoulder.wild.length;
      for (const [metres, out] of [[i, -0.3], [i, 9], [i + 1, -0.3], [i + 1, 9]]) {
        const { x, y, z } = land.placeAt(metres * SEG, side * (land.edgeOf(which, land.round(metres)) + out));
        shoulder.place.push(x, y - 0.07, z);
        shoulder.wild.push(0);
      }
      shoulder.index.push(at, at + 1, at + 3, at, at + 3, at + 2);
    }
    for (let n = first * step; n < last * step; n += 1) {
      const i = land.round(Math.floor(n / step));
      const next = land.round(i + 1);
      const kind = road.beside[i];
      for (const which of [0, 1]) {
        const side = which ? 1 : -1;
        const ends = [n, n + 1].map((k) => {
          const share = k / step - Math.floor(n / step);
          const edge = mix(land.edgeOf(which, i), land.edgeOf(which, next), share);
          return { metres: (k / step) * SEG - off, edge, bank: mix(land.banks[which][i], land.banks[which][next], share) };
        });
        const point = (end, up, out = 0) => {
          const { x, y, z } = land.placeAt(end.metres + off, side * (end.edge + out));
          return [x, y + up, z];
        };
        const [a, b] = ends;
        const banked = Math.max(a.bank, b.bank) > 0.4;
        const walled = { wall: [0.95, 0.8], bridge: isCanal(i) ? null : [0.8, 1.14], houses: [0.6, 0.86] }[kind]; // over the canal there are railings: see furnish
        if (banked && land.turf?.[i]) {
          for (let row = 0; row < 7; row += 1) {
            const out = row * 0.45 + (walled ? 0.55 : 0);
            const foot = (end) => (end.bank * Math.max(0, row - 1.1)) / 7;
            const top = (end) => (end.bank * (row + 1)) / 7 + 0.55;
            face(turf, point(a, foot(a), out), point(b, foot(b), out), point(b, top(b), out), point(a, top(a), out), [[a.metres, foot(a), a.bank, 1], [b.metres, foot(b), b.bank, 1], [b.metres, top(b), b.bank, 1], [a.metres, top(a), a.bank, 1]], [row, 1]);
          }
        } else if (banked && !land.craggy?.[i]) face(stone, point(a, -0.2), point(b, -0.2), point(b, b.bank), point(a, a.bank), [[a.metres, -0.2, a.bank, 1], [b.metres, -0.2, b.bank, 1], [b.metres, b.bank, b.bank, 1], [a.metres, a.bank, a.bank, 1]], [0, 1]);
        // (Beside the sea a bank that's taller than the wall is all there is: they'd stand on the same line.)
        if (walled && !(land.shore && banked && !land.turf?.[i] && Math.min(a.bank, b.bank) >= walled[0])) {
          const [tall, tone] = walled;
          const lay = (low, high) => [[a.metres, low, tall, 1], [b.metres, low, tall, 1], [b.metres, high, tall, 1], [a.metres, high, tall, 1]];
          face(stone, point(a, -0.3), point(b, -0.3), point(b, tall), point(a, tall), lay(-0.3, tall), [1, tone]);
          face(stone, point(a, tall), point(b, tall), point(b, tall, 0.45), point(a, tall, 0.45), [[a.metres, 0, 9, 1.5], [b.metres, 0, 9, 1.5], [b.metres, 0.45, 9, 1.5], [a.metres, 0.45, 9, 1.5]], [1, tone]);
          const washed = land.shore && road.sea[which][i]; // the sea comes up to the foot of it
          const arched = washed && kind === "bridge";
          const crossing = road.over?.[i]; // another part of the road goes under it
          const deep = crossing ? 1.3 : arched ? Math.max(14, road.height[i] - SEA + 7) : kind === "bridge" ? 11 : washed ? Math.max(1.6, land.shore.wall[i] * (road.height[i] - SEA + 2)) : 1.6;
          const how = arched ? 20 : 9;
          face(stone, point(a, tall, 0.45), point(b, tall, 0.45), point(b, -deep, 0.45), point(a, -deep, 0.45), [[a.metres, tall, how, 0.8], [b.metres, tall, how, 0.8], [b.metres, -deep, how, 0.8], [a.metres, -deep, how, 0.8]], [1, tone]);
          if ((arched || crossing) && which) { // what it's built of, under the road
            const under = (metres, side2) => { const { x, y, z } = land.placeAt(metres, side2 * (EDGE + 0.45)); return [x, y - (crossing ? 1.28 : 1.35), z]; };
            face(stone, under(a.metres, -1), under(b.metres, -1), under(b.metres, 1), under(a.metres, 1), [[a.metres, 0, 9, 0.35], [b.metres, 0, 9, 0.35], [b.metres, 12, 9, 0.35], [a.metres, 12, 9, 0.35]], [1, tone]);
          }
        } else if (kind === "open" && Math.max(a.bank, b.bank) < 1) {
          const tall = road.fenced ? 1.17 : 0.9;
          face(rail, point(a, 0), point(b, 0), point(b, tall), point(a, tall), [[a.metres, 0, 1, 1], [b.metres, 0, 1, 1], [b.metres, tall, 1, 1], [a.metres, tall, 1, 1]], [road.fenced ? 1 : 0, 1]);
        }
      }
    }
    yield { way, shoulder, stone, turf, rail };
  }
}

/**
 * The place, ready to be looked at: { canvas, draw, close }. `draw` is given the size of the picture in dots, the drive, its camera and
 * how to look, as drawDrive is, and leaves the picture on `canvas`. Fails where there's nothing to draw it with. It's a lot to make, so `breathe` is
 * waited for between one part and the next, for the page to get on with whatever else it's doing.
 */
export async function createAround(id, breathe = async () => {}) {
  const road = findRoad(id.replace(/-back$/, ""));
  const land = landOf(road);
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

  const { shore, peak } = land;
  const toSea = land.made ? land.made.seaToward : seaward;
  const growing = growingOn(road);
  await breathe();
  const growingKinds = new Set(growing.map(({ kind }) => kind));
  const lump = new Uint8Array(1024 * 64);
  for (let y = 0; y < 64; y += 1) for (let x = 0; x < 1024; x += 1) lump[y * 1024 + x] = Math.round(lumpsAt(x, y) * 255);
  await breathe();
  const plates = platesOf(growingKinds.has("pine"));
  await breathe();
  const sheets = keep(sheetsOf());
  keep(plates.texture);
  const u = {
    seen: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, car: { value: new T.Vector3() }, way: { value: new T.Vector2() }, incline: { value: 0 }, lampOn: { value: new T.Vector2() }, beamed: { value: 1 }, spreadBy: { value: 1 }, row: { value: 0 },
    dark: { value: 0 }, haze: { value: 0 }, clear: { value: 400 }, snow: { value: 0 }, wet: { value: 0 }, low: { value: 0 }, topLight: { value: 0 }, moon: { value: 0 }, tick: { value: 0 }, g: { value: 1 },
    lights: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0)) }, moonWay: { value: new T.Vector2(Math.sin(MOON), Math.cos(MOON)) }, others: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, otherWays: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
    noise: { value: keep(plain(NOISE, 64, 64)) }, lump: { value: keep(plain(lump, 1024, 64, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter })) },
    pools: { value: Array.from({ length: 12 }, (_, n) => { const pool = road.puddles[n]; return pool ? new T.Vector4(pool.at, pool.across, pool.long, pool.wide) : new T.Vector4(); }) }, longRoad: { value: road.length }, endless: { value: road.endless ? road.length : 0 },
    sheets: { value: sheets }, plates: { value: plates.texture }, shapes: { value: plates.shapes }, litBy: { value: 1 }, inHill: { value: 0 }, cut: { value: 0 }, backed: { value: new T.Vector4() },
    size: { value: new T.Vector2(2, 2) }, reach: { value: 100 }, horizon: { value: 50 }, facing: { value: 0 },
    stars: { value: 0 }, sun: { value: 0 }, sunAt: { value: 0 }, sunUp: { value: 0 }, rain: { value: 0 }, moonAt: { value: MOON }, blink: { value: 1 }, wind: { value: 0 }, calm: { value: 0 },
    ridges: { value: keep(plain(Float32Array.from(WOODED.flatMap(([line]) => [...line].map((high, at) => (shore ? mix(high, -9, toSea((at / 4096) * Math.PI * 2)) : road.endless ? high * farOff((at / 4096) * Math.PI * 2) : hasField(road) ? high * mix(0.52, 1, clamp(1.4 - Math.abs((at / 4096) * Math.PI * 2 - 5.1) * 5)) : high)))), 4096, 3)) },
    tide: { value: shore ? SEA : -99 }, swell: { value: 0 }, lantern: { value: new T.Vector4(0, 0, 0, 0) }, sweep: { value: new T.Vector2(1, 0) },
    lit: { value: 0.6 }, towns: { value: null }, signs: { value: null }, mirror: { value: null }, mirror2: { value: null }, mirrored: { value: new T.Vector2() },
    depths: { value: null }, depthsAt: { value: new T.Vector4(0, 0, 1, 1) }, harbour: { value: Array.from({ length: 12 }, () => new T.Vector4(0, 0, 0, 0)) }, shine: { value: 0 }, shineAt: { value: 0 }, moving: { value: new T.Vector3() }, many: { value: 1 }, inside: { value: 0 },
    paved: { value: 0 }, slabAt: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, slabIs: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, calledAs: { value: Array.from({ length: 4 }, () => new T.Vector4()) }, glyphs: { value: null },
    peaked: { value: 0 }, tarn: { value: new T.Vector4(0, 0, 0, -99) }, mixed: { value: land.made ? 1 : 0 }, leafHere: { value: 1 }, casting: { value: 0 }, baking: { value: 0 }, shaded: { value: 0 }, lampShade: { value: null }, moonShade: { value: null }, lampSees: { value: new T.Matrix4() }, moonSees: { value: new T.Matrix4() }, glade: { value: new T.Vector4(0, 0, -99, 0) },
  };
  const add = (made, look, order = 0, culled = false) => {
    const mesh = new T.Mesh(made, look);
    made.boundingSphere ??= new T.Sphere(new T.Vector3(), Infinity);
    Object.assign(mesh, { frustumCulled: culled, renderOrder: order, matrixAutoUpdate: false });
    keep(made);
    scene.add(mesh);
    return mesh;
  };
  const dress = (surface, more) => keep(material(surface, { uniforms: u, ...more }));
  const looks = { sea: dress(SEA_SURFACE), beam: dress(BEAM, { ...LAID_OVER }), spray: dress(SPRAY, { ...LAID_OVER }), road: dress(ROAD), land: dress(LAND), water: dress(WATER_SURFACE), river: land.made ? dress(WATER_SURFACE, { side: T.DoubleSide }) : null, stone: dress(STONE), turf: dress(TURF), rail: dress(RAIL), leaf: dress(LEAF), made: dress(MADE), glow: dress(GLOW, { ...LAID_OVER }), stud: dress(STUD), sky: dress(SKY, { depthWrite: false }), star: dress(STAR, { ...LAID_OVER }), front: hasStreets(road) || land.made ? dress(FRONT) : null, canal: land.canal ? dress(CANAL) : null, mark: dress(MARK, { ...LAID_OVER, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), falling: dress(FALLING, { ...LAID_OVER }), banks: dress(BANKS, { ...LAID_OVER }) };

  // The ground, near and far, and the water lying in it.
  const open = hasField(road);
  const laying = open ? sheetSteps(land, 540, (x, z) => clamp(-fieldMap(road).inside(x, z) / 30)) : peak ? sheetSteps(land, 620, (x, z, out) => (out < 30 || peak.within(x, z) ? 0 : clamp((7 - land.groundAt(x, z).y) / 5))) : sheetSteps(land);
  let laid = laying.next();
  for (; !laid.done; laid = laying.next()) await breathe();
  const sheet = laid.value;
  const covers = (place) => (land.made ? { cover: [Array.from({ length: place.length / 3 }, (_, n) => land.made.coverAt(place[n * 3], place[n * 3 + 2])).flat(), 2] } : {}); // trees or moor
  const ground = shapeOf({ place: [sheet.place, 3], wild: [sheet.wild, 1], ...covers(sheet.place) }, sheet.index);
  ground.computeVertexNormals();
  add(ground, looks.land, 1);
  const spare = road.endless ? 7600 : shore || peak ? 5400 : 2600;
  const level = shore ? SEA : land.water;
  if (shore) {
    const { data, wide, deep, left, near, step } = depthsOf(sheet);
    u.depths.value = keep(plain(data, wide, deep, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }));
    u.depthsAt.value.set(left - step / 2, near - step / 2, wide * step, deep * step);
  }
  const [mx, mz] = land.middle;
  add(shapeOf({ place: [[mx - spare, level, mz - spare, mx + spare, level, mz - spare, mx + spare, level, mz + spare, mx - spare, level, mz + spare], 3], wild: [[1, 1, 1, 1], 1], normal: [[0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3] }, [0, 1, 2, 0, 2, 3]), shore ? looks.sea : looks.water, 2);
  // Beyond the land that's been made, more of the same fields, flat, as far as the hills.
  const rim = [];
  const box = [0, 2].map((axis) => sheet.place.reduce(([low, high], value, n) => (n % 3 === axis ? [Math.min(low, value), Math.max(high, value)] : [low, high]), [Infinity, -Infinity]));
  for (const [x0, x1, z0, z1] of [[mx - spare, box[0][0], mz - spare, mz + spare], [box[0][1], mx + spare, mz - spare, mz + spare], [box[0][0], box[0][1], mz - spare, box[1][0]], [box[0][0], box[0][1], box[1][1], mz + spare]]) {
    // By the sea it isn't flat: some of it's the bottom of the water.
    const [across, down] = shore ? [Math.ceil((x1 - x0) / 130), Math.ceil((z1 - z0) / 130)] : [1, 1];
    const corner = (a, b) => { const [x, z] = [mix(x0, x1, a / across), mix(z0, z1, b / down)]; return [x, shore ? shore.farAt(x, z) - 0.1 : -0.5, z]; };
    for (let a = 0; a < across; a += 1) for (let b = 0; b < down; b += 1) for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) rim.push(...corner(a + p, b + q));
  }
  add(shapeOf({ place: [rim, 3], wild: [Array(rim.length / 3).fill(1), 1], normal: [rim.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3] }), looks.land, 1);

  await breathe();
  for (const { way, shoulder, stone, turf, rail } of stripsOf(road, land)) {
    await breathe();
    add(bounded(shapeOf({ place: [way.place, 3], spotM: [way.spotM, 2], kinds: [way.kinds, 4], bays: [way.bays, 4] }, way.index), way.place), looks.road, 0, true);
    const made = shapeOf({ place: [shoulder.place, 3], wild: [shoulder.wild, 1], ...covers(shoulder.place) }, shoulder.index);
    made.computeVertexNormals();
    add(bounded(made, shoulder.place), looks.land, 0, true);
    for (const [part, look] of [[stone, looks.stone], [turf, looks.turf], [rail, looks.rail]]) if (part.index.length) add(bounded(shapeOf({ place: [part.place, 3], lay: [part.lay, 4], sort: [part.sort, 2] }, part.index), part.place), look, 0, true);
  }

  // Everything that's been built, in one.
  await breathe();
  const standing = standingOn(road, 0.6);
  const { streets } = standing;
  if (streets) putStreets(streets);
  await breathe();
  const solid = (pile) => Object.assign(shapeOf({ place: [pile.place, 3], normal: [pile.normal, 3], lay: [pile.lay, 2], sort: [pile.sort, 3] }), { boundingSphere: new T.Sphere(new T.Vector3(), Infinity) });
  const built = add(solid(standing.pile), looks.made);
  if (streets) built.layers.enable(1);
  let fallen = "";
  const posts = add(solid(postsOn(land, standing.posts, [])), looks.made);
  /** The fronts of the town, the water between them, and what each is a picture of. */
  function putStreets({ buildings, fronts }) {
    const data = dataOf(buildings);
    u.towns.value = keep(Object.assign(new T.DataTexture(data, 4, buildings.length, T.RGBAFormat, T.FloatType), { minFilter: T.NearestFilter, magFilter: T.NearestFilter, needsUpdate: true }));
    const signs = signsOf();
    u.signs.value = keep(plain(signs.data, signs.wide, signs.tall, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: 8 }));
    const pieces = new Map();
    for (const front of fronts) { const key = Math.floor(front.i / PIECE); pieces.set(key, [...(pieces.get(key) ?? []), front]); }
    for (const list of pieces.values()) {
      const made = { place: [], normal: [], lay: [], sort: [] };
      for (const { of, nx, nz, back, y, low, ends } of list) {
        const corners = [[ends[0], low], [ends[1], low], [ends[1], ends[1].high], [ends[0], ends[0].high]];
        for (const n of [0, 1, 2, 0, 2, 3]) {
          const [{ x, z, at, lit }, up] = corners[n];
          made.place.push(x, y + up, z);
          made.normal.push(nx, 0, nz);
          made.lay.push(at, up);
          made.sort.push(of, lit, back ? 1 : 0);
        }
      }
      add(bounded(shapeOf({ place: [made.place, 3], normal: [made.normal, 3], lay: [made.lay, 2], sort: [made.sort, 3] }), made.place), looks.front, 0, true).layers.enable(1);
    }
    if (!land.canal) return;
    const water = waterOf(land.canal);
    add(shapeOf({ place: [water, 3], wild: [Array(water.length / 3).fill(0), 1], normal: [water.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3] }), looks.canal, 2);
  }
  const wheels = standing.wheels.map((at) => {
    const pile = wheelPile();
    const mesh = add(solid(pile), looks.made);
    const from = { place: Float32Array.from(pile.place), normal: Float32Array.from(pile.normal) };
    return { ...at, mesh, from };
  });
  const wires = new T.LineSegments(shapeOf({ place: [standing.wires, 3] }), keep(new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, vertexShader: `${VERTEX_HEAD} in vec3 place; flat out float level; void main() { gl_Position = put(place); level = mix(.028, haze, fogAt(length(place - eye))); }`, fragmentShader: "precision highp float; flat in float level; layout(location = 0) out vec4 shown; void main() { shown = vec4(level, 0., 0., 1.); }" })));
  wires.frustumCulled = false;
  scene.add(wires);

  // What grows, in pieces.
  await breathe();
  // The studs in the road, and the eyes of whatever's standing by it, which send your lamps back.
  const eyes = growing.flatMap(({ kind, which, x, y, z }) => (EYES[kind] ? EYES[kind].out.map((out) => [x, y + EYES[kind].up, z, 10 + (which || kind === "deer" ? EYES[kind].side : -EYES[kind].side) + out]) : []));
  if (hasWoods(road)) eyes.push(...watching(road, land));
  const studs = new T.Points(shapeOf({ root: [[...standing.studs, ...eyes].flat(), 4] }), looks.stud);
  studs.frustumCulled = false;
  scene.add(studs);
  const pieces = new Map();
  for (const one of growing) {
    const key = one.near < 1 ? `small ${Math.floor(one.i / 20)}` : `tall ${Math.floor(one.x / 160)} ${Math.floor(one.z / 160)}`;
    pieces.set(key, [...(pieces.get(key) ?? []), one]);
  }
  const small = [];
  for (const [key, list] of pieces) {
    const made = manyOf(STANDING, { root: [list.flatMap(({ x, y, z, tall }) => [x, y, z, tall]), 4], sort: [list.flatMap(({ kind, which, dim, near }) => [plates.layerOf(kind, which), kind !== "sheep" && Math.abs(which) % 3 === 1 ? 1 : 0, dim, near]), 4] });
    const mesh = add(bounded(made, list.flatMap(({ x, y, z }) => [x, y, z]), 16), looks.leaf, 0, true);
    if (key.startsWith("small")) small.push(mesh);
  }

  // And the forest, if it's in one.
  const woods = hasWoods(road) ? await createWoods({ road, scene, gl, u, add, dress, keep, shapeOf, bounded, breathe }) : null;
  if (woods) {
    built.layers.enable(2);
    if (land.made) u.glade.value.set(0, 0, -999, 0);
    const clear = land.made ? [0] : road.beside.flatMap((kind, i) => (kind === "open" ? [i] : []));
    const { x, z } = land.placeAt(((clear[0] + clear[clear.length - 1] + 1) / 2) * SEG);
    if (!land.made) u.glade.value.set(x, z, ((clear.length * SEG) / 2) * 0.55, 0);
  }

  const field = open ? await createField({ road, land, u, add, dress, keep, plain, solid, shapeOf, manyOf, looks, breathe, wires, studs }) : null;
  if (field) standing.lights.push(...field.lights);
  const mountain = peak ? await createPeak({ road, land, u, add, dress, solid, shapeOf, manyOf, bounded, looks, breathe, wires, studs }) : null;
  if (mountain) { standing.lights.push(...mountain.lights); u.tarn.value.set(peak.tarn.x, peak.tarn.z, peak.tarn.room, land.water); }

  const extra = land.made ? await createMade({ road, land, u, add, dress, solid, shapeOf, manyOf, bounded, looks, breathe, wires, studs }) : null;
  if (extra) standing.lights.push(...extra.lights);

  const glowList = [...standing.pile.glows, ...(extra?.glows ?? []), ...(field?.glows ?? []), ...(mountain?.glows ?? [])];
  add(manyOf(MIDDLE, { root: [glowList.flatMap(([x, y, z, size]) => [x, y, z, size]), 4], sort: [glowList.flatMap(([, , , , much, most]) => [much, most]), 2] }), looks.glow, 6).layers.enable(1);
  add(manyOf(STANDING, { root: [Array.from({ length: road.count / 2 + beyondOf(road) }, (_, n) => { const { x, y, z } = land.placeAt((n * 2 - beyondOf(road)) * SEG); return [x, y, z, (n * 0.61803) % 1]; }).flat(), 4] }), looks.banks, 5).name = "banks";
  // The lighthouse's beams, the light in the top of it, and the sea breaking on whatever's in its way.
  const { beacon } = standing;
  const flare = beacon ? add(manyOf(MIDDLE, { root: [[beacon.x, beacon.y, beacon.z, 8], 4], sort: [[0.5, 300], 2] }), looks.glow, 6) : null;
  if (beacon) {
    u.lantern.value.set(beacon.x, beacon.y, beacon.z, 1);
    const beams = [1, -1].map((side) => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, y]) => [x, y, side])).flat();
    add(shapeOf({ corner: [beams.flatMap(([x, y]) => [x, y]), 2], side: [beams.map(([, , side]) => side), 1] }, [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]), looks.beam, 6);
  }
  let spray = null;
  if (shore) {
    const throws = [];
    shore.feet.forEach(({ x, z, round, n }) => { for (let k = 0; k < 6; k += 1) { const turn = NOISE[(n * 7 + k) & 4095] * 6.3; throws.push([x + Math.cos(turn) * round * 0.8, SEA, z + Math.sin(turn) * round * 0.8, NOISE[(n + k * 31) & 4095]]); } });
    for (let i = 0; i < road.count; i += 2) for (const which of [0, 1]) {
      if (!road.sea[which][i] || shore.beach[i] > 0.5 || road.beside[i] === "bridge") continue;
      // Out from the road until there's water.
      for (let out = 0; out < 60; out += 1.5) {
        const { x, z } = land.placeAt(i * SEG, (which ? 1 : -1) * (EDGE + 0.8 + out));
        if (land.groundAt(x, z).y > SEA - 0.4) continue;
        throws.push([x, SEA, z, NOISE[(i * 17) & 4095]]);
        break;
      }
    }
    spray = add(manyOf(MIDDLE, { root: [throws.flat(), 4] }), looks.spray, 5);
    const shown = [...standing.lights].filter((light) => land.made || land.groundAt(light[0], light[2]).i * SEG < 230 || land.groundAt(light[0], light[2]).i * SEG > road.length - 240);
    // The ones nearest the water are what it gives back.
    shown.map((light) => [Math.min(...shore.homes.length ? [land.groundAt(light[0], light[2]).shore] : [0]), light]).sort((a, b) => a[0] - b[0]).slice(0, 12).forEach(([, [x, y, z, much]], n) => u.harbour.value[n].set(x, y + 0.6, z, much * 1.5));
  }
  // Smoke from the cabin, going straight up, and what the tyres leave in the wet.
  const puffs = standing.smoke.flatMap(([x, y, z]) => Array.from({ length: 9 }, (_, k) => [x, y + k * 0.75, z, k]));
  const smoke = add(manyOf(MIDDLE, { root: [puffs.flatMap(([x, y, z, k]) => [x, y, z, 0.5 + k * 0.13]), 4], sort: [puffs.flatMap(([, , , k]) => [0.12 * (1 - k / 9), 200]), 2] }), looks.glow, 6);
  const markShape = shapeOf({ place: [new Float32Array(MARKS * 12), 3], much: [new Float32Array(MARKS * 4), 1] }, Array.from({ length: MARKS - 1 }, (_, n) => [0, 2].flatMap((k) => { const at = n * 4 + k; return [at, at + 1, at + 5, at, at + 5, at + 4]; })).flat());
  const marked = add(markShape, looks.mark, 4);
  const bank = scene.getObjectByName("banks");
  const some = (n) => { const h = Math.sin(n * 12.9898) * 43758.5453; return h - Math.floor(h); };
  const falling = add(manyOf([-1, 0, 1, 0, 1, 1, -1, 1], { seed: [Array.from({ length: 2600 * 4 }, (_, n) => some(n + 1)), 4] }), looks.falling, 8);
  add(shapeOf({ corner: [SQUARE, 2] }, [0, 1, 2, 0, 2, 3]), looks.sky, 3);
  // The stars, and the windows of the town across the valley.
  const stars = new T.Points(shapeOf({ root: [[...STARS.flatMap(([turn, up, bright]) => [turn, 0.335 * (1 - (0.01 + up * 0.84)), bright]), ...LIGHTS.filter(([turn]) => !peak && !road.endless && (!shore || toSea(turn) < 0.05)).flatMap(([turn, up, big]) => [turn, up / 215, -big])], 3] }), looks.star);
  Object.assign(stars, { frustumCulled: false, renderOrder: 4 });
  scene.add(stars);

  // Cars, and the lamps of a job: painted as they always were, on a card of their own, and stood where they are.
  const cards = [];
  const cardAt = (n) => {
    if (cards[n]) return cards[n];
    const own = { picture: { value: null }, dots: { value: new T.Vector2() }, box: { value: new T.Vector4() }, flatAt: { value: 0 }, share: { value: 1 } };
    const look = keep(material(PAINTED, { uniforms: { ...u, ...own }, ...LAID_OVER, depthTest: true }));
    cards[n] = { own, light: null, mesh: add(shapeOf({ corner: [SQUARE, 2] }, [0, 1, 2, 0, 2, 3]), look, 7) };
    return cards[n];
  };
  const callGlow = add(manyOf(MIDDLE, { root: [new Float32Array(24), 4], sort: [new Float32Array(12), 2] }), looks.glow, 6);
  const callMade = add(shapeOf({ place: [[0, 0, 0], 3], normal: [[0, 0, 0], 3], lay: [[0, 0], 2], sort: [[0, 0, 0], 3] }), looks.made);
  let called = null;

  const target = keep(new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true, samples: 4, generateMipmaps: false }));
  const lastUniforms = { picture: { value: target.texture }, over: { value: null }, size: u.size, horizon: u.horizon, wet: u.wet, tick: u.tick, g: u.g, tones: { value: TONES }, covered: { value: 0 } };
  const flat = new T.Scene();
  const lastMesh = new T.Mesh(keep(shapeOf({ corner: [SQUARE, 2] }, [0, 1, 2, 0, 2, 3])), keep(material(LAST, { uniforms: lastUniforms, depthTest: false, depthWrite: false })));
  lastMesh.frustumCulled = false;
  lastMesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
  flat.add(lastMesh);
  let over = null; // what's painted over the whole picture: the dashboard, or the bonnet
  let overTexture = null;
  let size = "";
  let lastTick = -9;

  await breathe();
  await gl.compileAsync(scene, cam);
  woods?.bake();
  await breathe();

  const projection = new T.Matrix4();
  const [mirrors, over180, through] = [[], new T.Matrix4(), new T.Camera()];
  through.matrixAutoUpdate = false;
  through.layers.set(1);
  const looking = new T.Matrix4();
  const post = { a: (FAR + NEAR) / (FAR - NEAR), b: (-2 * FAR * NEAR) / (FAR - NEAR) };

  function draw({ width, height, drive, camera, look }) {
    const { view = "behind", still = false, radio = null, others = [], shown = "all", call = null, reading = null, part = 0, unlit = false } = look; // `part` is how much of the next step has gone by, and `unlit` when the lighthouse is dark
    const own = findRoad(drive.road);
    const [inside, bonnet] = [view === "inside", view === "bonnet"];
    const riding = inside || bonnet;
    const out = view === "out"; // pulled over, and a few steps back from it, or wherever `stand` says
    const { round: outRound, back: outBack, up: outUp, aside: outAside, blinks } = { ...PULLED_OVER, ...look.stand };
    const car = carOf(drive.car);
    const speed = speedOf(drive);
    const tick = still ? 0 : drive.ticks + (look.tick ?? 0);
    const air = lightened(roadAir(camera.air), still ? 0 : flashAt(drive.ticks, camera.air));
    const seen = camera.around;
    const facing = facingOf(drive);
    const spot = homeward(own, { at: drive.at, across: drive.across, facing });
    const flip = own.back ? Math.PI : 0;
    if (road.endless) {
      spot.at = ((spot.at % road.length) + road.length) % road.length; // the stretch you're on is always the one in the middle
      const pools = road.puddles.map((pool) => [Math.abs(nearestTo(road, pool.at, spot.at) - spot.at), pool]).sort((a, b) => a[0] - b[0]).slice(0, u.pools.value.length);
      pools.forEach(([, pool], n) => u.pools.value[n].set(pool.at, pool.across, pool.long, pool.wide));
    }
    const here = land.placeAt(spot.at, spot.across);
    const strayed = open ? astray(spot.across) : 0; // off the road altogether, it's the ground that says how high you are
    if (strayed) here.y = mix(here.y, land.groundAt(here.x, here.z).y, strayed);
    const heading = here.h + spot.facing;

    const g = Math.max(1, Math.sqrt((width * height) / 57600));
    const wide = g * Math.min(1.25, Math.sqrt(width / g / 320), (height / g / 180) * 1.05);
    const slim = height > width * 0.9;
    const reach = out ? 293 * (slim ? 0.94 : 1.02) * Math.min(width / 320, height / 180) : (riding ? 186 : 174 - (still ? 0 : Math.min(26, speed * 0.5))) * wide;
    const shake = NOISE[(drive.ticks * 157) & 4095] - 0.5;
    const jolt = g * camera.shake * shake;
    const share = riding ? 0.385 + (bonnet ? clamp((height / width - 1) * 0.25, 0, 0.14) : 0) : 0.4 + clamp((height / width - 1) * 0.17, 0, 0.14) - (shown === "all" ? clamp(stripTall(g) / height - 0.14, 0, 0.1) : 0);
    let horizon = height * share + clamp(seen.slope * reach * 0.8, -26 * g, 26 * g) + (riding ? camera.pitch * reach : 0) + jolt;

    if (out) horizon = height * (slim ? 0.8 : 0.84) - (outUp * reach) / outBack;

    // Where you're looking from. Behind the car, it's as far back as there's room for, and higher the less there is.
    const seat = bonnet ? seatOver(drive.car) : null;
    const behind = behindOf(car);
    const turn = riding ? heading : out ? heading + outRound : here.h + flip + seen.yaw;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    let back = inside ? 0 : bonnet ? seat.back : behind;
    let up = inside ? car.eye : bonnet ? seat.up : 2.3 + clamp((car.tall - 1.46) * 0.75, 0, 0.6);
    const [carSin, carCos] = [Math.sin(heading), Math.cos(heading)];
    let [ex, ez] = [here.x - back * sin - (inside ? 0.3 * carCos : 0), here.z - back * cos + (inside ? 0.3 * carSin : 0)];
    let base = here.y;
    u.cut.value = u.inHill.value = u.backed.value.w = 0;
    if (out) {
      const aside = slim ? 0 : (outAside * width * outBack) / reach;
      [back, up] = [outBack, outUp];
      [ex, ez] = [here.x - back * sin + aside * cos, here.z - back * cos - aside * sin];
      u.cut.value = back - 3.4; // nothing between you and the car
    } else if (!riding) {
      // It never climbs onto what's behind you: whatever of it would be in the way isn't drawn. Only houses are kept out of.
      const off = -back * Math.sin(turn - here.h); // how far across the road that puts it
      const which = off > 0 ? 1 : 0;
      const by = land.round(Math.floor(spot.at / SEG));
      const wall = road.beside[by] === "houses" ? EDGE + 2.9 : streets ? (lineAt(road, which, by) ?? 99) - 0.35 : null;
      const room = wall ? wall - (off > 0 ? spot.across : -spot.across) : behind;
      const most = clamp(room / Math.max(0.05, Math.abs(off) / back), LEAST, behind);
      back = seen.room = seen.room === undefined || still ? most : seen.room + (most - seen.room) * 0.12;
      up += (behind - back) * 0.12;
      [ex, ez] = [here.x - back * sin, here.z - back * cos];
      const under = land.groundAt(ex, ez);
      base = strayed ? here.y : Math.max(land.placeAt(spot.at - back * Math.cos(turn - here.h), 0).y, here.y - 0.3);
      const was = seen.base ?? base;
      base = seen.base = was + clamp(base - was, -0.25, 0.25) + (Math.abs(base - was) > 6 ? base - was : 0);
      if (wall && streets && (ex - here.x) * Math.cos(here.h) * (which ? 1 : -1) - (ez - here.z) * Math.sin(here.h) * (which ? 1 : -1) > room - 0.2) {
        // Backed up to a building: none of it's drawn that would be between you and the car.
        const side = which ? 1 : -1;
        const at = land.placeAt(spot.at, side * (wall + 0.35));
        u.backed.value.set(side * at.cos, -side * at.sin, side * (at.x * at.cos - at.z * at.sin), 1);
        u.cut.value = back - 2.3;
      } else if (under.out > -0.6) {
        u.cut.value = back - 2.3;
        u.inHill.value = Math.max(under.y, land.banks[which][under.i] > 0.4 ? here.y + land.banks[which][under.i] : -99) > base + up - 1 ? 1 : 0;
      }
      if (streets && !u.cut.value) u.cut.value = 1.6; // you might be looking from inside the telephone box, or a lamp post
      const normal = (2.3 + clamp((car.tall - 1.46) * 0.75, 0, 0.6)) / (behind - TAIL);
      const now = (base + up - here.y) / (back - TAIL);
      if (now > normal) horizon -= (now - normal) * reach * 0.9; // however high up it is, the car stays where it was in the picture
    }
    if (riding) up += camera.heave ?? 0; // you rise and fall with the car
    const eyeUp = base + up;

    u.eye.value.set(ex, eyeUp, ez);
    // Straight ahead is never tipped up or down: the horizon's moved instead, so what's upright stays upright.
    projection.set((2 * reach) / width, 0, 0, 0, 0, (2 * reach) / height, 1 - (2 * horizon) / height, 0, 0, 0, post.a, post.b, 0, 0, 1, 0);
    looking.set(cos, 0, -sin, -(ex * cos - ez * sin), 0, 1, 0, -eyeUp, sin, 0, cos, -(ex * sin + ez * cos), 0, 0, 0, 1);
    u.seen.value.multiplyMatrices(projection, looking);
    // For leaving out what can't be seen: three looks along the other way, so it's told the whole of it at once.
    cam.projectionMatrix.copy(u.seen.value);
    cam.projectionMatrixInverse.copy(u.seen.value).invert();
    u.car.value.set(here.x, here.y, here.z);
    u.way.value.set(carSin, carCos);
    u.incline.value = slopeAt(road, spot.at) * Math.cos(spot.facing) * (1 - strayed);
    u.lampOn.value.set(drive.lamps[0] ? 1 : 0, drive.lamps[1] ? 1 : 0);
    [u.beamed.value, u.spreadBy.value, u.row.value] = [car.beam, car.spread, car.row ?? 0];
    u.dark.value = air.dark + air.eyes; // what you make out with no lamp at all
    for (const key of ["haze", "clear", "snow", "wet", "low", "moon", "stars", "sun", "sunUp", "rain"]) u[key].value = air[key];
    if ((open || peak || road.endless) && air.clear > 90) u.clear.value *= peak ? 2.4 : 1.7; // there's nothing in the way, so you see a good deal further
    u.topLight.value = air.top;
    u.lit.value = air.lit;
    u.sunAt.value = road.sunset && air.sunAt > 3 ? road.sunset : air.sunAt;
    u.tick.value = still ? 0 : tick + part;
    u.g.value = g;
    u.size.value.set(width, height);
    [u.reach.value, u.horizon.value, u.facing.value, u.calm.value] = [reach, horizon, turn, still ? 1 : 0];
    u.wind.value = windAt(tick, air);
    u.blink.value = still || tick % 100 < 60 ? 1 : 0;
    const turnover = Math.abs(air.sunUp * 2 - 1);
    [u.shine.value, u.shineAt.value] = air.sunUp > 0.5 ? [Math.min(1, air.sun * 3) * turnover, u.sunAt.value] : [air.moon * 0.75 * turnover, MOON];
    // The lamps nearest you.
    const near = standing.lights.map((light) => [(light[0] - here.x) ** 2 + (light[2] - here.z) ** 2, light]).sort((a, b) => a[0] - b[0]);
    u.lights.value.forEach((light, n) => {
      const [lx, ly, lz, much, fire] = near[n]?.[1] ?? [0, 0, 0, 0];
      light.set(lx, ly, lz, fire && !still ? much * (0.88 + Math.sin(tick * 0.21) * 0.08 + Math.sin(tick * 0.131 + 2) * 0.08) : much);
    });
    const passing = Math.min(1, along(road, road.lamplit[0], spot.at) + along(road, road.lamplit[1], spot.at));

    // The mill goes round all night.
    for (const { x, y, z, h, mesh, from } of wheels) {
      mesh.visible = Math.hypot(x - ex, z - ez) < 400;
      if (!mesh.visible) continue;
      const [place, normal] = [mesh.geometry.getAttribute("place"), mesh.geometry.getAttribute("normal")];
      const [s, c, hs, hc] = [Math.sin(tick * 0.0063), Math.cos(tick * 0.0063), Math.sin(h), Math.cos(h)];
      for (const [to, list, moved] of [[place, from.place, 1], [normal, from.normal, 0]]) for (let n = 0; n < list.length; n += 3) {
        const [a, b, d] = [list[n], list[n + 1] * c - list[n + 2] * s, list[n + 1] * s + list[n + 2] * c];
        to.array[n] = a * hc + d * hs + x * moved;
        to.array[n + 1] = b + y * moved;
        to.array[n + 2] = -a * hs + d * hc + z * moved;
      }
      place.needsUpdate = normal.needsUpdate = true;
    }
    if (shore) {
      u.swell.value = (air.clear < 90 ? 0.4 : 0.62) + Math.min(1.1, air.rain * 0.42) + air.snow * 0.15;
      spray.visible = !still && u.swell.value > 0.8;
    }
    if (beacon) {
      u.lantern.value.w = unlit ? 0 : 1;
      flare.visible = !unlit;
      const round = tick * 0.02;
      u.sweep.value.set(Math.cos(round), Math.sin(round));
      // For a moment it's looking straight at you.
      const [dx, dz] = [ex - beacon.x, ez - beacon.z];
      const met = Math.abs(dx * Math.cos(round) + dz * Math.sin(round)) / (Math.hypot(dx, dz) || 1);
      const sort = flare.geometry.getAttribute("sort");
      sort.array[0] = 0.42 + 0.5 * met ** 60;
      flare.geometry.getAttribute("root").array[3] = 6 + 9 * met ** 60;
      sort.needsUpdate = flare.geometry.getAttribute("root").needsUpdate = true;
    }
    const drift = smoke.geometry.getAttribute("root");
    puffs.forEach(([x, , , k], n) => { drift.array[n * 4] = x + Math.sin(k * 0.9 + tick * 0.012) * k * 0.12; });
    drift.needsUpdate = true;
    drawMarks(seen.marks ?? [], air.wet > 0.3, spot.at);
    const down = drive.fallen;
    field?.now({ tick, air, unlit, down, x: ex, z: ez });
    mountain?.now({ tick, still, unlit, x: ex, z: ez });
    extra?.now({ tick, still, unlit, x: ex, z: ez });
    if (land.made) u.leafHere.value += ((road.beside[land.round(Math.floor(spot.at / SEG))] === "wood" ? 1 : 0) - u.leafHere.value) * (still || drive.ticks !== lastTick + 1 ? 1 : 0.04);
    lastTick = drive.ticks;
    if (down.join() !== fallen) {
      fallen = down.join();
      const pile = postsOn(land, standing.posts, down);
      posts.geometry.dispose();
      posts.geometry = solid(pile);
    }
    for (const mesh of small) mesh.visible = mesh.geometry.boundingSphere.center.distanceToSquared(u.eye.value) < (125 + mesh.geometry.boundingSphere.radius) ** 2;
    falling.visible = !still && (air.rain > 0.05 || air.snow > 0.05);
    u.many.value = air.snow > air.rain ? air.snow * 0.8 : Math.min(1, 0.62 * air.rain);
    u.inside.value = inside ? 1 : 0;
    const [vx, vz] = [(drive.ahead * carSin + drive.side * carCos) , (drive.ahead * carCos - drive.side * carSin)];
    u.moving.value.set(vx, 0, vz);
    bank.visible = air.clear < 95 || air.snow > 0.05;

    // ---- whoever's on the road with you, and you
    let used = 0;
    const eye = { middle: width / 2, horizon, reach, up: eyeUp, g };
    /** Paints something `about` metres round a place on a card of its own. `most` is as big as the card gets. */
    const paint = (place, round, deep, how, much = 1) => {
      const [dx, dz] = [place.x - ex, place.z - ez];
      const [x, z] = [dx * cos - dz * sin, dx * sin + dz * cos];
      if (z < 0.9) return;
      const metre = reach / Math.max(0.8, z - round * 0.4);
      const [mx0, my0] = [eye.middle + (x * reach) / z, horizon + ((eyeUp - place.y) * reach) / z];
      const box = [Math.floor(mx0 - round * metre), Math.floor(my0 - (round * 0.62 + 0.6) * metre), Math.ceil(mx0 + round * metre), Math.ceil(my0 + round * 0.62 * metre)];
      const [x0, y0, x1, y1] = [Math.max(0, box[0]), Math.max(0, box[1]), Math.min(width, box[2]), Math.min(height, box[3])];
      if (x1 - x0 < 1 || y1 - y0 < 1) return;
      const card = cardAt(used);
      used += 1;
      const [w, h] = [Math.ceil((x1 - x0) / 32) * 32, Math.ceil((y1 - y0) / 32) * 32];
      if (!card.light || card.light.width !== w || card.light.height !== h) {
        card.own.picture.value?.dispose();
        card.light = new Light(w, h);
        card.own.picture.value = plain(card.light.level, w, h);
        card.own.dots.value.set(w, h);
      }
      card.light.level.fill(NOTHING);
      how(card.light, { ...eye, middle: eye.middle - x0, horizon: horizon - y0 }, x, z);
      card.own.picture.value.needsUpdate = true;
      card.own.box.value.set(x0, y0, w, h);
      const w0 = Math.max(0.5, z - deep);
      card.own.flatAt.value = post.a + post.b / w0;
      card.own.share.value = much;
      card.mesh.visible = true;
      card.mesh.renderOrder = 7 + 1 / (1 + z);
    };
    u.others.value.forEach((light) => light.set(0, 0, 0, 0));
    const about2 = others.map((one) => {
      const there = homeward(own, one);
      const place = land.placeAt(nearestTo(road, there.at, spot.at), there.across);
      return { one, place, heading: place.h + there.facing, away: Math.hypot(place.x - ex, place.z - ez) };
    }).filter(({ away }) => away < Math.min(520, air.clear * 3)).sort((a, b) => a.away - b.away);
    let n = 0;
    for (const { one, place, heading: way } of about2) {
      if (one.faint || n >= 6) continue;
      u.others.value[n].set(place.x, place.y, place.z, 0.75);
      u.otherWays.value[n].set(Math.sin(way), Math.cos(way), 0, 0);
      n += 1;
    }
    for (const { one, place, heading: way, away } of about2) {
      const kind = carOf(one.car);
      paint(place, 3.3, 1.6, (p, from, x, z) => {
        const lamp = lampsOn(place);
        drawBody(p, one.car, from, { x, z, ground: place.y, yaw: way - turn, roll: 0, pitch: 0, steer: 0, light: 0.4 + lamp * 0.5 + u.dark.value * 0.4, braking: Boolean(one.braking), reversing: false });
        if (!one.name) return;
        const words = one.name.toUpperCase().slice(0, 12);
        const [wx, wy] = [Math.round(from.middle + (x * reach) / z - words.length * 2), Math.round(from.horizon + ((eyeUp - place.y - kind.tall - 0.45) * reach) / z - 5)];
        p.rect(wx - 2, wy - 2, words.length * 4 + 3, 9, 0.02);
        p.text(wx, wy, words, 0.95);
      }, one.faint ? 0.5 : 0.25 + Math.exp(-away / (air.clear * 1.6)) * 0.75);
    }
    const light = 0.44 + Math.min(0.5, air.dark * 0.6) + passing * 0.4;
    if (!riding) paint(here, 3.7, 2.7, (p, from, x, z) => {
      const pose = out ? { x, z, ground: here.y, yaw: about(heading - turn), roll: 0, pitch: 0, steer: 0, light: 0.42, fine: g > 2, words: g > 2 ? plateFor(car.name) : "", soft: true } : { x, z, ground: here.y, yaw: about(heading - turn), roll: camera.roll, pitch: camera.pitch, heave: camera.heave ?? 0, steer: drive.wheel, light, braking: drive.braking && drive.moved, reversing: drive.ahead < -0.3, tick: still ? null : drive.ticks, fine: g > 2, words: g > 2 ? plateFor(car.name) : "" };
      const mine = { car: drive.car, x, z, yaw: pose.yaw, up: eyeUp - here.y };
      if (out) shadeUnder(p, from, mine);
      else drawSpray(p, from, pose, drive, tick, air);
      drawBody(p, drive.car, from, pose);
      if (out && blinks && blinking(look.tick ?? 0, still)) drawHazards(p, from, mine);
      if (air.wet > 0.3) drawShine(p, from, pose, tick, Math.min(1.2, air.wet));
    });
    for (let k = used; k < cards.length; k += 1) if (cards[k]) cards[k].mesh.visible = false;

    // Where a job goes next.
    const lamps = call ? Object.entries(call.set).flatMap(([i, all]) => all.map(({ out }) => ({ at: i * SEG, out }))) : [];
    const key = lamps.map(({ at, out }) => `${at} ${out}`).join();
    if (key !== called) {
      called = key;
      const pile = callsOn(land, own, lamps);
      callMade.geometry.dispose();
      callMade.geometry = solid(pile);
      const [root, sort] = [callGlow.geometry.getAttribute("root"), callGlow.geometry.getAttribute("sort")];
      root.array.fill(0);
      sort.array.fill(0);
      pile.glows.slice(0, 6).forEach(([x, y, z, r, much, most], k) => { root.array.set([x, y, z, r], k * 4); sort.array.set([much, most], k * 2); });
      root.needsUpdate = sort.needsUpdate = true;
      callGlow.visible = callMade.visible = pile.place.length > 0;
    }

    // ---- whatever's painted over it all
    const covered = riding || shown !== "nothing" || air.flash > 0.5;
    if (!over || over.width !== width || over.height !== height) {
      overTexture?.dispose();
      over = new Light(width, height);
      overTexture = plain(over.level, width, height);
      lastUniforms.over.value = overTexture;
    }
    if (covered) {
      over.level.fill(NOTHING);
      if (air.flash > 0.5 && !still) drawBolt(over, eye, drive.ticks);
      if (inside) drawInside(over, drive, { radio, still, passing, air });
      else {
        if (bonnet) drawBody(over, drive.car, { ...eye, horizon: height * share + jolt * 0.5, up: seat.up }, { x: 0, z: seat.back, ground: 0, yaw: 0, roll: 0, pitch: 0, steer: 0, light: Math.min(0.7, air.dark * 0.7 + air.moon * 0.06) + passing * 0.5 - 0.05, over: seat.back, tick: still ? null : drive.ticks });
        if (shown !== "nothing") drawStrip(over, drive, { speed: milesAnHour(drive), flag: call?.at, reading: reading ?? [(drive.travelled / 1609.3).toFixed(1).padStart(4, "0"), "miles"], only: shown === "speed", g });
      }
      overTexture.needsUpdate = true;
    }
    lastUniforms.covered.value = covered ? 1 : 0;

    if (size !== `${width} ${height}`) {
      size = `${width} ${height}`;
      gl.setPixelRatio(1);
      gl.setSize(width, height, false);
      target.setSize(width, height);
    }
    if (streets) drawMirrors({ ...here, i: Math.floor(spot.at / SEG) }, eyeUp, width, height, air);
    if (woods) woods.cast(woods.follow(ex, ez));
    gl.setRenderTarget(target);
    gl.clear(true, true, false);
    gl.render(scene, cam);
    gl.setRenderTarget(null);
    gl.render(flat, cam);
    return canvas;
  }
  /** The town upside down, for what's wet to give back: once as the street sees it, and once as the canal does. */
  function drawMirrors(here, eyeUp, width, height, air) {
    const near = Boolean(land.canal) && land.canal.shoreAt(u.eye.value.x, u.eye.value.z) < Math.min(170, air.clear * 2.5);
    const about3 = land.made ? [-8, -3, 0, 3, 8, 14].some((by) => pavedAt(road, land.round(here.i + by))) : true;
    u.mirrored.value.set(air.wet > 0.2 && about3 ? 1 : 0, near ? 1 : 0);
    const [straight, cutAt] = [u.seen.value.clone(), u.cut.value];
    for (const [n, level, wanted] of [[0, here.y, u.mirrored.value.x], [1, land.canal?.level, near]]) {
      if (!wanted) continue;
      const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)];
      mirrors[n] ??= keep(new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, generateMipmaps: false }));
      if (mirrors[n].width !== w || mirrors[n].height !== h) mirrors[n].setSize(w, h);
      u.seen.value.copy(straight).multiply(over180.set(1, 0, 0, 0, 0, -1, 0, 2 * level, 0, 0, 1, 0, 0, 0, 0, 1));
      u.eye.value.y = 2 * level - eyeUp;
      u.cut.value = 0;
      through.projectionMatrix.copy(u.seen.value);
      through.projectionMatrixInverse.copy(u.seen.value).invert();
      u.mirror.value = u.mirror2.value = null;
      gl.setRenderTarget(mirrors[n]);
      gl.setClearColor(0x000000, 0);
      gl.clear(true, true, false);
      gl.render(scene, through);
    }
    gl.setClearColor(0x000000, 1);
    u.seen.value.copy(straight);
    u.eye.value.y = eyeUp;
    u.cut.value = cutAt;
    [u.mirror.value, u.mirror2.value] = [mirrors[0]?.texture ?? null, mirrors[1]?.texture ?? null];
  }
  function drawMarks(marks, wet, here) {
    marked.visible = wet && marks.length > 1;
    if (!marked.visible) return;
    const [place, much] = [markShape.getAttribute("place"), markShape.getAttribute("much")];
    marks.forEach(([at, across, way, on], n) => {
      for (const [k, wheel] of [-0.75, -0.57, 0.57, 0.75].entries()) {
        const { x, y, z } = land.placeAt(nearestTo(road, at, here) - wheel * Math.sin(way), across + wheel * Math.cos(way));
        place.array.set([x, y + 0.015, z], (n * 4 + k) * 3);
        much.array[n * 4 + k] = on;
      }
    });
    markShape.setDrawRange(0, (marks.length - 1) * 12);
    place.needsUpdate = much.needsUpdate = true;
  }
  /** How much of your own lamps falls on somebody, near enough. */
  function lampsOn(place) {
    const [dx, dz] = [place.x - u.car.value.x, place.z - u.car.value.z];
    const away = dx * u.way.value.x + dz * u.way.value.y - 1.6;
    if (away < 0) return 0;
    const side = dx * u.way.value.y - dz * u.way.value.x;
    return Math.min(1.2, (u.lampOn.value.x + u.lampOn.value.y) * 1.3 * Math.exp(-away / 52) * Math.exp(-((side / (3 + away * 0.29)) ** 2)) * u.beamed.value);
  }
  return {
    canvas, draw, land,
    close() {
      for (const one of kept) one.dispose();
      for (const { own } of cards) own.picture.value?.dispose();
      for (const mesh of [posts, callMade, wires, studs, stars]) mesh.geometry.dispose();
      overTexture?.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}

/** Who's looking out at you from between the trees, mostly where it's darkest: two eyes each, and when you look again they've gone. */
function watching(road, land) {
  const list = [];
  for (let i = 0; i < road.count; i += 1) for (const side of [-1, 1]) {
    if (road.beside[i] !== "wood" || NOISE[(i * 53 + side * 11 + 99) & 4095] > (road.woods[i] === "dark" ? 0.3 : 0.05)) continue;
    const { x, z } = land.placeAt(i * SEG, side * (13 + NOISE[(i * 7 + side) & 4095] * 9));
    const up = 0.35 + NOISE[(i * 13 + side) & 4095] ** 2 * 1.4;
    for (const out of [-1, 1]) list.push([x, land.groundAt(x, z).y + up, z, 30 + out * (0.03 + up * 0.03)]);
  }
  return list;
}
/** The work lamps set down for a job. */
function callsOn(land, road, lamps) {
  const pile = postsOn(land, [], []);
  for (const { at, out } of lamps) {
    const there = homeward(road, { at, across: out + clamp(out / 4, -1, 1) * 1.6, facing: 0 });
    const { x, y, z, h } = land.placeAt(there.at, there.across);
    pile.stand(x, y, z, h);
    for (const [r, on] of [[-0.7, 0.3], [0.65, 0.3], [0, -0.7]]) pile.rod([0, 2.4, 0], [r, 0, on], 0.05, 0, 0.5, { sides: 6 });
    pile.box([-0.62, 0.62], [2.4, 3.3], [-0.3, 0.3], 9, 1.2);
    pile.glow([0, 2.8, 0], 9, 0.9, 190);
    pile.glow([0, 0.2, 0], 3, 0.3, 120);
  }
  return pile;
}
/** Lightning: the cloud it comes out of, and the bolt with its branches. */
function drawBolt(p, { horizon, g }, ticks) {
  const bolt = lightningAt(ticks);
  if (!bolt || bolt.since >= 9) return;
  const { since, place } = bolt;
  const from = p.width * (0.5 + (place - 0.5) * 0.8);
  const fade = since < 3 ? 1 : 1 - (since - 2) / 8;
  const some = (a, b) => NOISE[(Math.floor(a) * 157 + Math.floor(b) * 2713) & 4095];
  p.glow(from, horizon * 0.12, 90 * g, 0.5 * fade);
  const fork = (x, y, to, lean, thick) => {
    let [left, turn] = [x, 0];
    for (let row = Math.floor(y); row < to; row += 1) {
      if (row % Math.max(2, Math.round(3 * g)) === 0) turn = (some(row, place * 999) - 0.5) * 3.4 + lean;
      left += turn;
      p.rect(left - thick / 2, row, Math.max(1, thick), 1, fade);
      if (thick > g && row > horizon * 0.2 && some(row, place * 777) > 1 - 0.05 / g) fork(left, row, Math.min(to * 0.92, row + horizon * 0.3), lean + (some(row, 5) > 0.5 ? 1.1 : -1.1), g * 0.6);
    }
  };
  fork(from, 0, horizon * 0.9, 0, 1.7 * g);
}
