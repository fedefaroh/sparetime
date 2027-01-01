// How everything on a road you can look all round looks: the same light, stone, grass and tar as the painted roads,
// worked out by the graphics chip for every dot. All of it is brightness from 0 to 1, and at the very end the same grays. No React.
import { FIELD } from "./night-drive-field-ground.js";
import { HALF_ROAD } from "./night-drive-roads.js";

const f = (value) => value.toFixed(4);

/** What everything is told: where the car and its lamps are, how it is out, and where you are. */
export const HEAD = `
precision highp float; precision highp int;
uniform vec3 eye; uniform vec3 car; uniform vec2 way; uniform float incline; uniform vec2 lampOn; uniform float beamed; uniform float spreadBy; uniform float row;
uniform float dark; uniform float haze; uniform float clear; uniform float snow; uniform float wet; uniform float low; uniform float topLight; uniform float moon; uniform float tick; uniform float g;
uniform vec4 lights[10]; uniform vec2 moonWay; uniform vec4 others[6]; uniform vec4 otherWays[6];
uniform sampler2D noise; uniform sampler2D lump; uniform float inHill; uniform float cut; // whether you're looking from inside a bank, and how far off things have to be not to be in the way of the car
uniform vec4 backed; // the wall you've got your back to, if there is one
uniform float tide; uniform float swell; uniform vec4 lantern; uniform vec2 sweep; // how high the sea is, how rough it is, and the lighthouse: where its lamp is and which way it's looking
uniform float casting; uniform float baking; uniform float mixed; uniform float leafHere; uniform float shaded; uniform highp sampler2D lampShade; uniform highp sampler2D moonShade; uniform mat4 lampSees; uniform mat4 moonSees; uniform vec4 glade; // in the forest, what's in the way of your lamps and of the moon, and where there are no trees
uniform float peaked; uniform vec4 tarn; // on the mountain, and where the water is in the hollow of it: its middle, how wide and how high
float sat(float v) { return clamp(v, 0., 1.); }
/** Whether your headlamps get as far as a place, from 0 to 1, or there's a tree in the way. */
float lampThrough(vec3 p) {
  vec4 q = lampSees * vec4(p, 1.); if (q.w < .4) return 1.; vec2 uv = q.xy / q.w; if (max(abs(uv.x), abs(uv.y)) > .995) return 1.;
  vec2 size2 = vec2(textureSize(lampShade, 0)), f = (uv * .5 + .5) * size2 - .5; ivec2 i = ivec2(floor(f)); f -= floor(f); float least = q.w - .14 - q.w * .012; vec4 off;
  for (int k = 0; k < 4; k++) { float d = texelFetch(lampShade, i + ivec2(k & 1, k >> 1), 0).r * 2. - 1.; off[k] = step(least, ${f((-2 * 95 * 0.35) / (95 - 0.35))} / (d - ${f((95 + 0.35) / (95 - 0.35))})); }
  return mix(mix(off.x, off.y, f.x), mix(off.z, off.w, f.x), f.y);
}
/** What spills out either side of the beams, and over them: less of it, but it's what shows you the trees. */
float spilled(vec3 p) {
  vec2 to = p.xz - car.xz; float away = dot(to, way) - 1.6; if (shaded < .5 || away < .3) return 0.;
  float side = to.x * way.y - to.y * way.x, up = p.y - (car.y + .7 + incline * away); vec2 off = vec2(side / (6. + away * .5), max(0., up - 2. - away * .16) / (3.4 + away * .22)); float sent = (lampOn.x + lampOn.y) * beamed * .62 * exp(-away / 46.) * min(1., away / 7.) * exp(-dot(off, off));
  return sent > .01 ? sent * lampThrough(p) : 0.;
}
/** How much of the moon gets down to a place through the leaves, on something facing this way. */
float moonOn(vec3 p, vec3 n, float leafy) {
  if (shaded < .5 || moon < .02) return 0.; vec3 to = normalize(vec3(moonWay.x, 1.1, moonWay.y)); float facing = dot(n, to); facing = mix(max(0., facing), .35 + .5 * abs(facing), leafy);
  vec4 q = moonSees * vec4(p, 1.); float open = .3, gone = smoothstep(32., 46., distance(p.xz, eye.xz)); if (gone < 1. && max(abs(q.x), abs(q.y)) < .99) {
    vec2 size2 = vec2(textureSize(moonShade, 0)), f = (q.xy * .5 + .5) * size2 - .5; ivec2 i = ivec2(floor(f)); f -= floor(f); vec4 off;
    for (int k = 0; k < 4; k++) off[k] = step(q.z - .0035, texelFetch(moonShade, i + ivec2(k & 1, k >> 1), 0).r * 2. - 1.);
    open = mix(mix(mix(off.x, off.y, f.x), mix(off.z, off.w, f.x), f.y), .3, gone); }
  return moon * .62 * open * facing * leafHere;
}
/** Whether a place is inside the building you've backed up to. */
bool behindWall(vec3 p, float spare) { float off = dot(p.xz - eye.xz, p.xz - eye.xz); return backed.w > .5 && off < 14400. && dot(p.xz, backed.xy) > backed.z + .02 - (off < 150. ? spare : 0.); } // spare takes in what hangs out from the front of it
float speckle(float x, float y) { int h = (int(floor(x)) * 374761393 ^ int(floor(y)) * 668265263) * 1274126177; return float(uint(h ^ int(uint(h) >> 15))) / 4294967296.; }
float speck(float a, float b) { int k = (int(floor(a)) * 157 + int(floor(b)) * 2713) & 4095; return texelFetch(noise, ivec2(k & 63, k >> 6), 0).r; }
int mul(int a, int b) { return a * b; }
float hash(float x, float y) { int h = (int(x) * 374761393 + int(y) * 668265263) * 1274126177; uint k = uint(h ^ int(uint(h) >> 15)); return float(k) / 4294967296.; }
float lumps(float x, float y) { return texture(lump, vec2((x + .5) / 1024., (y + .5) / 64.)).r; }
float bell(float v) { return exp(-v * v); }
/** Last year's leaves, with moss in among them. Near enough, you can tell one leaf from the next. */
float litter(vec2 p, float px) {
  float moss = smoothstep(.5, .66, lumps(p.x * 6., p.y * 2.1)), fleck = mix(.5, speck(p.x * 23. + p.y * 9., p.y * 21. - p.x * 7.), sat(.03 / px)), clump = mix(.5, lumps(p.x * 31., p.y * 11.), sat(.12 / px));
  if (px < .035) { float seen2 = 0.; for (int k = 0; k < 3; k++) { vec2 q = p * (11. + float(k) * 2.7) + float(k) * 17.3, c = floor(q); float a = speck(c.x, c.y + float(k) * 31.), b = speck(c.x + 50., c.y + float(k) * 7.); vec2 d = q - c - .5 - (vec2(a, b) - .5) * .5; float t = a * 19. + b * 7.; d = vec2(d.x * cos(t) + d.y * sin(t), d.y * cos(t) - d.x * sin(t)); float rim = length(d * vec2(2.3, 4.2 + b * 2.)); if (rim < 1.) seen2 = .25 + .75 * a + (abs(d.y) < .03 ? .2 : 0.) - rim * .15; }
    fleck = mix(fleck, seen2, smoothstep(.035, .014, px)); }
  return mix(.13 + fleck * fleck * .24 + clump * .06, .12 + fleck * .09 + clump * .1, moss) * (.8 + .4 * lumps(p.x * 1.7 + 300., p.y * .5));
}
float fallOf(float away) { return (1.3 * exp(-away / 52.) + 1.5 * bell((away - 9.) / 8.)) * min(1., away / 5. + .06 * min(1., away / 1.2)); }
/** How much of the headlamps falls on a place. The beams are low, so the tops of things are left to the dark. */
float lampsAt(vec3 p) {
  vec2 to = p.xz - car.xz; float away = dot(to, way) - 1.6; if (away < 0.) return 0.;
  float side = to.x * way.y - to.y * way.x, spread = (3. + away * .29) * spreadBy;
  float sum = lampOn.x * bell((side + .55 + .022 * away) / spread) + lampOn.y * bell((side - .55 - .022 * away) / spread);
  float up = p.y - (car.y + .7 + incline * away), over = up > 0. ? bell(max(0., up - 1.7 - away * .1) / (2.2 + away * .14)) : bell(max(0., -up - 1.4 - away * .06) / (2.4 + away * .1));
  float far = row > 0. ? row * exp(-away / 95.) * min(1., away / 14.) * bell(side / (2. + away * .13)) : 0.;
  float sent = (sum * fallOf(away) * beamed + far) * over; return shaded > .5 && sent > .004 ? sent * lampThrough(p) : sent;
}
/** And of the lamps of whoever else is about. */
float theirs(vec3 p) {
  float sum = 0.;
  for (int i = 0; i < 6; i++) { if (others[i].w <= 0.) continue; vec2 to = p.xz - others[i].xz; float away = dot(to, otherWays[i].xy) - 1.8; if (away < 0. || away > 90.) continue;
    float side = to.x * otherWays[i].y - to.y * otherWays[i].x; sum += others[i].w * fallOf(away) * bell(side / (2.4 + away * .26)) * bell(max(0., abs(p.y - others[i].y - .7) - 1. - away * .08) / 2.4); }
  return sum;
}
/** The lamps by the road. */
float standing(vec3 p) { float sum = 0.; for (int i = 0; i < 10; i++) { vec3 to = p - lights[i].xyz; sum += lights[i].w * exp(-dot(to.xz, to.xz) / 46.) * smoothstep(3., -1., to.y); } return min(1., sum); }
/** The lighthouse, coming round. */
float swept(vec3 p) {
  if (lantern.w <= 0.) return 0.; vec2 to = p.xz - lantern.xz; float away = abs(dot(to, sweep)), side = to.x * sweep.y - to.y * sweep.x;
  return lantern.w * bell(side / (2. + away * .045)) * bell((p.y - lantern.y) / (3. + away * .075)) * exp(-away / min(520., clear * 2.6)) * smoothstep(3., 9., away);
}
float glowing(vec3 p) { return swept(p) * .5 + dark * 1.05 + .05 + min(1.1, lampsAt(p) * 1.35 + theirs(p)) + standing(p) * .5 + snow * .3; }
float fogAt(float away) { return 1. - exp(-away / clear); }
float softly(float light) { return light > .75 ? .75 + (light - .75) * .3 : light; }
`;
export const VERTEX_HEAD = `${HEAD}
uniform mat4 seen;
vec4 put(vec3 p) { return seen * vec4(p, 1.); }
`;
/** Bare rock, broken along beds that dip a little and lit from above, dark where the sea's been at it. */
export const CRAG = `
float rocky(vec2 q, float some, float near) { return lumps(q.x * 2.1, q.y * .55) * .42 + lumps(q.x * 6.3 + 200., q.y * 1.7 + 11.) * .3 + mix(.5, lumps(q.x * 19. + 70., q.y * 5.1 + 23.), some) * .2 + mix(.5, lumps(q.x * 55., q.y * 15. + 40.), near) * .08; }
float crag(vec3 p, vec3 n, float px) {
  float run = abs(n.x) > abs(n.z) ? p.z : p.x, near = sat(.12 / px - .2), some = sat(.5 / px - .25);
  vec2 q = vec2(run * .93 + p.y * .37, p.y * .93 - run * .37); float high = rocky(q, some, near), over = rocky(q + vec2(-.1, .42 + px), some, near);
  float bent = lumps(q.x * 6.3 + 200., q.y * 1.7 + 11.), split = lumps(q.x * 19. + 70., q.y * 5.1 + 23.);
  float tone = .3 + (high - .5) * .5 + (high - over) * 1.9; tone *= 1. - .55 * smoothstep(.02, .004, abs(bent - .47)) * some - .4 * smoothstep(.03, .006, abs(split - .53)) * near;
  tone += (mix(.5, speck(run * 14., p.y * 14.), near) - .5) * .09;
  tone = clamp(tone, .04, .8) * mix(.4, 1., smoothstep(tide + .3, tide + 3.4, p.y + (bent - .5) * 3.)); // wet, and black with weed
  if (snow > .05) tone = mix(tone, .86, snow * smoothstep(.45, .8, n.y));
  return tone;
}`;
export const OUT = `${HEAD}
layout(location = 0) out vec4 shown;
/** Whether the face this is part of stands between you and the car. */
bool between(vec3 p) { vec3 n = cross(dFdx(p), dFdy(p)); return 1. / gl_FragCoord.w < cut || dot(n, eye - p) * dot(n, car + vec3(0., .7, 0.) - p) < 0.; }
`;

