// The crew. Four sorts, and you can tell which by the outline: a long coat and flat cap, a bobble hat and padded jacket,
// a hard hat with a pack and a big lamp, and somebody thin in a hood. Everybody stands where the rules say, at the same height.
import * as T from "three";
import { Batch, CLOTH, grey, surfaced } from "./blackout-make.js";
import { tallOf } from "./blackout-rules.js";
const { cos, max, min, PI, sin } = Math;
const LOOKS = {
  steady: { coat: 0.3, legs: 0.12, skin: 0.8, wide: 1 },
  rush: { coat: 1.15, legs: 0.2, skin: 0.72, wide: 1.1 },
  lamp: { coat: 0.32, legs: 0.2, skin: 0.85, wide: 1.16 },
  round: { coat: 0.13, legs: 0.09, skin: 0.7, wide: 0.88 },
};
/** The ones in Last One Up who aren't dressed like any of the crew. */
const TONES = { top: { coat: 0.09, legs: 0.3, skin: 0.82 }, muffs: { coat: 0.42, legs: 0.1 }, straw: { coat: 0.72, legs: 0.34, skin: 0.7 }, night: { coat: 0.85, legs: 0.75, skin: 0.7 }, bowler: { coat: 0.5, legs: 0.09, skin: 0.8 } };
// A thin edge of light round each of them, so they can be told from whatever's behind.
export const body = surfaced({ inside: true, tail: `{ float rim = 1. - abs(dot(normalize(vViewPosition), normalize(vNormal))); float lum = dot(diffuseColor.rgb, vec3(.333)); outgoingLight = outgoingLight * mix(1.25, .8, step(lum, .3)) + smoothstep(.5, .9, rim) * (.05 + outgoingLight * .9); }` });
const part = (parent, make) => { const b = new Batch(); make(b); const m = b.mesh(body); parent.add(m); return m; };
const bulb = (parent, x, y, z, w, h, d) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: grey(1) })); m.position.set(x, y, z); parent.add(m); return m; };

