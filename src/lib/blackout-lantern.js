// The lantern by whatever's been left in Dead Hours, the windows it lights from behind, and the part that's lying next to it.
import * as T from "three";
import { Batch, glowing, grey, painted, shade, surfaced } from "./blackout-make.js";
const { abs, exp, sin } = Math;

/** The three parts, lying on their sides, about the size they'd be if you held them up to look at. */
const PARTS = {
  quiet(b) { b.rod([-0.15, 0.035, 0], [0.13, 0.035, 0], 0.034, 0.16, { seg: 12 }); for (const x of [-0.145, -0.04, 0.05, 0.115]) b.rod([x, 0.035, 0], [x + 0.018, 0.035, 0], 0.037, 0.6, { seg: 12 }); b.rod([0.13, 0.035, 0], [0.16, 0.035, 0], 0.02, 0.8, { seg: 10 }); },
  more(b) { for (let k = 0; k < 6; k++) b.mid(-0.11 + k * 0.044, 0.026, 0.02 - k * k * 0.0016, 0.046, 0.044, 0.085, 0.2); for (const z of [-0.018, 0.016]) for (let k = 0; k < 5; k++) b.mid(-0.11 + k * 0.044, 0.049, z + 0.02 - k * k * 0.0016, 0.046, 0.004, 0.01, 0.36); b.mid(-0.14, 0.026, 0.02, 0.016, 0.052, 0.1, 0.5); for (const z of [-0.036, -0.004]) b.rod([0.125, 0.03, z], [0.17, 0.03, z], 0.014, 1, { end: 0.5, seg: 7 }); },
  steady(b) { b.rod([-0.11, 0.032, 0], [0.07, 0.032, 0.012], 0.031, 0.2, { seg: 9, end: 0.84 }); for (let k = 0; k < 4; k++) b.rod([-0.095 + k * 0.034, 0.032, 0.001 * k], [-0.085 + k * 0.034, 0.032, 0.001 * k], 0.034, 0.34, { seg: 9 }); b.mid(0.09, 0.032, 0.012, 0.045, 0.05, 0.12, 0.66); },
};
export function createLantern(scene, place) {
  if (!place.dead?.finds) return null;
  const skin = surfaced(), g = new T.Group(), b = new Batch(true), cube = new T.BoxGeometry(1, 1, 1);
  b.rod([0, 0, 0], [0, 0.035, 0], 0.085, 0.35, { seg: 12 }); b.rod([0, 0.035, 0], [0, 0.06, 0], 0.06, 0.5, { end: 0.7, seg: 12 }); b.rod([0, 0.2, 0], [0, 0.26, 0], 0.07, 0.35, { end: 0.35, seg: 12 });
  for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.78; b.rod([sin(a) * 0.066, 0.05, Math.cos(a) * 0.066], [sin(a) * 0.066, 0.21, Math.cos(a) * 0.066], 0.005, 0.5, { seg: 4 }); }
  for (let k = 0; k < 7; k++) { const a = k * 0.45 - 1.35, c = a + 0.45; b.rod([sin(a) * 0.075, 0.24 + Math.cos(a) * 0.075, 0], [sin(c) * 0.075, 0.24 + Math.cos(c) * 0.075, 0], 0.005, 0.6, { seg: 4 }); }
  const flame = new T.Mesh(new T.SphereGeometry(0.03, 8, 8), new T.MeshBasicMaterial({ color: grey(1) })); flame.scale.y = 1.7; flame.position.y = 0.125;
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glowing(128, 2.6), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 })); halo.scale.setScalar(0.8); halo.position.y = 0.13;
  g.add(b.mesh(skin, { cast: false }), flame, halo); scene.add(g);
  const parts = new T.Group(), kinds = Object.fromEntries(Object.entries(PARTS).map(([id, draw]) => { const p = new Batch(true); draw(p); const m = p.mesh(skin); parts.add(m); return [id, m]; })); parts.scale.setScalar(1.15); parts.rotation.y = 0.5; scene.add(parts);
  const mark = new T.Mesh(cube, new T.MeshBasicMaterial({ color: grey(1) })); mark.scale.setScalar(0.06); scene.add(mark);
  const light = new T.PointLight(0xffffff, 0, 11, 1.3); scene.add(light);
  // What shows through the glass from the street: brightest low down in the middle, with the bars of the window across it.
  const through = painted(128, 64, (p) => { const far = p.createRadialGradient(64, 46, 2, 64, 40, 78); far.addColorStop(0, shade(1, 1)); far.addColorStop(0.35, shade(0.8, 0.8)); far.addColorStop(1, shade(0.5, 0.22)); p.fillStyle = far; p.fillRect(0, 0, 128, 64); });
  const panes = Array.from({ length: 2 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: through, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; scene.add(m); return m; });
  let at = null, lit = 0;
  /** Carries it all to another shop. */
  const carry = (find) => {
    at = find.shop; g.position.set(find.x, find.y - 0.05, find.z - 0.42); parts.position.set(find.x, find.y - 0.045, find.z); mark.position.set(find.x, find.y + 0.42, find.z);
    const glass = place.glass.filter((one) => one.kind === "window" && one.s === find.s && one.z1 <= find.front && one.z0 >= find.front - 8);
    panes.forEach((m, k) => { const one = glass[k]; m.userData.on = Boolean(one); if (!one) return; m.position.set(find.s * 7.93, (one.y0 + one.y1) / 2, (one.z0 + one.z1) / 2); m.rotation.y = find.s > 0 ? -Math.PI / 2 : Math.PI / 2; m.scale.set(one.z1 - one.z0, one.y1 - one.y0, 1); });
  };
  return {
    draw(w, dt, calm) {
      const { find } = w.hours; if (!find) return;
      const on = !find.got && !w.back; if (at !== find.shop) { lit = 0; carry(find); }
      lit += ((on ? 1 : 0) - lit) * (1 - exp(-dt * (on ? 1.6 : 7)));
      const shake = calm ? 1 : 0.94 + 0.04 * sin(w.time * 7.3) + 0.03 * sin(w.time * 17.9), inside = abs(w.x) > 8.1 && Math.sign(w.x) === find.s && w.z < find.front + 1 && w.z > find.front - 9;
      g.visible = parts.visible = !w.back; flame.visible = halo.visible = lit > 0.05; flame.scale.y = 1.7 * lit * shake; halo.material.opacity = 0.5 * lit * shake;
      for (const [id, m] of Object.entries(kinds)) m.visible = !find.got && id === find.part; mark.visible = on && Boolean(find.part); mark.rotation.y = calm ? 0 : w.time * 1.5;
      for (const m of panes) { m.visible = m.userData.on && lit > 0.02 && !inside; m.material.opacity = 0.62 * lit * shake; }
      // One light does for both: on the counter when you're in there, and out on the pavement when you aren't.
      if (inside) light.position.set(find.x, find.y + 0.3, find.z - 0.42); else light.position.set(find.s * 6.9, 1.5, find.front - 4); light.intensity = lit * shake * (inside ? 2.6 : 5);
    },
  };
}