// ---- the road and its verges
export const ROAD = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in vec2 spotM; in vec4 kinds; in vec4 bays; out vec3 at; out vec2 on; flat out vec4 kind; out vec2 bay; flat out vec2 grassy;
void main() { at = place; on = spotM; kind = kinds; bay = bays.xy; grassy = bays.zw; gl_Position = put(place); }`,
  fragment: `${OUT}
in vec3 at; in vec2 on; flat in vec4 kind; in vec2 bay; flat in vec2 grassy; uniform vec4 pools[12]; uniform float longRoad; uniform float endless;
uniform float lit; uniform sampler2D mirror; uniform vec2 size; uniform float horizon; uniform vec2 mirrored; ${FIELD}
/** What a wet street gives back of the houses over it, broken up by the grain of the tar. */
vec4 streetWet(vec3 p, float pool, float px) {
  if (mirrored.x < .5) return vec4(0.); float away = length(p - eye), rough = mix(.055, .008, sat(pool)); vec2 n = vec2(lumps(p.x * 31., p.z * 7.3) - .5, lumps(p.z * 29. + 400., p.x * 6.1) - .5) * .5 + (vec2(speck(p.x * 26., p.z * 26.), speck(p.x * 26. + 71., p.z * 26.)) - .5) * sat(.05 / max(px, .001));
  vec2 uv = gl_FragCoord.xy / size; float sum = 0.; for (int k = 0; k < 6; k++) { vec2 o = vec2(n.x * .22, n.y * .8 + (float(k) - 2.5) * .36) * rough; float one = texture(mirror, uv + o).r; sum += one * (.1 + one * 1.75); } sum /= 6.;
  float gaze = sat((eye.y - p.y) / max(away, .1)), back = mix(.3, 1., pow(1. - gaze, 4.)); return vec4(sum, 0., 0., back * (.55 + .6 * sat(pool)) * exp(-away / (clear * 1.4))); }
