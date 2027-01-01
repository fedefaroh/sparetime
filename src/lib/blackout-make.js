// Making things out of simple solids, all with one material: each piece has a tone and a surface.
import * as T from "three";
export const grey = (v) => new T.Color(v, v, v);
export const PLAIN = 0, BRICK = 1, STONE = 2, PLANK = 3, COBBLE = 4, SLATE = 5, SLAB = 6, PLASTER = 7, TIN = 8, SLAT = 9, CLOTH = 10, PAPER = 11, CARPET = 14, TILE = 15, FROST = 12, BARK = 13, DRIFT = 16, NEEDLE = 17, BIRCH = 18;
/** Whether the walls indoors are Bell Row's. */
export const SHOPS = { value: 1 };
/** Whether everything's drawn finely, as it is out at night, or in small squares, as it is on the shed's bench. Whoever draws says so first. */
export const FINE = { value: 1 };
/** Unevenness, a square of it that goes on for ever, looked up rather than worked out for every dot. */
const CLOUD = { value: (() => { const n = 256, d = new Uint8Array(n * n); let k = 7919; for (let i = 0; i < d.length; i++) { k = (k * 48271) % 2147483647; d[i] = (k >> 8) & 255; } return Object.assign(new T.DataTexture(d, n, n, T.RedFormat), { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter, needsUpdate: true }); })() };
const cube = new T.BoxGeometry(1, 1, 1).toNonIndexed(), rounds = new Map(), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), N = new T.Matrix3(), ball = new T.SphereGeometry(1, 14, 10).toNonIndexed(), UP = new T.Vector3(0, 1, 0);
const round = (top, seg) => { const k = `${top.toFixed(2)},${seg}`; if (!rounds.has(k)) { const g = new T.CylinderGeometry(top, 1, 1, seg, 1).toNonIndexed(); if (seg < 6) g.computeVertexNormals(); rounds.set(k, g); } return rounds.get(k); }; // square posts keep their corners
export class Batch {
  /** `smooth` gives round things more sides, for what's seen close to. */
  constructor(smooth = false) { this.at = []; this.way = []; this.tone = []; this.pat = []; this.smooth = smooth; }
  put(geo, matrix, tone, pat = PLAIN) {
    const p = geo.attributes.position, q = geo.attributes.normal, v = new T.Vector3(), t = Math.min(1.6, tone); N.getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(matrix); this.at.push(v.x, v.y, v.z); this.tone.push(t, t, t); this.pat.push(pat); v.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); this.way.push(v.x, v.y, v.z); }
    return this;
  }
  /** A box between two corners. */
  box(x0, x1, y0, y1, z0, z1, tone, pat) { return this.put(cube, M.makeScale(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)).setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), tone, pat); }
  /** A box by its middle, which can be turned. */
  mid(x, y, z, w, h, d, tone, pat, rx = 0, ry = 0, rz = 0) { return this.put(cube, M.compose(P.set(x, y, z), Q.setFromEuler(new T.Euler(rx, ry, rz)), S.set(w, h, d)), tone, pat); }
  /** Something round, from one point to another. `end` is how wide it finishes, next to how wide it starts. */
  rod(a, b, r, tone, { end = 1, seg = 8, flat = 1, pat = PLAIN } = {}) { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), long = d.length(); Q.setFromUnitVectors(UP, d.normalize()); return this.put(round(end, this.smooth && seg > 5 ? Math.min(28, seg * 2) : seg), M.compose(P.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, S.set(r, long, r * flat)), tone, pat); }
  /** Something rounded, by its middle and how far it goes each way. */
  lump(x, y, z, w, h, d, tone, pat, rx = 0, ry = 0, rz = 0) { return this.put(ball, M.compose(P.set(x, y, z), Q.setFromEuler(new T.Euler(rx, ry, rz)), S.set(w, h, d)), tone, pat); }
  /** A side view, given as points along and up, pushed out to a width. `along` is the way it faces: "x" or "z". */
  cut(points, x0, x1, z0, along, tone, pat) { const g = new T.ExtrudeGeometry(new T.Shape(points.map(([a, y]) => new T.Vector2(a, y))), { depth: Math.abs(x1 - x0), bevelEnabled: false }); const flat = g.index ? g.toNonIndexed() : g; if (along === "z") M.makeRotationY(-Math.PI / 2).setPosition(Math.max(x0, x1), 0, z0); else M.identity().setPosition(z0, 0, Math.min(x0, x1)); return this.put(flat, M, tone, pat); }
  mesh(material, { cast = true, take = true } = {}) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.at, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.tone, 3)); g.setAttribute("pat", new T.Float32BufferAttribute(this.pat, 1)); if (this.way.length === this.at.length) g.setAttribute("normal", new T.Float32BufferAttribute(this.way, 3)); else g.computeVertexNormals(); // something put in by hand
    const m = new T.Mesh(g, material); m.castShadow = cast; m.receiveShadow = take; return m;
  }
}
// The surfaces, worked out on a grid of small squares so they look drawn and not printed.
const SURFACE = `
  uniform float shops; varying float vPat; varying vec3 vAt; varying vec3 vWay;
  float speck(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float surface(float k, vec3 w, vec3 n, float far){
    if (k < .5) return 1.;
    vec2 p = abs(n.y) > .55 ? w.xz : abs(n.x) > abs(n.z) ? vec2(w.z, w.y) : vec2(w.x, w.y);
    if ((k > .5 && k < 2.5) || (k > 6.5 && k < 7.5)) { // indoors, and in the doorways, the walls are panelled and papered
      if (shops > .5 && abs(w.x) > 8.06 && abs(w.x) < 15.98 && w.y < 5.36 && w.z < -5.98 && w.z > -61.99) k = w.y < 1.02 || (w.y > 2.96 && w.y < 3.56) ? 3. : 11.;
    }
    float px = 26.; vec2 q = floor(p * px + .01), g = q / px; float keep = 1. - smoothstep(8., 24., far), v = 1.;
    if (k < 1.5) { vec2 b = vec2(12., 5.); float r = floor(q.y / b.y); float c = q.x + mod(r, 2.) * 6.; float line = min(1., step(mod(q.y, b.y), .5) + step(mod(c, b.x), .5)); v = mix(.9 + speck(vec2(floor(c / b.x), r)) * .26, .62, line * keep); if (line < .5 && speck(vec2(floor(c / b.x), r) + 7.) > .94) v *= .78; }
    else if (k < 2.5) { vec2 b = vec2(19., 11.); float r = floor(q.y / b.y); float c = q.x + speck(vec2(r, 3.)) * 19.; float line = min(1., step(mod(q.y, b.y), .5) + step(mod(c, b.x), .5)); v = mix(.88 + speck(vec2(floor(c / b.x), r)) * .24, .6, line * keep) - speck(q) * .06 * keep; }
    else if (k < 3.5) { float c = floor(q.x / 5.); float line = step(mod(q.x, 5.), .5); v = mix(.86 + speck(vec2(c, 1.)) * .28, .55, line * keep); v -= step(.8, speck(vec2(q.x, floor(q.y / 6.)))) * .1 * keep; }
    else if (k < 4.5) { vec2 b = vec2(8., 6.); float r = floor(q.y / b.y); float c = q.x + mod(r, 2.) * 4.; vec2 i = vec2(mod(c, b.x), mod(q.y, b.y)); vec2 id = vec2(floor(c / b.x), r); float line = min(1., step(i.x, .5) + step(i.y, .5) + step(abs(i.x - 4.5), 4.) * 0.); float corner = step(3.4, abs(i.x - 4.)) * step(2.4, abs(i.y - 3.)); v = mix(.78 + speck(id) * .42, .4, min(1., line + corner) * keep); v += step(i.y, 1.5) * step(.5, i.y) * .14 * keep; }
    else if (k < 5.5) { vec2 s = floor(w.zx * px * vec2(1., .9)); float r = floor(s.y / 6.); float c = s.x + mod(r, 2.) * 5.; float line = min(1., step(mod(s.y, 6.), .5) + step(mod(c, 10.), .5) * .7); v = mix(.82 + speck(vec2(floor(c / 10.), r)) * .34, .5, line * keep); }
    else if (k < 6.5) { vec2 b = vec2(24., 18.); float r = floor(q.y / b.y); float c = q.x + mod(r, 2.) * 11.; float line = min(1., step(mod(q.y, b.y), .5) + step(mod(c, b.x), .5)); v = mix(.88 + speck(vec2(floor(c / b.x), r)) * .22, .55, line * keep) - step(.93, speck(q)) * .12 * keep; }
    else if (k < 7.5) v = 1. - step(.88, speck(q)) * .07 * keep - step(.6, speck(floor(q / 14.))) * .05;
    else if (k < 8.5) v = mix(.9, mod(q.x, 6.) < 3. ? 1.1 : .66, keep);
    else if (k < 9.5) v = mix(.84, mod(q.y, 4.) < 1. ? .5 : .96, keep);
    else if (k < 10.5) v = 1. - step(.5, speck(q)) * .1 * keep;
    else if (k > 17.5) v = 1. - step(.8, speck(floor(vec2(p.x * 7., p.y * 22.)))) * .7 * keep;
    else if (k > 16.5) v = .7 + speck(q) * .6 * keep;
    else if (k > 15.5) { float a = speck(floor(p * .9 + sin(p.yx * 1.3) * .5)), c = speck(floor(p * vec2(5., 2.4) + sin(p.yx * 2.) * .7)); v = .94 + a * .08 - step(c, .16) * .07 * keep + step(.985, speck(q)) * .3 * keep; }
    else if (k > 14.5) { vec2 t = floor(p * 1.6 + .01); vec2 i = mod(q, floor(px / 1.6)); v = (mod(t.x + t.y, 2.) < .5 ? 1.1 : .42) + speck(t) * .1; v *= 1. - step(min(i.x, i.y), .5) * .25 * keep; }
    else if (k > 13.5) { vec2 t = mod(q, 16.) - 7.5; float d = abs(t.x) + abs(t.y); float line = step(abs(d - 6.), .8) + step(d, 1.6); v = mix(.95, .82 + line * .55, keep) - step(.7, speck(q)) * .1 * keep; }
    else if (k > 12.5) { float c = floor(q.x / 3.); v = mix(.86 + speck(vec2(c, floor(q.y / 9.))) * .3, mod(q.x + floor(q.y / 9.), 3.) < 1. ? .6 : 1.05, keep); }
    else if (k > 11.5) { float a = speck(floor(p * 1.7)), c = speck(floor(p * 7.)); v = .78 + a * .16 + step(.72, c) * .2 - step(c, .2) * .2 + (step(.8, speck(q)) * .5 - step(speck(q + 3.), .3) * .22) * keep; }
    else v = (w.y < 1.1 ? .7 : 1.) * (1. - (mod(q.x, 14.) < 2. ? .1 : 0.) * keep);
    return v;
  }`;
