// Puts the forest into a road you can look all round: the trees near you in the round, the rest as pictures taken of them,
// and the two shadows that fall through them, one from your own headlamps and one from the moon. No React.
import * as T from "three";
import { LEAF_SIZE, shapesOf, sprays, KINDS } from "./night-drive-trees.js";
import { COLUMNS, FAR_WOOD, GONE, VIEWS, WOOD } from "./night-drive-wood-surfaces.js";
import { MANY, growWoods, woodsOf } from "./night-drive-woods.js";

const CASTS = 2; // the layer of everything that throws a shadow
const CELL = 192; // dots to a picture of a tree
const [NEAR, FAR] = [0.35, 95]; // metres, for the headlamps
const [WIDE, TALL] = [1.5, 0.95]; // how far to the side and up they reach, for a metre on
const [ACROSS, DEEP] = [56, 90]; // and for the moon: half of what it covers, and how far up and down
const SQUARE = 16; // metres, for finding the trees near you

/** Call `bake` once, then `follow` and `cast` before each picture. `tools` are what the place itself is made with. */
export async function createWoods({ road, scene, gl, u, add, dress, keep, shapeOf, bounded, breathe }) {
  for (const planting = growWoods(road); !planting.next().done;) await breathe();
  const woods = woodsOf(road);
  await breathe();
  const all = [...woods.trees, ...woods.under].map((one) => ({ ...one, shape: KINDS.indexOf(one.kind) * MANY + one.which }));
  const shapes = shapesOf();
  await breathe();

  const leaves = sprays();
  const sheet = keep(new T.DataArrayTexture(leaves.data, LEAF_SIZE, LEAF_SIZE, leaves.layers));
  Object.assign(sheet, { format: T.RGFormat, type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, unpackAlignment: 1, anisotropy: 4, needsUpdate: true });
  const spreads = shapes.map(({ tall, wide }) => Math.max(tall, wide * 2) * 1.03);
  const rows = Math.ceil((shapes.length * VIEWS) / COLUMNS);
  const pictures = keep(new T.WebGLRenderTarget(COLUMNS * CELL, rows * CELL, { format: T.RGBAFormat, type: T.UnsignedByteType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: true }));
  Object.assign(u, { sprays: { value: sheet }, pictures: { value: null }, spreads: { value: spreads.map((size) => new T.Vector2(size, 0)) } });

  // ---- the ones near you
  const look = dress(WOOD, { alphaToCoverage: true });
  const many = shapes.map((shape, n) => {
    const made = new T.InstancedBufferGeometry();
    const plain = shapeOf({ place: [shape.place, 3], normal: [shape.normal, 3], lay: [shape.lay, 2], sort: [shape.sort, 3] }, shape.index);
    for (const [name, list] of Object.entries(plain.attributes)) made.setAttribute(name, list);
    made.setIndex(plain.index);
    const room = n < 6 * MANY ? 220 : 520;
    const [root, turned] = [4, 3].map((size) => new T.InstancedBufferAttribute(new Float32Array(room * size), size).setUsage(T.DynamicDrawUsage));
    made.setAttribute("root", root);
    made.setAttribute("turned", turned);
    made.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
    made.instanceCount = 0;
    const mesh = add(made, look);
    mesh.layers.enable(CASTS);
    return { made, root, turned, mesh, room };
  });
  const squares = new Map();
  for (const one of all) { const key = `${Math.floor(one.x / SQUARE)} ${Math.floor(one.z / SQUARE)}`; if (!squares.has(key)) squares.set(key, []); squares.get(key).push(one); }
  let stood = null;
  /** Stands the trees round this place, if it isn't where they were last stood round. Returns whether it did. */
  function follow(x, z) {
    if (stood && Math.hypot(stood[0] - x, stood[1] - z) < 1.5) return false;
    stood = [x, z];
    const used = many.map(() => 0);
    const reach = Math.ceil((GONE + 2) / SQUARE);
    const [a, b] = [Math.floor(x / SQUARE), Math.floor(z / SQUARE)];
    for (let i = a - reach; i <= a + reach; i += 1) for (let j = b - reach; j <= b + reach; j += 1) for (const one of squares.get(`${i} ${j}`) ?? []) {
      const { root, turned, room } = many[one.shape];
      const n = used[one.shape];
      if (n >= room || Math.hypot(one.x - x, one.z - z) > GONE + 2) continue;
      used[one.shape] += 1;
      root.array.set([one.x, one.y, one.z, one.size], n * 4);
      turned.array.set([Math.sin(one.turn), Math.cos(one.turn), one.tone], n * 3);
    }
    many.forEach(({ made, root, turned, mesh }, n) => { made.instanceCount = used[n]; mesh.visible = used[n] > 0; root.needsUpdate = turned.needsUpdate = true; });
    return true;
  }

  // ---- the rest of them
  const far = dress(FAR_WOOD, { alphaToCoverage: true });
  const pieces = new Map();
  for (const one of all) { const key = `${Math.floor(one.x / 70)} ${Math.floor(one.z / 70)}`; if (!pieces.has(key)) pieces.set(key, []); pieces.get(key).push(one); }
  const distant = [];
  for (const list of pieces.values()) {
    const made = new T.InstancedBufferGeometry();
    made.setAttribute("corner", new T.BufferAttribute(Float32Array.from([-1, 0, 1, 0, 1, 1, -1, 1]), 2));
    made.setAttribute("position", made.getAttribute("corner"));
    made.setIndex([0, 1, 2, 0, 2, 3]);
    made.setAttribute("root", new T.InstancedBufferAttribute(Float32Array.from(list.flatMap(({ x, y, z, size }) => [x, y, z, size])), 4));
    made.setAttribute("turned", new T.InstancedBufferAttribute(Float32Array.from(list.flatMap(({ turn, tone, shape }) => [Math.sin(turn), Math.cos(turn), tone, shape])), 4));
    distant.push(add(bounded(made, list.flatMap(({ x, y, z }) => [x, y + 8, z]), 17), far, 1, true));
  }

  const eyes = new T.Camera();
  eyes.matrixAutoUpdate = false;
  /** Draws into `target` as it's seen from somewhere else, and puts everything back as it was. */
  function from(target, sees, layer, change, then) {
    const kept = { seen: u.seen.value.clone(), eye: u.eye.value.clone(), cut: u.cut.value, shaded: u.shaded.value, maps: [u.lampShade.value, u.moonShade.value, u.pictures.value], visible: u.inHill.value };
    u.seen.value.copy(sees);
    u.cut.value = u.shaded.value = u.inHill.value = 0;
    u.lampShade.value = u.moonShade.value = u.pictures.value = null;
    change();
    eyes.layers.set(layer);
    eyes.projectionMatrix.copy(sees);
    eyes.projectionMatrixInverse.copy(sees).invert();
    gl.setRenderTarget(target);
    then();
    u.casting.value = u.baking.value = 0;
    u.seen.value.copy(kept.seen);
    u.eye.value.copy(kept.eye);
    [u.cut.value, u.shaded.value, u.inHill.value] = [kept.cut, kept.shaded, kept.visible];
    [u.lampShade.value, u.moonShade.value, u.pictures.value] = kept.maps;
  }

  /** Takes the pictures: every shape, from eight sides. */
  function bake() {
    const alone = new T.Scene();
    alone.matrixWorldAutoUpdate = false;
    const sees = new T.Matrix4();
    const was = scene.background;
    many.forEach(({ root, turned, made }) => { root.array.set([0, 0, 0, 1]); turned.array.set([0, 1, 1]); made.instanceCount = 1; root.needsUpdate = turned.needsUpdate = true; });
    pictures.viewport.set(0, 0, COLUMNS * CELL, rows * CELL);
    gl.setRenderTarget(pictures);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, true, false);
    const count = many.length * VIEWS;
    const calm = u.calm.value;
    for (let n = 0; n < count; n += 1) {
      const shape = Math.floor(n / VIEWS);
      const turn = ((n % VIEWS) / VIEWS) * Math.PI * 2;
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      const half = spreads[shape] / 2;
      // Level with it, from far enough off that nothing's nearer than anything else.
      sees.set(c / half, 0, -s / half, 0, 0, 1 / half, 0, -1, -s / 60, 0, -c / 60, 0, 0, 0, 0, 1);
      pictures.viewport.set((n % COLUMNS) * CELL, Math.floor(n / COLUMNS) * CELL, CELL, CELL);
      pictures.texture.generateMipmaps = n === 0 || n === count - 1;
      const { mesh } = many[shape];
      from(pictures, sees, CASTS, () => { u.baking.value = 1; u.calm.value = 1; u.eye.value.set(s * 1000, 0, c * 1000); }, () => { alone.add(mesh); gl.render(alone, eyes); });
      scene.add(mesh);
    }
    u.calm.value = calm;
    pictures.texture.generateMipmaps = true;
    scene.background = was;
    gl.setClearColor(0x000000, 1);
    gl.setRenderTarget(null);
    u.pictures.value = pictures.texture;
    stood = null;
  }

  // ---- the shadows
  const shadow = (wide, tall) => {
    const depthTexture = new T.DepthTexture(wide, tall, T.FloatType);
    Object.assign(depthTexture, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    const target = keep(new T.WebGLRenderTarget(wide, tall, { format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthTexture }));
    keep(depthTexture);
    return target;
  };
  const [lamp, moon] = [shadow(2048, 1024), shadow(2048, 2048)];
  const [view, lens] = [new T.Matrix4(), new T.Matrix4()];
  const toMoon = new T.Vector3(u.moonWay.value.x, 1.1, u.moonWay.value.y).normalize();
  const side = new T.Vector3(0, 1, 0).cross(toMoon).normalize();
  const over = toMoon.clone().cross(side);
  const [a, b] = [(FAR + NEAR) / (FAR - NEAR), (-2 * FAR * NEAR) / (FAR - NEAR)];
  let mooned = false;
  /** What's in the way of your lamps now, and of the moon. `moved` is whether the trees have been stood again since. */
  function cast(moved) {
    u.shaded.value = 1;
    gl.setClearColor(0x000000, 1);
    const { x, y, z } = u.car.value;
    const { x: s, y: c } = u.way.value;
    const [px, py, pz] = [x + s * 1.7, y + 0.75 + u.incline.value * 1.7, z + c * 1.7];
    lens.set(1 / WIDE, 0, 0, 0, 0, 1 / TALL, -(u.incline.value + 0.25) / TALL, 0, 0, 0, a, b, 0, 0, 1, 0);
    view.set(c, 0, -s, -(px * c - pz * s), 0, 1, 0, -py, s, 0, c, -(px * s + pz * c), 0, 0, 0, 1);
    u.lampSees.value.multiplyMatrices(lens, view);
    const shade = (target, sees) => from(target, sees, CASTS, () => { u.casting.value = 1; }, () => { gl.clear(true, true, false); gl.render(scene, eyes); });
    shade(lamp, u.lampSees.value);
    if (u.moon.value > 0.02 && (moved || !mooned)) {
      // Kept to whole dots of itself, so that the shadows lie still as you go by them.
      const dot = (ACROSS * 2) / 2048;
      const at = u.eye.value;
      const [p, q, r] = [Math.round(at.dot(side) / dot) * dot, Math.round(at.dot(over) / dot) * dot, at.dot(toMoon)];
      u.moonSees.value.set(side.x / ACROSS, side.y / ACROSS, side.z / ACROSS, -p / ACROSS, over.x / ACROSS, over.y / ACROSS, over.z / ACROSS, -q / ACROSS, -toMoon.x / DEEP, -toMoon.y / DEEP, -toMoon.z / DEEP, r / DEEP, 0, 0, 0, 1);
      shade(moon, u.moonSees.value);
      mooned = true;
    }
    u.lampShade.value = lamp.depthTexture;
    u.moonShade.value = moon.depthTexture;
  }
  return { bake, follow, cast, distant, woods };
}