float grain(float m, float s, float a, float b, float share) { return mix(.5, speck(m * a, s * b), share); }
/** Stones set in rows, loose gravel, or bare earth. Its edges are ragged, and there's nothing worn into any of it. */
float laidOn(int laid, float m, float spot, float px, float fine, float finest, float some) {
  float edge = smoothstep(.9, .0, ${f(HALF_ROAD)} - abs(m) + (lumps(spot * 5., m * 3.) - .5) * .9), broad = lumps(spot * .9, m * 1.7) - .5;
  if (laid == 1) {
    float row = floor(spot / .17), x = m / .23 + .5 * mod(row, 2.) + (speck(row, 3.) - .5) * .3; vec2 e = vec2(fract(x), fract(spot / .17)), d = abs(e - .5); float own = hash(floor(x) + 700., row), sharp = sat(.075 / px - .35), dome = 1. - dot(d, d) * 2.;
    float tone = .33 + (own - .5) * .2 * sat(.16 / px - .15) + broad * .1; tone *= mix(1., .55 + .55 * dome, sharp); tone = mix(tone, .1 + .05 * speck(m * 60., spot * 60.), sharp * smoothstep(.37, .47, max(d.x, d.y))); return tone + (speck(m * 90., spot * 90.) - .5) * .07 * finest + edge * .05; }
  float pebble = .5; if (px < .05) { vec2 q = vec2(m, spot) * (laid == 2 ? 17. : 9.), c = floor(q); float a = speck(c.x, c.y), b = speck(c.x + 40., c.y + 9.); vec2 d = q - c - .5 - (vec2(a, b) - .5) * .5; float r = length(d * vec2(1., 1.2 + b * .5)); pebble = mix(.5, r < .3 + a * .16 ? .55 + b * .5 - r * .5 : .2 + a * .15, sat(.02 / px - .3) * (laid == 2 ? 1. : step(.7, b))); }
  if (laid == 2) return .42 + broad * .2 + (mix(.5, speck(m * 31., spot * 27.), fine) - .5) * .22 + (speck(m * 120., spot * 110.) - .5) * .14 * finest + (pebble - .5) * .3 - edge * .1;
  float tufts = smoothstep(.57, .7, lumps(spot * 3.1 + 40., m * 5.3)) * .6; return mix(.29 + broad * .22 + (mix(.5, speck(m * 23., spot * 19.), fine) - .5) * .13 + (pebble - .5) * .2, .15 + mix(.5, speck(m * 44., spot * 34.), fine) * .15, max(tufts, edge));
}
/** Beside an airfield's road: slabs of concrete with tar in the joints, or grass with the last of the tar breaking up in it. How bright, how much is paint, and how hard it is. */
vec3 yardOn(int ground, float m, float spot, float side, float px, float grass, float fine, float some) {
  if (ground == 3 || ground == 6) { float tar = sat(.5 - (side - ${f(HALF_ROAD + 1.1)} + (lumps(spot * 2.6, m * 1.9) - .5) * 1.4) / max(px, .1)); return vec3(mix(grass * 1.05, .29 + (speck(m * 40., spot * 30.) - .5) * .1 * fine, tar), 0., tar); }
  vec2 size2 = ground == 1 ? vec2(6., 4.6) : vec2(5., 5.), on2 = vec2(spot, m + 40.), cell = floor(on2 / size2), in2 = on2 - cell * size2, joint = min(in2, size2 - in2); float own = hash(cell.x + 900., cell.y + 700.);
  float tone = .36 + (own - .5) * .1 * sat(8. / px) + (lumps(spot * 1.3, m * .9) - .5) * .15 + (speck(m * 70., spot * 63.) - .5) * .08 * fine + (mix(.5, speck(m * 11., spot * 9.), some) - .5) * .05, seam = min(joint.x, joint.y) + (speck(m * 2.2, spot * 2.2) - .5) * .05;
  tone = mix(tone, .1, sat((.055 - seam) / max(px, .02) + .5) * sat(.16 / px + .12) * .85); float weeds = sat((speck(spot * 1.7 + 9., m * 1.7) - .62) * 5.) * sat(1. - seam / .2) * sat(.35 / px); tone = mix(tone, grass * 1.15, weeds * .9); tone *= 1. - .3 * smoothstep(.62, .7, lumps(spot * 2.9 + 300., m * 1.1 + 30.));
  float paint = 0.; if (ground == 7) paint = max(sat((.45 - abs(spot - 60.)) / max(px, .05) + .5) * step(14., mod(m, 30.)), sat((.45 - abs(abs(spot - 60.) - 13.6)) / max(px, .05) + .5)) * (.45 + .55 * step(.33, lumps(spot * 7., m * 2.))); if (ground < 3) paint = sat((.16 - abs(side - ${f(HALF_ROAD + 1.5)})) / max(px, .02) + .5) * (.35 + .65 * step(.35, lumps(spot * 7., 4.))) * step(ground == 1 ? 0. : 2.5, mod(spot, 5.)); return vec3(mix(tone, .78, paint * .8), paint, 1.);
}
void main() {
  float spot = on.x, m = on.y, side = abs(m), away = length(at - eye); int which = m > 0. ? 1 : 0;
  float alongPx = length(vec2(dFdx(spot), dFdy(spot))), acrossPx = length(vec2(dFdx(m), dFdy(m)));
  float px = max(alongPx, acrossPx * 2.), cell = 1. / 7. / max(px, 1e-5), fine = sat((cell - min(3., g * 1.5)) / 4.), finest = sat((cell - 14.) / 16.), some = sat(cell * 1.6);
  float light = lampsAt(at) + theirs(at) * .7; light /= 1. + light * .32;
  float tone, painted = 0., off = side - 1.6, thin = .55 * acrossPx, pooling = 0., watery = 0., sheen = 0.;
  int ground = int(kind.w * .1 + .01), laid = int(kind.w + .5) - ground * 10; // what it's been laid with, and what of the airfield's beside it: only on a road somebody's made
  if (side < ${f(HALF_ROAD)}) {
    tone = .3 + grain(m, spot, 30., 7., some) * .1 * (1. - fine) + (grain(m, spot, 45., 34., 1.) * (1. - finest) * .1 + speck(m * 150., spot * 130.) * .1 * finest) * fine;
    if (speck(spot / 7., m > 0. ? 3. : 4.) > .93 && side > .7 && side < 4.8) tone *= .92;
    vec4 field = vec4(0.); if (paved > 0) { field = fieldAt(at.xz, max(acrossPx, alongPx), tone, 1.); tone = mix(tone, field.x, field.w); pooling = field.z * field.w * 1.2 * step(.6, wet); }
    float dash = mod(spot, 9.), middle = sat((.1 + thin - side) / max(acrossPx, .012) + .5) * sat(min(dash, 4.2 - dash) / max(alongPx, .02) + .5), line = sat((.075 + thin - abs(side - ${f(HALF_ROAD - 0.28)})) / max(acrossPx, .012) + .5);
    painted = max(middle * .9, line * .8); if (laid > 0) { painted = middle = line = 0.; tone = laidOn(laid, m, spot, px, fine, finest, some); }
    tone = mix(tone, .84, max(middle, line)) * (1. - .1 * max(middle, line) * speck(m * 40., spot * 24.));
    if (snow > .05) tone = mix(tone, .34 + mix(grain(m, spot, 16., 7., some), speck(m * 60., spot * 50.), fine) * .12, snow * mix(.9, .15, painted));
    if (wet > .6) for (int i = 0; i < 12; i++) { if (pools[i].z <= 0.) continue; float a = (mod(spot - pools[i].x + longRoad * 1.5, longRoad) - longRoad * .5) / pools[i].z, b = (m - pools[i].y) / pools[i].w, deep = a * a + b * b; if (deep < 1.) { pooling = max(pooling, 1.4 * sat((1. - deep) * 5.)); tone = mix(tone, .22, sat((1. - deep) * 5.)); painted *= .3; } }
    if (spot > 0. && spot < 2. && endless < .5) { tone = mod(floor(m + 20.) + floor(spot), 2.) > .5 ? .95 : .08; }
  } else {
    float verge = mix(kind.y > .5 ? .12 : .14, .14, 0.) + mix(grain(m, spot, 12., 6., some), mix(speck(m * 40., spot * 30.), speck(m * 130., spot * 110.), finest), fine) * .16 + speck(m * 1.6, spot * .8) * .07;
    if (paved > 0) { // the last of the tar, broken at its edge, and then whatever the airfield is here
      float px2 = length(vec2(length(dFdx(at.xz)), length(dFdy(at.xz)))) * .75, edge2 = side - ${f(HALF_ROAD + 1.15)} + (lumps(spot * 2.6, m * 1.9) - .5) * 1.3, tar = sat(.5 - edge2 / max(px2, .1)); vec4 field = fieldAt(at.xz, px2, verge * 1.05, 0.);
      verge = mix(field.x, .29 + (mix(.5, speck(m * 40., spot * 30.), fine) - .5) * .1, tar * (1. - field.w)); painted = field.y * .5; float hard2 = max(tar, field.w); if (wet > .2) { pooling = field.z * step(.6, wet); watery = (.3 + pooling * .6) * hard2 * min(1., wet); verge *= 1. - .2 * hard2 * min(1., wet); sheen = low * .22 * hard2 * min(1., wet) * min(1., away / 16.) * (.3 + pooling * .9); } }
    if (ground > 0) { vec3 yard = yardOn(ground, m, spot, side, px, verge, fine, some); verge = yard.x; painted = yard.y * .6; if (wet > .2) { pooling = sat((lumps(spot * 2.1, m * 1.3 + 30.) - .45) * 5.) * step(.6, wet); watery = (.3 + pooling * .6) * yard.z * min(1., wet); verge *= 1. - .2 * yard.z * min(1., wet); sheen = low * .22 * yard.z * min(1., wet) * min(1., away / 16.) * (.3 + pooling * .9); } }
    float room = which == 1 ? bay.y : bay.x, rough = which == 1 ? grassy.y : grassy.x;
    if (shaded > .5) verge = mix(verge, litter(at.xz, px), sat((side - 6.1 + (lumps(spot * 12., m * 5.) - .5) * 1.6) * 1.2) * step(.5, kind.y));
    tone = verge;
    if (kind.z < .5 && room > .3 && rough < .5) { float edge = side + (lumps(spot * 9., m * 3.) - .5) * 1.1; tone = mix(verge, .46 + ((shaded > .5 || peaked > .5 ? mix(grain(m, spot, 13., 8., some), speck(m * 47., spot * 43.) * .6 + speck(m * 90., spot * 80.) * .4, fine) : grain(m, spot, 13., 8., some)) - .5) * .24, sat((${f(HALF_ROAD)} + 2.6 + room - edge) * 2.) * sat(room)); }
    if (kind.z > .5) { // in town it's paved right up to the houses
      float step2 = .62, row = floor((side - 6.2) / step2), flag = spot / .92 + mod(row, 2.) * .5, sharp = sat(.05 / max(px, .001) - .3);
      vec2 j = vec2(min(fract(flag), 1. - fract(flag)) * .92, min(fract((side - 6.2) / step2), 1. - fract((side - 6.2) / step2)) * step2);
      tone = side < 6.2 ? .5 + (speck(m * 40., spot * 30.) - .5) * .1 * fine - (fract(spot / .92) < .03 ? .2 * sharp : 0.) - .24 * sat((6.02 - side) / .08) : .34 + (hash(floor(flag) + 500., row) - .5) * .11 * sat(cell * .5) + (mix(grain(m, spot, 13., 8., some), speck(m * 60., spot * 50.), fine) - .5) * .06 - .16 * sharp * sat(1. - min(j.x, j.y) / max(.022, acrossPx));
      if (side > 9.2) { vec2 sett = vec2(spot / .2, side / .14 + .5 * mod(floor(spot / .2), 2.)); vec2 e = abs(fract(sett) - .5); tone = .27 + (hash(floor(sett.x) + 900., floor(sett.y)) - .5) * .12 * sat(.1 / max(px, .001) - .2) - .12 * sat(.06 / max(px, .001) - .2) * smoothstep(.36, .5, max(e.x, e.y)); }
    } else if (kind.x > .5 && off < 6.2) { // the kerb, and flagstones behind it
      float row = floor((off - 4.55) / .62), flag = spot / .92 + mod(row, 2.) * .5, joint = min(fract(flag) * .92, fract((off - 4.55) / .62) * .62), sharp = sat(.05 / max(px, .001) - .3);
      tone = off < 4.55 ? .55 + (speck(m * 40., spot * 30.) - .5) * .08 * fine - (fract(spot / .92) < .035 ? .2 * sharp : 0.) : .37 + (hash(floor(flag) + 500., row) - .5) * .09 * sat(cell * .5) + (mix(grain(m, spot, 13., 8., some), speck(m * 60., spot * 50.), fine) - .5) * .07 - (joint < .035 ? .15 * sharp : 0.);
    }
    if (snow > .05 && paved < 1) tone = mix(tone, off < 5.1 ? .98 : .74 + mix(speck(m * 9., spot * 5.), speck(m * 50., spot * 40.), fine) * .12, snow * .92);
  }
  if (snow > .05 && side < ${f(HALF_ROAD)}) { float tongue = lumps(spot * 5. + m * 9. - tick * .5, m * 2.2 + 20.) - .5; if (tongue > 0.) tone = mix(tone, .82, min(.75, tongue * 4.) * snow * (1. - painted * .6)); }
  if (wet > .2 && side < ${f(HALF_ROAD)}) {
    pooling = max(pooling, sat((lumps(spot * (endless > 0. ? 2.1333333 : 2.1), m * 1.7 + 30.) - .42) * 5.)); float w = min(1., wet);
    tone *= 1. - .2 * w * (1. - painted); sheen = min(1.2, wet) * (low * .4 + .02) * min(1., away / 16.) * (.3 + pooling * .9) * (.9 + .2 * speck(at.x * 3. + tick * .1, at.z * 3.));
    light *= 1. + pooling * .22; watery = (.35 + pooling * .65) * w;
  }
  float level = tone * (dark + light * (1. - snow * .5)) + painted * (.14 + light * .5) + sheen;
  level += tone * .95 * standing(at) + tone * moonOn(at, vec3(0., 1., 0.), 0.) * (1. - painted);
  if (kind.z > .5) { float from = max(0., 8.6 - side), spill = which == 1 ? bay.y * step(grassy.y, lit) : bay.x * step(grassy.x, lit); level += (.25 + tone) * spill * .62 * exp(-from * .62) * step(side, 8.8); if (wet > .2) { vec4 m2 = streetWet(at, side < 5.96 ? pooling : .25, px); level += m2.r * m2.a * min(1., wet); watery = 0.; } }
  if (snow > .05 && level > .62) level = .62 + (level - .62) * mix(1., .34, snow);
  if (painted < .3 && level > .68) level = .68 + (level - .68) * .25;
  level += (haze + light * (clear < 90. ? .22 : .05) - level) * fogAt(away);
  shown = vec4(level, watery, 0., 1.);
}`,
};

// ---- the land, from the roadside down to the fields and the water
const FIELDS = `
float fields(vec2 p, float px, float bright) {
  float a = (p.x + sin(p.y / 97.) * 26. + sin(p.y / 41.) * 7.) / 58., b = (p.y + sin(p.x / 113.) * 34. + sin(p.x / 47.) * 8.) / 76.;
  float m = floor(a), n = floor(b), u = a - m, v = b - n, kind = hash(m, n), thick = (2.6 + hash(m * 3., n) * 1.6 + px * .6) / 58.;
  float near = sat(1.4 - px * .5);
  float tone = (.52 + kind * .62) * (.92 + mix(.5, hash(floor(p.x / 3.), floor(p.y / 3.)), near) * .16);
  if (kind < .4) tone -= mix(.08, step(.5, fract((kind < .2 ? p.x : p.y) / 6.4)) * .16, sat(1.6 - px * .55));
  if (kind > .86) tone = .2 + mix(.5, hash(floor(p.x / 4.), floor(p.y / 4.)), sat(1.5 - px * .3)) * .34;
  if (snow > .02) tone = mix(tone, .95, snow * (kind > .86 ? .3 : .7));
  float hedge = max(sat((thick - u) * 58. / max(px, .6) + .5), sat((thick * .75 - v) * 76. / max(px, .6) + .5));
  return mix(tone, .26 * (.7 + mix(.5, hash(floor(p.x / 2.), floor(p.y / 2.)), near) * .6), hedge) * bright;
}`;
export const LAND = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in float wild; in vec2 cover; out vec3 at; out float far; out vec3 lie; out vec2 over2;
void main() { at = place; far = wild; lie = normal; over2 = mixed > .5 ? cover : vec2(0.); gl_Position = put(place); }`,
  fragment: `${OUT}
in vec3 at; in float far; in vec3 lie; in vec2 over2; uniform float shine; uniform float shineAt; uniform float endless; ${FIELDS} ${CRAG} ${FIELD}
void main() {
  if (inHill > .5 && dot(lie.y < 0. ? -lie : lie, eye - at) < 0.) discard; // the underside of it
  float away = length(at - eye), px = max(length(dFdx(at.xz)), length(dFdy(at.xz))), some = sat(.12 / px), fine = sat(.03 / px);
  vec3 n = normalize(lie); if (n.y < 0.) n = -n;
  float z = endless > 0. ? mod(at.z, endless) : at.z; // the same again in every stretch of a road with no end
  float grass = .13 + mix(.5, mix(speck(at.x * 12., z * 6.), speck(at.x * 40., z * 34.), fine), some) * .16 + mix(.5, speck(at.x * 1.6, z * .8), sat(1. / px)) * .07 + (lumps(at.x * 3., z * .7) - .5) * .12;
  if (over2.y > .01) { float heath = lumps(at.x * 1.9 + 120., at.z * .61 + 9.) * .7 + lumps(at.x * .55, at.z * .17) * .3; grass = mix(grass, (.07 + lumps(at.x * 9. + 40., at.z * 2.9) * .12 + mix(.5, speck(at.x * 11., at.z * 11.), some) * .1), smoothstep(.34, .62, heath) * over2.y * .9); }
  if (snow > .05) grass = mix(grass, .74 + mix(.5, speck(at.x * 9., at.z * 9.), some) * .12, snow * .92 * smoothstep(.45, .8, n.y));
  float light = lampsAt(at) + theirs(at); light /= 1. + light * .32;
  float here = grass * (dark * 1.05 + light + standing(at));
  float slope = .82 + .3 * dot(n, normalize(vec3(moonWay.x, 1.1, moonWay.y))) + (n.y - 1.) * .3;
  float bright = .15 + dark * .52 + moon * .26, open = fields(vec2(at.x, z), px, bright) * slope;
  if (endless > 0.) open = mix(open, .22 * bright * slope, sat((1.5 - min(z, endless - z)) / max(px, .6) + .5)); // with a hedge between one and the next
  open = mix(open, bright * 1.05 + .03, sat(sin(at.x / 150. + 1.) * sin(endless > 0. ? z * 31.4159265 / endless : at.z / 190.) * 1.6 - .45) * .5 * (1. - exp(-away / 260.)) * step(at.y, 24.));
  if (at.y < ${f(-2.6)}) open = mix(open, .34 * bright * (.8 + speck(at.x * 2., at.z * 2.) * .7), sat((${f(-2.6)} - at.y) * 2.)); // stones at the edge of the water
  float share = smoothstep(.05, 1., far), level = mix(here * slope, open + grass * light * .8, share);
  if (shaded > .5 && (mixed < .5 || over2.x > .002)) { float was = level, wasShare = share; // in the forest: last year's leaves and moss, all the way over the hills, and grass in the clearing
    float open2 = smoothstep(glade.z + 7., glade.z - 5., distance(at.xz, glade.xy) + (lumps(at.x * 5., at.z * 1.4) - .5) * 9.), clump = mix(.5, speck(at.x * 7., at.z * 7.), some);
    float floor2 = litter(at.xz, px); if (snow > .05) floor2 = mix(floor2, .74 + clump * .12, snow * .85 * smoothstep(.45, .8, n.y));
    light += spilled(at) * .55; float tone = mix(floor2, grass, open2), lid = smoothstep(90., 190., away); level = tone * (dark * .5 + low * .25 + .02 + light + standing(at) + moonOn(at, n, 0.)) * slope; level = mix(level, (.05 + dark * .14) * (.75 + .6 * lumps(at.x * 1.1, at.z * .9)) + snow * .1, lid * (1. - open2)); share *= .35;
    if (mixed > .5) { level = mix(was, level, over2.x); share = mix(wasShare, share, over2.x); }
  }
  if (peaked > .5) { // up the mountain: heather and thin grass, loose stones where it's steeper, and rock where it's too steep for either
    vec3 moonTo = normalize(vec3(moonWay.x, .75, moonWay.y)); float glim = dark * (.7 + .4 * n.y) + .03 + moon * .46 * sat(.1 + dot(n, moonTo)) + low * .1 + light + standing(at) * .8;
    float wide = lumps(at.x * .55, at.z * .17), patchy = lumps(at.x * 1.9 + 120., at.z * .61 + 9.), tuft = mix(.5, lumps(at.x * 9. + 40., at.z * 2.9), sat(.5 / px)), grit = mix(.5, speck(at.x * 11., at.z * 11.), some);
    float heath = mix(.15 + tuft * .2 + grit * .08, .07 + tuft * .11 + grit * .1, smoothstep(.34, .68, patchy * .7 + wide * .3)) * (.8 + .4 * wide);
    heath = mix(heath, grass * (.8 + .4 * wide), smoothstep(34., 9., away)); // it's the same grass by the road
    float stones = mix(.3, .17 + mix(.5, speck(at.x * 3.1, at.z * 3.1), sat(.3 / px)) * .2 + grit * .17, .8), steep = n.y + (patchy - .5) * .16;
    if (snow > .05) { heath = mix(heath, .74 + grit * .12, snow * .9 * smoothstep(.5, .8, n.y)); stones = mix(stones, .8, snow * .8 * smoothstep(.5, .8, n.y)); }
    float bare = mix(heath, stones, smoothstep(.87, .8, steep)); vec2 lean = vec2(at.x + at.z, at.y * 2.2 + (at.x - at.z) * .3); bare = mix(bare, mix(.02 + rocky(lean, some, fine) * .62, .8, snow * .7 * smoothstep(.45, .7, n.y)), smoothstep(.77, .69, steep));
    float shore2 = at.y - tarn.w + (lumps(at.x * 5., at.z * 1.6) - .5) * .7, hollow = step(distance(at.xz, tarn.xy), tarn.z); bare = mix(bare, .13 + grit * .22, hollow * smoothstep(1.3, .5, shore2));
    float lit2 = bare * glim; if (lit2 > .62) lit2 = .62 + (lit2 - .62) * .3; level = min(level, .4 + max(0., level - .4) * .35) * mix(1., 1.25, sat(away / 500.));
    float stream = abs(at.x - 1660. - sin(at.z / 210.) * 90. - sin(at.z / 77.) * 34.), wide3 = 19. + px * .5; if (stream < wide3 + 9.) { // the river, a long way down
      float turn2 = atan(at.x - eye.x, at.z - eye.z), gap2 = mod(turn2 - shineAt + 9.42478, 6.28319) - 3.14159, glints = .5 + .5 * lumps(at.x * 3. + tick * .03, at.z * 1.1);
      float river = .06 + low * .6 + dark * .25 + moon * .12 + shine * bell(gap2 / .34) * .75 * glints; level = mix(level, .1 * (dark + .3), smoothstep(wide3 + 9., wide3 + 3., stream) * .6); level = mix(level, river, sat((wide3 - stream) / max(1., px * .5))); }
    level = mix(lit2, level, far); share = mix(.62, 1., far);
  }
  float watery = 0.;
  if (paved > 0 && far < .999) { // the airfield, as far as its fence
    vec4 field = fieldAt(at.xz, px, grass, 0.); float w = min(1., wet) * field.w, tone = field.x; float glim = dark * 1.05 + light * (1. - snow * .4) + standing(at) + moon * .05;
    if (w > .05) { tone *= 1. - .2 * w * (1. - field.y); watery = (.3 + field.z * .65) * w * step(.2, wet); }
    float lit2 = tone * glim * mix(slope, 1., field.w) + field.y * (.05 + light * .25) + low * .22 * w * min(1., away / 16.) * (.3 + field.z * .9); if (lit2 > .68) lit2 = .68 + (lit2 - .68) * .25;
    level = mix(lit2, level, smoothstep(.2, 1., far)); share = smoothstep(.2, 1., far); watery *= 1. - share;
  }
  if (mixed > .5 && tide < -50. && n.y < .8) { // a road somebody's made can be a long way above another part of itself: bare rock, wherever it's too steep for grass
    float glim = dark * (.6 + .4 * n.y) + .04 + moon * .4 * sat(.15 + dot(n, normalize(vec3(moonWay.x, .7, moonWay.y)))) + light + standing(at);
    float stands = smoothstep(.76, .64, n.y + (lumps(at.x * 2.3 + at.y, at.z * .9) - .5) * .2); level = mix(level, crag(at, n, px) * (glim > .4 ? .4 + (glim - .4) * .25 : glim), stands * (1. - .6 * snow * step(.6, n.y))); share *= 1. - stands * .6;
  }
  if (tide > -50.) { // beside the sea: shingle at the edge of it, and bare rock wherever it's too steep for grass
    float glim = dark * 1.05 + .04 + moon * .3 * sat(.25 + dot(n, normalize(vec3(moonWay.x, .5, moonWay.y)))) + light + standing(at) + swept(at) * .6;
    float high = at.y - tide + (lumps(at.x * 4., at.z * 1.3) - .5) * 1.6, stones = .17 + mix(.5, speck(at.x * 9., at.z * 9.), sat(.2 / px)) * .22 + (speck(at.x * 1.3, at.z * 1.3) - .5) * .1 * sat(1.4 / px);
    stones *= mix(.5, 1., smoothstep(.3, 1.1, high)) * (1. - .3 * bell((high - 1.7) / .16)); if (snow > .05) stones = mix(stones, .85, snow * smoothstep(1.3, 2., high));
    level = mix(level, stones * glim, smoothstep(2.9, 2.2, high)); level = mix(level, crag(at, n, px) * (glim > .4 ? .4 + (glim - .4) * .25 : glim), smoothstep(.8, .66, n.y));
    level += swept(at) * .06;
  }
  level = mix(level, haze * mix(1., 1.05, share), 1. - exp(-away / (clear * mix(1., 3.2, share))));
  shown = vec4(level, watery, 0., 1.);
}`,
};
export const WATER_SURFACE = {
  vertex: LAND.vertex,
  fragment: `${OUT}
in vec3 at; in float far; in vec3 lie; uniform float shine; uniform float shineAt;
void main() {
  vec3 to = at - eye; float away = length(to), deep = length(to.xz), turn = atan(to.x, to.z), px = max(length(dFdx(at.xz)), length(dFdy(at.xz)));
  float line = floor(log(deep + 4.) * 30. + tick * .008), run = (turn * 60.) * (1. + 14. / deep) + speck(line, 3.) * 9.;
  float ripple = abs(fract(run) - .5) < .42 ? speck(line, floor(run) + floor((tick + line * 7.) / 46.) * 31.) : 0.;
  float gap = mod(turn - shineAt + 9.42478, 6.28319) - 3.14159, path = shine * bell(gap / .085) * (ripple > .4 ? .62 : .14);
  float level = .05 + low * .4 + moon * .05 + dark * .16 + (ripple > .74 ? .04 + low * .16 + moon * .07 : 0.) + path;
  shown = vec4(mix(level, haze * 1.03, 1. - exp(-away / (clear * 2.6))), 0., 0., 1.);
}`,
};

