// How the trees of the forest look: bark and leaves worked out by the graphics chip, in the same light as the rest of
// the place, close to and, as pictures of the same trees, far off. No React.
import { OUT, VERTEX_HEAD } from "./night-drive-surfaces.js";

export const [VIEWS, COLUMNS] = [8, 16]; // pictures of each shape, taken from all round it, and how many lie side by side
export const [FADE, GONE] = [40, 50]; // metres: from here on they're pictures, and beyond here there's nothing else

// Trees in between you and the car thin out as they come into the way.
const WAY = `
float inTheWay(vec2 p, float spare) { if (casting + baking > .5) return 1.; vec2 run = car.xz - eye.xz; float share = dot(p - eye.xz, run) / max(dot(run, run), .01); return share > 1. ? 1. : smoothstep(spare, spare + .9, distance(p, eye.xz + run * max(0., share))); }`;
const LIGHTING = `
/** What falls on a part of a tree: the night, the moon where it gets through, your lamps and anybody else's. */
float onWood(vec3 p, vec3 n, float leafy) {
  vec3 lamp = normalize(car + vec3(way.x * 1.7, .75, way.y * 1.7) - p); float facing = dot(n, lamp);
  float lit = (lampsAt(p) * 1.5 + spilled(p) * 1.35) * mix(max(0., facing) * .92 + .08, .42 + .5 * abs(facing), leafy);
  float ambient = (dark * .41 + low * .24 + .02) * (.66 + .34 * n.y), other = theirs(p) * .7 + standing(p) * .6;
  return ambient + lit / (1. + lit * .5) + moonOn(p, n, leafy) + other + snow * .22;
}`;

export const WOOD = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in vec2 lay; in vec3 sort; in vec4 root; in vec3 turned; out vec3 at; out vec3 face; out vec2 on; flat out vec2 what; out float there; uniform float calm; uniform float wind;
${WAY}
void main() {
  float s = turned.x, c = turned.y; vec3 p = place * root.w; p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); face = vec3(normal.x * c + normal.z * s, normal.y, -normal.x * s + normal.z * c);
  at = p + root.xyz; on = lay; what = vec2(sort.x, sort.y * turned.z);
  if (calm < .5 && casting < .5) { float t = tick / 60., blow = .02 + .03 * abs(wind); at.xz += sort.z * blow * vec2(sin(t * 1.3 + root.x + place.y), cos(t * 1.1 + root.z + place.x * 2.)) * min(2., .4 + place.y * .2); }
  float away = distance(root.xz, eye.xz);
  there = (1. - smoothstep(${(GONE - 4).toFixed(1)}, ${GONE.toFixed(1)}, away)) * inTheWay(root.xz, .7); if (casting + baking > .5) there = 1.;
  gl_Position = there < .01 ? vec4(2., 2., 2., 1.) : put(at);
}`,
  fragment: `${OUT} precision highp sampler2DArray;
