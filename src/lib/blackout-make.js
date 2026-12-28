// Making things out of simple solids, all with one material: each piece has a tone and a surface.
import * as T from "three";
export const grey = (v) => new T.Color(v, v, v);
export const PLAIN = 0, BRICK = 1, STONE = 2, PLANK = 3, COBBLE = 4, SLATE = 5, SLAB = 6, PLASTER = 7, TIN = 8, SLAT = 9, CLOTH = 10, PAPER = 11, CARPET = 14, TILE = 15, FROST = 12, BARK = 13, DRIFT = 16;
/** Whether the walls indoors are the High Street's. */
export const SHOPS = { value: 1 };
const cube = new T.BoxGeometry(1, 1, 1).toNonIndexed(), rounds = new Map(), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
const round = (top, seg) => { const k = `${top.toFixed(2)},${seg}`; if (!rounds.has(k)) rounds.set(k, new T.CylinderGeometry(top, 1, 1, seg, 1).toNonIndexed()); return rounds.get(k); };
export class Batch {
  constructor() { this.at = []; this.tone = []; this.pat = []; }
  put(geo, matrix, tone, pat = PLAIN) {
    const p = geo.attributes.position, v = new T.Vector3(), t = Math.min(1.6, tone);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(matrix); this.at.push(v.x, v.y, v.z); this.tone.push(t, t, t); this.pat.push(pat); }
    return this;
  }
  /** A box between two corners. */
  box(x0, x1, y0, y1, z0, z1, tone, pat) { return this.put(cube, M.makeScale(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)).setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), tone, pat); }
  /** A box by its middle, which can be turned. */
  mid(x, y, z, w, h, d, tone, pat, rx = 0, ry = 0, rz = 0) { return this.put(cube, M.compose(P.set(x, y, z), Q.setFromEuler(new T.Euler(rx, ry, rz)), S.set(w, h, d)), tone, pat); }
  /** Something round, from one point to another. `end` is how wide it finishes, next to how wide it starts. */
  rod(a, b, r, tone, { end = 1, seg = 8, flat = 1, pat = PLAIN } = {}) { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), long = d.length(); Q.setFromUnitVectors(UP, d.normalize()); return this.put(round(end, seg), M.compose(P.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, S.set(r, long, r * flat)), tone, pat); }
  /** A side view, given as points along and up, pushed out to a width. `along` is the way it faces: "x" or "z". */
  cut(points, x0, x1, z0, along, tone, pat) { const g = new T.ExtrudeGeometry(new T.Shape(points.map(([a, y]) => new T.Vector2(a, y))), { depth: Math.abs(x1 - x0), bevelEnabled: false }); const flat = g.index ? g.toNonIndexed() : g; if (along === "z") M.makeRotationY(-Math.PI / 2).setPosition(Math.max(x0, x1), 0, z0); else M.identity().setPosition(z0, 0, Math.min(x0, x1)); return this.put(flat, M, tone, pat); }
  mesh(material, { cast = true, take = true } = {}) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.at, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.tone, 3)); g.setAttribute("pat", new T.Float32BufferAttribute(this.pat, 1)); g.computeVertexNormals();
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
      if (shops > .5 && abs(w.x) > 8.06 && abs(w.x) < 15.98 && w.y < 2.995 && w.z < -5.98 && w.z > -61.99) k = w.y < 1.02 ? 3. : 11.;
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
    else if (k > 15.5) { float a = speck(floor(p * .9 + sin(p.yx * 1.3) * .5)), c = speck(floor(p * vec2(5., 2.4) + sin(p.yx * 2.) * .7)); v = .94 + a * .08 - step(c, .16) * .07 * keep + step(.985, speck(q)) * .3 * keep; }
    else if (k > 14.5) { vec2 t = floor(p * 1.6 + .01); vec2 i = mod(q, floor(px / 1.6)); v = (mod(t.x + t.y, 2.) < .5 ? 1.1 : .42) + speck(t) * .1; v *= 1. - step(min(i.x, i.y), .5) * .25 * keep; }
    else if (k > 13.5) { vec2 t = mod(q, 16.) - 7.5; float d = abs(t.x) + abs(t.y); float line = step(abs(d - 6.), .8) + step(d, 1.6); v = mix(.95, .82 + line * .55, keep) - step(.7, speck(q)) * .1 * keep; }
    else if (k > 12.5) { float c = floor(q.x / 3.); v = mix(.86 + speck(vec2(c, floor(q.y / 9.))) * .3, mod(q.x + floor(q.y / 9.), 3.) < 1. ? .6 : 1.05, keep); }
    else if (k > 11.5) { float a = speck(floor(p * 1.7)), c = speck(floor(p * 7.)); v = .78 + a * .16 + step(.72, c) * .2 - step(c, .2) * .2 + (step(.8, speck(q)) * .5 - step(speck(q + 3.), .3) * .22) * keep; }
    else v = (w.y < 1.1 ? .7 : 1.) * (1. - (mod(q.x, 14.) < 2. ? .1 : 0.) * keep);
    return v;
  }`;
/** Light on plain colour, with its surface. `extra` can add to the end of it. */
export function surfaced({ uniforms = {}, head = "", tail = "", inside = false } = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { shops: SHOPS });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float pat; varying float vPat; varying vec3 vAt; varying vec3 vWay;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvPat = pat; vAt = ${inside ? "position" : "(modelMatrix * vec4(position, 1.)).xyz"}; vWay = normal;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${SURFACE}\n${head}`).replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= surface(vPat, vAt, vWay, length(vViewPosition));").replace("#include <opaque_fragment>", `${tail}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => head + tail + inside;
  return m;
}
/** A small picture made of squares, as something to put on a surface. */
export function picture(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const p = c.getContext("2d"); draw((x, y, a, b, v) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); p.fillStyle = `rgb(${n},${n},${n})`; p.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); }, p); const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; return t; }