/** The canal: nearly still, with the houses along it upside down in it. `mirror` is the picture of them, made first. */
export const CANAL = {
  vertex: LAND.vertex,
  fragment: `${OUT}
in vec3 at; in float far; in vec3 lie; uniform sampler2D mirror2; uniform vec2 size; uniform vec2 mirrored;
void main() {
  vec3 to = at - eye; float away = length(to), px = max(length(dFdx(at.xz)), length(dFdy(at.xz))), t = tick / 60., seen = sat(1.3 - px * 1.6);
  vec2 p = at.xz, n = vec2(sin(p.x * 1.9 + t * .9 + sin(p.y * .7) * 2.) + sin(p.y * 3.1 - t * 1.3 + p.x), sin(p.y * 2.3 + t * .8 + sin(p.x * .9) * 2.) + sin(p.x * 3.7 + t * 1.1 - p.y)) * .25 + (vec2(lumps(p.x * 9. + t * 2., p.y * 2.3), lumps(p.y * 9. + 300. - t * 2., p.x * 2.3)) - .5) * .9;
  float gaze = sat(-to.y / away), back = .05 + .95 * pow(1. - gaze, 4.), strong = .011 + .01 * min(1., rain2());
  vec2 uv = gl_FragCoord.xy / size + vec2(n.x * .3, n.y) * strong * mix(.5, 1., seen) * min(1., 9. / away + .25); vec4 got = texture(mirror2, uv) * .5 + texture(mirror2, uv + vec2(0., .006)) * .25 + texture(mirror2, uv - vec2(0., .006)) * .25;
  float sky = mix(low * .9, topLight, sat(gaze * 1.4)), above = mirrored.y > .5 ? mix(sky, got.r, got.a) : sky;
  float shines = got.a > .5 ? max(0., got.r - .5) * .9 : 0., level = .015 + dark * .1 + above * mix(.55, .95, back) + shines + n.y * .02 * (low + .2); if (level > .75) level = .75 + (level - .75) * .3;
  shown = vec4(mix(level, haze, fogAt(away)), 0., 0., 1.);
}`.replace("void main() {", "float rain2() { return max(0., wet); }\nvoid main() {"),
};
/** The sea: waves from out in the open, and a chop on top of them that goes with the wind. It takes its light from the sky, and gives back whatever's shining. */
export const SEA_SURFACE = {
  vertex: LAND.vertex,
  fragment: `${OUT}
in vec3 at; in float far; in vec3 lie; uniform float shine; uniform float shineAt; uniform float sunUp; uniform sampler2D depths; uniform vec4 depthsAt; uniform vec4 harbour[12];
vec2 slope; float left; // how the water leans here, and how much of the leaning is too small to see
void wave(vec2 way, float len, float steep, vec2 p, float t, float px) { float k = 6.2832 / len, seen = sat(1.6 - px * 3.4 / len); float turn = dot(p, way) * k - sqrt(9.8 * k) * t; slope += way * cos(turn + sin(turn) * .5) * steep * seen; left += steep * steep * .5 * (1. - seen * seen); }
/** How brightly a light in this direction comes back off it. */
float glint(vec3 v, vec3 l, float tight) { vec3 h = v + l; vec2 want = -h.xz / max(h.y, .002) - slope; float s = tight + left; return exp(-dot(want, want) / (2. * s)) * min(1., .009 / s + .35); }
void main() {
  vec3 to = eye - at; float away = length(to), px = max(length(dFdx(at.xz)), length(dFdy(at.xz))), t = tick / 60.; vec3 v = to / away; vec2 p = at.xz;
  float under = texture(depths, (p - depthsAt.xy) / depthsAt.zw).r * 14. - 3.;
  float gust = lumps(p.x * .9 + t * 3., p.y * .16 + t * .2), rough = swell * (.55 + gust * .9) * mix(.45, 1., smoothstep(.5, 6., under)); // sheltered in the shallows
  vec2 q = p + (vec2(lumps(p.x * 1.7, p.y * .5), lumps(p.y * 1.6 + 300., p.x * .4)) - .5) * 9.;
  slope = vec2(0.); left = .0009 + .0022 * rough;
  wave(vec2(-.29, -.957), 31., .055 * rough, q, t, px); wave(vec2(.12, -.993), 19., .06 * rough, q, t, px); wave(vec2(-.68, -.733), 11.3, .07 * rough, q, t, px);
  wave(vec2(.8, -.6), 6.1, .075 * rough, q, t, px); wave(vec2(-.95, .31), 3.7, .07 * rough, q, t, px); wave(vec2(.45, .893), 2.1, .075 * rough, p, t, px); wave(vec2(.97, -.24), 1.15, .07 * rough, p, t, px);
  vec3 n = normalize(vec3(-slope.x, 1., -slope.y)); float face = max(dot(n, v), 0.), back = .02 + .98 * pow(1. - face, 5.) / (1. + 2.6 * sqrt(left));
  float lift = sat((2. * dot(n, v) * n.y - v.y + sqrt(left) * .55) / .5), sky = mix(low, topLight, pow(lift, .85));
  float deep = .02 + dark * .26 + topLight * .2, level = mix(deep, sky * (snow > .05 ? .8 : .94), sat(back));
  level += (slope.x * .5 - slope.y) * (.42 + low * 1.1) * exp(-away / 260.); // the side of each that faces the light
  // The path the moon lays on it, or the last of the sun.
  if (shine > .01) { float high = sunUp > .5 ? .05 : .255; level += shine * glint(v, normalize(vec3(sin(shineAt), high, cos(shineAt))), .0055) * mix(.42, 1.05, mix(.5, smoothstep(.42, .6, lumps(q.x * 7. + t * 3., q.y * 2.6 - t)), sat(1.4 - px * .7))); }
  // And the lamps along the harbour, drawn out into long streaks.
  if (clear > 60.) for (int i = 0; i < 12; i++) { if (harbour[i].w <= 0.) continue; vec3 l = harbour[i].xyz - at; float gone = length(l); if (gone > 900.) continue; level += harbour[i].w * glint(v, l / gone, .0011) * min(1., 26. / gone + .12) * exp(-(gone + away) / (clear * 3.)); }
  level += swept(vec3(at.x, lantern.y - min(lantern.y - at.y, 6.), at.z)) * (.05 + .3 * sat(slope.y * 6. + .3));
  // Where it breaks: rollers coming in over the shallows, and the wash running up and back.
  float broken = lumps(p.x * 5. + t * 1.5, p.y * 1.4), lace = mix(.5, speck(p.x * 6. + floor(t * 3.) * .37, p.y * 6.), sat(.3 / px)), wash = sin(t * .75 + lumps(p.x * .8, p.y * .2) * 12.) * .22 * (.6 + swell * .5);
  float shallow = under + wash, foam = smoothstep(.55 + swell * .35, .05, shallow + (broken - .5) * .5) * (.55 + lace * .6);
  float roll = fract(under / 1.7 + t * .14 + broken * .5), crest = smoothstep(.6, .95, roll) * (1. - smoothstep(.95, 1., roll)); foam = max(foam, crest * smoothstep(2.6 + swell * 2.4, .9, under) * smoothstep(.36, .6, broken + swell * .12) * (.4 + lace * .7));
  // White horses, once it's blowing.
  if (swell > .9) { float cap = lumps(p.x * 5.3 - t * 7., p.y * 5.9 + t * 1.6) * .55 + lumps(p.x * 17. + t * 6., p.y * 14.) * .45; foam = max(foam, smoothstep(.6 - (swell - .9) * .04, .68, cap) * (.35 + lace * .6)); }
  if (level > .7) level = .7 + (level - .7) * .35;
  float lit = dark * 1.5 + .1 + moon * .26 + low * .22 + min(.5, lampsAt(at) * .5) + standing(at) * .6 + swept(vec3(at.x, lantern.y, at.z)) * .4;
  level = mix(level, min(.8, lit), sat(foam) * .9);
  shown = vec4(mix(level, haze * 1.03 + (low - haze) * .25 * smoothstep(300., 2500., away), 1. - exp(-away / (clear * 3.1))), 0., 0., 1.);
}`,
};

