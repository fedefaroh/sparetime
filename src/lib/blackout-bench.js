// The shed: the wall the guns hang on, each in its own painted outline, and the bench in front with the two you've taken down lying on it. They're the
// same ones you'll be holding, seen from the side.
import * as T from "three";
import { MADE, fittings } from "./blackout-guns.js";
import { Batch, CLOTH, FINE, PLANK, TIN, grey, surfaced } from "./blackout-make.js";

const PER = 460; // CSS pixels to a metre, near enough
/**
 * `draw(w, h, { hung, down, top, room, shelf })` draws it, in CSS pixels from the top left. `hung` is the places on the wall, { id, kind, row, x, y, w, h, on },
 * by their middles, and one that's `on` has been taken down. `down` is what's on the bench, { id, kind, fit, x, y, w, h, main }. `top` is where the
 * bench starts, `room` what stands on it, { thing, x }, and `shelf` where there's wall enough for one, { x, y, w }, or null.
 */
export function createBench(canvas) {
  const gl = new T.WebGLRenderer({ canvas, antialias: false });
  gl.outputColorSpace = T.LinearSRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = T.BasicShadowMap;
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12); cam.position.set(6, 0, 0); cam.lookAt(0, 0, 0);
  const sun = new T.DirectionalLight(0xffffff, 0.8); sun.position.set(3, 2.4, 0.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.001; Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.1, far: 12 });
  const lamp = new T.PointLight(0xffffff, 1, 3.2, 1.1), bulb = new T.PointLight(0xffffff, 1, 3.6, 1.2);
  scene.add(new T.AmbientLight(0xffffff, 0.3), sun, sun.target, lamp, bulb);
  const stuff = surfaced(), flat = new T.MeshBasicMaterial({ color: grey(0.028) }), chalk = new T.MeshBasicMaterial({ color: grey(0.3) });
  const target = new T.WebGLRenderTarget(16, 16, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const post = new T.ShaderMaterial({ depthTest: false, uniforms: { pic: { value: target.texture }, size: { value: new T.Vector2() } }, vertexShader: "varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `uniform sampler2D pic; uniform vec2 size; varying vec2 at;
      float b2(vec2 a){ a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); } float b4(vec2 a){ return b2(a * .5) * .25 + b2(a); }
      void main(){ vec2 p = floor(at * size); float v = pow(clamp(texture2D(pic, (p + .5) / size).r, 0., 1.), .62); float n = 14.; v = floor(v * n + b4(p) + .03) / n; gl_FragColor = vec4(vec3(.035 + v * .945), 1.); }` });
  const over = new T.Scene(), overCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2), post); quad.frustumCulled = false; over.add(quad);
  const guns = new Map();
  /** One gun, with its middle where its group is. `as` is "gun", or "mark" for the outline it leaves on the wall. */
  const gunFor = (id, kind, as = "gun") => {
    const key = `${as} ${id} ${kind}`;
    if (!guns.has(key)) {
      const hung = new T.Group(), g = new T.Group(), m = MADE[kind](g, false), box = new T.Box3().setFromObject(g), fit = fittings(g, m); g.position.set(0, -(box.min.y + box.max.y) / 2, -(box.min.z + box.max.z) / 2); fit("plain");
      const [long, high] = [box.max.z - box.min.z, box.max.y - box.min.y];
      if (as === "mark") for (const [mat, grow, x] of (long > 0.6 ? [[chalk, 0.021, -0.074], [flat, 0.009, -0.068]] : [[chalk, 0.014, -0.074], [flat, 0.006, -0.068]])) { // the outline is it, a bit bigger, and then it again
        for (const [y, z] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) { const one = g.clone(true); one.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = false; } }); const flatly = new T.Group(); flatly.scale.x = 0.01; flatly.position.set(x, y * grow, z * grow); flatly.add(one); hung.add(flatly); }
      } else { g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); hung.add(g); }
      const pegs = new Batch(); if (id.startsWith("down")) for (const at of [0.2, 0.7]) { const z = long * (0.5 - at); for (const x of [-0.045, 0.045]) pegs.box(x - 0.006, x + 0.006, -high / 2, -0.012, z - 0.012, z + 0.012, 0.5, PLANK); pegs.box(-0.07, 0.07, -high / 2, -high / 2 + 0.012, z - 0.02, z + 0.02, 0.62, PLANK); } else for (const at of [0.26, 0.64]) { const z = long * (0.5 - at); pegs.rod([-0.1, -0.05, z], [0.05, -0.05, z], 0.0085, 0.8, { seg: 6 }); pegs.rod([0.05, -0.05, z], [0.058, -0.05, z], 0.012, 1, { seg: 6 }); }
      hung.add(pegs.mesh(stuff));
      scene.add(hung); guns.set(key, { hung, fit, long, high });
    }
    return guns.get(key);
  };
  // Everything that's there whatever you choose, made again when the window changes.
  let set = null, was = "";
  const dress = (w, h, top, room, shelf) => {
    for (const one of set ?? []) { one.geometry.dispose(); scene.remove(one); }
    const b = new Batch(), Z = (x) => (w / 2 - x) / PER, Y = (y) => (h / 2 - y) / PER, half = w / 2 / PER + 0.1, k = Math.min(1, Math.max(0.55, h / 640)), up = h / 2 / PER;
    for (let i = 0, z = -half; z < half; i++) { const wide = 0.2 + ((i * 37) % 11) * 0.007; b.box(-0.12, -0.08, Y(top) - 0.1, up + 0.1, z + 0.003, z + wide, 0.082 + ((i * 29) % 7) * 0.0035, PLANK); for (const y of [up - 0.05, Y(top) + 0.1]) for (const o of [0.04, wide - 0.04]) b.rod([-0.081, y, z + o], [-0.077, y, z + o], 0.004, 0.5, { seg: 5 }); z += wide; }
    b.box(-0.2, -0.12, -up - 1, up + 1, -half - 1, half + 1, 0.01);
    // The bench: its edge, and the top of it going back to the wall.
    const y = Y(top); b.cut([[-0.08, y + 0.052 * k], [0.62, y - 0.012 * k], [0.62, y - 0.075 * k], [-0.08, y - 0.075 * k]], -half - 0.1, half + 0.1, 0, "x", 0.36, PLANK); b.box(0.62, 0.64, y - 0.085 * k, y - 0.012 * k, -half, half, 0.5, PLANK); b.box(0.4, 0.6, -up - 1, y - 0.075 * k, -half, half, 0.055, PLANK);
    for (let i = 0; i < 7; i++) { const z = -half + ((i + 0.5) / 7) * half * 2; b.box(0.64, 0.645, y - 0.055 * k, y - 0.042 * k, z - 0.008, z + 0.008, 1); }
    // What's standing on it.
    const things = {
      box(z, f) { b.box(0.2, 0.36, f, f + 0.13, z - 0.12, z + 0.12, 0.34, PLANK); b.box(0.36, 0.365, f + 0.03, f + 0.1, z - 0.085, z + 0.085, 0.8); for (let i = 0; i < 6; i++) b.rod([0.366, f + 0.045, z - 0.06 + i * 0.024], [0.366, f + 0.082, z - 0.06 + i * 0.024], 0.007, 0.12, { seg: 6 }); for (let i = 0; i < 7; i++) b.rod([0.28, f + 0.12, z - 0.09 + i * 0.03], [0.28, f + 0.165, z - 0.09 + i * 0.03], 0.0095, 1.1, { seg: 7, end: i % 3 ? 0.5 : 1 }); },
      tin(z, f) { b.rod([0.28, f, z], [0.28, f + 0.12, z], 0.05, 0.5, { seg: 12, pat: TIN }); b.rod([0.28, f + 0.12, z], [0.28, f + 0.128, z], 0.054, 0.9, { seg: 12 }); b.rod([0.28, f + 0.128, z], [0.28, f + 0.17, z], 0.016, 0.7, { seg: 8, end: 0.6 }); b.rod([0.28, f + 0.165, z], [0.28, f + 0.215, z - 0.07], 0.006, 0.9, { seg: 6 }); },
      bottles(z, f) { for (const [o, d, t] of [[-0.05, 0.24, 0.34], [0.012, 0.3, 0.46], [0.07, 0.22, 0.28]]) { b.rod([d, f, z + o], [d, f + 0.1, z + o], 0.024, t, { seg: 9 }); b.rod([d, f + 0.1, z + o], [d, f + 0.125, z + o], 0.024, t, { seg: 9, end: 0.42 }); b.rod([d, f + 0.125, z + o], [d, f + 0.165, z + o], 0.0095, t * 1.2, { seg: 8 }); b.box(d + 0.022, d + 0.0255, f + 0.035, f + 0.075, z + o - 0.016, z + o + 0.016, 0.95); } },
      torch(z, f) { b.rod([0.32, f + 0.026, z - 0.09], [0.32, f + 0.026, z + 0.06], 0.021, 0.42, { seg: 9 }); b.rod([0.32, f + 0.026, z + 0.06], [0.32, f + 0.026, z + 0.1], 0.021, 0.7, { seg: 10, end: 1.6 }); b.rod([0.32, f + 0.026, z + 0.1], [0.32, f + 0.026, z + 0.108], 0.036, 1.4, { seg: 10 }); for (let i = 0; i < 5; i++) b.rod([0.32, f + 0.026, z - 0.07 + i * 0.018], [0.32, f + 0.026, z - 0.064 + i * 0.018], 0.0235, 0.18, { seg: 9 }); },
      mug(z, f) { b.rod([0.3, f, z], [0.3, f + 0.085, z], 0.036, 1.05, { seg: 11 }); b.rod([0.3, f + 0.083, z], [0.3, f + 0.087, z], 0.03, 0.12, { seg: 11 }); b.box(0.29, 0.305, f + 0.02, f + 0.066, z + 0.034, z + 0.056, 0.95); b.box(0.306, 0.31, f + 0.031, f + 0.055, z + 0.034, z + 0.046, 0.12); },
      rag(z, f) { for (let i = 0; i < 6; i++) b.mid(0.34 - i * 0.02, f + 0.008 + (i % 3) * 0.009, z - 0.05 + i * 0.02, 0.09, 0.013, 0.07, 0.62 + (i % 2) * 0.14, CLOTH, 0.1, i, 0.08); },
    };
    const back = y + 0.02 * k; for (const { x, thing } of room) things[thing]?.(Z(x), back);
    if (shelf) { // The shelf, with what there is on it, and what's hung under it.
      const l = Z(shelf.x), long = shelf.w / PER, f = Y(shelf.y), end = l - long, S = 0.86; b.box(-0.08, 0.16, f - 0.022, f, end, l, 0.5, PLANK); b.box(0.16, 0.166, f - 0.022, f, end, l, 0.78, PLANK);
      for (const z of [l - 0.09, (l + end) / 2, end + 0.09]) b.cut([[-0.08, f - 0.022], [0.12, f - 0.022], [-0.08, f - 0.13]], z - 0.011, z + 0.011, 0, "x", 0.4, PLANK);
      const on = [
        [0.17, (z) => { b.box(-0.02, 0.1, f, f + 0.075 * S, z - 0.07, z + 0.07, 0.42, TIN); b.box(0.1, 0.103, f + 0.018, f + 0.056, z - 0.05, z + 0.05, 1); b.box(0.103, 0.105, f + 0.032, f + 0.042, z - 0.036, z + 0.036, 0.15); b.box(-0.02, 0.1, f + 0.066, f + 0.13, z - 0.055, z + 0.062, 0.3, TIN); b.box(0.1, 0.103, f + 0.08, f + 0.112, z - 0.035, z + 0.04, 0.85); }],
        [0.13, (z) => { b.rod([0.05, f, z], [0.05, f + 0.09, z], 0.036, 0.62, { seg: 11 }); for (let i = 0; i < 9; i++) b.rod([0.05 + ((i * 5) % 3) * 0.012, f + 0.012 + ((i * 3) % 4) * 0.017, z - 0.024 + ((i * 7) % 5) * 0.012], [0.09, f + 0.014 + ((i * 3) % 4) * 0.017, z - 0.024 + ((i * 7) % 5) * 0.012], 0.007, 1.15, { seg: 6 }); b.rod([0.05, f + 0.09, z], [0.05, f + 0.106, z], 0.038, 0.95, { seg: 11 }); }],
        [0.2, (z) => { b.rod([0.05, f, z], [0.05, f + 0.034, z], 0.052, 0.55, { seg: 12 }); b.rod([0.05, f + 0.034, z], [0.05, f + 0.12, z], 0.038, 0.98, { seg: 12 }); b.rod([0.05, f + 0.12, z], [0.05, f + 0.15, z], 0.05, 0.5, { seg: 12, end: 0.45 }); for (const s of [-1, 1]) { b.rod([0.05, f + 0.03, z + s * 0.049], [0.05, f + 0.13, z + s * 0.049], 0.005, 0.8, { seg: 5 }); b.rod([0.05, f + 0.13, z + s * 0.049], [0.05, f + 0.2, z + s * 0.02], 0.004, 0.8, { seg: 5 }); } b.rod([0.05, f + 0.2, z - 0.02], [0.05, f + 0.2, z + 0.02], 0.004, 0.8, { seg: 5 }); }],
        [0.24, (z) => { for (let i = 0; i < 6; i++) { const tall = 0.13 + ((i * 7) % 4) * 0.017, x = z + 0.085 - i * 0.031; b.box(-0.03, 0.08, f, f + tall, x - 0.013, x + 0.013, [0.34, 0.6, 0.24, 0.8, 0.42, 0.28][i], CLOTH); b.box(0.08, 0.082, f + tall * 0.66, f + tall * 0.74, x - 0.01, x + 0.01, i % 2 ? 0.1 : 1); } }],
        [0.26, (z) => { b.box(-0.03, 0.09, f, f + 0.125, z - 0.105, z + 0.105, 0.36, PLANK); b.rod([0.09, f + 0.066, z + 0.05], [0.096, f + 0.066, z + 0.05], 0.044, 0.13, { seg: 14 }); for (let i = 0; i < 5; i++) b.box(0.095, 0.098, f + 0.03 + i * 0.017, f + 0.036 + i * 0.017, z + 0.012, z + 0.088, 0.62); b.box(0.09, 0.094, f + 0.075, f + 0.1, z - 0.085, z - 0.015, 1.1); for (const o of [-0.072, -0.03]) b.rod([0.09, f + 0.036, z + o], [0.106, f + 0.036, z + o], 0.013, 0.9, { seg: 9 }); b.rod([0, f + 0.125, z - 0.08], [0, f + 0.27, z - 0.13], 0.003, 0.9, { seg: 5 }); }],
        [0.15, (z) => { for (const [o, t] of [[-0.034, 0.5], [0.034, 0.3]]) { b.rod([0.04, f, z + o], [0.04, f + 0.085, z + o], 0.029, t, { seg: 10, pat: TIN }); b.rod([0.04, f + 0.028, z + o], [0.04, f + 0.062, z + o], 0.0302, 0.95, { seg: 10 }); } b.rod([0.04, f + 0.085, z], [0.04, f + 0.16, z], 0.027, 0.42, { seg: 10, pat: TIN }); }],
      ];
      for (let i = 0, z = l - 0.1; z - on[i % 6][0] > end + 0.02; i++) { on[i % 6][1](z - on[i % 6][0] / 2); z -= on[i % 6][0] + 0.035 + ((i * 5) % 3) * 0.02; }
      const hook = (z) => { b.rod([0.05, f - 0.022, z], [0.05, f - 0.05, z], 0.004, 0.9, { seg: 5 }); };
      const under = [
        (z) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, c = ((i + 1) / 16) * Math.PI * 2; for (const r of [0.052, 0.064]) b.rod([0.05 + (r - 0.05), f - 0.11 + Math.cos(a) * r, z + Math.sin(a) * r], [0.05 + (r - 0.05), f - 0.11 + Math.cos(c) * r, z + Math.sin(c) * r], 0.0062, 0.85, { seg: 5, pat: CLOTH }); } },
        (z) => { b.rod([0.05, f - 0.05, z], [0.05, f - 0.14, z], 0.0085, 0.72, { seg: 7, pat: PLANK }); b.box(0.034, 0.066, f - 0.17, f - 0.138, z - 0.042, z + 0.036, 0.55); },
        (z) => { for (const s of [-1, 1]) { b.rod([0.05, f - 0.055, z + s * 0.018], [0.05, f - 0.13, z + s * 0.006], 0.0065, 0.3, { seg: 6 }); b.rod([0.05, f - 0.13, z - s * 0.004], [0.05, f - 0.17, z - s * 0.01], 0.007, 0.85, { seg: 6 }); } },
        (z) => { b.rod([0.05, f - 0.05, z], [0.05, f - 0.09, z], 0.014, 0.75, { seg: 8, pat: PLANK }); b.rod([0.05, f - 0.09, z], [0.05, f - 0.165, z], 0.0045, 1, { seg: 6 }); },
      ];
      for (let i = 0, z = l - 0.22; z > end + 0.14; i++, z -= 0.2) if (Math.abs(z - (l + end) / 2) > 0.05) { hook(z); under[i % 4](z); }
    }
    set = [b.mesh(stuff)]; const lit = new Batch();
    // The lamp over it, on its wire, which leaves no shadow of its own. A narrow shed has the light and no room for the lamp.
    if (w > 700) { const lz = Z(w * 0.5), ly = up - 0.13 * k; lit.rod([0.55, up + 0.1, lz], [0.55, ly + 0.05, lz], 0.004, 0.5, { seg: 5 }); lit.rod([0.55, ly + 0.06, lz], [0.55, ly, lz], 0.02 * k, 0.28, { seg: 14, end: 1 }); lit.rod([0.55, ly + 0.045 * k, lz], [0.55, ly - 0.012, lz], 0.026 * k, 0.34, { seg: 16, end: 4.2 }); lit.rod([0.55, ly - 0.012, lz], [0.55, ly - 0.02, lz], 0.108 * k, 0.6, { seg: 16 }); lit.rod([0.55, ly - 0.02, lz], [0.55, ly - 0.036, lz], 0.03 * k, 1.6, { seg: 9 }); }
    bulb.position.set(0.9, up - 0.13 * k - 0.16, Z(w * 0.5)); bulb.intensity = 0.95;
    set.push(lit.mesh(stuff, { cast: false })); scene.add(...set);
  };
  return {
    draw(w, h, { hung, down, top, room, shelf }) {
      const dots = devicePixelRatio || 1, W = Math.max(2, Math.round(w * dots)), H = Math.max(2, Math.round(h * dots)), px = Math.max(1, Math.round((Math.max(1.5, Math.min(2.1, h / 330))) * dots)) / dots;
      gl.setPixelRatio(1); if (canvas.width !== W || canvas.height !== H) gl.setSize(W, H, false);
      const [cw, ch] = [Math.max(2, Math.round(w / px)), Math.max(2, Math.round(h / px))]; target.setSize(cw, ch); post.uniforms.size.value.set(cw, ch);
      Object.assign(cam, { left: -w / 2 / PER, right: w / 2 / PER, top: h / 2 / PER, bottom: -h / 2 / PER }); cam.updateProjectionMatrix();
      const now = JSON.stringify([w, h, top, room, shelf]); if (now !== was) { was = now; dress(w, h, top, room, shelf); }
      for (const g of guns.values()) g.hung.visible = false;
      const longest = new Map(); // the guns in a row are hung to one size, so a long one looks long
      for (const one of hung) longest.set(one.row, Math.max(longest.get(one.row) ?? 0, gunFor(one.id, one.kind).long));
      for (const one of hung) {
        const g = gunFor(one.id, one.kind, one.on ? "mark" : "gun"), big = longest.get(one.row);
        g.hung.visible = true; g.hung.scale.setScalar(Math.min((one.w * 0.9) / PER / big, (one.h * 0.74) / PER / 0.3) * (big / g.long) ** 0.3); g.hung.position.set(0, (h / 2 - one.y) / PER, (w / 2 - one.x) / PER);
      }
      for (const one of down) {
        const g = gunFor(`down${one.main ? 1 : 0}`, one.kind), size = Math.min((one.w * 0.94) / PER / (g.long + (one.fit === "quiet" ? 0.14 : 0.01)), (one.h * 0.9) / PER / g.high, one.main ? 2.6 : 1.7);
        g.hung.visible = true; g.hung.scale.setScalar(size); g.hung.position.set(0.44, (h / 2 - top) / PER + (g.high / 2) * size + 0.012, (w / 2 - one.x) / PER + (one.fit === "quiet" ? 0.06 * size : 0)); g.fit(one.fit);
        if (one.main) { lamp.position.set(1.5, g.hung.position.y + 0.42, g.hung.position.z); lamp.intensity = 1.5; }
      }
      FINE.value = 0; gl.setRenderTarget(target); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(over, overCam);
    },
    dispose() {
      scene.traverse((one) => { one.geometry?.dispose(); one.material?.dispose?.(); if (one.isLight) one.dispose?.(); });
      quad.geometry.dispose(); post.dispose(); target.dispose(); gl.dispose(); gl.forceContextLoss();
    },
  };
}
