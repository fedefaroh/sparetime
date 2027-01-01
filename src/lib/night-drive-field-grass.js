// The grass that stands up round you on the airfield, moving in the wind, and the searchlight that's still looking. No React.
import { OUT, VERTEX_HEAD } from "./night-drive-surfaces.js";
import { FIELD } from "./night-drive-field-ground.js";

export const [STRIDE, ACROSS] = [0.62, 168]; // metres from one tuft to the next, and how many there are each way
/** Each is a tuft with a place of its own on the map, and there are only ever the ones near you: `spot` is which, counted from the nearest to where you are. */
export const GRASS = {
  vertex: `${VERTEX_HEAD} ${FIELD}
in vec2 corner; in vec2 spot; out vec2 on; flat out vec4 mine; flat out vec2 lie; flat out float flat2; uniform sampler2D lies; uniform vec4 liesAt; uniform float wind; uniform float calm; uniform vec2 size;
void main() {
  gl_Position = vec4(2., 2., 2., 1.); on = vec2(0.); mine = vec4(0.); lie = vec2(0.); flat2 = 0.;
  const float stride = ${STRIDE.toFixed(3)}; vec2 cell = floor(eye.xz / stride) + spot; float a = speckle(cell.x, cell.y), b = speckle(cell.x + 7919., cell.y), c = speckle(cell.x, cell.y + 5407.);
  vec2 p = (cell + vec2(a, b)) * stride; vec2 to = p - eye.xz; float away = length(to), edge = ${(STRIDE * ACROSS * 0.5).toFixed(1)}; if (away > edge) return;
  if (abs(dot(vec2(seen[0][0], seen[2][0]), to)) > dot(vec2(seen[0][3], seen[2][3]), to) + 3.) return; // out of the picture
  vec2 map = texture(lies, (p - liesAt.xy) / liesAt.zw).rg; float gap = min(concreteGap(p), map.g - 7.5), room = gap + (b - .5) * .9; if (room < .25) { if (c < .985 || gap < -3.) return; }
  float patch2 = lumps(p.x * 2.1 + 40., p.y * .8), tall = (.16 + .5 * c * c * c + .34 * smoothstep(.45, .75, patch2)) * (.6 + .4 * sat(room * .5)); if (room < .25) tall *= .5;
  float fade = smoothstep(edge, edge * .6, away); tall *= fade; float wide = (.3 + a * .26) * (1. + away * .018);
  vec2 run = car.xz - eye.xz; float share = sat(dot(to, run) / max(dot(run, run), .01)); if (distance(p, eye.xz + run * share) < 1.25) return; // where the car is, and between it and you
  vec2 across = vec2(to.y, -to.x) / max(away, .01); float t = tick / 60., gust = (sin(t * 1.7 + p.x * .21 + p.y * .13) * .5 + sin(t * 3.3 + p.x * .9) * .22 + .5) * (.05 + min(1., wind * .012) * .3) * (1. - calm);
  vec3 at = vec3(p.x, map.r - .03, p.y) + vec3(across.x, 0., across.y) * corner.x * wide + vec3(0., corner.y * tall, 0.); at.xz += vec2(.8, .45) * gust * corner.y * corner.y * tall * 1.6;
  on = corner; mine = vec4(a, b, c, tall); vec3 mid = vec3(p.x, map.r + tall * .6, p.y); float light = lampsAt(mid) + theirs(mid); light /= 1. + light * .32;
  lie = vec2(dark * 1.05 + light + standing(mid) + moon * .05, fogAt(away)); flat2 = (.2 + patch2 * .12 + (c - .5) * .08) * (1. + band2(p) * .13); gl_Position = put(at);
}`.replace("void main() {", "float band2(vec2 p) { return smoothstep(-.12, .12, sin((p.x * .87 + p.y * .49) / 4.6)) - .5; }\nvoid main() {"),
  fragment: `${OUT}
in vec2 on; flat in vec4 mine; flat in vec2 lie; flat in float flat2;
void main() {
  float px = max(fwidth(on.x), 1e-4), cover = 0., tone = 0.; float up = on.y;
  for (int k = 0; k < 7; k++) { float r = fract(mine.x * (17.3 + float(k) * 5.1) + float(k) * .618), s = fract(mine.y * (11.7 + float(k) * 3.7) + float(k) * .37), high = .45 + .55 * s, t = up / high; if (t > 1.) continue;
    float x = (r - .5) * .74 + (r - .5) * t * t * .7 + (s - .5) * t * .3, half2 = mix(.045, .006, t * t) + px * .18, in3 = sat((half2 - abs(on.x - x)) / px + .5); if (in3 > cover) { cover = in3; tone = (.55 + .75 * t) * (.8 + .4 * s); } }
  if (cover < .45) discard;
  float level = flat2 * tone; if (snow > .05) level = mix(level, .78, snow * smoothstep(.25, .8, up)); level *= lie.x; if (level > .68) level = .68 + (level - .68) * .25;
  shown = vec4(mix(level, haze, lie.y), 0., 0., 1.);
}`,
};
/** A beam going up. `shaft` is where it's from, and `aim` which way it's looking. */
export const SHAFT = {
  vertex: `${VERTEX_HEAD}
in vec2 corner; out vec2 on; out float gone; uniform vec3 shaft; uniform vec3 aim;
void main() { float runs = 620., k = corner.y * corner.y; vec3 p = shaft + aim * k * runs; vec3 out3 = normalize(cross(aim, eye - p) + vec3(1e-4, 0., 0.)); p += out3 * corner.x * (.72 + k * runs * .022); on = vec2(corner.x, k); gone = length(eye - p); gl_Position = put(p); }`,
  fragment: `${OUT}
in vec2 on; in float gone; void main() { float side = 1. - abs(on.x), thick = clear < 90. ? .5 : .26; float cloud = smoothstep(.55, .62, on.y) * smoothstep(.86, .62, on.y) * .5; shown = vec4(thick * side * side * (pow(1. - on.y, 1.5) + cloud * lumps(on.x * 9. + tick * .1, on.y * 300.)) * smoothstep(.5, 5., gone) * exp(-gone / (clear * 3.4)), 0., 0., 0.); }`,
};