export function folk(e) {
  const k = e.kind, worn = e.hat ?? k, { coat, legs: cloth, skin, wide } = { ...LOOKS[k], ...TONES[e.hat] }, g = new T.Group(), trunk = new T.Group(), head = new T.Group(); g.add(trunk); trunk.add(head); head.position.set(0, 0.66, 0);
  // Legs, with knees.
  const legs = [-1, 1].map((s) => {
    const hip = new T.Group(), knee = new T.Group(); hip.position.set(s * 0.115 * wide, 0.84, 0); knee.position.set(0, -0.4, 0); hip.add(knee); g.add(hip);
    part(hip, (b) => b.rod([0, 0.04, 0], [0, -0.42, 0], 0.108 * wide, cloth, { end: 0.76, pat: CLOTH }));
    part(knee, (b) => { b.rod([0, 0.02, 0], [0, -0.36, 0], 0.082 * wide, cloth * 1.1, { end: 0.86, pat: CLOTH }); b.box(-0.062, 0.062, -0.44, -0.34, -0.19, 0.075, k === "rush" ? 0.9 : 0.1); b.box(-0.066, 0.066, -0.45, -0.42, -0.2, 0.08, k === "rush" ? 0.3 : 0.05); if (k === "steady" || k === "lamp") b.rod([0, -0.16, 0], [0, -0.36, 0], 0.088 * wide, 0.09, { end: 0.92 }); });
    return { hip, knee };
  });
  part(trunk, (b) => {
    const r = (y0, y1, r0, r1, t = coat, p = CLOTH) => b.rod([0, y0, 0], [0, y1, 0], r0 * wide, t, { end: r1 / r0, seg: 10, flat: 0.68, pat: p });
    if (k === "steady") { // a long coat, open at the front, collar up
      r(0.06, 0.4, 0.2, 0.225); r(0.4, 0.6, 0.225, 0.15); b.rod([0, 0.08, 0], [0, -0.34, 0.01], 0.2, coat * 0.92, { end: 1.28, seg: 10, flat: 0.72, pat: CLOTH }); b.box(-0.012, 0.012, -0.3, 0.52, -0.2, -0.13, 0.1); for (const y of [0.12, 0.26, 0.4]) for (const s of [-1, 1]) b.box(s * 0.055 - 0.012, s * 0.055 + 0.012, y, y + 0.024, -0.168, -0.14, 0.95);
      for (const s of [-1, 1]) { b.mid(s * 0.085, 0.57, -0.08, 0.05, 0.13, 0.13, coat * 1.25, CLOTH, 0, s * 0.5, s * 0.25); b.mid(s * 0.13, 0.02, -0.135, 0.11, 0.05, 0.03, coat * 1.3); } b.rod([0, 0.09, 0], [0, 0.13, 0], 0.207, 0.12, { seg: 10, flat: 0.7 }); b.rod([0, 0.57, 0], [0, 0.65, 0], 0.095, 0.85, { seg: 8 });
    } else if (k === "rush") { // a padded jacket, in rolls
      for (let i = 0; i < 5; i++) { const y = 0.03 + i * 0.112, w = [0.205, 0.225, 0.235, 0.23, 0.19][i]; r(y, y + 0.056, w * 0.93, w, coat * (i % 2 ? 0.92 : 1), 0); r(y + 0.056, y + 0.112, w, w * 0.92, coat * (i % 2 ? 0.92 : 1), 0); } b.box(-0.012, 0.012, 0.03, 0.58, -0.172, -0.13, 0.12); b.rod([0, 0.56, 0], [0, 0.68, 0], 0.125, 0.22, { seg: 9, end: 0.92, pat: CLOTH }); b.mid(0.08, 0.5, 0.17, 0.09, 0.26, 0.03, 0.22, CLOTH, 0.12, 0, 0.1);
    } else if (k === "lamp") { // overalls, bright straps, and what runs the lamp
      r(0, 0.4, 0.2, 0.232); r(0.4, 0.6, 0.232, 0.15); for (const y of [0.16, 0.36]) b.rod([0, y, 0], [0, y + 0.055, 0], 0.237 * wide, 1.35, { seg: 10, flat: 0.7 }); for (const s of [-1, 1]) b.box(s * 0.1 - 0.024, s * 0.1 + 0.024, 0.2, 0.6, -0.185, -0.12, 1.35);
      b.box(-0.17, 0.17, 0.1, 0.62, 0.15, 0.37, 0.3); b.box(-0.18, 0.18, 0.56, 0.65, 0.14, 0.38, 0.5); b.box(-0.1, 0.1, 0.2, 0.45, 0.37, 0.385, 0.14); b.rod([0.12, 0.65, 0.27], [0.12, 1.12, 0.29], 0.008, 0.7, { seg: 4 }); b.rod([-0.17, 0.3, 0.2], [-0.29, 0.3, 0], 0.02, 0.08, { seg: 5 }); b.rod([-0.29, 0.3, 0], [-0.27, 0.42, -0.28], 0.02, 0.08, { seg: 5 });
    } else { // thin and dark, with a bag across
      r(0, 0.38, 0.185, 0.21); r(0.38, 0.6, 0.21, 0.13); b.mid(0, 0.32, -0.005, 0.05, 0.72, 0.31, 0.44, CLOTH, 0, 0, 0.72); b.mid(-0.2, 0.02, 0.06, 0.1, 0.24, 0.28, 0.4, CLOTH); b.mid(-0.255, 0.08, 0.06, 0.02, 0.1, 0.24, 0.6); b.mid(0, 0.12, -0.15, 0.22, 0.09, 0.03, 0.27);
    }
  });
  // Arms, both on the gun, except the one that holds the lamp.
  part(trunk, (b) => {
    const arm = (a, c, d, t, r = 0.062) => { b.rod(a, c, r * 1.15 * wide, t, { end: 0.86, pat: CLOTH }); b.rod(c, d, r * wide, t, { end: 0.8, pat: CLOTH }); const n = new T.Vector3(...d).sub(new T.Vector3(...c)).normalize(); b.mid(d[0] + n.x * 0.045, d[1] + n.y * 0.045, d[2] + n.z * 0.045, 0.075, 0.075, 0.09, k === "round" ? 0.12 : skin); };
    arm([0.21 * wide, 0.53, 0.01], [0.27, 0.32, -0.12], [0.1, 0.4, -0.27], coat); arm([-0.21 * wide, 0.53, 0.01], [-0.25, 0.32, -0.16], k === "lamp" ? [-0.25, 0.44, -0.33] : [-0.02, 0.44, -0.5], coat);
    const at = 0.05, y = 0.49; // what they're holding points the way they face
    b.box(at - 0.024, at + 0.024, y - 0.04, y + 0.035, -0.52, -0.2, 0.32); b.rod([at, y + 0.005, -0.5], [at, y + 0.005, k === "round" ? -0.68 : -0.9], 0.013, 0.2, { seg: 6 }); b.box(at - 0.016, at + 0.016, y - 0.17, y - 0.03, -0.4, -0.34, 0.16); if (k !== "round") { b.box(at - 0.02, at + 0.02, y - 0.09, y + 0.015, -0.21, 0.06, 0.55); b.box(at - 0.026, at + 0.026, y - 0.035, y + 0.012, -0.72, -0.5, 0.55); }
    if (k === "lamp") { b.rod([-0.26, 0.55, -0.24], [-0.26, 0.55, -0.42], 0.09, 0.75, { end: 1.35, seg: 10 }); b.rod([-0.26, 0.55, -0.42], [-0.26, 0.55, -0.45], 0.13, 1.2, { seg: 10 }); b.box(-0.272, -0.248, 0.63, 0.7, -0.36, -0.26, 0.2); }
  });
  part(head, (b) => {
    b.rod([0, -0.07, 0], [0, 0.03, 0], 0.056, skin * 0.85, { seg: 7 });
    b.rod([0, 0.01, -0.012], [0, 0.09, 0], 0.083, skin, { end: 1.28, seg: 8, flat: 1.1 }); b.rod([0, 0.09, 0], [0, 0.23, 0.008], 0.106, skin, { end: 0.92, seg: 8, flat: 1.1 });
    for (const s of [-1, 1]) { b.box(s * 0.041 - 0.017, s * 0.041 + 0.017, 0.122, 0.146, -0.118, -0.095, 0.03); b.box(s * 0.041 - 0.023, s * 0.041 + 0.023, 0.158, 0.17, -0.121, -0.09, 0.16); b.box(s * 0.106 - 0.014, s * 0.106 + 0.014, 0.09, 0.15, -0.015, 0.03, skin * 0.9); }
    b.mid(0, 0.1, -0.124, 0.03, 0.055, 0.04, skin * 1.1, 0, -0.2); b.box(-0.03, 0.03, 0.04, 0.05, -0.108, -0.09, 0.25);
    if (worn === "top") { b.rod([0, 0.185, 0.005], [0, 0.2, 0.005], 0.17, 0.1, { seg: 12 }); b.rod([0, 0.2, 0.005], [0, 0.44, 0.005], 0.112, 0.1, { seg: 12, end: 1.1 }); b.rod([0, 0.2, 0.005], [0, 0.245, 0.005], 0.118, 0.9, { seg: 12 }); b.box(-0.045, 0.045, 0.045, 0.062, -0.12, -0.1, 0.1); }
    if (worn === "muffs") { b.rod([0, 0.2, 0.01], [0, 0.245, 0.012], 0.108, 0.16, { seg: 8, end: 0.6 }); for (const s of [-1, 1]) { b.rod([s * 0.09, 0.12, 0.005], [s * 0.15, 0.12, 0.005], 0.062, 1.2, { seg: 9 }); b.mid(s * 0.1, 0.21, 0.005, 0.02, 0.12, 0.03, 1.1, 0, 0, 0, s * 0.45); } b.box(-0.075, 0.075, 0.262, 0.28, -0.012, 0.022, 1.1); }
    if (worn === "straw") { b.rod([0, 0.165, 0.01], [0, 0.185, 0.01], 0.27, 1.1, { seg: 12, pat: CLOTH }); b.rod([0, 0.185, 0.01], [0, 0.285, 0.01], 0.13, 1.15, { seg: 10, end: 0.8, pat: CLOTH }); b.rod([0, 0.185, 0.01], [0, 0.215, 0.01], 0.134, 0.15, { seg: 10 }); }
    if (worn === "bowler") { b.rod([0, 0.175, 0.005], [0, 0.19, 0.005], 0.165, 0.08, { seg: 12 }); b.rod([0, 0.19, 0.005], [0, 0.27, 0.005], 0.122, 0.08, { seg: 12, end: 0.94 }); b.rod([0, 0.27, 0.005], [0, 0.315, 0.005], 0.114, 0.08, { seg: 12, end: 0.55 }); b.rod([0, 0.19, 0.005], [0, 0.212, 0.005], 0.126, 0.7, { seg: 12 }); }
    if (worn === "night") { b.rod([0, 0.15, 0.01], [0, 0.2, 0.01], 0.125, 1.2, { seg: 9 }); b.rod([0, 0.2, 0.01], [0.05, 0.38, 0.04], 0.118, 0.9, { seg: 9, end: 0.5, pat: CLOTH }); b.rod([0.05, 0.38, 0.04], [0.19, 0.3, 0.06], 0.055, 0.9, { seg: 7, end: 0.4, pat: CLOTH }); b.mid(0.21, 0.27, 0.06, 0.07, 0.07, 0.07, 1.2); }
    if (worn === "steady") { b.rod([0, 0.165, 0.02], [0, 0.225, 0.02], 0.13, 0.3, { seg: 10, end: 1.12, pat: CLOTH }); b.rod([0, 0.225, 0.02], [0, 0.25, 0.012], 0.146, 0.36, { seg: 10, end: 0.75, pat: CLOTH }); b.mid(0, 0.182, -0.145, 0.19, 0.018, 0.12, 0.2, 0, 0.16); b.box(-0.04, 0.04, 0.05, 0.075, -0.115, -0.09, 0.4); }
    if (worn === "rush") { b.rod([0, 0.15, 0.01], [0, 0.2, 0.01], 0.124, 0.3, { seg: 9, pat: CLOTH }); b.rod([0, 0.2, 0.01], [0, 0.285, 0.012], 0.118, 0.12, { seg: 9, end: 0.55, pat: CLOTH }); b.rod([0, 0.275, 0.012], [0, 0.345, 0.012], 0.05, 1.2, { seg: 6 }); b.rod([0, -0.01, -0.005], [0, 0.085, -0.005], 0.112, 0.22, { seg: 9, end: 1.05, flat: 1.08, pat: CLOTH }); }
    if (worn === "lamp") { b.rod([0, 0.165, 0.005], [0, 0.185, 0.005], 0.165, 1.25, { seg: 10 }); b.rod([0, 0.185, 0.005], [0, 0.24, 0.005], 0.132, 1.25, { seg: 10, end: 0.86 }); b.rod([0, 0.24, 0.005], [0, 0.285, 0.005], 0.114, 1.25, { seg: 10, end: 0.5 }); b.box(-0.015, 0.015, 0.2, 0.3, -0.11, 0.12, 1); b.box(-0.075, 0.075, 0.005, 0.07, -0.112, 0.02, 0.32); }
    if (worn === "round") { b.rod([0, -0.05, 0.03], [0, 0.13, 0.035], 0.15, coat, { seg: 9, end: 0.98, flat: 1.05, pat: CLOTH }); b.rod([0, 0.13, 0.035], [0, 0.3, 0.06], 0.147, coat, { seg: 9, end: 0.3, pat: CLOTH }); b.box(-0.09, 0.09, -0.005, 0.105, -0.128, -0.02, 0.1); b.box(-0.09, 0.09, 0.162, 0.25, -0.125, -0.02, 0.1); }
  });
  const fire = bulb(trunk, 0.05, 0.495, k === "round" ? -0.76 : -0.98, 0.16, 0.16, 0.24), lens = k === "lamp" ? bulb(trunk, -0.26, 0.55, -0.455, 0.2, 0.2, 0.02) : null;
  return {
    g, seen: 0,
    pose(one, w, dt, i) {
      const low = 1 - one.tall, going = one.moving ? min(1, one.moving / 3.4) : 0, t = one.stride * PI, calm = one.state === "calm" ? 1 : 0; this.ease = (this.ease ?? 0) + (calm - (this.ease ?? 0)) * min(1, dt * 5);
      const inside = one.y ? Math.sign(one.x) * (low + min(1, one.dead) * 1.1) : 0; g.position.set(one.x + inside, one.y ?? 0, one.z); g.rotation.set(0, one.yaw, 0); g.visible = one.state !== "gone" && !w.back;
      legs.forEach(({ hip, knee }, n) => { hip.visible = !one.y; // behind the sill
        const s = n ? 1 : -1, swing = sin(t + (n ? PI : 0)) * going; hip.position.y = 0.84 - low * 0.5; hip.rotation.x = swing * 0.62 + low * (n ? 1.5 : 0.35); hip.rotation.z = s * (0.03 + low * 0.12); knee.rotation.x = -(max(0, cos(t + (n ? PI : 0))) * going * 0.95 + low * (n ? 1.6 : 1.75)); });
      trunk.position.y = 0.84 - low * 0.56 + Math.abs(sin(t)) * 0.035 * going; trunk.rotation.set(-low * 0.12 - (k === "rush" ? 0.12 : 0.05) * going * (1 - low) - this.ease * 0 + one.hurt * 0.26, sin(t) * 0.07 * going, sin(t) * 0.03 * going);
      head.rotation.set(one.hurt * 0.3 + sin(w.time * 1.1 + i) * 0.02, calm ? sin(w.time * 0.6 + i * 2.1) * 0.5 : 0, 0);
      fire.visible = one.flash > 0.55 && !one.dead; if (lens) lens.material.color.setScalar(one.dead ? 0.05 : 1);
      if (one.dead && !one.y) { const d = min(1, one.dead), drop = d * d, a = Math.atan2(one.fall[0], one.fall[1]) - one.yaw; g.rotateOnAxis(new T.Vector3(cos(a), 0, -sin(a)), drop * 1.5); g.position.y = drop * 0.14; legs[0].hip.rotation.x = drop * 0.35; legs[0].knee.rotation.x = -drop * 0.7; legs[1].hip.rotation.x = -drop * 0.1; head.rotation.set(0, drop * 0.7, 0); trunk.rotation.x = 0; }
    },
    mouth: (one) => [one.x - sin(one.yaw) * 0.18, tallOf(one) - 0.24, one.z - cos(one.yaw) * 0.18],
  };
}