// ---- stone: banks held back with it, and walls. Three sheets of it, one above another
export const STONE = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in vec4 lay; in vec2 sort; out vec3 at; out vec4 on; flat out vec2 what;
void main() { at = place; on = lay; what = sort; gl_Position = put(place); }`,
  fragment: `${OUT} precision highp sampler2DArray;
in vec3 at; in vec4 on; flat in vec2 what; uniform sampler2DArray sheets;
void main() {
  if (inHill > .5 && what.x < .5 && between(at)) discard;
  float along = on.x, up = on.y, high = on.z, scale = what.x < .5 ? 44. : 74., away = length(at - eye);
  bool ring = false; if (high > 15.) { // the side of the causeway, on its arches
    float bay = mod(along, 10.) - 5., spring = -5.2, over = up > spring ? length(vec2(bay, (up - spring) * 1.05)) : abs(bay); if (over < 3.7) discard; ring = over < 4.25 && up > spring; }
  float tone = texture(sheets, vec3(along * scale / 256., up * scale / 128., what.x)).r; if (what.x > .5 && high - up < .09) tone = .85; if (ring) tone = tone * .6 + .36;
  if (snow > .05 && (high - up < .3 || tone < .24)) tone += (.86 - tone) * snow * (high - up < .3 ? 1. : .6);
  if (high > 8.5 && tide > -50.) tone *= mix(.45, 1., smoothstep(tide + .4, tide + 2.2, at.y)); float light = glowing(at) * what.y; if (what.y >= 1.) light = min(light, 1.05);
  shown = vec4(mix(tone * light * (.72 + .3 * min(1., tide > -50. ? max(-.5, up) : up)) * on.w, haze, fogAt(away)), 0., 0., 1.);
}`,
};
// ---- a grass bank: rows of blades, each further back and higher
export const TURF = {
  vertex: STONE.vertex,
  fragment: `${OUT}
in vec3 at; in vec4 on; flat in vec2 what;
void main() {
  if (inHill > .5 && between(at)) discard;
  float along = on.x, up = on.y, high = on.z, nth = what.x, seed = nth * 53., away = length(at - eye), px = max(length(vec2(dFdx(along), dFdy(along))), 1e-4);
  float tuft = sin(along * .37 + seed) * .2 + sin(along * 1.1 + seed * 2.) * .12 + speck(along * 2.2, seed) * .12 + speck(along * 7., seed + 1.) * .12 + (px < .06 ? speck(along * 26., seed + 2.) * .13 : .06);
  float top = high * (nth + 1.) / 7. + tuft * min(1., high / 2.) - .12, down = top - up; if (down < 0.) discard;
  float light = glowing(at), base = (.27 + speck(along * .7, seed + 3.) * .2 + nth / 7. * .12) * light, blade = px < .14 ? speck((along + down * .3) * 24., seed + floor(down * 4.)) * .4 + .72 : .92;
  float tone = base * blade * (1.22 - min(.5, down * .95) * (1. - snow * .6));
  tone = mix(min(.8, tone), min(.74, .62 * light), snow * (.3 + sat(1. - down * 1.1) * .5));
  shown = vec4(mix(tone, haze, fogAt(away)), 0., 0., 1.);
}`,
};
// ---- pressed steel, on posts
export const RAIL = {
  vertex: STONE.vertex,
  fragment: `${OUT}
