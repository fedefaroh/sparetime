// The fronts of the town's buildings, for the graphics chip: walls, doors, shop windows with what's for sale in them, and
// rooms behind the glass that go back as you pass. Everything's in metres along the front and up from the pavement. No React.
import { OUT, VERTEX_HEAD } from "./night-drive-surfaces.js";
import { SHOPS } from "./night-drive-town.js";

const STOCK = ["loaves", "books", "clocks", "parcels", "tables", "bottles", "radios", "coats", "jars"];
const [SIGN_WIDE, SIGN_TALL] = [1024, 128];
/** The names over the shops, one under another, lettered by a signwriter: brightness only. */
export function signsOf() {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [SIGN_WIDE, SIGN_TALL * 16];
  const k = canvas.getContext("2d", { willReadFrequently: true });
  k.fillStyle = "#000";
  k.fillRect(0, 0, canvas.width, canvas.height);
  Object.assign(k, { fillStyle: "#fff", textAlign: "center", textBaseline: "middle" });
  SHOPS.forEach(([name], n) => {
    k.font = `${n % 3 === 1 ? "italic " : ""}700 ${n % 3 === 2 ? 84 : 92}px ${n % 3 === 2 ? "Futura, 'Gill Sans', 'Trebuchet MS', sans-serif" : "Georgia, 'Times New Roman', serif"}`;
    const letters = [...name];
    const gap = n % 3 === 1 ? 5 : 15;
    const wide = letters.map((letter) => k.measureText(letter).width);
    const all = wide.reduce((sum, one) => sum + one + gap, -gap);
    const scale = Math.min(1, (SIGN_WIDE - 60) / all);
    k.save();
    k.translate(SIGN_WIDE / 2, (n + 0.5) * SIGN_TALL + 4);
    k.scale(scale, 1);
    let x = -all / 2;
    letters.forEach((letter, i) => { k.fillText(letter, x + wide[i] / 2, 0); x += wide[i] + gap; });
    k.restore();
  });
  const { data } = k.getImageData(0, 0, canvas.width, canvas.height);
  return { data: Uint8Array.from({ length: canvas.width * canvas.height }, (_, n) => data[n * 4]), wide: canvas.width, tall: canvas.height };
}
const STOCKS = `const int STOCK[16] = int[16](${Array.from({ length: 16 }, (_, n) => STOCK.indexOf(SHOPS[n % SHOPS.length][1])).join(", ")});`;

export const FRONT = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in vec2 lay; in vec3 sort; out vec3 at; out vec3 face; out vec2 on; out float bright; flat out int which; flat out float turned;
void main() { at = place; face = normal; on = lay; which = int(sort.x + .5); bright = sort.y; turned = sort.z; gl_Position = put(place); }`,
  fragment: `${OUT}
