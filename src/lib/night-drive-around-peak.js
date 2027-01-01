// The mountain, put into the place: the rock the road's cut into, the water that comes down it, the mast and everything else that's
// been built there, and the lights of the villages a long way below. See night-drive-around. No React.
import * as T from "three";
import { speck } from "./night-drive-land.js";
import { faceAt } from "./night-drive-peak.js";
import { peakStands } from "./night-drive-peak-things.js";
import { SEG } from "./night-drive-roads.js";
import { OUT, VERTEX_HEAD } from "./night-drive-surfaces.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const [ALONG, UP] = [0.4, 0.34]; // metres between the corners of the rock
const PIECE = 20; // readings of road to a piece of it
const TOO_LOW = 0.4; // metres of bank that isn't worth a face

const CLIFF = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in vec2 lay; out vec3 at; out vec3 lie; out vec2 on;
void main() { at = place; lie = normal; on = lay; gl_Position = put(place); }`,
  fragment: `${OUT}
in vec3 at; in vec3 lie; in vec2 on;
/** Beds of rock that lean, one on another, each a little different and broken across: how bright it is here. */
float beds(vec2 q, float thick, float wide, float px, float seed) {
  float across = q.y / thick + (lumps(q.x * .7 + seed * 50., seed) - .5) * 1.1, bed = floor(across), up = (across - bed) * thick, own = speck(bed, seed); wide *= .45 + own * 1.9; q.x += (lumps(q.x * 5. + seed * 30., q.y * 3.) - .5) * thick * 2.2; float run = q.x / wide + own * 9., block = floor(run), end = min(run - block, 1. - run + block) * wide, sharp = sat(thick * .22 / px - .3);
  float tone = (speck(bed * 3. + seed, block) - .5) * .34 + (up / thick - .5) * .12;
  tone -= .36 * sharp * smoothstep(max(.03, px) * 1.5, 0., end) * step(.5, speck(block, bed + seed)); tone -= .42 * sharp * smoothstep(thick * .17, 0., up) ; tone += .22 * sharp * smoothstep(thick * .16, 0., thick - up); // a shadow under each, and light along the top of it
  return tone;
}
void main() {
  if (inHill > .5 && between(at)) discard;
  float away = length(at - eye), px = max(length(dFdx(at)), length(dFdy(at)));
  vec3 n = normalize(mix(normalize(lie), normalize(cross(dFdx(at), dFdy(at))) * sign(dot(cross(dFdx(at), dFdy(at)), lie)), .15)); if (dot(n, eye - at) < 0.) n = -n;
  vec2 q = vec2(on.x * .95 - on.y * .32, on.y * .95 + on.x * .34 + (lumps(on.x * 3.1, on.y * .9) - .5) * 1.6 + (lumps(on.x * 13., on.y * 6. + 40.) - .5) * .5);
  float fine = sat(.05 / px - .15), tone = .5 + beds(q, 1.7, 5.2, px, 3.) * .8 + beds(q + .7, .46, 2.4, px, 7.) * .62 * smoothstep(.3, .6, lumps(q.x * 2.1 + 500., q.y * 1.9)) + (lumps(q.x * 2.3, q.y * 9.) - .5) * .5 * sat(.5 / px) + (mix(.5, speck(q.x * 30., q.y * 44.), fine) - .5) * .2 + (lumps(on.x * 1.3, on.y * 1.1 + 30.) - .5) * .34;
  tone = clamp(tone, .07, .95); if (snow > .05) tone = mix(tone, .86, snow * smoothstep(.35, .7, n.y)); float damp = smoothstep(.56, .7, lumps(on.x * 4.3, on.y * .35 + 9.));
  tone *= 1. - .34 * damp * (1. - snow); // where it weeps
  float moss = smoothstep(.5, .9, n.y) * smoothstep(.44, .6, lumps(at.x * 7. + 90., at.z * 3.1)); tone = mix(tone, .15 + mix(.5, speck(at.x * 21., at.z * 17.), sat(.05 / px)) * .2, moss * .75 * (1. - snow));
  float foot = smoothstep(-.1, 1.1, on.y); vec3 moonTo = normalize(vec3(moonWay.x, .8, moonWay.y));
  float beam = lampsAt(at) * 1.25 + theirs(at), face = .5 + .5 * sat(dot(n, normalize(car + vec3(0., .8, 0.) - at)));
  float light = dark * (.72 + .5 * n.y) + .035 + moon * .5 * sat(.12 + dot(n, moonTo)) + low * .12 + beam * face / (1. + beam * .3) + standing(at) * .6;
  float level = tone * light * mix(.55, 1., foot);
  if (wet > .2) level += min(1., wet) * damp * (low * .06 + beam * .07 * speck(at.x * 9., at.y * 5. + tick * .12));
  if (level > .62) level = .62 + (level - .62) * .3;
  shown = vec4(mix(level, haze, fogAt(away)), 0., 0., 1.);
}`,
};
/** Water coming down the rock: `lay` is how far across it, from -1 to 1, and how many metres from the top. */
const FALL = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in vec3 lay; out vec3 at; out vec3 on;
void main() { at = place; on = lay; gl_Position = put(place); }`,
  fragment: `${OUT}
in vec3 at; in vec3 on;
void main() {
  if (inHill > .5 && between(at)) discard;
  float away = length(at - eye), t = tick / 60., fast = 1.4 + sqrt(max(0., on.y)) * 1.5;
  float strand = lumps(on.x * 46. + on.z * 90., (on.y - t * fast * 1.7) * 1.7), fine = lumps(on.x * 130. + 300., (on.y - t * fast * 2.2) * 3.1 + 20.), much = strand * .62 + fine * .38, edge = 1. - pow(abs(on.x), 2.5);
  float there = sat((much * edge - .41) * 4.5) * .8; if (snow > .5) there = sat((lumps(on.x * 60., on.y * .9) * edge - .3) * 5.); // frozen
  float light = dark * 1.2 + .05 + moon * .3 + min(1.2, lampsAt(at) * 1.35 + theirs(at)) + standing(at) * .5;
  float level = mix((.42 + much * .5) * light, haze, fogAt(away)); shown = vec4(min(.86, level) * there, 0., 0., there * .9);
}`,
};
/** A lamp you can see from miles off: it's only ever a dot, until you're near enough for it to light the air. `sort` is how bright, how wide the glow and whether it's red. */
const FARLIGHT = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; in vec4 root; in vec3 sort; out vec2 on; flat out vec2 much; flat out float core; uniform vec2 size; uniform float reach; uniform float warned;
void main() {
  vec4 p = put(root.xyz); float away = max(p.w, .1), through = exp(-away / (clear * mix(3.4, 7., sort.z))), lamp = sort.x * mix(1., warned, sort.z);
  float real = root.w * reach / away, least = mix(1.15, 3.4, sort.z) * g, r = clamp(real, least, sort.y * g); on = corner;
  core = max(mix(.62, .3, sort.z), min(1., mix(.05, .09, sort.z))) * least / r; much = vec2(lamp * through, lamp * through * min(1., real / least + mix(.25, .5, sort.z)));
  p.xy += corner * r * 2. / size * p.w; p.z -= 1.2 * p.w / away; gl_Position = p.w < .6 || much.x < .01 ? vec4(2., 2., 2., 1.) : p;
}`,
  fragment: `${OUT}
