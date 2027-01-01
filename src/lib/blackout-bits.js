// Everything small that flies: chips, splinters, glass, spent cases, sparks, dust and breath. All of it's one drawing, however much there is.
import * as T from "three";
const { max, min, random } = Math;
const MOST = 560;
const VERTEX = `attribute vec4 place; attribute vec3 pace; attribute vec4 is; varying vec2 on; varying vec3 what; varying float seed; varying float turn;
  void main() { on = position.xy; what = is.xyz; seed = is.w; vec4 a = viewMatrix * vec4(place.xyz, 1.); vec3 v = (viewMatrix * vec4(pace, 0.)).xyz; float hard = step(.5, is.z), fast = length(v.xy);
    vec2 along = fast > .01 ? v.xy / fast : vec2(1., 0.); bool spark = is.z > 1.5 && is.z < 2.5; turn = is.w * 6.28 + place.y * (is.z > 2.5 ? 9. : 0.); if (hard < .5 || is.z > 2.5) { float t = turn; along = vec2(cos(t), sin(t)); } vec2 across = vec2(-along.y, along.x); float length0 = place.w + (spark ? fast * .022 : is.z > 2.5 ? 0. : hard * fast * .004);
    a.xy += along * position.x * length0 + across * position.y * place.w * (spark ? .35 : is.z < 2.5 ? 1. : is.z < 3.5 ? .17 : is.z < 4.5 ? .8 : .36); gl_Position = projectionMatrix * a; }`;
const FRAGMENT = `varying vec2 on; varying vec3 what; varying float seed; varying float turn;
  float speck(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(speck(i), speck(i + vec2(1., 0.)), f.x), mix(speck(i + vec2(0., 1.)), speck(i + vec2(1.)), f.x), f.y); }
  void main() { float r = length(on), a = what.y, v = what.x; if (what.z < .5) a *= smoothstep(1., .1, r + (soft(on * 2.4 + seed * 90.) - .5) * .9); else if (what.z < 1.5) a *= step(abs(on.x) * (.7 + seed * .6) + abs(on.y), .9); else if (what.z < 2.5) a *= 1. - r; else if (what.z > 3.5 && what.z < 4.5) { a *= step(abs(on.x - seed * .6 + .3) * 1.1, .5 - on.y * .5); v *= .3 + 1.1 * step(.55, sin(turn * 2.3 + seed * 40.)); } else if (what.z > 4.5) v *= .45 + .75 * smoothstep(.55, .1, abs(on.y - .25)); if (a < .01) discard; gl_FragColor = vec4(vec3(v), a); }`;
export function createBits(scene) {
  const g = new T.InstancedBufferGeometry(), list = (n, size) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(T.DynamicDrawUsage); return a; };
  g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const place = list(MOST, 4), pace = list(MOST, 3), is = list(MOST, 4); g.setAttribute("place", place); g.setAttribute("pace", pace); g.setAttribute("is", is); g.instanceCount = 0;
  const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
  const all = [], any = (v) => (random() - 0.5) * v;
  const add = (one) => { if (all.length < MOST) all.push({ seed: random(), age: 0, grow: 0, ...one }); };
  return {
    /** Something's been hit: bits of it come off, and the dust hangs about. */
    puff(at, n, many, tone, speed = 2.4) {
      const [nx, ny, nz] = n ?? [0, 0, 0];
      for (let i = 0; i < many; i++) add({ at: [...at], v: [nx * speed * random() + any(speed), ny * speed * random() + random() * speed * 0.7, nz * speed * random() + any(speed)], life: 0.35 + random() * 0.4, size: 0.006 + random() ** 2 * 0.019, tone: tone * (0.35 + random() * 0.55), much: 1, kind: 1 });
      for (let i = 0; i < min(5, 1 + many / 3); i++) add({ at: [at[0] + nx * 0.04, at[1] + ny * 0.04, at[2] + nz * 0.04], v: [nx * (0.3 + random() * 0.7) + any(0.3), ny * 0.5 + 0.12 + any(0.2), nz * (0.3 + random() * 0.7) + any(0.3)], life: 0.6 + random() * 0.6, size: 0.05, grow: 0.3, tone: tone * 0.42, much: 0.34, kind: 0 });
    },
    /** Long bits, off wood. */
    splinter(at, n, many, tone, speed = 3) { for (let i = 0; i < many; i++) add({ at: [...at], v: [n[0] * speed * random() + any(speed * 0.8), n[1] * speed * random() + random() * speed * 0.6, n[2] * speed * random() + any(speed * 0.8)], life: 0.5 + random() * 0.6, size: 0.014 + random() ** 2 * 0.04, tone: tone * (0.5 + random() * 0.7), much: 1, kind: 3 }); },
    /** Glass. `wide` is how far across it came from: [x, y, z]. */
    glass(at, way, many, tone, { wide = [0, 0, 0], speed = 1.6, big = 0.022 } = {}) { for (let i = 0; i < many; i++) add({ at: at.map((v, k) => v + any(wide[k])), v: [way[0] * speed * random() + any(1.3), way[1] * speed * random() + any(1.2), way[2] * speed * random() + any(1.3)], life: 0.9 + random() * 0.9, size: big * (0.35 + random() ** 2 * 1.3), tone: tone * (0.7 + random() * 0.6), much: 1, kind: 4 }); },
    /** A spent case. */
    shell(at, v, tone, size = 0.013) { add({ at: [...at], v: v.map((n) => n * (0.85 + random() * 0.3)), life: 1.5, size, tone, much: 1, kind: 5 }); },
    spark(at, n, many, speed = 4) { for (let i = 0; i < many; i++) add({ at: [...at], v: [(n?.[0] ?? 0) * speed * random() + any(speed), (n?.[1] ?? 0.2) * speed * random() + random() * speed * 0.5, (n?.[2] ?? 0) * speed * random() + any(speed)], life: 0.18 + random() * 0.4, size: 0.014, tone: 1.3, much: 1, kind: 2 }); },
    smoke(at, v, { size = 0.04, grow = 0.25, tone = 0.3, much = 0.2, life = 0.9 } = {}) { add({ at: [...at], v, size, grow, tone, much, life, kind: 0 }); },
    clear() { all.length = 0; },
    move(dt) {
      for (let i = all.length - 1; i >= 0; i--) {
        const b = all[i]; b.age += dt; if (b.age > b.life) { all[i] = all[all.length - 1]; all.pop(); continue; }
        if (b.kind) { b.v[1] -= 9 * dt; if (b.at[1] < 0.02 && b.v[1] < 0) { b.v[1] *= -0.3; b.v[0] *= 0.5; b.v[2] *= 0.5; } } else for (const k of [0, 1, 2]) b.v[k] *= max(0, 1 - dt * (k === 1 ? 0.8 : 1.8));
        for (const k of [0, 1, 2]) b.at[k] += b.v[k] * dt; b.at[1] = max(0.015, b.at[1]);
      }
      all.forEach((b, i) => { const t = b.age / b.life; place.setXYZW(i, ...b.at, b.size + b.grow * Math.sqrt(t)); pace.setXYZ(i, ...b.v); is.setXYZW(i, b.tone, b.much * (b.kind ? min(1, (1 - t) * 3) : min(1, t * 8) * (1 - t)), b.kind, b.seed); });
      g.instanceCount = all.length; for (const a of [place, pace, is]) a.needsUpdate = true; m.visible = all.length > 0;
    },
  };
}
