// The tar where the road splits, with the name painted on it, and the two signs. Everything else there is made of what the roads are. No React.
import { HALF, SPLIT } from "./night-drive-fork.js";
import { OUT, VERTEX_HEAD } from "./night-drive-surfaces.js";

const f = (value) => value.toFixed(4);

export const TAR = {
  vertex: `${VERTEX_HEAD}
in vec3 place; out vec3 at; void main() { at = place; gl_Position = put(place); }`,
  fragment: `${OUT}
in vec3 at; uniform float curve; uniform vec3 painted; uniform sampler2D name;
float grain(float m, float s, float a, float b, float share) { return mix(.5, speck(m * a, s * b), share); }
void main() {
  float m = at.x, z = at.z, away = length(at - eye), past = max(0., z - ${f(SPLIT)}), c = curve * pow(past, 1.35), n = length(vec2(1., curve * 1.35 * pow(past, .35)));
  // Whichever road is nearest, and how far off it this is.
  float d = z < ${f(SPLIT + 6)} ? abs(m) - ${f(HALF)} : 99., lane = m, turned = 1.; bool parted = false;
  for (int k = 0; k < 2; k++) { float way2 = k == 0 ? -1. : 1., off = (m - way2 * c) / n, e = abs(off) - ${f(HALF)}; if (e < d) { d = e; lane = off; turned = n; parted = true; } }
  if (d > 1.75 + (lumps(z * 5., m * 3.) - .5) * 1.2) discard;
  vec2 dx = dFdx(at.xz), dy = dFdy(at.xz); float px = max(length(dx), length(dy)), cell = 1. / 7. / max(px, 1e-5), fine = sat((cell - min(3., g * 1.5)) / 4.), finest = sat((cell - 14.) / 16.), some = sat(cell * 1.6);
  float aside = max(.004, length(vec2(dx.x, dy.x)) / turned + length(vec2(dx.y, dy.y)) * (1. - 1. / turned)), thin = .55 * aside;
  float light = lampsAt(at); light /= 1. + light * .32; float w = min(1., wet), tone, paint = 0., pooling = 0., watery = 0., sheen = 0.;
  if (d < 0.) {
    tone = .3 + grain(m, z, 30., 7., some) * .1 * (1. - fine) + (grain(m, z, 45., 34., 1.) * (1. - finest) * .1 + speck(m * 150., z * 130.) * .1 * finest) * fine;
    float line = sat((.075 + thin - abs(d + .28)) / aside + .5), along = z * turned, dash = mod(along, 9.), run = length(vec2(dx.y, dy.y)) * turned;
    bool dashed = parted ? z > ${f(SPLIT + 10)} : z < 9.5; float middle = dashed ? sat((.1 + thin - abs(lane)) / aside + .5) * sat(min(dash, 4.2 - dash) / max(run, .02) + .5) : 0.; paint = max(middle * .9, line * .8);
    // The name, painted long so that it reads from a car, and worn by everybody who's been over it.
    vec2 on = vec2((m + painted.y * .5) / painted.y, (painted.x + painted.z - z) / painted.z);
    if (on.x > 0. && on.x < 1. && on.y > 0. && on.y < 1.) { float edge = sat(.5 + (texture(name, on).r - .5) * clamp(.09 / px, 1.2, 9.)), worn = smoothstep(.56, .72, lumps(m * 9. + 40., z * 7.)) * .45; paint = max(paint, edge * (.96 - worn - grain(m, z, 40., 24., fine) * .1)); }
    tone = mix(tone, .84, paint) * (1. - .1 * paint * speck(m * 40., z * 24.));
    if (snow > .05) { tone = mix(tone, .34 + mix(grain(m, z, 16., 7., some), speck(m * 60., z * 50.), fine) * .12, snow * mix(.9, .15, paint)); float tongue = lumps(z * 5. + m * 9. - tick * .5, m * 2.2 + 20.) - .5; if (tongue > 0.) tone = mix(tone, .82, min(.75, tongue * 4.) * snow * (1. - paint * .6)); }
    if (wet > .2) { pooling = sat((lumps(z * 2.1, m * 1.7 + 30.) - .42) * 5.); tone *= 1. - .2 * w * (1. - paint); sheen = min(1.2, wet) * (low * .4 + .02) * min(1., away / 16.) * (.3 + pooling * .9) * (.9 + .2 * speck(m * 3. + tick * .1, z * 3.)); light *= 1. + pooling * .22; watery = (.35 + pooling * .65) * w; }
  } else {
    tone = .14 + mix(grain(m, z, 12., 6., some), mix(speck(m * 40., z * 30.), speck(m * 130., z * 110.), finest), fine) * .16 + speck(m * 1.6, z * .8) * .07;
    tone = mix(tone, .46 + (grain(m, z, 13., 8., some) - .5) * .24, sat((.55 - d + (lumps(z * 9., m * 3.) - .5) * 1.1) * 2.));
    if (snow > .05) tone = mix(tone, .9, snow * .92);
  }
  float level = tone * (dark + light * (1. - snow * .5)) + paint * (.1 + light * .5) + sheen + tone * .95 * standing(at);
  if (snow > .05 && level > .62) level = .62 + (level - .62) * mix(1., .34, snow); if (paint < .3 && level > .68) level = .68 + (level - .68) * .25;
  level += (haze + light * (clear < 90. ? .22 : .05) - level) * fogAt(away);
  shown = vec4(level, watery, 0., 1.);
}`,
};

/** The signs: what the letters stand out from, bulbs, and a board that only shows with light on it. `sort.x` is which. */
export const SIGNS = {
  vertex: `${VERTEX_HEAD}
in vec3 place; in vec2 lay; in vec2 sort; out vec3 at; out vec2 on; flat out vec2 what; void main() { at = place; on = lay; what = sort; gl_Position = put(place); }`,
  fragment: `${OUT}
in vec3 at; in vec2 on; flat in vec2 what; uniform float bulbs; uniform float board; uniform float calm;
void main() {
  if (1. / gl_FragCoord.w < cut) discard; float away = length(at - eye), px = length(fwidth(on)), level; int kind = int(what.x + .5);
  if (kind == 0) level = .03;
  else if (kind == 1) { // a tin letter with a bulb in every square of it, one of them not long for this world
    float flick = calm > .5 || what.y != 37. ? 1. : step(.24, fract(sin(floor(tick / 5.)) * 43758.5)), r = length(on - .5), near = sat(1.5 - px * 4.); float glass = smoothstep(.27 + px * .5, .27 - px * .5, r), halo = exp(-r * r * 9.);
    level = (.12 + dark * .5) + bulbs * flick * mix(.74, .38 + halo * .32 + glass * .5, near); level += (1. - bulbs) * glass * near * .1;
  } else { float lit = min(1.02, (.34 + dark * .4 + min(.7, lampsAt(at) * .95) + board * .5) * mix(.5, 1., board)); level = kind == 2 ? .95 * lit * (1. - .07 * speck(at.x * 20., at.y * 20.)) : .05 + dark * .1 + lit * .05; if (snow > .05) level += .02; }
  shown = vec4(mix(level, haze, fogAt(away * (kind == 1 ? .4 : .8))), 0., 0., 1.);
}`,
};