// The same surfaces close to: brick by brick, with the wear on them. Gives how light it is, how far it stands out in metres, and how much it shines.
const CLOSE = `
  uniform float fine;
  uniform sampler2D cloud; float soft(vec2 p){ vec2 i = floor(p), f = fract(p); return textureLod(cloud, (i + .5 + f * f * (3. - 2. * f)) / 256., 0.).r; }
  float worn(vec2 p){ return soft(p) * .5 + soft(p * 2.03 + 7.3) * .27 + soft(p * 4.1 + 3.1) * .15 + soft(p * 8.3 + 1.7) * .08; }
  // Courses of something: [which one, 1 on it and 0 in the gap, how far in from its edge, another number of its own].
  vec4 laid(vec2 p, vec2 b, float slide, float gap, float a){ float r = floor(p.y / b.y), c = p.x / b.x + mod(r, 2.) * slide + speck(vec2(r, 3.)) * .07; vec2 id = vec2(floor(c), r), i = vec2(fract(c), fract(p.y / b.y)) * b, e = min(i, b - i); float d = min(e.x, e.y); return vec4(speck(id + .5), smoothstep(gap - a, gap + a, d), d, speck(id * 1.7 + 17.)); }
  vec3 close(float k, vec3 w, vec3 n, float a){
    vec2 p = abs(n.y) > .55 ? w.xz : abs(n.x) > abs(n.z) ? vec2(w.z, w.y) : vec2(w.x, w.y);
    bool up = abs(n.y) < .5;
    if (shops > .5 && ((k > .5 && k < 2.5) || (k > 6.5 && k < 7.5)) && abs(w.x) > 8.06 && abs(w.x) < 15.98 && w.y < 5.36 && w.z < -5.98 && w.z > -61.99) k = w.y < 1.02 || (w.y > 2.96 && w.y < 3.56) ? 3. : 11.;
    float v = 1., h = 0., g = 0., rough = worn(p * 9.);
    #define KEEP(s) (1. - smoothstep(.22, .7, a / (s)))
    if (k < .5) { v = .955 + .09 * soft(p * 34.); g = .5; }
    else if (k < 1.5) { float keep = KEEP(.078); vec4 b = laid(p + (soft(p * 21.) - .5) * .004, vec2(.235, .078), .5, .0052, a); v = mix(.9, mix(.58, .78 + b.x * .34, b.y), keep); if (b.w > .9) v *= mix(1., .7, keep * b.y); v *= .88 + rough * .24; h = (b.y * .006 + rough * .004 - step(.93, b.x) * .003) * keep; }
    else if (k < 2.5) { float keep = KEEP(.3); vec4 b = laid(p, vec2(.74, .42), .5, .006, a); v = mix(.92, mix(.55, .84 + b.x * .25, b.y), keep) * (.84 + rough * .32) - smoothstep(.68, .8, soft(p * 46.)) * .1 * KEEP(.03); h = (smoothstep(0., .03, b.z) * .008 + rough * .006) * keep; }
    else if (k < 3.5) { float keep = KEEP(.1), c = floor(p.x / .19), i = fract(p.x / .19) * .19, d = min(i, .19 - i), own = speck(vec2(c, 1.)), end = p.y + own * 2.4, gap = smoothstep(.0028 - a, .0028 + a, d) * (1. - (1. - smoothstep(.002, .002 + a, abs(fract(end / 2.4) - .5) * 2.4)) * .8);
      float bow = soft(vec2(p.x * 7. + own * 30., p.y * .9)) * 2.2, grain = soft(vec2(p.x * 74. + bow * 6. + own * 90., p.y * 2.6)), fleck = soft(vec2(p.x * 230., p.y * 7. + own * 50.)); v = mix(.95, mix(.42, .84 + own * .26, gap), keep); v *= 1. - (smoothstep(.45, .9, grain) * .2 + smoothstep(.6, 1., fleck) * .1) * KEEP(.014); h = (gap * .004 - grain * .0009) * keep; g = .22; }
    else if (k < 4.5) { float keep = KEEP(.14); vec2 b = vec2(.205, .142); float r = floor(p.y / b.y), c = p.x / b.x + mod(r, 2.) * .5 + speck(vec2(r, 9.)) * .2; vec2 id = vec2(floor(c), r), i = (vec2(fract(c), fract(p.y / b.y)) - .5) * b, turn = (vec2(speck(id + 2.), speck(id + 5.)) - .5) * .012; vec2 q = abs(i - turn) - b * .5 + .038; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .031; // a rounded stone, not quite where it was put
      float on = 1. - smoothstep(-a, a + .003, d), own = speck(id + .5), top = sqrt(clamp(-d / .05, 0., 1.)); v = mix(.8, mix(.34 + soft(p * 60.) * .14, .66 + own * .46, on), keep) * (.86 + rough * .28); h = (top * .017 + own * .004 + rough * .003) * keep; g = mix(.5, on * (.55 + own * .5), keep); }
    else if (k < 5.5) { p = w.zx; float keep = KEEP(.16); vec2 b = vec2(.27, .19); vec4 s = laid(p, b, .5, .0035, a); float low = fract(p.y / b.y); v = mix(.92, mix(.45, .78 + s.x * .36, s.y) * mix(.7, 1.04, smoothstep(0., .22, low)), keep) * (.88 + rough * .24); h = (1. - low) * .01 * keep; g = .5; if (s.w > .965) v *= .6; }
    else if (k < 6.5) { float keep = KEEP(.3); vec4 s = laid(p, vec2(.92, .69), .46, .007, a); float line = abs(worn(p * 1.9 + s.x * 9.) - .5); v = mix(.9, mix(.42, .84 + s.x * .24, s.y), keep) * (.84 + rough * .32); v -= (1. - smoothstep(.004, .004 + a * 2., line)) * step(.72, s.w) * .25 * keep; v -= smoothstep(.72, .86, soft(p * 3.1)) * .1; h = (smoothstep(0., .014, s.z) * .006 + rough * .003) * keep; g = .55; }
    else if (k < 7.5) { float crack = abs(worn(p * 1.1 + 5.) - .47), old = smoothstep(.6, .72, worn(p * .8 + 20.)); v = .93 + (rough - .5) * .14 + (soft(p * 120.) - .5) * .05 * KEEP(.01) - old * .11; v -= (1. - smoothstep(.0008, .0008 + a * 1.2, crack)) * .2 * KEEP(.05) * smoothstep(.56, .7, soft(p * .45 + 70.)); h = rough * .004 - old * .002; }
    else if (k < 8.5) { float s = sin(p.x * 48.); v = .86 + s * .14 - smoothstep(.56, .8, soft(vec2(p.x * 9., p.y * .7))) * .26; h = s * .007 * KEEP(.06); g = .6; }
    else if (k < 9.5) { float i = fract(p.y / .075); v = mix(.8, mix(.5, 1.02, smoothstep(0., .5, i)), KEEP(.05)); h = i * .012 * KEEP(.05); g = .2; }
    else if (k < 10.5) { float weave = sin(p.x * 1500.) * sin(p.y * 1500.); v = .9 + rough * .18 + weave * .05 * KEEP(.004); h = worn(p * 5.) * .012; }
    else if (k > 17.5) { float m = soft(vec2(p.x * 9. + 3., p.y * 46.)), s = soft(vec2(p.x * 3., p.y * 90.)), low = smoothstep(1.1, .1, w.y + rough * .6); v = .96 - smoothstep(.62, .7, m) * .74 - smoothstep(.6, .8, s) * .12 - low * .45 * rough; h = -smoothstep(.62, .7, m) * .004 * KEEP(.05); }
    else if (k > 16.5) { float f = soft(vec2(p.x * 95. + soft(p * 11.) * 5., p.y * 34.)), c = soft(vec2(p.x * 30., p.y * 110.) + 5.); v = .62 + worn(p * 4.) * .4 + (max(f, c) - .55) * .9 * KEEP(.025); h = max(f, c) * .012 * KEEP(.03); }
    else if (k > 15.5) { float a1 = worn(p * .7), c = worn(p * 3.); v = .93 + a1 * .1 + (c - .5) * .07 + step(.992, speck(floor(p * 190.))) * .3 * KEEP(.006); h = c * .03; g = .15; }
    else if (k > 14.5) { vec2 t = floor(p * 1.6 + .01), i = abs(fract(p * 1.6) - .5); float line = smoothstep(.494 - a * 1.6, .494 + a * 1.6, max(i.x, i.y)), dark = mod(t.x + t.y, 2.), vein = abs(worn(p * 3. + t * 7.) - .5); v = mix(1.08, .4, dark) + speck(t) * .08; v += (1. - smoothstep(0., .03, vein)) * mix(-.14, .12, dark); v *= 1. - line * .35; h = -line * .002; g = 1.; }
    else if (k > 13.5) { vec2 t = mod(p, .62) - .31; float d = abs(t.x) + abs(t.y), line = 1. - smoothstep(.014, .014 + a, abs(d - .23)) + 1. - smoothstep(.05, .05 + a, d); v = .84 + line * .45 - soft(p * 210.) * .1; }
    else if (k > 12.5) { float s = worn(vec2(p.x * 16. + soft(p * 2.) * 2., p.y * 2.6)); v = .62 + smoothstep(.3, .66, s) * .5; h = s * .03 * KEEP(.05); }
    else if (k > 11.5) { float a1 = worn(p * 1.5), b1 = soft(vec2(p.x * 70., p.y * 24.) + sin(p.yx * 5.) * 3.), c = soft(vec2(p.x * 31., p.y * 96.) + sin(p.yx * 7.) * 3.); v = .7 + a1 * .26 + (max(b1, c) - .6) * .5 * KEEP(.03) + step(.95, speck(floor(p * 90.))) * .28 * KEEP(.012); h = (a1 * .05 + max(b1, c) * .008) * KEEP(.06); }
    else { float s = fract(p.x / .27), stripe = smoothstep(.0, .02, abs(s - .5) - .24), y = p.y / .36 + step(.5, s) * .5; vec2 m = vec2((fract(p.x / .27 + .25) - .5) * .27, (fract(y) - .5) * .36); float leaf = length(m * vec2(1., .55 + sin(m.y * 40.) * .18)) - .034 - sin(atan(m.y, m.x) * 6.) * .008; v = (w.y < 1.1 ? .74 : 1.) * (.93 + stripe * .08 - (1. - smoothstep(-a, a, abs(leaf) - .004)) * .2 * KEEP(.04)) * (.9 + worn(p * 1.4) * .18); }
    if (up && ((k > .5 && k < 2.5) || (k > 6.5 && k < 7.5))) { v *= 1. - smoothstep(.5, .85, soft(vec2(p.x * 2.7, p.y * .32))) * .2; v *= mix(.66, 1., smoothstep(-.15, .75, w.y - soft(p * 2.3) * .5)); } // rain down the walls, and what the road throws up
    return vec3(v, h, g);
  }
  vec3 bent(vec3 at, vec3 n, float h){ vec3 x = dFdx(at), y = dFdy(at), r1 = cross(y, n), r2 = cross(n, x); float d = dot(x, r1); return normalize(abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2)); }`;
