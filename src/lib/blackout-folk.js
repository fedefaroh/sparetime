// The crew. Four sorts, and you can tell which by the outline: a long coat and flat cap, a bobble hat and padded jacket,
// a hard hat with a pack and a big lamp, and somebody thin in a hood. Everybody stands where the rules say, at the same height. How they move is in blackout-bones.js.
import * as T from "three";
import { HEAD, AL, AR, EL, ER, FL, FR, GRIP, HL, HR, KL, KR, MUZZLE, SL, SR, add, createBody, createFall, cross, stand, stepFall, sub, unit } from "./blackout-bones.js";
import { Batch, CLOTH, PLANK, glowing, grey, painted, shade, surfaced } from "./blackout-make.js";
import { tallOf } from "./blackout-rules.js";
const { cos, min, PI, sin } = Math;
const LOOKS = {
  steady: { coat: 0.3, legs: 0.12, skin: 0.8, wide: 1 },
  rush: { coat: 1.15, legs: 0.2, skin: 0.72, wide: 1.1 },
  lamp: { coat: 0.32, legs: 0.2, skin: 0.85, wide: 1.16 },
  round: { coat: 0.13, legs: 0.09, skin: 0.7, wide: 0.88 },
};
/** The ones in Last One Up who aren't dressed like any of the crew. */
const TONES = { rain: { coat: 1, legs: 0.16, skin: 0.72 }, top: { coat: 0.09, legs: 0.3, skin: 0.82 }, muffs: { coat: 0.42, legs: 0.1 }, straw: { coat: 0.72, legs: 0.34, skin: 0.7 }, night: { coat: 0.85, legs: 0.75, skin: 0.7 }, bowler: { coat: 0.5, legs: 0.09, skin: 0.8 } };
// A thin edge of light round each of them, so they can be told from whatever's behind.
export const body = surfaced({ inside: true, tail: `if (fine > .5) { vec3 eye = normalize(vViewPosition); float rim = 1. - abs(dot(eye, normal)); outgoingLight = outgoingLight * 1.12 + smoothstep(.62, 1., rim) * (.012 + outgoingLight * .8); } else { float rim = 1. - abs(dot(normalize(vViewPosition), normalize(vNormal))); float lum = dot(diffuseColor.rgb, vec3(.333)); outgoingLight = outgoingLight * mix(1.25, .8, step(lum, .3)) + smoothstep(.5, .9, rim) * (.05 + outgoingLight * .9); }` });