in vec3 at; in vec4 on; flat in vec2 what;
void main() {
  float up = on.y, post = min(mod(on.x, 2.), 2. - mod(on.x, 2.)), away = length(at - eye), shade = min(.95, .66 * glowing(at)), tone = -1., px = max(length(vec2(dFdx(on.x), dFdy(on.x))), 1e-4);
  if (what.x > .5) { // a white fence: two rails, and posts with a cap on
    if ((up > .42 && up < .6) || (up > .8 && up < .98)) tone = up > .8 ? (up > .93 ? 1.15 : .74) : up > .55 ? 1.15 : .72;
    if (post < .095 && px < .3) tone = up > 1.08 ? 1.35 : mod(on.x + .095, 2.) < .07 ? 1.25 : .95; if (tone < 0.) discard; if (snow > .05 && (up > .93 || (up > .55 && up < .6))) tone = mix(tone, 1.5, snow); shown = vec4(mix(shade * tone, haze, fogAt(away)), 0., 0., 1.); return; }
  if (up > .4 && up < .84) tone = .5; if (up > .43 && up < .56) tone = .8; if (up > .52 && up < .57) tone = 1.05; if (up > .66 && up < .8) tone = .86; if (up > .77 && up < .86) tone = 1.3;
  if (tone < 0. && post < .1 && px < .3) tone = mod(on.x + .1, 2.) < .06 ? .95 : .6;
  if (tone < 0.) discard; if (snow > .05 && up > .8) tone = mix(tone, 1.5, snow);
  shown = vec4(mix(shade * tone, haze, fogAt(away)), 0., 0., 1.);
}`,
};

// ---- whatever grows, and the animals: flat pictures that always turn to face you
export const LEAF = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; in vec4 root; in vec4 sort; out vec3 at; out vec2 dotAt; flat out vec4 kind; flat out float lit; flat out float lost; uniform vec2 shapes[64];
/** Whether it stands where the car is, or between it and you. */
bool inTheWay(vec2 p) { vec2 run = car.xz - eye.xz; float share = sat(dot(p - eye.xz, run) / max(dot(run, run), .01)); return distance(p, eye.xz + run * share) < 2.5; }
void main() {
  vec2 shape = shapes[int(sort.x)]; float tall = root.w, wide = tall * shape.x / shape.y; vec2 to = root.xz - eye.xz; float away = length(to); vec2 across = vec2(to.y, -to.x) / max(away, .001);
  // Right beside you it turns square to the picture, or its near side would be stretched.
  float beside = smoothstep(1.5, .7, put(root.xyz).w / wide); if (beside > 0.) across = normalize(mix(across, normalize(vec2(seen[2][3], -seen[0][3])), beside));
  at = root.xyz + vec3(across.x * corner.x * wide, corner.y * tall, across.y * corner.x * wide);
  dotAt = vec2((corner.x + .5) * shape.x, (1. - corner.y) * shape.y); if (sort.y > .5) dotAt.x = shape.x - dotAt.x; kind = sort;
  lit = glowing(root.xyz + vec3(0., min(1.2, tall * .3), 0.)); lost = fogAt(away);
  gl_Position = put(at); if (away < sort.w || gl_Position.w < cut || (tall > 1.2 && inTheWay(root.xz)) || (inHill > .5 && gl_Position.w < cut + 7. && root.y > car.y + 1.2)) gl_Position = vec4(2., 2., 2., 1.);
}`,
  fragment: `${OUT} precision highp sampler2DArray;
in vec3 at; in vec2 dotAt; flat in vec4 kind; flat in float lit; flat in float lost; uniform sampler2DArray plates; uniform vec2 shapes[64];
vec2 look(vec2 p) { return texture(plates, vec3(p / float(textureSize(plates, 0).x), kind.x)).rg; }
void main() {
  vec2 p = dotAt; float px = length(fwidth(dotAt)) * .7;
  if (px < .8) { float share = min(.75, (1. / max(px, .05) - 1.25) * .9), k = floor(p.x * 3.), j = floor(p.y * 3.); p += (vec2(speck(k, j), speck(k + 40., j + 7.)) - .5) * 2. * share; p = clamp(p, vec2(.5), shapes[int(kind.x)] - .5); p = floor(p) + .5; }
  vec2 seen = look(p); float edge = px > 1.5 ? .34 : .5; if (seen.g < edge) discard; float tone = seen.r / max(seen.g, .01);
  float height = at.y - car.y, own = lit; // and the top of a tall one is out of the beam
  float beam = lampsAt(at) * 1.35, base = lit - min(1.1, lampsAt(vec3(at.x, car.y + .7 + incline * max(0., dot(at.xz - car.xz, way)), at.z)) * 1.35); own = max(dark * 1.05 + .05 + snow * .3, min(lit, dark * 1.05 + .05 + snow * .3 + standing(at) * .5 + min(1.1, beam + theirs(at))));
  if (snow > .05) { vec2 above = look(p - vec2(0., max(1., shapes[int(kind.x)].y * .035))); if (above.g < .5 || tone - above.r / max(above.g, .01) > .16) tone += (1.05 - tone) * snow * .75; }
  shown = vec4(tone * softly(own) * kind.z * (1. - lost) + haze * lost, 0., 0., 1.);
}`,
};

// ---- buildings and everything else that's been made
export const MADE = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in vec2 lay; in vec3 sort; out vec3 at; out vec3 face; out vec2 on; flat out vec3 what;
void main() { at = place; face = normal; on = lay; what = sort; if (fract(sort.x) > .2) { float t = tick / 60. + sort.z * 1.7, up = at.y - tide; at += vec3(sin(t * .9) * .045 * up, sin(t * 1.3) * .13, cos(t * .8 + 1.) * .03 * up) * (.5 + swell * .6); what.x = floor(sort.x); } gl_Position = put(at); }`, // whatever's afloat goes with the water
  fragment: `${OUT} ${CRAG}
in vec3 at; in vec3 face; in vec2 on; flat in vec3 what; uniform float litBy; uniform sampler2D glyphs;
void main() {
  if (1. / gl_FragCoord.w < cut || (cut > 0. && behindWall(at, 1.3))) discard;
  int kind = int(what.x + .5); float tone = what.y, seed = what.z, u = on.x, v = on.y, away = length(at - eye), px = max(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(v), dFdy(v)))), near = sat(.16 / px - .4), own = 0.;
  vec3 n = normalize(face), to = normalize(eye - at); if (dot(n, to) < 0.) n = -n;
  if (kind == 1) { float line = floor(v / .32), block = u / .62 + mod(line, 2.) * .5 + 40.; tone *= mix(1., (fract(v / .32) < .14 || fract(block) < .09) ? .66 : .82 + hash(floor(block) + seed * 31., line) * .4, near); }
  else if (kind == 2) { float line = floor(v / .26), tile = u / .36 + mod(line, 2.) * .5 + 40.; tone *= mix(1., (.85 + hash(floor(tile) + seed * 7., line) * .35) * (fract(v / .26) < .22 ? .6 : 1.), near); }
  else if (kind == 3) { float plank = u / .42 + 40.; tone *= mix(1., fract(plank) < .16 ? .55 : .85 + hash(floor(plank), 7.) * .3, near); }
  else if (kind == 4 || kind == 5) { // a window: u and v run from 0 to 1 over it, with its frame
    float across = abs(u - .5) * 2., down = abs(v - .5) * 2.; bool frame = across > .84 || down > .84, bar = across < .07 || abs(v - .56) < .035; if (kind == 4) { tone *= frame ? 1.6 : 0.; own = frame ? 0. : bar ? .28 : .98 - (1. - v) * .2; } else tone = frame ? tone * 1.6 : bar ? tone * 1.1 : .09; }
  else if (kind == 6) { float crack = abs(fract(u * .7) - .5 - sin(v * 2.3 + seed) * .16) < .02 ? .5 : 1.; tone *= mix(1., crack * (.86 + hash(floor(u * 18.), floor(v * 18.)) * .28), near) * (1. + .22 * sin(u * 5. + seed + sin(v * 3.) * 2.) * sin(v * 4.1)); }
  else if (kind == 7) tone *= .65 + .7 * sin(fract(v / .42) * 3.14159) * mix(.9, 1.1, hash(floor(u * 1.6), floor(v / .42)));
  else if (kind == 8) tone *= mod(floor(length(on) * 5.5), 2.) > .5 ? 1.4 : .8; // the ends of bales and logs
  else if (kind == 9) { own = seed > 76.5 && seed < 77.5 ? mix(.05, tone, lantern.w) : tone; tone = 0.; } // 77 is the lighthouse's own
  else if (kind == 10) { float tip = (1. - abs(v * 2. - 1.)) * .34, x = (u - .5) * seed; if (x > tip - .29 && x < tip - .03) tone = .04; own = tone * .3; tone *= 1.2; }
  else if (kind == 11) tone *= crag(at + seed, n, px) * 3.;
  else if (kind == 12) { float plate = min(abs(fract(u / 1.3) - .5) * 1.3, abs(fract(v / .92 + floor(u / 1.3) * .37) - .5) * .92), rivet = length(fract(vec2(u, v) * 9.) - .5), grime = lumps(u * 9. + 40., v * 14.); tone *= mix(1., (plate > .438 ? .62 : 1.) * (rivet < .2 && plate > .4 ? 1.2 : 1.), sat(.03 / px - .25)) * (.86 + .28 * grime) * (1. - .18 * sat(-n.y)); } // metal, in plates
  else if (kind == 13) tone *= mix(.9, .62 + .55 * (.5 + .5 * sin(u * 24.)), sat(.05 / px - .25)) * (.72 + .56 * lumps(u * 4. + seed * 50., v * 5. + seed * 9.)) * (fract(u / 2.6) < .012 ? .6 : 1.); // iron, in waves
  else if (kind == 16) { float lift2 = fract(v / 1.22), boards = mix(.5, hash(floor(v / .2) + 40., floor(u / 2.4) + seed), near), run = lumps(u * 13. + seed * 9., v * .9 + 7.); tone *= (.86 + boards * .16 + (lumps(u * 5., v * 9.) - .5) * .5) * (1. - .34 * smoothstep(.5, .68, run)) * mix(1., lift2 < .025 ? .72 : 1., sat(.05 / px - .1)) + (mix(.5, speck(u * 50., v * 50.), sat(.02 / px)) - .5) * .14; } // poured concrete, with the rain down it
  else if (kind == 14) tone = mod(floor(u / .52 + 40.) + floor(v / .52 + 40.), 2.) > .5 ? tone : .1;
  else if (kind == 15) { float deep = texture(glyphs, vec2((seed + clamp(u, .03, .97)) / 15., v)).r; if (deep < .5) discard; }
  float sky = .84 + .2 * n.y + .1 * dot(n.xz, moonWay), facing = .55 + .45 * max(0., dot(n.xz, -way));
  float light = (dark + .1) * sky * 1.1 + min(1.1, lampsAt(at) * 1.35 + theirs(at)) * facing + standing(at) * .55 + swept(at) * .5 + (kind == 11 ? moon * .3 * sat(.2 + dot(n, normalize(vec3(moonWay.x, .5, moonWay.y)))) : 0.);
  if (kind == 12) { vec3 back = reflect(-to, n); light += (low * .5 + .03 + moon * .34) * pow(sat(.5 + back.y * .5), 3.) * (.35 + .65 * pow(1. - max(0., dot(n, to)), 2.)) + min(1., lampsAt(at)) * pow(max(0., dot(back, normalize(vec3(-way.x, .1, -way.y)))), 9.) * .9; }
  if (snow > .05 && n.y > .3) tone = mix(tone, .85, snow * smoothstep(.3, .6, n.y));
  float level = tone * light; level = level > .62 ? .62 + (level - .62) * .3 : level;
  level = mix(level, haze, fogAt(away)); if (own > 0.) level = mix(level + own, haze, fogAt(away * (clear < 90. ? .8 : .35)));
  shown = vec4(level, 0., 0., 1.);
}`,
};

// ---- light you can see the shape of, and the studs in the road
export const GLOW = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; in vec4 root; in vec2 sort; out vec2 on; flat out float much; uniform vec2 size; uniform float reach;
void main() { vec4 p = put(root.xyz); float away = p.w; on = corner; much = sort.x * exp(-max(away, 0.) / min(150., clear * 1.5)); vec2 r = max(vec2(root.w * reach / max(away, .1)), vec2(3. * g)); r = min(r, vec2(sort.y * g)); p.xy += corner * r * 2. / size * p.w; p.z -= .6 * p.w / max(away, 1.); gl_Position = away < .6 ? vec4(2., 2., 2., 1.) : p; }`,
  fragment: `${OUT}
in vec2 on; flat in float much; void main() { float away = length(on); if (away >= 1.) discard; shown = vec4(much * (1. - away) * (1. - away), 0., 0., 0.); }`,
};
/** The lighthouse's two beams, as far as the air shows them, and what the sea throws up when it's rough: `sort.x` is how far through the air it is. */
export const BEAM = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; in float side; out vec2 on; out float gone;
void main() { vec3 way3 = vec3(sweep.x, 0., sweep.y) * side; float runs = min(430., clear * 2.4), k = corner.y; vec3 p = lantern.xyz + way3 * (1.1 + k * runs); vec3 out3 = normalize(cross(way3, eye - p) + vec3(0., 1e-4, 0.)); p += out3 * corner.x * (.8 + k * runs * .034); on = corner; gone = length(eye - p); gl_Position = put(p); }`,
  fragment: `${OUT}
