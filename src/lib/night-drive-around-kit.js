// What every place you can look all round is made with: its shapes, its sheets of plants and stone, and what the graphics chip is told. No React.
import * as T from "three";
import { MOON, lumpsAt } from "./night-drive-far.js";
import { NOISE } from "./night-drive-land.js";
import { Light } from "./night-drive-light.js";
import { drawPlace } from "./night-drive-places.js";
import { plant, stoneSheets } from "./night-drive-scenery.js";

export const NOTHING = -100; // a dot nobody has painted: anything added to it is light laid on what's behind
export const material = ({ vertex, fragment }, more = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: vertex.startsWith("in ") ? `precision highp float;\n${vertex}` : vertex, fragmentShader: fragment, side: T.DoubleSide, ...more });
export const LAID_OVER = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
export function shapeOf(parts, index = null) {
  const made = new T.BufferGeometry();
  for (const [name, [list, size]] of Object.entries(parts)) made.setAttribute(name, new T.BufferAttribute(list instanceof Float32Array ? list : Float32Array.from(list), size));
  if (!made.getAttribute("position")) made.setAttribute("position", made.getAttribute("place") ?? made.getAttribute("root") ?? made.getAttribute("corner")); // how many there are is counted from this
  if (index) made.setIndex(new T.BufferAttribute(index instanceof Uint32Array ? index : Uint32Array.from(index), 1));
  return made;
}
/** The same small shape many times over, each with something of its own. */
export function manyOf(corners, own) {
  const made = new T.InstancedBufferGeometry();
  made.setAttribute("corner", new T.BufferAttribute(Float32Array.from(corners), 2));
  made.setIndex([0, 1, 2, 0, 2, 3]);
  for (const [name, [list, size]] of Object.entries(own)) made.setAttribute(name, new T.InstancedBufferAttribute(list instanceof Float32Array ? list : Float32Array.from(list), size));
  return made;
}
export const SQUARE = [0, 0, 1, 0, 1, 1, 0, 1];
export const STANDING = [-0.5, 0, 0.5, 0, 0.5, 1, -0.5, 1];
export const MIDDLE = [-1, -1, 1, -1, 1, 1, -1, 1];
/** Where a piece of the place is, so it's left out when it's out of sight. */
export function bounded(made, places, spare = 0) {
  const box = new T.Box3();
  for (let i = 0; i < places.length; i += 3) box.expandByPoint(new T.Vector3(places[i], places[i + 1], places[i + 2]));
  made.boundingSphere = box.getBoundingSphere(new T.Sphere());
  made.boundingSphere.radius += spare;
  return made;
}