in vec2 on; flat in vec2 much; flat in float core;
void main() { float away = length(on); if (away >= 1.) discard; float halo = (1. - away) * (1. - away) * .5 * much.y; shown = vec4(max(halo, much.x * sat((core - away) / max(core * .35, .02) + .5)), 0., 0., 0.); }`,
};

/** The rock a road's been cut into, wherever there's some, and the water coming down it. */
export async function rocksOn({ road, land, add, dress, shapeOf, manyOf, bounded, looks, breathe }) {
  const [cliff, fall] = [dress(CLIFF), dress(FALL, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })];
  /** How high the rock is so many metres along, and where a place on it is. */
  const highAt = (which, metres) => { const i = Math.floor(metres / SEG); return mix(land.banks[which][land.round(i)], land.banks[which][land.round(i + 1)], metres / SEG - i); };
  const edgeAt = (which, metres) => { const i = Math.floor(metres / SEG); return mix(land.edgeOf(which, land.round(i)), land.edgeOf(which, land.round(i + 1)), metres / SEG - i); };
  const onFace = (which, metres, up, out = 0) => {
    const { x, y, z } = land.placeAt(metres, (which ? 1 : -1) * (edgeAt(which, metres) + faceAt(metres + which * 900, up, highAt(which, metres)) - out));
    return [x, y + up, z];
  };
  for (const which of [0, 1]) for (let first = 0; first < road.count; first += PIECE) {
    if (first % 100 === 0) await breathe();
    const rocky = (i) => land.craggy[land.round(i)] && Math.max(land.banks[which][land.round(i)], land.banks[which][land.round(i + 1)]) > TOO_LOW;
    const [place, lay, index] = [[], [], []];
    for (let i = first; i < Math.min(road.count, first + PIECE); i += 1) {
      if (!rocky(i)) continue;
      const [steps, rows] = [Math.round(SEG / ALONG), Math.ceil(Math.max(land.banks[which][i], land.banks[which][land.round(i + 1)], ...[i - 1, i + 2].map((k) => land.banks[which][land.round(k)])) / UP)];
      const from = place.length / 3;
      for (let a = 0; a <= steps; a += 1) {
        const metres = (i + a / steps) * SEG;
        const high = highAt(which, metres);
        for (let b = -1; b <= rows + 2; b += 1) {
          if (b > rows) { // over the top of it, and back into the hill
            const { x, y, z } = land.placeAt(metres, (which ? 1 : -1) * (edgeAt(which, metres) + 6.6));
            const top = b === rows + 1 ? onFace(which, metres, high, -0.9) : [x, y + high, z];
            place.push(top[0], top[1] + (b === rows + 1 ? 0.12 : -0.3), top[2]);
            lay.push(metres, high);
            continue;
          }
          const up = b < 0 ? -0.4 : Math.min(high, (b / rows) * high);
          place.push(...onFace(which, metres, up));
          lay.push(metres, up);
        }
      }
      const tall = rows + 4;
      for (let a = 0; a < steps; a += 1) for (let b = 0; b < tall - 1; b += 1) { const k = from + a * tall + b; index.push(k, k + tall, k + tall + 1, k, k + tall + 1, k + 1); }
    }
    if (!index.length) continue;
    const shape = shapeOf({ place: [place, 3], lay: [lay, 2] }, index);
    shape.computeVertexNormals();
    add(bounded(shape, place), cliff, 0, true);
  }

  // The water. It comes over where the rock's highest near enough to where it's said to be, and falls clear of it.
  const mists = [];
  (road.falls ?? []).forEach((metres, n) => {
    let best = { high: 0 };
    for (let at = metres - 30; at <= metres + 30; at += 2) for (const which of [0, 1]) if (land.craggy[land.round(Math.floor(at / SEG))]) { const high = highAt(which, at); if (high > best.high + 0.05) best = { high, which, at }; }
    if (best.high < 2.5) return;
    const { which, at, high } = best;
    const [place, lay, index] = [[], [], []];
    const [wide, rows] = [0.75 + speck(n, 7) * 0.5, Math.ceil(high / 0.5)];
    for (let b = -2; b <= rows; b += 1) for (let a = -3; a <= 3; a += 1) {
      const up = Math.min(high, high - (b / rows) * high);
      const spread = wide * (0.7 + Math.max(0, b / rows) * 0.5);
      const [x, y, z] = onFace(which, at + (a / 3) * spread, Math.max(0.05, up), b < 0 ? b * 0.9 : 0.16 + Math.sin(Math.min(1, b / rows) * Math.PI) * 0.25);
      place.push(x, y + (b < 0 ? 0.25 : 0), z);
      lay.push(a / 3, (b * high) / rows + 1, n);
    }
    for (let b = 0; b < rows + 2; b += 1) for (let a = 0; a < 6; a += 1) { const k = b * 7 + a; index.push(k, k + 1, k + 8, k, k + 8, k + 7); }
    add(bounded(shapeOf({ place: [place, 3], lay: [lay, 3] }, index), place), fall, 5, true);
    mists.push([...onFace(which, at, 0.35, 0.3), 1.7]);
  });
  if (mists.length) add(manyOf([-1, -1, 1, -1, 1, 1, -1, 1], { root: [mists.flat(), 4], sort: [mists.flatMap(() => [0.16, 90]), 2] }), looks.glow, 6);
}

export async function createPeak({ road, land, u, add, dress, solid, shapeOf, manyOf, bounded, looks, breathe, wires, studs }) {
  const { peak } = land;
  const made = peakStands(road);
  await breathe();
  u.peaked.value = 1;
  const warned = { value: 1 };
  const far = dress(FARLIGHT, { uniforms: { ...u, warned }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });

  await rocksOn({ road, land, add, dress, shapeOf, manyOf, bounded, looks, breathe });

  await breathe();
  add(solid(made.pile), looks.made);
  const own = wires.geometry.getAttribute("place").array;
  wires.geometry.dispose();
  wires.geometry = shapeOf({ place: [[...own, ...made.wires], 3] });
  const eyes = studs.geometry.getAttribute("root").array;
  studs.geometry.dispose();
  studs.geometry = shapeOf({ root: [[...eyes, ...made.eyes.flatMap((at) => [...at, 10])], 4] });
  studs.geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
  const movers = made.movers.map(({ pile, x, y, z, n }) => ({ x, y, z, n, mesh: add(solid(pile), looks.made), from: { place: Float32Array.from(pile.place), normal: Float32Array.from(pile.normal) } }));

  // The red lights, and the windows and street lamps of everybody down there.
  const lamps = made.runners.map(({ at, size }) => [...at, size, 1, 150, 1]);
  land.homes.forEach(({ x, z, kind, n }) => {
    const y = land.groundAt(x, z).y;
    const count = kind === "church" ? 1 : 1 + Math.round(speck(n, 91) * 1.4);
    for (let k = 0; k < count; k += 1) if (speck(n, 92 + k) > 0.18) lamps.push(x + (speck(n, 95 + k) - 0.5) * 12, y + 2.4 + speck(n, 98 + k) * 2.4, z + (speck(n, 101 + k) - 0.5) * 12, 1.3, 0.34 + speck(n, 104 + k) * 0.42, 26, 0);
  });
  // Towns further off than any of the land that's been made, and the lamps along the roads between them.
  const [mx, mz] = land.middle;
  for (let town = 0; town < 15; town += 1) {
    const [turn, away] = [(town + speck(town, 61) * 0.8) * ((Math.PI * 2) / 15), 1500 + speck(town, 62) * 1500];
    const [tx, tz, wide] = [mx + Math.sin(turn) * away, mz + Math.cos(turn) * away, 90 + speck(town, 63) * 190];
    for (let n = 0; n < wide / 4; n += 1) { const [a, r] = [speck(n, town + 64) * 6.3, Math.sqrt(speck(n, town + 84)) * wide]; lamps.push(tx + Math.sin(a) * r, 3, tz + Math.cos(a) * r * 0.5, 1.6, 0.3 + speck(n, town + 104) * 0.5, 20, 0); }
    const on = (town + 1) % 15;
    const next = [(on + speck(on, 61) * 0.8 + (on ? 0 : 15)) * ((Math.PI * 2) / 15), 1500 + speck(on, 62) * 1500];
    if (speck(town, 65) > 0.35) for (let n = 1; n < 22; n += 1) { const [t, r] = [turn + ((next[0] - turn) * n) / 22, away + ((next[1] - away) * n) / 22 + Math.sin(n * 0.7) * 30]; lamps.push(mx + Math.sin(t) * r, 5, mz + Math.cos(t) * r, 1.5, 0.3, 20, 0); }
  }
  const all = lamps.flat();
  const many = all.length / 7;
  const pick = (from, size) => Array.from({ length: many }, (_, k) => all.slice(k * 7 + from, k * 7 + from + size)).flat();
  add(manyOf([-1, -1, 1, -1, 1, 1, -1, 1], { root: [pick(0, 4), 4], sort: [pick(4, 3), 3] }), far, 6);

  /** As it all is at this moment. */
  function now({ tick, still, unlit, x, z }) {
    const beat = tick % 110;
    warned.value = unlit ? 0 : still ? 1 : clamp(Math.min(beat / 12, (72 - beat) / 20), 0.07);
    for (const { mesh, from, x: mx, y: my, z: mz } of movers) {
      mesh.visible = Math.hypot(mx - x, mz - z) < 260;
      if (!mesh.visible) continue;
      const turn = tick * 0.075;
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      const [place, normal] = [mesh.geometry.getAttribute("place"), mesh.geometry.getAttribute("normal")];
      for (const [to, list, moved] of [[place, from.place, 1], [normal, from.normal, 0]]) for (let n = 0; n < list.length; n += 3) {
        to.array[n] = list[n] * c + list[n + 2] * s + mx * moved;
        to.array[n + 1] = list[n + 1] + my * moved;
        to.array[n + 2] = -list[n] * s + list[n + 2] * c + mz * moved;
      }
      place.needsUpdate = normal.needsUpdate = true;
    }
  }
  return { lights: made.lights, glows: made.pile.glows, now };
}