in vec2 on; in float gone; void main() { if (lantern.w <= 0.) discard; float k = on.y, side = 1. - abs(on.x); shown = vec4(lantern.w * (clear < 90. ? .3 : .15) * side * side * pow(1. - k, 1.7) * smoothstep(1., 9., gone) * exp(-gone / (clear * 2.2)), 0., 0., 0.); }`,
};
export const SPRAY = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; in vec4 root; out vec2 on; flat out float much; flat out float nth;
void main() { float beat = tick / 60. / (3.2 + root.w * 2.6) + root.w * 7.3, k = fract(beat), lap = floor(beat), big = (.35 + .65 * speck(lap, root.w * 400.)) * sat(swell - .75) * 1.5; float tall = big * (2.6 + root.w * 3.4), up = tall * 4. * k * (1. - k) * step(k, .999), wide = big * (1.2 + k * 3.2);
  vec2 to = root.xz - eye.xz; float away = max(length(to), .1); vec2 across = vec2(to.y, -to.x) / away; vec3 p = root.xyz + vec3(across.x * corner.x * wide, up * (corner.y * .5 + .5) + corner.y * wide * .22, across.y * corner.x * wide); on = corner; nth = root.w * 900. + lap; much = sat(big * 1.4) * (1. - k) * smoothstep(0., .08, k) * (1. - fogAt(away)) * smoothstep(3., 9., away);
  gl_Position = much < .01 ? vec4(2., 2., 2., 1.) : put(p); }`,
  fragment: `${OUT}
in vec2 on; flat in float much; flat in float nth; void main() { float r = length(on * vec2(1., .9)); if (r > 1.) discard; float torn = lumps(on.x * 34. + nth * 13., on.y * 9. + nth * 3.), share = sat((torn - .34 - r * .2) * 4.) * (1. - r * r) * much; if (share < .01) discard; float own = min(.85, .16 + dark * 1.3 + low * .4); shown = vec4(own * share, 0., 0., share); }`,
};
export const STUD = {
  vertex: `${VERTEX_HEAD}
in vec4 root; flat out float level; uniform float reach;
void main() { bool eyed = root.w > .5; vec3 spot = root.xyz; if (eyed) { vec2 to = normalize(spot.xz - eye.xz); spot += vec3(to.y, 0., -to.x) * (root.w > 20. ? root.w - 30. : root.w - 10.) - vec3(to.x, 0., to.y) * .2; } // an animal's eyes are to one side of the middle of it
  gl_Position = put(spot); float away = max(gl_Position.w, .1), lamp = lampsAt(root.xyz) + theirs(root.xyz) * .3;
  float shine = eyed ? sat(lamp * 9.) : sat(lamp * 14. + .3) * exp(-away / min(190., clear * 2.2)); level = eyed ? shine : mix(haze, 1., shine); if (root.w > 20.) { float beat = tick / 60. / 7. + speck(spot.x, spot.z); if (fract(beat) < .035 || speck(floor(beat), spot.x + spot.z) > .7) shine = 0.; } // there are some that blink, and go, and come back
  gl_PointSize = max(eyed ? 1. : g * .75, (eyed ? .1 : .14) * reach / away); if ((eyed && shine < .12) || (!eyed && (away < 5. || shine < .05))) gl_Position = vec4(2., 2., 2., 1.); }`,
  fragment: `${OUT}
flat in float level; void main() { shown = vec4(level, 0., 0., 1.); }`,
};
/** The car, or anything else that's painted by hand and stood in the place: a picture on the screen, as far off as what it's of. */
export const PAINTED = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; uniform vec4 box; uniform vec2 size; uniform float flatAt; out vec2 on;
void main() { on = corner; vec2 at = (box.xy + corner * box.zw) / size; gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., flatAt, 1.); }`,
  fragment: `${OUT}
in vec2 on; uniform sampler2D picture; uniform vec2 dots; uniform float share;
void main() { float v = texelFetch(picture, ivec2(min(floor(on * dots), dots - 1.)), 0).r; if (on.x < 0.) discard; if (v < -150.) shown = vec4(0., 0., 0., sat(-200. - v) * share); else if (v < -50.) { v += 100.; if (abs(v) < .001) discard; shown = vec4(v * share, 0., 0., 0.); } else shown = vec4(v * share, 0., 0., share); }`,
};

/** Marks in the wet, where the tyres let go. */
export const MARK = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in float much; out float share; out float away;
void main() { share = much; away = length(place - eye); gl_Position = put(place); }`,
  fragment: `${OUT}
in float share; in float away; void main() { shown = vec4(.05 * share * (1. - fogAt(away)), 0., 0., 0.); }`,
};

// ---- the sky, and the hills too far off to drive to
export const SKY = {
  vertex: `in vec2 corner; out vec2 on; void main() { on = corner; gl_Position = vec4(corner * 2. - 1., .999999, 1.); }`,
  fragment: `${OUT}
in vec2 on; uniform vec2 size; uniform float horizon; uniform float reach; uniform float facing; uniform float stars; uniform float sun; uniform float sunAt; uniform float sunUp; uniform float rain; uniform float moonAt; uniform float blink; uniform float wind; uniform float endless; uniform sampler2D ridges;
const float ROUND = 6.283185307;
float ridge(float turn, int which) { float at = turn / ROUND * 4096.; ivec2 a = ivec2(int(floor(at)) & 4095, which), b = ivec2((int(floor(at)) + 1) & 4095, which); return mix(texelFetch(ridges, a, 0).r, texelFetch(ridges, b, 0).r, fract(at)); }
float gapTo(float turn, float to) { return mod(turn - to + ROUND * 1.5, ROUND) - ROUND * .5; }
void main() {
  vec2 dot2 = on * size; float x = (dot2.x - size.x * .5) / reach, high = (dot2.y - (size.y - horizon)) / reach, tall = high / length(vec2(1., x)), turn = mod(facing + atan(x), ROUND);
  // Heights here are measured as the painted hills are, in dots of a picture 320 across.
  float h = tall * 215., up = sat(1. - tall / .335), below = 1. - up; bool thin = clear < 90.;
  float level = mix(mix(topLight, low, pow(up, 1.6)), haze, thin ? up : 0.);
  if (h > -1.) {
    if (stars > .1) {
      float deep = tall / .335, mid = .16 + .62 * pow(sin((turn - .6) * .5), 2.), o = deep - mid;
      if (abs(o) < .295) { float band = bell(o / .17); if (band > .05) { float dust = lumps(turn / ROUND * 5120., deep * 90.); level += stars * band * (max(0., dust - .36) * .62 + (speckle(turn * 700., (1. - deep) * 100.) > .982 ? .3 : 0.)) * (1. - moon * .35); } }
    }
    float toSun = gapTo(turn, sunAt), toMoon = gapTo(turn, moonAt);
    if (sun > .01) { vec2 there = vec2(x - tan(clamp(gapTo(sunAt, facing), -1.5, 1.5)), high); bool ahead = abs(gapTo(sunAt, facing)) < 1.5; float r = ahead ? length(there) / .8 : 9.; if (r < 1.) level += sun * (1. - r) * (1. - r); if (sunUp > .05 && ahead && length(there + vec2(0., (13. * (1. - sunUp) - 1.5) / 215.)) < .0256) level = .98; }
    if (moon > .05) { float swing = gapTo(moonAt, facing); vec2 m = vec2(x - tan(clamp(swing, -1.5, 1.5)), high - .255 * min(1.5, length(vec2(1., tan(clamp(swing, -1.5, 1.5)))))) / .0442; float r = abs(swing) < 1.5 ? length(m) : 99.; if (r < 6.5) level += .3 * moon * pow(1. - r / 6.5, 2.);
      if (r < 1.) { float face = .93; vec2 q = vec2(m.x, -m.y); if (length(q - vec2(-.35, -.2)) < .26) face = .74; if (length(q - vec2(.25, .3)) < .2) face = .78; if (length(q - vec2(.35, -.35)) < .15) face = .8; if (length(q - vec2(-.15, .5)) < .14) face = .76; level = mix(level, face, moon); } }
    float drift = tick * .012, thick = .52 + stars * .05 - (1. - moon) * .02 - (rain + snow > .1 ? .12 : 0.);
    if (clear > 60. && tall > 0.) {
      float over = 1. - tall / .335, lumpy = lumps(turn / ROUND * 2048. + drift, sign(over) * pow(abs(over), 1.4) * 120.) - thick;
      if (lumpy > 0.) { float bright = mix(topLight, low, .42 + up * .5) + moon * .3 * bell(toMoon / .44) + sun * .9 * bell(toSun / .56) * up; level = mix(level, bright * (1.18 - min(.42, lumpy * 2.6)), min(1., below * 5.) * clamp(.5 + over, 0., 1.) * min(1., lumpy * 14.)); }
      if (rain > .1) { float place = turn / ROUND * 3072. + tick * .05, line = 60. * pow(max(0., tall / .335), .7), low2 = lumps(place, line) * .7 + lumps(place * 2. + 300., line * 2. + 9.) * .3 - .4; if (low2 > 0.) level = mix(level, (topLight * .35 + low * .45) * (1.55 - min(1.15, low2 * 9.)), min(.85, .36 + rain * .2) * min(1., below * 4.) * min(1., low2 * 9.));
        float place2 = turn * 163. + up * 30. * wind * .05 + tick * .018 * wind, curtain = sat((lumps(place2, 21.) - .47) * 4.5) * min(.5, .17 * rain) * smoothstep(.12, .7, up); level = mix(level, haze * 1.08 + low * .26 + (lumps(place2 * 9., 40. + up * 3.) - .5) * .12, curtain); }
    }
  }
  if (!thin) for (int which = 0; which < 3; which++) {
    float top = ridge(turn, which) - 2.; if (h >= top) continue;
    float against = which == 0 ? .62 : which == 1 ? .4 : .2, place = turn / ROUND * 4096., w = float(which);
    float tone = mix(against * (.12 + dark * .5 + low * .62), haze, .1 + min(.5, rain * .16)) + snow * .08, rough = lumps(floor(place * (1.5 + w)), -floor(h) + 640.);
    float rowTall = (5. - w) * .5 * (.8 + rough * .6), wide = 5. + w * 4., depth = top - h, line = floor(depth / rowTall), tree = place / wide + speck(line, 5.) * 37. + rough * 1.6, side = abs(fract(tree) * 2. - 1.), part = fract(depth / rowTall);
    float leaf = side < .25 + part * .85 ? 1.05 + (.5 - fract(tree)) * .5 - part * .32 : .66; level = tone * (.62 + rough * .7) * leaf * (depth < 1. ? 1.15 : 1.) * (1. - min(.3, depth * .012));
  }
  if (!thin) {
    // A railway bridge a long way off, and the mast with its red light.
    float along = gapTo(turn, 3.05) * 215., stone = .2 + dark * .4; if (endless < .5 && along > 0. && along < 46. && h < 7. && h > -1.) { float arch = mod(along, 7.2); if (h > 5.) level = stone * 1.2; else if (arch < 1.8 || (h > 4. && (arch < 3. || arch > 6.))) level = stone; }
    float mast = gapTo(turn, 5.1) * 215., drop = 46. - h; if (peaked > .5) drop = -1.; if (drop > 0. && drop < (endless > 0. ? 48. : 34.) && abs(abs(mast) - drop * .11) < .3) level = topLight + .14; if (blink > .5 && peaked < .5) { float r = length(vec2(mast, h - 47.)); if (r < 6.) level += .5 * pow(1. - r / 6., 2.); if (r < .8) level = 1.; }
  }
  if (h < 0.) level = mix(level, haze * 1.03, smoothstep(0., -9., h));
  shown = vec4(level, 0., 0., 1.);
}`,
};
export const STAR = {
  vertex: `${VERTEX_HEAD}
in vec3 root; flat out float level; uniform float stars; uniform vec2 size; uniform float horizon; uniform float reach; uniform float facing; uniform float calm; uniform sampler2D ridges;
void main() { if (root.z > 0.) { int at = int(root.x / 6.28318531 * 4096.) & 4095; float h = root.y * 215. + 2.; if (h < max(texelFetch(ridges, ivec2(at, 0), 0).r, max(texelFetch(ridges, ivec2(at, 1), 0).r, texelFetch(ridges, ivec2(at, 2), 0).r))) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; return; } }
  float turn = mod(root.x - facing + 9.42477796, 6.28318531) - 3.14159265; float tall = root.y; if (abs(turn) > 1.45 || (root.z > 0. ? stars < .1 : clear < 90.)) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; return; }
  float x = tan(turn) * reach, y = tall * reach * length(vec2(1., tan(turn))); gl_Position = vec4(floor(x) / size.x * 2., (floor(size.y - horizon + y) + .5) / size.y * 2. - 1., .999998, 1.);
  float twinkle = calm > .5 || root.z < .8 ? 1. : .6 + .4 * sin(tick * .05 + root.x * 90.); level = stars * (.34 + pow(root.z, 3.) * .75) * twinkle; if (root.z < 0.) { level = .38 - root.z * .5; gl_PointSize = max(1., floor(-root.z * g * .75 + .5)); return; } gl_PointSize = root.z > .93 ? max(2., floor(g * .8 + .5)) : root.z > .45 ? max(1., floor(g * .6 + .5)) : 1.; }`,
  fragment: `${OUT}
flat in float level; void main() { shown = vec4(level, 0., 0., 0.); }`,
};