/** What's on their heads. */
const HEADS = {
  rain: (b) => { b.rod([0, 0.15, 0.035], [0, 0.205, 0.02], 0.215, 0.95, { seg: 16, end: 0.58 }); b.rod([0, 0.2, 0.012], [0, 0.3, 0.012], 0.126, 0.95, { seg: 12, end: 0.55 }); b.rod([0, 0.2, 0.012], [0, 0.216, 0.012], 0.13, 0.4, { seg: 12 }); },
  top: (b) => { b.rod([0, 0.185, 0.005], [0, 0.2, 0.005], 0.17, 0.1, { seg: 16 }); b.rod([0, 0.2, 0.005], [0, 0.44, 0.005], 0.112, 0.1, { seg: 16, end: 1.1 }); b.rod([0, 0.2, 0.005], [0, 0.245, 0.005], 0.118, 0.9, { seg: 16 }); b.box(-0.045, 0.045, 0.045, 0.062, -0.12, -0.1, 0.1); },
  muffs: (b) => { b.rod([0, 0.2, 0.01], [0, 0.245, 0.012], 0.108, 0.16, { seg: 8, end: 0.6 }); for (const s of [-1, 1]) { b.rod([s * 0.09, 0.12, 0.005], [s * 0.15, 0.12, 0.005], 0.062, 1.2, { seg: 9 }); b.mid(s * 0.1, 0.21, 0.005, 0.02, 0.12, 0.03, 1.1, 0, 0, 0, s * 0.45); } b.box(-0.075, 0.075, 0.262, 0.28, -0.012, 0.022, 1.1); },
  straw: (b) => { b.rod([0, 0.165, 0.01], [0, 0.185, 0.01], 0.27, 1.1, { seg: 16, pat: CLOTH }); b.rod([0, 0.185, 0.01], [0, 0.285, 0.01], 0.13, 1.15, { seg: 10, end: 0.8, pat: CLOTH }); b.rod([0, 0.185, 0.01], [0, 0.215, 0.01], 0.134, 0.15, { seg: 10 }); },
  bowler: (b) => { b.rod([0, 0.175, 0.005], [0, 0.19, 0.005], 0.165, 0.08, { seg: 16 }); b.rod([0, 0.19, 0.005], [0, 0.27, 0.005], 0.122, 0.08, { seg: 16, end: 0.94 }); b.rod([0, 0.27, 0.005], [0, 0.315, 0.005], 0.114, 0.08, { seg: 16, end: 0.55 }); b.rod([0, 0.19, 0.005], [0, 0.212, 0.005], 0.126, 0.7, { seg: 16 }); },
  night: (b) => { b.rod([0, 0.15, 0.01], [0, 0.2, 0.01], 0.125, 1.2, { seg: 9 }); b.rod([0, 0.2, 0.01], [0.05, 0.38, 0.04], 0.118, 0.9, { seg: 9, end: 0.5, pat: CLOTH }); b.rod([0.05, 0.38, 0.04], [0.19, 0.3, 0.06], 0.055, 0.9, { seg: 7, end: 0.4, pat: CLOTH }); b.mid(0.21, 0.27, 0.06, 0.07, 0.07, 0.07, 1.2); },
  steady: (b) => { b.rod([0, 0.165, 0.02], [0, 0.225, 0.02], 0.13, 0.3, { seg: 10, end: 1.12, pat: CLOTH }); b.rod([0, 0.225, 0.02], [0, 0.25, 0.012], 0.146, 0.36, { seg: 10, end: 0.75, pat: CLOTH }); b.mid(0, 0.182, -0.145, 0.19, 0.018, 0.12, 0.2, 0, 0.16); b.box(-0.04, 0.04, 0.05, 0.075, -0.115, -0.09, 0.4); },
  rush: (b) => { b.rod([0, 0.15, 0.01], [0, 0.2, 0.01], 0.124, 0.3, { seg: 9, pat: CLOTH }); b.rod([0, 0.2, 0.01], [0, 0.285, 0.012], 0.118, 0.12, { seg: 9, end: 0.55, pat: CLOTH }); b.rod([0, 0.275, 0.012], [0, 0.345, 0.012], 0.05, 1.2, { seg: 6 }); b.rod([0, -0.01, -0.005], [0, 0.085, -0.005], 0.112, 0.22, { seg: 9, end: 1.05, flat: 1.08, pat: CLOTH }); },
  lamp: (b) => { b.rod([0, 0.165, 0.005], [0, 0.185, 0.005], 0.165, 1.25, { seg: 10 }); b.rod([0, 0.185, 0.005], [0, 0.24, 0.005], 0.132, 1.25, { seg: 10, end: 0.86 }); b.rod([0, 0.24, 0.005], [0, 0.285, 0.005], 0.114, 1.25, { seg: 10, end: 0.5 }); b.box(-0.015, 0.015, 0.2, 0.3, -0.11, 0.12, 1); b.box(-0.075, 0.075, 0.005, 0.07, -0.112, 0.02, 0.32); },
  round: (b, coat) => { b.rod([0, -0.05, 0.03], [0, 0.13, 0.035], 0.15, coat, { seg: 9, end: 0.98, flat: 1.05, pat: CLOTH }); b.rod([0, 0.13, 0.035], [0, 0.3, 0.06], 0.147, coat, { seg: 9, end: 0.3, pat: CLOTH }); b.box(-0.09, 0.09, -0.005, 0.105, -0.128, -0.02, 0.1); b.box(-0.09, 0.09, 0.162, 0.25, -0.125, -0.02, 0.1); },
};
// Every piece of every sort of person is made once, and everybody of that sort wears it.
const pieces = new Map();
const piece = (key, make) => { if (!pieces.has(key)) { const b = new Batch(true); make(b); const { geometry } = b.mesh(body); geometry.computeBoundingSphere(); pieces.set(key, geometry); } return pieces.get(key); };
const M = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3();
/** Stands something on a joint: `up` is which way it goes from there and `side` is roughly to its right. */
export function put(g, at, up, side) {
  const y = unit(up); let x = sub(side, y.map((v) => v * (side[0] * y[0] + side[1] * y[1] + side[2] * y[2]))); x = Math.hypot(...x) < 0.05 ? unit(cross(y, [0, 0, 1])) : unit(x);
  g.position.set(...at); g.quaternion.setFromRotationMatrix(M.makeBasis(X.set(...x), Y.set(...y), Z.set(...cross(x, y))));
}
const SHEET = new T.PlaneGeometry(0.5, 0.5), DISC = new T.CircleGeometry(0.108, 18);
let star = null, halo = null, white = null;
/** What comes out of the end of a gun. */
export const flare = () => { star ??= new T.MeshBasicMaterial({ alphaTest: 0.5, side: T.DoubleSide, map: painted(256, 256, (p) => { p.clearRect(0, 0, 256, 256); p.translate(128, 128); p.fillStyle = shade(1); p.beginPath(); for (let i = 0; i < 22; i++) { const a = (i / 22) * PI * 2, long = i % 2 ? 26 + ((i * 13) % 9) : 60 + ((i * 37) % 64); p.lineTo(sin(a) * long, cos(a) * long); } p.fill(); }) }); return star; };