const SHAPES = ["trail", "broadleaf", "conifer", "bush", "flowers", "grass", "fern"];
const PLATE = 144; // dots across a sheet, and with pines on one
const PINES = 262;
export const EYES = { sheep: { side: 0.6, up: 0.82, out: [-0.07, 0.08] }, deer: { side: 0.72, up: 1.77, out: [-0.06, 0.11] } };
/** Every plant and animal on a sheet each: how bright each dot is and whether there's one. */
export function platesOf(pines, animals = true) {
  const SHEET = pines ? PINES : PLATE;
  const kinds = pines ? [...SHAPES, "pine"] : SHAPES;
  const list = kinds.flatMap((kind) => [0, 1, 2, 3].map((n) => ({ kind, n, ...plant(kind, n, true)[0] })));
  if (animals) for (const [kind, tall] of [["sheep", 1.05], ["deer", 2.7]]) for (const turn of [-1, 1]) {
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
export function sheetsOf() {
  const { cut, wall } = stoneSheets();
  const data = new Uint8Array(256 * 128 * 2);
  [cut, wall].forEach(({ tones }, layer) => tones.forEach((tone, i) => { data[layer * 256 * 128 + i] = Math.min(255, tone * 255); }));
  const texture = new T.DataArrayTexture(data, 256, 128, 2);
  Object.assign(texture, { format: T.RedFormat, type: T.UnsignedByteType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.NearestFilter, generateMipmaps: true, anisotropy: 8, unpackAlignment: 1, needsUpdate: true });
  return texture;
}
export const plain = (data, width, height, more = {}) => Object.assign(new T.DataTexture(data, width, height, T.RedFormat, data instanceof Uint8Array ? T.UnsignedByteType : T.FloatType), { minFilter: T.NearestFilter, magFilter: T.NearestFilter, unpackAlignment: 1, needsUpdate: true, ...more });
/** How lumpy everything is: clouds, moss, and the worn places in paint. */
export function lumpOf() {
  const lump = new Uint8Array(1024 * 64);
  for (let y = 0; y < 64; y += 1) for (let x = 0; x < 1024; x += 1) lump[y * 1024 + x] = Math.round(lumpsAt(x, y) * 255);
  return lump;
}

/** What everything is told, before it's told anything. The rest is how it is in this place. */
export function toldOf(keep, { lump, plates, sheets, ridges, puddles = [], long = 0, endless = 0, tide = -99, mixed = 0 }) {
  return {
    seen: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, car: { value: new T.Vector3() }, way: { value: new T.Vector2() }, incline: { value: 0 }, lampOn: { value: new T.Vector2() }, beamed: { value: 1 }, spreadBy: { value: 1 }, row: { value: 0 },
    dark: { value: 0 }, haze: { value: 0 }, clear: { value: 400 }, snow: { value: 0 }, wet: { value: 0 }, low: { value: 0 }, topLight: { value: 0 }, moon: { value: 0 }, tick: { value: 0 }, g: { value: 1 },
    lights: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0)) }, moonWay: { value: new T.Vector2(Math.sin(MOON), Math.cos(MOON)) }, others: { value: Array.from({ length: 6 }, () => new T.Vector4()) }, otherWays: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
    noise: { value: keep(plain(NOISE, 64, 64)) }, lump: { value: keep(plain(lump, 1024, 64, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter })) },
    pools: { value: Array.from({ length: 12 }, (_, n) => { const pool = puddles[n]; return pool ? new T.Vector4(pool.at, pool.across, pool.long, pool.wide) : new T.Vector4(); }) }, longRoad: { value: long }, endless: { value: endless },
    sheets: { value: sheets }, plates: { value: plates.texture }, shapes: { value: plates.shapes }, litBy: { value: 1 }, inHill: { value: 0 }, cut: { value: 0 }, backed: { value: new T.Vector4() },
    size: { value: new T.Vector2(2, 2) }, reach: { value: 100 }, horizon: { value: 50 }, facing: { value: 0 },
    stars: { value: 0 }, sun: { value: 0 }, sunAt: { value: 0 }, sunUp: { value: 0 }, rain: { value: 0 }, moonAt: { value: MOON }, blink: { value: 1 }, wind: { value: 0 }, calm: { value: 0 },
    ridges: { value: keep(plain(ridges, 4096, 3)) },
    tide: { value: tide }, swell: { value: 0 }, lantern: { value: new T.Vector4(0, 0, 0, 0) }, sweep: { value: new T.Vector2(1, 0) },
    lit: { value: 0.6 }, towns: { value: null }, signs: { value: null }, mirror: { value: null }, mirror2: { value: null }, mirrored: { value: new T.Vector2() },
    depths: { value: null }, depthsAt: { value: new T.Vector4(0, 0, 1, 1) }, harbour: { value: Array.from({ length: 12 }, () => new T.Vector4(0, 0, 0, 0)) }, shine: { value: 0 }, shineAt: { value: 0 }, moving: { value: new T.Vector3() }, many: { value: 1 }, inside: { value: 0 },
    paved: { value: 0 }, slabAt: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, slabIs: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, calledAs: { value: Array.from({ length: 4 }, () => new T.Vector4()) }, glyphs: { value: null },
    peaked: { value: 0 }, tarn: { value: new T.Vector4(0, 0, 0, -99) }, mixed: { value: mixed }, leafHere: { value: 1 }, casting: { value: 0 }, baking: { value: 0 }, shaded: { value: 0 }, lampShade: { value: null }, moonShade: { value: null }, lampSees: { value: new T.Matrix4() }, moonSees: { value: new T.Matrix4() }, glade: { value: new T.Vector4(0, 0, -99, 0) },
  };
}