// ---- what falls: each drop or flake hangs in the same air you drive through
export const FALLING = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; in vec4 seed; flat out float level; out vec2 on; flat out float soft; uniform vec3 moving; uniform float wind; uniform float rain; uniform vec2 size; uniform float reach; uniform float many; uniform float inside;
void main() {
  bool flake = snow > rain; vec3 room = flake ? vec3(30., 9., 30.) : vec3(27., 9., 27.); float t = tick / 60., fall = flake ? .9 + seed.w * .7 : (9.4 + min(1., rain - .2) * 1.2) * (.9 + seed.w * .2);
  vec3 p = seed.xyz * room; p.y -= t * fall; vec2 blown = vec2(way.y, -way.x) * 0. + vec2(.8, .6) * wind * t; p.xz += blown;
  if (flake) p.xz += sin(tick * (.018 + seed.w * .02) + seed.x * 900.) * .35;
  vec3 from = eye - vec3(room.x * .5, 2.6, room.z * .5); p = from + mod(p - from, room);
  vec3 drop = flake ? vec3(0.) : vec3(-.8 * wind, fall, -.6 * wind) * .036; vec4 a = put(p), b = put(p + drop + moving * (flake ? .012 : .036));
  float away = a.w; on = corner; soft = flake ? 1. : 0.; if (seed.x * 7919. - floor(seed.x * 7919.) > many || a.w < 1. || b.w < .8) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float lamp = min(1.1, lampsAt(p)), near = smoothstep(1., 3.6, away) * (1. - smoothstep(9., 14.5, away) * .75); if (flake) soft = max(near, .01);
  level = flake ? min(1., .3 + low * .45 + dark * .3 + lamp * .75) * near : (min(.36, .12 + low * .34 + dark * .12) + lamp * (inside > .5 ? .6 : .74)) * near;
  vec2 A = a.xy / a.w * size * .5, B = b.xy / b.w * size * .5, run = B - A; float r = flake ? clamp((.034 + seed.w * .034) * reach / away, .7, 2.6 * g) : (away < 4.5 ? g * .45 : .5); float runs = length(run); run = runs > .01 ? run / runs : vec2(0., 1.); runs = min(runs, 70. * g); vec2 side = vec2(-run.y, run.x);
  vec2 q = A + side * corner.x * r + (corner.y > 0. ? run * (runs + (flake ? r : 0.)) : -run * (flake ? r : 0.)); gl_Position = vec4(q / size * 2., a.z / a.w, 1.);
}`,
  fragment: `${OUT}
flat in float level; in vec2 on; flat in float soft; void main() { float share = soft > 0. ? sat((1. - length(vec2(on.x, on.y * 2. - 1.))) * 2.2) : 1. - (on.y * .5 + .5) * .75; shown = vec4(level * share, 0., 0., share * soft * .9); }`,
};
// ---- fog lying across the road in low banks, or powder blowing over it
export const BANKS = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; in vec4 root; out vec3 at; out vec2 on; flat out float nth; flat out float tall;
void main() { bool fog = clear < 95.; tall = fog ? 1.1 + root.w * 1.9 : .55; vec2 to = root.xz - eye.xz; float away = length(to); vec2 across = vec2(to.y, -to.x) / max(away, .01); on = vec2(corner.x * 34., corner.y); nth = root.w * 400.; at = root.xyz + vec3(across.x * on.x, corner.y * tall, across.y * on.x); gl_Position = away > 92. || (!fog && away > 46.) || away < 3.2 ? vec4(2., 2., 2., 1.) : put(at); }`,
  fragment: `${OUT}
in vec3 at; in vec2 on; flat in float nth; flat in float tall;
void main() {
  bool fog = clear < 95.; float away = length(at - eye), thick = (fog ? sat((95. - clear) / 55.) * (.14 + hash(floor(nth / 2.), 252.) * .42) : snow * .34) * smoothstep(3., 13., away), up = on.y, drift = tick * (fog ? .0055 : .055) + nth * 7.3;
  float lumpy = lumps((on.x + drift) * (fog ? 9. : 14.), up * 15. + nth * 5.) - .36 - up * .2; float share = min(1., lumpy * 5.) * thick * min(1., (1. - up) * 2.4) * min(1., up * 3.4) * sat((34. - abs(on.x)) * .2); if (share <= .004) discard;
  float own = fog ? min(.74, haze * 1.06) : min(.8, .3 + dark), lamp = min(1., lampsAt(at)) * (fog ? .38 * (1. - own) : .5) + standing(at) * .1; shown = vec4((own + lamp) * share, 0., 0., share);
}`,
};

/** At the very end: what's in the wet road, whatever is drawn over it all, and down to the grays with the light broken into dots. */
export const LAST = {
  vertex: `in vec2 corner; out vec2 on; void main() { on = corner; gl_Position = vec4(corner * 2. - 1., 0., 1.); }`,
  fragment: `precision highp float; precision highp int; in vec2 on; layout(location = 0) out vec4 shown; uniform sampler2D picture; uniform sampler2D over; uniform vec2 size; uniform float horizon; uniform float wet; uniform float tick; uniform float g; uniform float tones[17]; uniform float covered;
float hash(float x, float y) { int h = (int(x) * 374761393 + int(y) * 668265263) * 1274126177; return float(uint(h ^ int(uint(h) >> 15))) / 4294967296.; }
const float WEAVE[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
void main() {
  ivec2 at = ivec2(floor(on * size)); int row = int(size.y) - 1 - at.y; vec4 here = texelFetch(picture, at, 0); float v = here.r, deep = float(row) - horizon;
  if (wet > .05 && here.g > .01 && deep > 1.) {
    float shake = (hash(float(row), floor(tick / 8.)) - .5) * min(9. * g, deep * .12), from = horizon - deep * .82 + shake, aside = floor((hash(float(row), floor(tick / 4.) + 77.) - .5) * 3. * g + .5);
    float strong = min(1.2, wet) * .6 * exp(-deep / (120. * g));
    if (from >= 0.) { float above = texelFetch(picture, ivec2(clamp(at.x + int(aside), 0, int(size.x) - 1), int(size.y) - 1 - int(from)), 0).r; if (above > .3 && v < .84) v = min(.84, v + min(.6, above - .3) * strong * here.g); }
  }
  if (covered > .5) { float o = texelFetch(over, ivec2(at.x, row), 0).r; v = o < -50. ? v + o + 100. : o; }
  int most = 16; float seen = clamp(v, 0., .999) * float(most); int tone = int(seen + .999999 - (WEAVE[(row & 3) * 4 + (at.x & 3)] + .5) / 16.);
  shown = vec4(vec3(tones[clamp(tone, 0, most)] / 255.), 1.);
}`,
};