in vec3 at; in vec3 face; in vec2 on; flat in vec2 what; in float there; uniform sampler2DArray sprays;
${WAY} ${LIGHTING}
float ridged(float v) { return 1. - abs(v * 2. - 1.); }
/** Bark: u is round the trunk, in plates about a hand wide, and v is metres up it. */
float bark(int kind, float u, float v, float px) {
  float fine = sat(.035 / px - .3), some = sat(.12 / px - .2), grit = mix(.5, speck(u * 9., v * 40.), fine);
  grit = mix(grit, speck(u * 34., v * 190.), sat(.009 / px - .5)); float warp = lumps(u * 7., v * 7.) - .5;
  if (kind == 0) { // white, with the black of old twigs and the little lines across it, worn and broken
    float y = v * 15. + warp * 3., row = floor(y), x = u * .55 + speck(row, 3.) * 7., line = speck(row, floor(x)), ragged = lumps(u * 40., v * 70.), dash = step(.66, line) * smoothstep(.16 + line * .3, .05, abs(fract(y) - .5) + (ragged - .5) * .22) * smoothstep(.5, .36, abs(fract(x) - .5) + (ragged - .5) * .2);
    float scar = smoothstep(.6, .7, lumps(u * 5. + 200., v * 5.) + (ragged - .5) * .2), foot = smoothstep(1.3, .1, v + lumps(u * 6., v * 4.) * 1.1 - .6), crack = smoothstep(.45, .6, lumps(u * 15., v * 9.) + (ragged - .5) * .3);
    return mix(.7 + warp * .16 - dash * .46 * some - scar * .46, .14 + .4 * crack, foot * .85) * (.88 + grit * .24); }
  if (kind == 1) return (.4 + (lumps(u * 3., v * 9.) - .5) * .22 - .1 * step(.86, lumps(u * 2., v * 26.)) * some) * (.9 + grit * .2);
  if (kind == 2) { float scale = speck(floor(u * 2.2), floor(v * 11. + mod(floor(u * 2.2), 2.) * .5)); return (.3 + mix(.5, scale, some) * .2 - .1 * some * step(.8, fract(v * 11. + mod(floor(u * 2.2), 2.) * .5))) * (.9 + grit * .2); }
  if (kind == 3) { // plates with cracks between them, smoother and paler up the tree
    float split = ridged(lumps(u * 11. + warp * 9., v * 3.1)), cross2 = ridged(lumps(u * 9. + 300., v * 13. + warp * 6.)), crack = max(smoothstep(.74, .95, split), smoothstep(.84, .97, cross2) * .8) * mix(.5, 1., some), high = smoothstep(4., 11., v), flake = lumps(u * 31., v * 17.) - .5;
    return mix((.42 + flake * .26) * (1. - crack * .72), .5 + (lumps(u * 6., v * 14.) - .5) * .3, high) * (.84 + grit * .32); }
  if (kind == 4) { float wave = ridged(lumps(u * 9. + lumps(u * 4., v * 5.) * 6., v * 2.1)), second = ridged(lumps(u * 23. + warp * 8., v * 5. + 20.)), deep = max(smoothstep(.6, .95, wave), smoothstep(.72, .96, second) * .7); return (.44 - .34 * deep * mix(.6, 1., some) + warp * .1) * (.84 + grit * .32); }
  if (kind == 5) return (.58 - .26 * smoothstep(.55, .8, lumps(u * 18., v * 1.6)) * some + (lumps(u * 5., v * 4.) - .5) * .14) * (.9 + grit * .2);
  return .24 + grit * .1;
}
void main() {
  int kind = int(what.x + .5); float tone, leafy = 0., cover = 1., away = length(at - eye); vec3 n = normalize(face);
  if (kind > 9) {
    vec2 px2 = fwidth(on) * float(textureSize(sprays, 0).x); float px = max(px2.x, px2.y); vec2 seen2 = texture(sprays, vec3(on, float(kind - 10))).rg; cover = casting > .5 ? step(.35, seen2.g) : sat((seen2.g - mix(.5, .26, sat(px * .35))) / max(fwidth(seen2.g), .08) + .5); if (cover < .02) discard;
    if (casting > .5) { shown = vec4(0.); return; }
    tone = seen2.r / max(seen2.g, .02) * 1.2 * .5 * what.y; leafy = 1.; if (dot(n, eye - at) < 0.) n = normalize(n + normalize(eye - at) * .8);
  } else { if (casting > .5) { shown = vec4(0.); return; } float px = max(length(vec2(dFdx(on.y), dFdy(on.y))), length(vec2(dFdx(on.x), dFdy(on.x))) * .14); tone = bark(kind, on.x, on.y, max(px, 1e-4)) * (kind == 0 ? 1. : 1.3) * what.y; if (wet > .2) tone *= 1. - .3 * min(1., wet); tone *= .62 + .38 * smoothstep(0., .5, on.y); }
  if (snow > .05) tone = mix(tone, .85, snow * (leafy > .5 ? smoothstep(.2, .9, n.y) * .8 : smoothstep(.1, .8, n.y) + .45 * smoothstep(.62, .78, lumps(on.x * 3., on.y * 7.))));
  if (baking > .5) { if (cover < .5) discard; shown = vec4(tone, dot(n, normalize(vec3(eye.z, 0., -eye.x))) * .5 + .5, n.y * .5 + .5, 1.); return; }
  cover *= there * smoothstep(.35, 1.1, 1. / gl_FragCoord.w) * (leafy > .5 ? inTheWay(at.xz, .5 + .5 * step(at.y, eye.y + 2.5)) : 1.); if (cover < .02) discard;
  float level = softly(tone * onWood(at, n, leafy)); shown = vec4(mix(level, haze, fogAt(away)), 0., 0., cover);
}`,
};

/** The same trees far off: pictures of them from whichever side you're on. */
export const FAR_WOOD = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; in vec4 root; in vec4 turned; out vec2 on; out vec3 at; flat out vec4 cells; flat out vec3 across; flat out vec3 look; flat out vec3 tones2; uniform vec2 spreads[27];
const float TAU = 6.283185307;
void main() {
  int shape = int(turned.w + .5); float size = spreads[shape].x * root.w; vec2 to = eye.xz - root.xz; float away = length(to); vec2 way2 = to / max(away, .01); across = vec3(way2.y, 0., -way2.x); look = vec3(way2.x, 0., way2.y);
  float seen2 = mod(atan(to.x, to.y) - atan(turned.x, turned.y), TAU) / TAU * ${VIEWS}., first = floor(seen2); float base = float(shape * ${VIEWS});
  cells = vec4(base + mod(first, ${VIEWS}.), base + mod(first + 1., ${VIEWS}.), smoothstep(.3, .7, seen2 - first), away); tones2 = vec3(turned.z, step(17.5, float(shape)), 0.);
  at = root.xyz + across * corner.x * size * .5 + vec3(0., corner.y * size, 0.); on = vec2(corner.x * .5 + .5, corner.y);
  float most = tones2.y > .5 ? 95. : 1e5; gl_Position = away < ${FADE.toFixed(1)} || away > most ? vec4(2., 2., 2., 1.) : put(at);
}`,
  fragment: `${OUT}
in vec2 on; in vec3 at; flat in vec4 cells; flat in vec3 across; flat in vec3 look; flat in vec3 tones2; uniform sampler2D pictures;
${LIGHTING}
vec4 pick(float cell, vec2 dx, vec2 dy) { vec2 many2 = vec2(${COLUMNS}., float(textureSize(pictures, 0).y) / (float(textureSize(pictures, 0).x) / ${COLUMNS}.)), from = vec2(mod(cell, ${COLUMNS}.), floor(cell / ${COLUMNS}.)); return textureGrad(pictures, (from + clamp(on, .01, .99)) / many2, dx / many2, dy / many2); }
void main() {
  vec2 dx = dFdx(on) * .8, dy = dFdy(on) * .8; vec4 one = mix(pick(cells.x, dx, dy), pick(cells.y, dx, dy), cells.z);
  float cover = sat((one.a - .3) / max(fwidth(one.a), .2) + .5) * smoothstep(${FADE.toFixed(1)}, ${(FADE + 5).toFixed(1)}, cells.w) * (tones2.y > .5 ? smoothstep(95., 80., cells.w) : 1.); if (cover < .02) discard; one /= max(one.a, .02);
  vec3 flat2 = vec3(one.g * 2. - 1., one.b * 2. - 1., 0.), n = normalize(across * flat2.x + vec3(0., flat2.y, 0.) + look * sqrt(max(.05, 1. - dot(flat2, flat2))));
  float tone = one.r * tones2.x, level = softly((snow > .05 ? mix(tone, .8, snow * .45 * sat(n.y)) : tone) * onWood(at, n, .5)); shown = vec4(mix(level, haze, fogAt(cells.w)), 0., 0., cover);
}`,
};