in vec3 at; in vec3 face; in vec2 on; in float bright; flat in int which; flat in float turned; uniform sampler2D towns; uniform sampler2D signs; uniform float lit;
${STOCKS}
vec4 A, B, C, D; float id, px; vec2 s; // the building, how much of it's in a dot, and how far what you see moves along and up for every metre you look in
bool opened;
float soft(float d) { return sat(.5 - d / max(px, .004)); } // 1 inside something, 0 outside, and in between on the edge of it
float box(vec2 q, vec2 half2) { vec2 d = abs(q) - half2; return max(d.x, d.y); }
float topOf(float a) {
  float share = 1. - abs(a / A.x - .5) * 2., shape = C.z;
  if (shape > 4.5) { float d = abs(a - A.x * .5); return A.y + (d < 5. ? D.z * (1. - d / 7.) : 0.); }
  if (shape > 3.5) return A.y + D.z * (share < .35 ? share * .7 : share < .5 ? .35 : .35 + .65 * sin((share - .5) * 3.14159));
  if (shape > 2.5) return A.y + D.z * min(1., floor(share * 5. + .6) / 5.);
  return shape > 1.5 ? A.y + D.z * share : A.y;
}
/** What the wall's made of. */
float wallAt(vec2 p) {
  float tone = B.z, near = sat(.09 / px - .5), some = sat(.3 / px - .3), kind = C.x;
  float worn = (lumps(p.x * 2.3 + id * 37., p.y * 1.9 + id * 7.) - .5) * .16 + (lumps(p.x * 11. + id * 11., p.y * 9. + id) - .5) * .1 * some;
  tone *= 1. + worn; tone *= 1. - .22 * sat(1. - p.y / .7); // splashed at the foot
  if (kind < .5) return tone * (1. + (mix(.5, speck(p.x * 40., p.y * 40.), sat(.02 / px)) - .5) * .12);
  if (kind < 1.5) {
    float u = mod(p.x + .1, 1.9), v = mod(p.y - A.z, A.w); bool up = p.y > A.z - .1; float brace = mod(floor((p.x + .1) / 1.9) + id, 3.) < .5 && up ? abs(u - .2 - v * .65) - .1 : 1.;
    float beam = min(min(abs(u - .1) - .1, up ? abs(v - .1) - .1 : 1.), min(brace, A.x - .16 - p.x < 0. ? -1. : 1.)); if (abs(p.y - A.y) < .1) beam = -1.;
    return mix(tone * 1.12, .12 + .05 * speck(p.x * 3. + p.y * 30., id), soft(beam));
  }
  vec2 size = kind > 2.5 ? vec2(.24, .085) : vec2(.72, .36); float row = floor(p.y / size.y), b = p.x / size.x + mod(row, 2.) * .5; vec2 f = vec2(fract(b), fract(p.y / size.y));
  float joint = max(soft((min(f.x, 1. - f.x) - .035) * size.x), soft((min(f.y, 1. - f.y) - .07) * size.y)), seen = kind > 2.5 ? sat(.045 / px - .5) : sat(.16 / px - .5), lump = kind > 2.5 ? .34 : .26;
  float coarse = mix(1., .86 + hash(floor(b / 4.) + id, floor(row / 3.)) * .28, some);
  return tone * mix(coarse * .95, (1. - lump * .5 + hash(floor(b) + id * 31., row) * lump) * (1. - joint * .34), seen);
}
/** A room, looked into from the glass: q is where you look in, from the middle of a window this big. */
float room(vec2 q, vec2 half2, float n) {
  float deep = 2.4 + n, high = half2.y + .45, low = -half2.y - .7, side = half2.x + .5 + n * 1.4, t = deep; int hit = 0;
  float tv = s.y > 0. ? (high - q.y) / s.y : s.y < 0. ? (low - q.y) / s.y : 99., th = s.x > 0. ? (side - q.x) / s.x : s.x < 0. ? (-side - q.x) / s.x : 99.;
  if (tv < t) { t = tv; hit = s.y > 0. ? 1 : 2; } if (th < t) { t = th; hit = 3; }
  vec2 e = q + s * t; float lx = (n - .5) * .5, ly = high - .6; float glow = exp(-(pow(e.x - lx, 2.) + pow(e.y - ly, 2.) + pow(t - 1.2, 2.)) * .35);
  float tone = hit == 1 ? .78 : hit == 2 ? .2 : hit == 3 ? .5 : .62;
  if (hit == 0) { // a picture, and something standing against the wall
    float pic = box(e - vec2(.35 - n * .9, high - 1.15), vec2(.26, .2)); tone = mix(tone, abs(pic) < .05 ? .16 : .4, soft(pic - .04)); float tall = low + 1.2 + n * .7; tone = mix(tone, .2 + .12 * step(.5, fract(e.y * 2.6)), soft(box(e - vec2(-.5 + n * 1.3, (low + tall) * .5), vec2(.42, (tall - low) * .5)))); }
  tone *= .74 + .75 * glow;
  vec2 lamp = q + s * 1.2 - vec2(lx, ly); float shade = box(lamp, vec2(.17 + max(0., -lamp.y + .09) * .5, .1)); tone = mix(tone, .14, soft(abs(lamp.x) - .012) * step(0., lamp.y)); return mix(tone, 1.05, soft(shade));
}
/** What you see in glass with nothing on behind it: the sky, and a lantern across the way. */
float dull(vec2 p) { return .025 + low * .14 * (.7 + .5 * sat(p.y / 9.)) + dark * .16 + bright * .05 * bell((fract(p.x * .31 + s.x * .5) - .5) * 5.); }
/** A window, or nothing of one (x < 0): how light its surface is, and how much it shines. v is from its middle. */
vec2 window(vec2 p, vec2 v, vec2 wide, bool arched, int how, float n, float wall) {
  vec2 half2 = wide * .5; float head = arched ? half2.y - (1. - sqrt(max(0., 1. - pow(min(1., abs(v.x) / half2.x), 2.)))) * half2.x * .8 : half2.y;
  float hole = max(abs(v.x) - half2.x, max(v.y - head, -half2.y - v.y)), rim = max(abs(v.x) - half2.x - .15, max(v.y - head - .17, -half2.y - .16 - v.y));
  if (rim > px * .5) return vec2(-1.);
  bool sill = v.y < -half2.y; float trim = B.z * (C.x > .5 && C.x < 1.5 ? .45 : 1.5) + .05; if (sill) trim = mix(trim * 1.15, .85, snow);
  vec2 around = vec2(mix(wall, trim * (1. - .25 * soft(abs(v.y + half2.y + .15) - .02)), soft(rim)), 0.);
  if (hole > px * .5) return around;
  // It's set back in the wall, so the side of the hole shows as you come by.
  const float INSET = .15; vec2 q = v + s * INSET; float head2 = arched ? half2.y - (1. - sqrt(max(0., 1. - pow(min(1., abs(q.x) / half2.x), 2.)))) * half2.x * .8 : half2.y;
  float inner = max(abs(q.x) - half2.x, max(q.y - head2, -half2.y - q.y)); vec2 pane;
  if (inner > 0.) pane = vec2(B.z * (q.y < -half2.y ? 1.5 : q.y > head2 ? .35 : .75), how > 0 ? .1 : 0.);
  else {
    float bars = min(min(inner > -.07 ? -1. : 1., abs(q.x) - .025), abs(q.y - half2.y * .1) - .03), seen = soft(max(bars, -1.)); if (inner > -.07) seen = 1.; seen *= sat(.16 / px - .2);
    if (how == 0) pane = vec2(0., dull(p));
    else { vec2 c = q + s * .1; float fold = .5 + .18 * sin(c.x * 34. + n * 40.), drawn = half2.x * .55 - c.y * .08; float in2 = room(q, half2, n);
      pane = vec2(0., how == 3 ? (c.y > half2.y * (n * .8 - .2) ? .8 + .05 * sin(c.y * 80.) * sat(.03 / px) : in2) : how == 2 && abs(c.x) > drawn ? fold * (1.35 - .25 * sat(-c.y)) : in2);
      if (n < .1) { vec2 cat = q - vec2(.16, -half2.y); float d = min(length((cat - vec2(0., .14)) * vec2(1., .8)) - .12, min(length(cat - vec2(.02, .31)) - .075, max(abs(abs(cat.x - .02) - .045) - .02, abs(cat.y - .385) - .035))); pane.y = mix(pane.y, .03, soft(d)); } }
    pane = mix(pane, vec2(B.z * 1.2 + .12, how > 0 ? .1 : 0.), seen);
  }
  return mix(around, pane, soft(hole));
}
/** What's for sale, x along and y up from the shelf: how light it is, or less than nothing for none. */
float goods(int what, float x, float y) {
  float shelf = floor(y / .62), over = y - shelf * .62; if (over < .035) return .3; if (y > 1.24 && what != 4 && what != 7) return -1.; if (y < 0.) return -1.;
  if (what == 1) { float n = floor(x / .07), h = speck(n, shelf + 2.); return over < .3 + h * .2 ? (fract(x / .07) < .12 ? .05 : .14 + speck(n, shelf + 9.) * .55) * (abs(over - .22) < .015 ? 1.6 : 1.) : -1.; }
  if (what == 7) { float u = abs(mod(x, 1.1) - .55); return y < 1.62 && u < (y > 1.36 ? .07 : y > 1.25 ? .1 : .22 + (1.25 - y) * .1) ? (u < .012 && y < 1.2 ? .06 : .2 + .25 * speck(floor(x / 1.1), 6.)) : -1.; }
  if (what == 4) { float u = abs(mod(x, 1.7) - .85); return (y < .6 && u < .035) || (y > .56 && y < .62 && u < .46) || (y > .62 && y < .72 && abs(u - .2) < .06) || (y < .95 && abs(u - .66) < .03) || (y > .4 && y < .46 && u > .5 && u < .68) ? .18 : -1.; }
  float wide = what == 0 ? .36 : what == 2 ? .6 : what == 3 ? .5 : what == 5 ? .16 : what == 8 ? .25 : .7, n = floor(x / wide), u = abs(x / wide - n - .5) * wide, h = speck(n, shelf + 11.); if (h < .15) return -1.;
  if (what == 0) return length(vec2(u / .16, (over - .04) / .19)) < 1. ? .42 + .2 * over / .2 - (fract(u * 14.) < .2 ? .12 : 0.) : -1.;
  if (what == 2) { float r = length(vec2(u, over - .28)); return r < .21 ? r < .17 ? (min(abs(u) + step(.12, over - .28), abs(over - .28 - .04)) < .014 && r < .13 ? .04 : .95) : .12 : -1.; }
  if (what == 3) return over < .2 + h * .25 && u < .2 ? u < .02 || abs(over - .12) < .015 ? .14 : .36 + h * .2 : -1.;
  if (what == 6) return over < .36 && u < .28 ? length(vec2(u - .13, over - .2)) < .1 ? .16 + .5 * step(.5, fract(over * 22.)) : abs(over - .29) < .02 ? .95 : .24 : -1.;
  return over < .42 && u < (over < .28 ? wide * .36 : wide * .15) ? .16 + speck(n, shelf) * .4 + .2 * bell((u - wide * .15) * 30.) : -1.;
}
/** A lit shop seen from outside: what's in the window, then the shop behind it. */
float inside(float a, float y, int stock, float full) {
  vec2 q = vec2(a, y) + s * .45; float thing = q.y > .5 && full > 0. ? goods(stock, q.x, q.y - .5) : -1.; if (thing >= 0.) return thing * (.85 + .5 * sat(q.y / 2.4));
  if (q.y < .5 && full > 0.) return .24;
  float deep = 3.4, t = deep; int hit = 0; float tv = s.y > 0. ? (A.z - .55 - y) / s.y : s.y < 0. ? (.0 - y) / s.y : 99.; if (tv < t) { t = tv; hit = s.y > 0. ? 1 : 2; } vec2 e = vec2(a, y) + s * t;
  float glow = .78 + .5 * exp(-pow(mod(e.x, 2.6) - 1.3, 2.) * .9 - pow(t - 1.7, 2.) * .25);
  if (hit == 1) return .7 * glow; if (hit == 2) return (.3 + .1 * step(.5, fract(floor(e.x * 2.) * .5 + floor(t * 2.) * .5))) * glow;
  float shelf = floor(e.y / .46), over = fract(e.y / .46), n = floor(e.x / .21), tone = e.y < 1. ? .3 + .08 * step(.06, fract(e.x / .9)) : over < .1 ? .24 : over < .4 + speck(n, shelf + id) * .5 && e.y < 2.5 ? .2 + .5 * speck(n + id, shelf + 40.) : .7;
  tone *= glow; vec2 lamp = vec2(mod(a + s.x * 1.7, 2.6) - 1.3, y + s.y * 1.7 - 2.35); if (length(lamp * vec2(.7, 1.)) < .13) return 1.1; return tone;
}
/** Everything on a front, at a place on it: how light its surface is, and how much it shines. */
vec2 front(vec2 p) {
  float a = p.x, up = p.y, wall = wallAt(p), top = topOf(a), longest = A.x; bool timber = C.x > .5 && C.x < 1.5;
  if (up > top - .2 && !timber) return vec2(mix(B.z * 1.6 + .06, .9, snow * .9), 0.); // the stone along the top of it
  if (up > top - .3 && !timber) wall *= .5;
  if (up > A.z) {
    float level = floor((up - A.z) / A.w); vec2 r = vec2(-1.);
    if (level < B.x) {
      float step2 = A.x / B.y, slot = clamp(floor(a / step2), 0., B.y - 1.); vec2 v = vec2(a - (slot + .5) * step2, up - A.z - (level + .52) * A.w);
      int how = hash(id * 31. + slot, level + 75.) < lit * .6 ? 1 + int(hash(id + slot, level + 5.) * 2.999) : 0;
      r = window(p, v, D.xy, int(C.w) >= 4, how, hash(id + slot, level + 41.), wall); if (r.x >= 0.) return r;
      float beside = abs(v.x) - D.x * .5; if (mod(floor(C.w / 2.), 2.) > .5 && beside > .1 && beside < .55 && abs(v.y) < D.y * .5) { float slat = fract((v.y + 9.) / .1); return vec2(mix(.2, mix(.1, .3, slat), sat(.05 / px)) * (beside < .15 || beside > .5 ? 1.4 : 1.), 0.); }
      float course = mod(up - A.z, A.w); if (C.x > 1.5 && C.x < 2.5 && course < .22) return vec2(wall * (course > .16 ? 1.7 : 1.35), 0.); if (course < .5 && course > .22 && C.x > 1.5 && C.x < 2.5) wall *= .84;
      return vec2(wall, how > 0 ? .05 * exp(-dot(v, v) * .7) : 0.);
    }
    if (C.z > 4.5 && abs(a - A.x * .5) < 2.) { // the station clock
      vec2 c = vec2(turned > .5 ? A.x * .5 - a : a - A.x * .5, up - A.y - .72); float r2 = length(c); if (r2 < 1.1) { float mark = abs(fract(atan(c.x, c.y) / 6.28319 * 12. + .5) - .5) * 6.28319 / 12. * r2; float hand = min(max(abs(c.x - c.y * .2) - .04, max(-c.y, r2 - .72)), max(abs(c.y + c.x * .35) - .05, max(-c.x, r2 - .5))); return vec2(r2 > .96 ? .16 : 0., r2 > .96 ? 0. : mix(.9, .04, max(soft(hand), r2 > .76 ? soft(mark - .035) : 0.))); } }
    if (D.z > 1.6 && C.z > 1.5 && C.z < 4.5) { r = window(p, vec2(a - A.x * .5, up - topOf(A.x * .5) + D.z * .62), vec2(.72, .95), true, hash(id, 84.) < lit * .3 ? 1 : 0, .6, wall); if (r.x >= 0.) return r; }
    return vec2(wall, 0.);
  }
  if (C.y < .5) { // a shop
    if (up > A.z - .14) return vec2(mix(.62, .9, snow), 0.);
    float ends = min(a, A.x - a); if (up > A.z - .9) {
      float wide = min(4.9, A.x - .7), b = (turned > .5 ? A.x - a : a) - A.x * .5; vec2 uv = vec2(b / wide + .5, (up - A.z + .86) / .7); float letter = 0.;
      if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { float shade = textureGrad(signs, vec2(uv.x - .004, (D.w + 1. - uv.y - .05) / 16.), vec2(px / wide, 0.), vec2(0., px / 11.)).r; letter = textureGrad(signs, vec2(uv.x, (D.w + 1. - uv.y) / 16.), vec2(px / wide, 0.), vec2(0., px / 11.)).r; if (shade > letter) return vec2(.015, 0.); }
      float line = soft(abs(box(vec2(b, up - A.z + .51), vec2(A.x * .5 - .2, .28))) - .012); return vec2(mix(.085, .62, max(letter, line * .5)), letter * (opened ? .5 : .12)); }
    if (ends < .2) return vec2(.16 + .16 * step(.05, abs(ends - .1)), 0.); // the posts at each side
    float door = a - 1.35; if (abs(door) < .62) { // set back a step
      vec2 q = vec2(door, up) + s * .55; if (abs(q.x) > .62) return vec2(.16, opened ? .1 : 0.); if (q.y < 0.) return vec2(.34, opened ? .12 : 0.); if (q.y > A.z - .95) return vec2(.05, 0.); if (abs(q.x) > .5 || q.y > 2.32) return vec2(.24, 0.);
      if (abs(q.x) < .36 && q.y > .8 && q.y < 2.15) { if (box(q - vec2(0., 1.62), vec2(.16, .09)) < 0.) return vec2(.3, opened ? .5 : .12); return vec2(0., opened ? inside(a, up, 0, 0.) * .9 : dull(p)); } return vec2(length(q - vec2(.42, 1.05)) < .035 ? .9 : .12 + .05 * step(box(q - vec2(0., .45), vec2(.3, .2)), 0.), 0.); }
    if (a < 2.05 || a > A.x - .3) return vec2(.2, 0.);
    if (up < .5) { float u = abs(mod(a, .9) - .45); return vec2(u < .36 && up > .1 && up < .42 ? (u > .33 || up < .13 ? .1 : .17) : .25, 0.); }
    float run = (a - 2.05) / (A.x - 2.35), panes = max(1., floor((A.x - 2.35) / 1.9 + .5)), bar = (abs(fract(run * panes + .5) - .5)) * (A.x - 2.35) / panes; if (bar < .035 || up < .56 || up > A.z - .97 || (up > A.z - 1.42 && up < A.z - 1.37)) return vec2(.28, 0.);
    float in2 = inside(a, up, STOCK[int(D.w + .5)], 1.); return vec2(0., opened ? in2 * .96 : dull(p) + in2 * (.05 + bright * .05));
  }
  if (C.y > 2.5) { // the mill
    float u = mod(a, 8.) - 4.; if (abs(u) < 1.5 && up < 2.55) { if (abs(u) > 1.36 || up > 2.4) return vec2(wall * 1.5, 0.); vec2 q = vec2(u, up) + s * .3; if (abs(q.x) > 1.36 || q.y > 2.4) return vec2(wall * .5, 0.); return vec2(fract((q.x + 9.) / .24) < .12 ? .07 : abs(q.y - .7) < .07 || abs(q.y - 1.8) < .07 ? .26 : .17, 0.); }
    vec2 r = window(p, vec2(abs(u) - 2.75, up - 1.75), vec2(1.1, 1.3), true, 0, 1., wall); return r.x >= 0. ? r : vec2(wall, 0.);
  }
  if (C.y > 1.5) { // arches, with a walk under them, and shops along the back of it
    float n = floor(a / 4.), u = mod(a, 4.) - 2.; float over = up > 2.2 ? length(vec2(u, (up - 2.2) / .95)) - 1.5 : abs(u) - 1.5;
    if (over < 0.) {
      vec2 q = vec2(u, up) + s * .5; float in2 = q.y > 2.2 ? length(vec2(q.x, (q.y - 2.2) / .95)) - 1.5 : abs(q.x) - 1.5; if (in2 > 0.) return vec2(wall * (q.y > 2.2 ? .6 : .85), .09);
      if (q.y < 0.) return vec2(.5, .05);
      float deep = 3., t = deep; int hit = 0; float tv = s.y > 0. ? (3.75 - up) / s.y : s.y < 0. ? -up / s.y : 99.; if (tv < t) { t = tv; hit = s.y > 0. ? 1 : 2; } vec2 e = vec2(a, up) + s * t; float m = mod(e.x, 4.) - 2.;
      vec2 lamp = vec2(a, up) + s * 1.6; lamp = vec2(mod(lamp.x, 4.) - 2., lamp.y - 2.75); if (length(lamp) < .15) return vec2(0., 1.1); if (abs(lamp.x) < .018 && lamp.y > 0. && up < 3.7) return vec2(.05, 0.);
      float glow = .16 + .62 * exp(-(m * m + pow(t - 1.6, 2.) + pow(e.y - 2.7, 2.) * .5) * .45);
      if (hit == 1) return vec2(.3, .7 * glow); if (hit == 2) return vec2(.3, (.5 - .2 * step(.5, fract(floor(e.x * 1.25) * .5 + floor(t * 1.25) * .5))) * glow);
      float n2 = floor(e.x / 4.); if (abs(m) < 1.25 && e.y > .55 && e.y < 2.45) { if (abs(m) > 1.18 || e.y < .62 || e.y > 2.38 || abs(m) < .03) return vec2(.1, .1); if (hash(id + n2, 88.) < .35 + lit * .4) { float thing = goods(STOCK[int(mod(n2 * 5. + id, 14.))], e.x, e.y - .62); return vec2(0., thing >= 0. ? thing * .9 : .74); } return vec2(0., .05); }
      return vec2(.2, .5 * glow); }
    if (over < .26) return vec2(wall * (abs(u) < .2 && up > 3. ? 2. : 1.55) * (over < .05 ? .8 : 1.), 0.); if (abs(u) > 1.4 && up > 2.02 && up < 2.24) return vec2(wall * 1.7, 0.); if (up > A.z - .25) return vec2(wall * 1.6, 0.); return vec2(wall * (up < .35 ? .75 : 1.05), 0.);
  }
  // Somebody's front door, with a step, and a window or two beside it.
  float door = a - 1.5; if (abs(door) < .7 && up < 2.55) {
    if (up < .15) return vec2(mix(B.z * 1.5 + .08, .9, snow * .8), 0.); if (abs(door) > .52 || up > 2.42) return vec2(B.z * (timber ? .4 : 1.55) + .05, 0.);
    vec2 q = vec2(door, up) + s * .22; if (abs(q.x) > .52 || q.y > 2.42) return vec2(B.z * .6, 0.); if (q.y > 2.06) return vec2(q.y < 2.12 ? .3 : 0., q.y < 2.12 ? 0. : hash(id, 90.) < lit * .6 ? .8 : dull(p));
    vec2 panel = vec2(abs(abs(q.x) - .24), abs(mod(q.y - .1, .98) - .46)); float shade = .1 + .22 * hash(id, 91.); if (abs(q.y - 1.06) < .025 && abs(q.x) < .11) return vec2(.85, 0.); return vec2(shade * (panel.x < .16 && panel.y < .34 ? (panel.x > .13 || panel.y > .31 ? .5 : .85) : 1.15), 0.); }
  float many = max(1., floor((A.x - 2.6) / 3.4 + .5)), gap = (A.x - 2.6) / many, slot = clamp(floor((a - 2.6) / gap), 0., many - 1.), u = a - 2.6 - (slot + .5) * gap;
  if (a > 2.3) { int how = hash(id * 31. + slot + 20., 75.) < lit * .6 ? 1 + int(hash(id + slot + 20., 5.) * 2.999) : 0; vec2 r = window(p, vec2(u, up - 1.62), vec2(A.x > 9. ? 1.5 : 1.3, 1.35), false, how, hash(id + slot, 43.), wall);
    if (abs(u) < .8 && up > .56 && up < .92 && hash(id + slot, 47.) > .4) { float leaf = .74 + .16 * lumps(a * 70., id * 3.); if (up < .72) return vec2(.16, 0.); if (up < leaf) return vec2(speck(a * 22., up * 22.) > .72 ? .9 : .2 + .2 * speck(a * 30., up * 30.), 0.); } // flowers on the sill
    if (r.x >= 0.) return r; }
  return vec2(wall * (up < .32 ? .7 : 1.), 0.);
}
void main() {
  vec4 a1 = texelFetch(towns, ivec2(0, which), 0), b1 = texelFetch(towns, ivec2(1, which), 0), c1 = texelFetch(towns, ivec2(2, which), 0), d1 = texelFetch(towns, ivec2(3, which), 0);
  A = a1; B = b1; C = c1; D = d1; id = B.w; opened = C.y < .5 && hash(id, 12.) < .3 + lit * .5;
  vec3 to = at - eye; float away = length(to); if (1. / gl_FragCoord.w < cut || (cut > 0. && (behindWall(at, 0.) || dot(face, to) > 0.))) discard;
  vec3 n = normalize(face), right = vec3(-n.z, 0., n.x) * (turned > .5 ? -1. : 1.), dir = to / away; float in2 = max(-dot(dir, n), .06); s = vec2(dot(dir, right), dir.y) / in2;
  vec2 dx = dFdx(on), dy = dFdy(on); px = max(length(dx), length(dy)) * .6;
  // Four looks in each dot, so what's far off never sparkles.
  vec2 seen2 = front(on + dx * .125 + dy * .375) + front(on + dx * .375 - dy * .125) + front(on - dx * .125 - dy * .375) + front(on - dx * .375 + dy * .125); seen2 *= .25;
  float facing = .55 + .45 * max(0., dot(n.xz, -way)), sky = .84 + .1 * dot(n.xz, moonWay), high = mix(1.1, .22, sat((on.y - 3.2) / 6.5));
  float light = (dark + .06) * sky * 1.15 + min(1.1, lampsAt(at) * 1.35 + theirs(at)) * facing + bright * high * .8 + snow * .12 + (opened ? .1 * bell((on.y - 1.) / 2.) : 0.);
  float level = seen2.x * light; level = level > .6 ? .6 + (level - .6) * .3 : level; if (on.y < .06) level *= .6;
  level = mix(level, haze, fogAt(away)) + seen2.y * mix(1., 0., fogAt(away * (clear < 90. ? .8 : .4)));
  shown = vec4(level, 0., 0., 1.);
}`,
};