function dress(k, look, worn) {
  const { coat, legs: cloth, skin, wide } = look, id = `${k} ${worn}`, glove = k === "round" ? 0.12 : k === "lamp" ? 0.5 : skin;
  const body0 = (b) => {
    const r = (y0, y1, r0, r1, t = coat, p = CLOTH) => b.rod([0, y0, 0], [0, y1, 0], r0 * wide, t, { end: r1 / r0, seg: 12, flat: 0.68, pat: p });
    for (const s of [-1, 1]) b.lump(s * 0.185 * wide, 0.53, 0, 0.085 * wide, 0.075, 0.08, coat, CLOTH);
    if (k === "steady") { // a long coat, open at the front, collar up
      r(0.1, 0.34, 0.196, 0.214); r(0.34, 0.5, 0.214, 0.205); r(0.5, 0.61, 0.205, 0.1); b.box(-0.01, 0.01, 0.08, 0.52, -0.156, -0.12, 0.1); for (const y of [0.16, 0.27, 0.38]) for (const s of [-1, 1]) b.lump(s * 0.052, y, -0.144, 0.013, 0.013, 0.008, 0.95);
      for (const s of [-1, 1]) { b.mid(s * 0.07, 0.585, -0.055, 0.03, 0.12, 0.12, coat * 1.25, CLOTH, 0.15, s * 0.55, s * 0.3); b.mid(s * 0.075, 0.46, -0.136, 0.07, 0.16, 0.016, coat * 1.3, CLOTH, 0.12, s * 0.3, s * 0.32); b.mid(s * 0.19 * wide, 0.575, 0, 0.1, 0.018, 0.05, coat * 1.35, 0, 0, 0, -s * 0.3); } b.rod([0, 0.55, 0.005], [0, 0.645, 0.005], 0.084, 0.8, { seg: 10, pat: CLOTH }); b.mid(0.03, 0.51, -0.15, 0.06, 0.13, 0.02, 0.8, CLOTH, 0.1, 0, 0.14);
    } else if (k === "rush") { // a padded jacket, in rolls
      for (let i = 0; i < 6; i++) { const y = 0.1 + i * 0.082, w = [0.212, 0.226, 0.232, 0.23, 0.218, 0.18][i]; b.lump(0, y, 0, w * wide, 0.056, w * 0.72 * wide, coat * (i % 2 ? 0.94 : 1)); } b.box(-0.011, 0.011, 0.08, 0.56, -0.172, -0.13, 0.12); b.rod([0, 0.55, 0], [0, 0.67, 0], 0.118, 0.22, { seg: 10, end: 0.9, pat: CLOTH }); b.mid(0.08, 0.42, 0.165, 0.09, 0.28, 0.03, 0.22, CLOTH, 0.05, 0, 0.1);
    } else if (k === "lamp") { // overalls, bright straps, and what runs the lamp
      r(0.1, 0.4, 0.206, 0.226); r(0.4, 0.5, 0.226, 0.2); r(0.5, 0.6, 0.2, 0.11); for (const y of [0.18, 0.34]) b.rod([0, y, 0], [0, y + 0.05, 0], 0.229 * wide, 1.35, { seg: 12, flat: 0.7 }); for (const s of [-1, 1]) b.box(s * 0.1 - 0.022, s * 0.1 + 0.022, 0.2, 0.57, -0.178, -0.11, 1.35);
      b.box(-0.17, 0.17, 0.1, 0.56, 0.15, 0.36, 0.3); b.box(-0.18, 0.18, 0.52, 0.6, 0.14, 0.37, 0.5); b.box(-0.1, 0.1, 0.2, 0.42, 0.36, 0.375, 0.14); for (let i = 0; i < 4; i++) b.box(-0.08, 0.08, 0.235 + i * 0.045, 0.25 + i * 0.045, 0.375, 0.38, 0.5); b.rod([0.12, 0.6, 0.27], [0.12, 1.08, 0.29], 0.006, 0.7, { seg: 5 }); b.lump(0.12, 1.08, 0.29, 0.014, 0.014, 0.014, 1); b.rod([-0.17, 0.3, 0.2], [-0.27, 0.34, 0.06], 0.016, 0.08, { seg: 6 });
    } else { // thin and dark, with a bag across
      r(0.08, 0.36, 0.184, 0.205); r(0.36, 0.5, 0.205, 0.185); r(0.5, 0.61, 0.185, 0.09); b.mid(0, 0.32, -0.005, 0.045, 0.68, 0.3, 0.44, CLOTH, 0, 0, 0.72); b.mid(0, 0.15, -0.15, 0.2, 0.08, 0.03, 0.2, CLOTH); for (const s of [-1, 1]) b.rod([s * 0.03, 0.56, -0.1], [s * 0.036, 0.36, -0.145], 0.005, 0.8, { seg: 5 });
    }
  };
  const seat = (b) => { b.lump(0, 0, 0.005, 0.172 * wide, 0.13, 0.125 * wide, k === "steady" || k === "round" ? coat : cloth, CLOTH); b.rod([0, 0.0, 0], [0, 0.17, 0], 0.172 * wide, k === "lamp" ? coat : k === "rush" ? 0.2 : coat, { end: 1.12, seg: 12, flat: 0.68, pat: CLOTH }); b.rod([0, 0.085, 0], [0, 0.122, 0], 0.188 * wide, 0.1, { seg: 12, flat: 0.7 }); b.box(-0.022, 0.022, 0.082, 0.126, -0.142 * wide, -0.12 * wide, 1.1); for (const s of [-1, 1]) b.box(s * 0.1 - 0.028, s * 0.1 + 0.028, 0.035, 0.125, -0.142 * wide, -0.1, 0.18); if (k === "round") { b.mid(-0.19, 0.0, 0.05, 0.1, 0.22, 0.26, 0.4, CLOTH); b.mid(-0.245, 0.05, 0.05, 0.016, 0.1, 0.22, 0.6, CLOTH); } };
  const upper = (b) => { b.rod([0, 0.02, 0], [0, -0.28, 0], 0.068 * wide, coat, { end: 0.84, seg: 10, pat: k === "rush" ? 0 : CLOTH }); b.lump(0, -0.278, 0, 0.057 * wide, 0.057 * wide, 0.057 * wide, coat, CLOTH); if (k === "rush") for (let i = 0; i < 4; i++) b.lump(0, -0.03 - i * 0.07, 0, (0.079 - i * 0.004) * wide, 0.043, (0.079 - i * 0.004) * wide, coat * (i % 2 ? 0.94 : 1)); if (k === "lamp") b.rod([0, -0.12, 0], [0, -0.165, 0], 0.069 * wide, 1.3, { seg: 10 }); };
  const fore = (b) => {
    b.rod([0, 0, 0], [0, -0.215, 0], 0.056 * wide, coat, { end: 0.78, seg: 10, pat: k === "rush" ? 0 : CLOTH }); b.rod([0, -0.185, 0], [0, -0.222, 0], 0.049 * wide, coat * 1.3, { end: 1, seg: 10, pat: CLOTH }); if (k === "rush") for (let i = 0; i < 3; i++) b.lump(0, -0.04 - i * 0.065, 0, (0.063 - i * 0.004) * wide, 0.04, (0.063 - i * 0.004) * wide, coat * (i % 2 ? 0.94 : 1));
    b.lump(0, -0.262, 0, 0.032, 0.046, 0.022, glove); for (let i = 0; i < 4; i++) { const x = -0.024 + i * 0.016; b.rod([x, -0.288, -0.004], [x, -0.312, -0.022], 0.0095, glove * (0.94 + i * 0.03), { seg: 6 }); b.rod([x, -0.312, -0.022], [x, -0.3, -0.046], 0.009, glove * (0.94 + i * 0.03), { seg: 6, end: 0.85 }); } b.rod([-0.03, -0.246, -0.008], [-0.022, -0.276, -0.042], 0.0105, glove, { seg: 6, end: 0.85 });
  };
  const thigh = (b) => { b.rod([0, 0.05, 0], [0, -0.43, 0], 0.098 * wide, cloth, { end: 0.7, seg: 10, pat: CLOTH }); b.lump(0, -0.43, 0, 0.069 * wide, 0.069 * wide, 0.071 * wide, cloth, CLOTH); };
  const shin = (b) => { b.rod([0, 0, 0], [0, -0.38, 0.004], 0.067 * wide, cloth * 1.08, { end: 0.84, seg: 10, pat: CLOTH }); b.lump(0, -0.13, 0.022, 0.062 * wide, 0.12, 0.058 * wide, cloth * 1.08, CLOTH); if (k === "steady" || k === "lamp") { b.rod([0, -0.17, 0], [0, -0.41, 0], 0.074 * wide, 0.085, { end: 0.84, seg: 10 }); b.rod([0, -0.165, 0], [0, -0.19, 0], 0.078 * wide, 0.14, { seg: 10 }); } else b.rod([0, -0.33, 0.002], [0, -0.39, 0.004], 0.064 * wide, cloth * 1.35, { seg: 10, pat: CLOTH }); };
  const shoe = (b) => { const t = k === "rush" ? 0.9 : 0.09; b.lump(0, -0.012, 0.01, 0.05, 0.055, 0.062, t); b.lump(0, -0.032, -0.07, 0.047, 0.036, 0.105, t); b.box(-0.046, 0.046, -0.07, -0.05, -0.17, 0.066, k === "rush" ? 0.35 : 0.04); b.box(-0.04, 0.04, -0.07, -0.042, 0.02, 0.07, 0.05); for (let i = 0; i < 3; i++) b.rod([-0.024, 0.002 - i * 0.009, -0.05 - i * 0.022], [0.024, 0.002 - i * 0.009, -0.05 - i * 0.022], 0.004, k === "rush" ? 0.3 : 0.5, { seg: 5 }); };
  const tail = (s) => (b) => { b.rod([0, 0.06, 0], [0, -0.4, 0], 0.108, coat * 0.94, { end: 1.22, seg: 12, flat: 0.9, pat: CLOTH }); b.rod([0, -0.385, 0], [0, -0.405, 0], 0.134, coat * 0.7, { seg: 12, flat: 0.9, pat: CLOTH }); b.mid(s * 0.05, -0.05, -0.1, 0.1, 0.035, 0.022, coat * 1.3, CLOTH, 0, 0, s * 0.1); };
  const gun = (b) => { // along -z from the hand that fires it
    const short = k === "round" || k === "lamp"; b.box(-0.021, 0.021, 0.0, 0.07, short ? -0.2 : -0.28, 0.07, 0.3); b.box(-0.014, 0.014, 0.07, 0.082, short ? -0.18 : -0.26, 0.05, 0.42); b.rod([0, 0.045, short ? -0.2 : -0.28], [0, 0.045, short ? -0.38 : -0.64], 0.0125, 0.2, { seg: 8 }); b.rod([0, 0.045, short ? -0.35 : -0.6], [0, 0.045, short ? -0.4 : -0.66], 0.018, 0.26, { seg: 8 }); b.mid(0, -0.045, 0.012, 0.03, 0.1, 0.042, short ? 0.16 : 0.5, short ? 0 : PLANK, -0.2); b.mid(0, -0.06, short ? -0.1 : -0.13, 0.026, 0.15, 0.05, 0.15, 0, 0.12); b.box(-0.003, 0.003, 0.08, 0.115, short ? -0.36 : -0.6, short ? -0.35 : -0.59, 0.2);
    if (!short) { b.rod([0, 0.038, -0.27], [0, 0.04, -0.47], 0.027, 0.55, { end: 0.86, seg: 8 }); b.cut([[0.06, 0.062], [0.06, 0.005], [0.27, -0.06], [0.28, 0.045]], -0.018, 0.018, 0, "z", 0.55); b.mid(0, -0.006, 0.276, 0.04, 0.108, 0.012, 0.1); } else for (const s of [-1, 1]) b.rod([s * 0.017, 0.05, 0.06], [s * 0.017, 0.035, 0.2], 0.005, 0.25, { seg: 5 });
  };
  const torch = (b) => { b.rod([0, 0.05, 0.1], [0, 0.05, -0.1], 0.084, 0.7, { end: 1.35, seg: 14 }); b.rod([0, 0.05, -0.1], [0, 0.05, -0.13], 0.122, 1.2, { seg: 14 }); b.rod([0, 0.13, 0.06], [0, 0.16, 0.0], 0.011, 0.2, { seg: 6 }); b.rod([0, 0.16, 0.0], [0, 0.14, -0.06], 0.011, 0.2, { seg: 6 }); b.rod([0, 0.05, 0.1], [0, 0.05, 0.125], 0.06, 0.25, { seg: 10 }); };
  const face = (b) => {
    b.rod([0, -0.1, 0.006], [0, 0.04, 0], 0.054, skin * 0.85, { seg: 10 });
    b.lump(0, 0.16, 0.012, 0.098, 0.108, 0.114, skin); b.lump(0, 0.075, -0.022, 0.07, 0.072, 0.078, skin); b.lump(0, 0.034, -0.062, 0.036, 0.028, 0.032, skin); for (const s of [-1, 1]) { b.lump(s * 0.05, 0.1, -0.062, 0.032, 0.03, 0.036, skin * 1.02); b.lump(s * 0.038, 0.137, -0.088, 0.022, 0.014, 0.014, skin * 0.42); b.lump(s * 0.038, 0.136, -0.097, 0.0105, 0.0062, 0.006, 0.7); b.lump(s * 0.038, 0.136, -0.1015, 0.0055, 0.0065, 0.003, 0.02); b.mid(s * 0.04, 0.16, -0.096, 0.04, 0.0095, 0.016, 0.14, CLOTH, 0.1, 0, -s * 0.16); b.lump(s * 0.1, 0.118, 0.012, 0.013, 0.03, 0.02, skin * 0.92); }
    b.mid(0, 0.112, -0.106, 0.021, 0.056, 0.028, skin * 1.04, 0, -0.32); b.lump(0, 0.094, -0.114, 0.017, 0.013, 0.016, skin * 1.02); b.lump(0, 0.06, -0.094, 0.023, 0.0055, 0.01, skin * 0.5); b.lump(0, 0.05, -0.092, 0.019, 0.006, 0.009, skin * 0.82);
    if (!["round", "rush", "night"].includes(worn)) b.lump(0, 0.16, 0.034, 0.102, 0.1, 0.103, worn === "straw" ? 0.55 : 0.1, CLOTH); // hair
    HEADS[worn]?.(b, coat);
  };
  return { chest: piece(`chest ${id}`, body0), seat: piece(`seat ${id}`, seat), upper: piece(`upper ${id}`, upper), fore: piece(`fore ${id}`, fore), thigh: piece(`thigh ${id}`, thigh), shin: piece(`shin ${id}`, shin), shoe: piece(`shoe ${id}`, shoe), tails: k === "steady" ? [-1, 1].map((s) => piece(`tail ${id} ${s}`, tail(s))) : null, gun: piece(`gun ${k === "round" || k === "lamp"}`, gun), torch: k === "lamp" ? piece("torch", torch) : null, head: piece(`head ${id}`, face) };
}

