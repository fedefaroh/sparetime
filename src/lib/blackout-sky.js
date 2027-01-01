// The night over the valley, and the morning that comes after it: stars, thin cloud, a moon, and two lines of hills.
import * as T from "three";
import { painted, shade } from "./blackout-make.js";
const { PI, hypot, sin } = Math;
const VERTEX = "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
const FIELD = `varying vec3 way; uniform float drift;
  float speck(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(speck(i), speck(i + vec2(1., 0.)), f.x), mix(speck(i + vec2(0., 1.)), speck(i + vec2(1.)), f.x), f.y); }
  float heaped(vec2 p){ return soft(p) * .5 + soft(p * 2.1 + 9.) * .26 + soft(p * 4.3 + 4.) * .15 + soft(p * 8.9 + 2.) * .09; }
  // How high each line of hills comes up, all the way round.
  float back(float a, vec2 q){ return (36. + 13. * sin(a * 4. + 1.) + 8. * sin(a * 11.) + 5. * heaped(q * 9.) + 1.6 * soft(q * 90.)) * .00613; }
  float front(float a, vec2 q){ float trees = soft(q * 130.) * 2.4 + abs(fract(q.x * 61. + q.y * 47.) - .5) * 3.2 * step(.42, soft(q * 14.)); return (20. + 9. * sin(a * 4. + .4) + 6. * sin(a * 11. + 2.) + 3. * sin(a * 27.) + trees) * .00613; }
  // 2 in front of both, 1 between them, 0 in the sky, and how far down it is.
  vec2 land(vec3 d, float up, float a){ vec2 q = normalize(d.xz); float f = front(a, q), b = back(a, q); return up < f ? vec2(2., f - up) : up < b ? vec2(1., b - up) : vec2(0., up - b); }`;
const NIGHT = `${FIELD} uniform vec3 moon;
  void main() { vec3 d = normalize(way); float up = asin(d.y), a = atan(d.z, -d.x); vec2 at = land(d, up, a); float v;
    if (at.x > 1.5) v = .0055 + .004 * smoothstep(.06, .0, at.y) * soft(d.xz * 160.);
    else if (at.x > .5) v = .0125 + .012 * smoothstep(.016, .0, at.y) + .006 * heaped(vec2(a * 30., up * 60.)) + .007 * smoothstep(.02, .2, at.y);
    else {
      vec2 p = d.xz / (.32 + max(0., d.y)); float near = max(0., dot(d, moon)), cloud = smoothstep(.45, .8, heaped(vec2(p.x * .9, p.y * 1.5) + drift)) * smoothstep(.02, .2, up), edge = smoothstep(.45, .62, heaped(vec2(p.x * .9, p.y * 1.5) + drift + .05));
      vec2 s = d.xz / (1. + abs(d.y)) * 74., i = floor(s), f = fract(s) - .5; float own = speck(i), wide = length(fwidth(s)); vec2 off = (vec2(speck(i + 31.), speck(i + 57.)) - .5) * .7; float big = pow(speck(i + 91.), 9.);
      float star = step(.72, own) * (.03 + .16 * own * own + big * .9) * (1. - smoothstep(wide * .1, wide * (.5 + big * .55), length(f - off)));
      float dust = heaped(vec2(dot(d, vec3(.6, .3, .74)) * 9., d.y * 7.)) * exp(-pow(dot(d, normalize(vec3(.66, .5, -.56))) * 3.4, 2.));
      v = .0035 + .016 * exp(-up * 5.) + dust * .016 + star * (1. - cloud) * smoothstep(.0, .22, up) + cloud * (.016 + .03 * edge * (1. - cloud)) + cloud * .5 * pow(near, 26.) + .05 * pow(near, 60.);
    }
    gl_FragColor = vec4(vec3(v), 1.); }`;
const DAY = `${FIELD} uniform float strong;
  void main() { vec3 d = normalize(way); float up = asin(d.y), a = atan(d.z, -d.x); vec2 at = land(d, up, a); float off = abs(a - 1.5708); off = min(off, 6.28318 - off) / 3.14159; float sun = exp(-pow(off / .24, 2.) - pow(up / .42, 2.)), v; // light at the bottom of the street first
    if (at.x > 1.5) v = .045 + .05 * sun; else if (at.x > .5) v = .12 + .1 * sun + .1 * smoothstep(0., .2, at.y);
    else { vec2 p = d.xz / (.3 + max(0., d.y)); float cloud = smoothstep(.45, .8, heaped(vec2(p.x * 1.1, p.y * 2.4) + drift)); v = .2 + .34 * exp(-up * 2.2) + sun * .72 + cloud * (.1 + sun * .3) - cloud * .09 * (1. - sun); }
    gl_FragColor = vec4(vec3(v), strong); }`;
const MOON = [56, 84, 66];
function moonFace() {
  return painted(256, 256, (p) => {
    p.fillStyle = shade(0.93); p.beginPath(); p.arc(128, 128, 122, 0, PI * 2); p.fill(); p.clip();
    const sea = (x, y, r, v, a) => { const g = p.createRadialGradient(x, y, r * 0.3, x, y, r); g.addColorStop(0, shade(v, a)); g.addColorStop(0.72, shade(v, a * 0.8)); g.addColorStop(1, shade(v, 0)); p.fillStyle = g; p.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const [x, y, r] of [[88, 84, 46], [132, 72, 34], [72, 134, 42], [164, 104, 30], [150, 146, 26], [104, 168, 30], [186, 78, 16], [60, 94, 26]]) sea(x, y, r, 0.52, 0.72);
    for (let i = 0; i < 46; i++) { const k = (n) => { const v = sin(i * 91.7 + n * 37.1) * 43758.5; return v - Math.floor(v); }, x = 12 + k(1) * 232, y = 12 + k(2) * 232, r = 2 + k(3) ** 3 * 11; sea(x, y, r, 0.68, 0.7); p.strokeStyle = shade(1, 0.7); p.lineWidth = 1.2; p.beginPath(); p.arc(x, y, r * 0.8, 0.4, 2.6); p.stroke(); }
    for (let i = 0; i < 9; i++) { p.strokeStyle = shade(1, 0.22); p.lineWidth = 2; p.beginPath(); p.moveTo(146, 208); const a = (i / 9) * PI * 2; p.lineTo(146 + sin(a) * 74, 208 - Math.cos(a) * 74); p.stroke(); }
    void hypot;
  });
}
/** All of it goes with you, so it's never too far off to draw. `day` is faded in over the night, and `drift` moves the cloud. */
export function sky(scene) {
  const round = new T.Group(), drift = { value: 3 }, strong = { value: 0 }, dome = (r, fragmentShader, uniforms, more) => { const m = new T.Mesh(new T.SphereGeometry(r, 48, 24), new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms: { drift, ...uniforms }, side: T.BackSide, depthWrite: false, ...more })); round.add(m); return m; };
  dome(132, NIGHT, { moon: { value: new T.Vector3(...MOON).normalize() } }).renderOrder = -2;
  const day = dome(131, DAY, { strong }, { transparent: true, opacity: 0 }); day.renderOrder = -1; day.onBeforeRender = () => { strong.value = day.material.opacity; }; day.visible = false;
  const moon = new T.Mesh(new T.PlaneGeometry(11, 11), new T.MeshBasicMaterial({ transparent: true, fog: false, alphaTest: 0.5, map: moonFace() })); moon.position.set(...MOON); moon.lookAt(0, 0, 0); round.add(moon);
  scene.add(round);
  return { round, day, moonFace: moon, drift };
}