/**
 * Light on plain colour, with its surface. `extra` can add to the end of it, and `shine` is how much light comes straight back off it, worked out from
 * `own.z`, for the few things that shine. `more` can change what it's made of first. `held` is for what's in your hands: its grain runs along it.
 */
export function surfaced({ uniforms = {}, head = "", tail = "", inside = false, shine = "", held = false, more = "" } = {}) {
  const m = shine ? new T.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: held ? 26 : 70 }) : new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { shops: SHOPS, fine: FINE, cloud: CLOUD });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float pat; varying float vPat; varying vec3 vAt; varying vec3 vWay;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvPat = pat; vAt = ${inside ? "position" : "(modelMatrix * vec4(position, 1.)).xyz"}; vWay = normal;`);
    const grain = held ? "if (vPat > 2.5 && vPat < 3.5) { vec2 q = vec2(vAt.y + vAt.x * .6, vAt.z); own = vec3(.9 + soft(vec2(q.x * 420. + soft(q * vec2(40., 9.)) * 5., q.y * 16.)) * .24 - smoothstep(.7, 1., soft(vec2(q.x * 900., q.y * 30.))) * .14, 0., .5); }" : "";
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${SURFACE}\n${CLOSE}\n${head}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\nvec3 own = vec3(1., 0., 0.); { float a = length(fwidth(vAt)) * .6; if (fine > .5) { own = close(vPat, vAt, vWay, a); ${grain} } else own.x = surface(vPat, vAt, vWay, length(vViewPosition)); }\n${more}\ndiffuseColor.rgb *= own.x;`)
      .replace("#include <specularmap_fragment>", `float specularStrength = ${shine || "0."} * fine;`)
      .replace("#include <normal_fragment_maps>", "if (fine > .5) normal = bent(-vViewPosition, normal, own.y); else normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));")
      .replace("#include <opaque_fragment>", `${tail}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => head + tail + inside + shine + held + more;
  return m;
}
/** A small picture made of squares, as something to put on a surface. */
export function picture(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const p = c.getContext("2d"); draw((x, y, a, b, v) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); p.fillStyle = `rgb(${n},${n},${n})`; p.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); }, p); const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; return t; }
/** One that's painted smoothly and can be seen from close to: `draw(p, w, h)` has the canvas's own pen. */
export function painted(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; }
export const shade = (v, a = 1) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgba(${n},${n},${n},${a})`; };
/** A round glow that fades to nothing. */
export const glowing = (n = 128, power = 1.6) => painted(n, n, (p) => { const g = p.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, shade((1 - i / 12) ** power)); p.fillStyle = "#000"; p.fillRect(0, 0, n, n); p.fillStyle = g; p.fillRect(0, 0, n, n); });