export function folk(e) {
  const k = e.kind, worn = e.hat ?? k, look = { ...LOOKS[k], ...TONES[e.hat] }, { wide } = look, made = dress(k, look, worn), g = new T.Group(), hold = k === "lamp" ? "lamp" : k === "round" ? "short" : "long", seed = Math.abs(sin(((e.home?.[0] ?? e.x) * 12.9 + (e.home?.[1] ?? e.z) * 78.2)) * 437.5) % 10;
  const wear = (geometry) => { const m = new T.Mesh(geometry, body); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, two = (geometry) => [wear(geometry), wear(geometry)];
  const chest = wear(made.chest), seat = wear(made.seat), uppers = two(made.upper), fores = two(made.fore), thighs = two(made.thigh), shins = two(made.shin), shoes = two(made.shoe), tails = made.tails?.map(wear) ?? [], head = wear(made.head), gun = wear(made.gun), torch = made.torch ? wear(made.torch) : null;
  const fire = new T.Group(); for (const [x, y] of [[0, 0], [0, PI / 2], [PI / 2, 0]]) { const m = new T.Mesh(SHEET, flare()); m.rotation.set(x, y, 0); fire.add(m); } g.add(fire);
  const lens = torch ? new T.Mesh(DISC, new T.MeshBasicMaterial({ color: grey(1) })) : null, glare = torch ? new T.Mesh(SHEET, new T.MeshBasicMaterial({ map: (halo ??= glowing()), blending: T.AdditiveBlending, transparent: true, depthWrite: false })) : null; if (lens) { lens.position.set(0, 0.05, -0.133); lens.rotation.y = PI; glare.position.set(0, 0.05, -0.16); glare.rotation.y = PI; glare.scale.setScalar(1.8); torch.add(lens, glare); }
  if (e.ours) for (const u of uppers) u.add(new T.Mesh(piece(`band ${wide}`, (b) => b.rod([0, -0.09, 0], [0, -0.19, 0], 0.083 * wide, 1, { seg: 12, end: 0.96 })), (white ??= new T.MeshBasicMaterial({ color: grey(0.8) })))); // the ones with you, by a white armband
  const mind = createBody(seed);
  /** Puts every piece on its joint. */
  const wearAll = ({ hips, up, right, legs, arms, neck, head: h, gun: held }, rolled) => {
    put(chest, hips, up, right); const across = sub(legs[1].hip, legs[0].hip); put(seat, hips, unit(add(up, unit(sub(hips, add(legs[0].knee, sub(legs[1].knee, legs[0].knee), 0.5))), 0.55)), across); put(head, add(neck, h.up, 0.02), h.up, h.side);
    legs.forEach(({ hip, knee, foot, roll = 0 }, n) => {
      put(thighs[n], hip, sub(hip, knee), across); put(shins[n], knee, sub(knee, foot), across);
      const ahead = cross(unit(across), [0, 1, 0]), toe = rolled ? unit(add(unit(sub(knee, foot)), cross(unit(across), unit(sub(knee, foot))), 0)) : unit([ahead[0] * sin(roll), cos(roll), ahead[2] * sin(roll)]); put(shoes[n], foot, toe, add(across, [0, 0, (n ? 1 : -1) * 0.05]));
      if (tails[n]) put(tails[n], add(hips, across, (n ? 1 : -1) * 0.34), unit(add(unit(sub(hip, knee)), rolled ? up : [0, 1, 0], 0.75)), across);
    });
    arms.forEach(({ shoulder, elbow, hand }, n) => { put(uppers[n], shoulder, sub(shoulder, elbow), right); put(fores[n], elbow, sub(elbow, hand), n && !rolled ? add(right, [0, 0.5, 0]) : right); });
    const back = held.way.map((v) => -v); put(gun, held.at, unit(cross(back, unit(cross([0, 1, 0], back)))), cross([0, 1, 0], back)); fire.position.set(...add(add(held.at, held.way, hold === "long" ? 0.76 : 0.5), [0, 0.045, 0])); fire.quaternion.copy(gun.quaternion);
    if (torch) put(torch, arms[0].hand, [0, 1, 0], right);
  };
  const begin = (one, w) => { // from standing to falling, from wherever everything was
    const p = mind.shown, S = sin(one.yaw), C = cos(one.yaw), to = ([x, y, z]) => [one.x + x * C + z * S, y + (one.y ?? 0), one.z - x * S + z * C], crown = add(p.neck, p.head.up, 0.15), at = [];
    Object.assign(at, { [HL]: to(p.legs[0].hip), [HR]: to(p.legs[1].hip), [SL]: to(p.arms[0].shoulder), [SR]: to(p.arms[1].shoulder), [HEAD]: to(crown), [EL]: to(p.arms[0].elbow), [ER]: to(p.arms[1].elbow), [AL]: to(p.arms[0].hand), [AR]: to(p.arms[1].hand), [KL]: to(p.legs[0].knee), [KR]: to(p.legs[1].knee), [FL]: to(p.legs[0].foot), [FR]: to(p.legs[1].foot), [GRIP]: to(p.gun.at), [MUZZLE]: to(add(p.gun.at, p.gun.way, 0.5)) });
    return createFall(at, { way: unit([one.fall[0], 0, one.fall[1]]).filter((_, i) => i !== 1), moving: [mind.vx * C + mind.vz * S, -mind.vx * S + mind.vz * C], boxes: w.place.boxes, seed, floor: w.place.upper && one.y > 1.5 ? w.place.upper : 0 });
  };
  return {
    g, seen: 0, shared: true,
    pose(one, w, dt, i, still) {
      g.visible = one.state !== "gone" && !w.back; fire.visible = one.flash > 0.55 && !one.dead; if (fire.visible) { fire.rotateZ(w.time * 40); fire.scale.setScalar(0.8 + sin(w.time * 90) * 0.25); }
      if (lens) { lens.material.color.setScalar(one.dead ? 0.05 : 1); glare.visible = !one.dead; }
      if (one.dead && !(one.post && !w.place.upper)) {
        if (!mind.fall) { if (!mind.shown) mind.shown = stand(mind, { ...one, dead: 0 }, w, 0, { wide, hold }); mind.fall = begin(one, w); if (one.dead >= 1) while (stepFall(mind.fall, 0.1)); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); mind.laid = false; }
        if (!mind.laid) { mind.laid = !stepFall(mind.fall, dt); wearAll(laid(mind.fall.at), true); }
        return;
      }
      mind.fall = null;
      const sill = one.post && !w.place.upper, inside = sill ? Math.sign(one.x) * ((1 - one.tall) + min(1, one.dead) * 1.1) : 0; g.position.set(one.x + inside, (one.y ?? 0) - (sill ? min(1, one.dead) * 0.7 : 0), one.z); g.rotation.set(0, one.yaw, 0);
      mind.shown = stand(mind, one, w, dt, { wide, hold, calm: still }); wearAll(mind.shown); for (const m of [...thighs, ...shins, ...shoes, ...tails]) m.visible = !sill; // behind the sill
    },
    mouth: (one) => [one.x - sin(one.yaw) * 0.18, tallOf(one) - 0.24, one.z - cos(one.yaw) * 0.18],
  };
}
/** The same joints, for somebody who's fallen. */
export function laid(at) {
  const half = (a, b) => at[a].map((v, i) => (v + at[b][i]) / 2), hips = half(HL, HR), top = half(SL, SR), up = unit(sub(top, hips)), right = unit(sub(at[SR], at[SL])), neck = add(top, up, 0.07), nod = unit(sub(at[HEAD], neck));
  return { hips, up, right, neck, head: { up: nod, side: right }, legs: [[HL, KL, FL], [HR, KR, FR]].map(([a, b, c]) => ({ hip: at[a], knee: at[b], foot: at[c] })), arms: [[SL, EL, AL], [SR, ER, AR]].map(([a, b, c]) => ({ shoulder: at[a], elbow: at[b], hand: at[c] })), gun: { at: at[GRIP], way: unit(sub(at[MUZZLE], at[GRIP])) } };
}
