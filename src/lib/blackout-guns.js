// The four guns as you hold them, and the hands that hold them. Where the sights sit is fixed: it's what the aiming was tuned on.
import * as T from "three";
import { Batch, CLOTH, PLANK, grey, surfaced } from "./blackout-make.js";
const stuff = surfaced({ inside: true });
const part = (parent, make) => { const b = new Batch(); make(b); const m = b.mesh(stuff, { cast: false, take: false }); parent.add(m); return m; };
const steel = 0.5, dark = 0.24, wood = 0.72, skin = 1.05, knit = 0.36, coat = 0.62;
const dot = (g, y, z, w = 0.006) => { const t = new T.Mesh(new T.BoxGeometry(w, 0.008, 0.01), new T.MeshBasicMaterial({ color: grey(1) })); t.position.set(0, y - 0.004, z); g.add(t); };
const rear = (b, y, z) => { for (const s of [-1, 1]) b.mid(s * 0.0135, y - 0.0155, z, 0.005, 0.022, 0.012, dark); b.mid(0, y - 0.0275, z, 0.034, 0.006, 0.016, dark); };
const sleeve = (b, from, to, r = 0.046) => { b.rod(from, to, r, coat, { end: 1.35, seg: 9, pat: CLOTH }); const n = to.map((v, i) => v - from[i]), l = Math.hypot(...n), at = (t) => from.map((v, i) => v + (n[i] / l) * t); b.rod(at(-0.035), at(0.03), r * 0.93, knit, { seg: 9, pat: CLOTH }); b.rod(at(0.028), at(0.042), r * 1.1, coat * 1.25, { seg: 9 }); };
/** The hand round the grip, with a finger along by the trigger. */
const grip = (b, z = 0.045) => { b.mid(0.006, -0.085, z, 0.054, 0.082, 0.05, skin, 0, -0.16); for (let i = 0; i < 3; i++) b.rod([0.034, -0.062 - i * 0.022, z + 0.01], [-0.024, -0.066 - i * 0.022, z - 0.028], 0.0118, skin * (0.98 - i * 0.05), { seg: 6 }); b.rod([0.032, -0.045, z], [0.026, -0.042, z - 0.075], 0.0108, skin, { seg: 6 }); b.rod([-0.026, -0.05, z + 0.02], [-0.03, -0.046, z - 0.035], 0.0125, skin * 1.05, { seg: 6 }); sleeve(b, [0.018, -0.118, z + 0.055], [0.06, -0.26, z + 0.27]); };
/** The hand underneath, further along. */
const reach = (g, z, y = -0.045) => { const l = new T.Group(); g.add(l); part(l, (b) => { b.mid(0, y, z, 0.062, 0.034, 0.088, skin); for (let i = 0; i < 4; i++) b.rod([0.026, y - 0.002, z - 0.036 + i * 0.023], [0.0335, y + 0.044, z - 0.034 + i * 0.023], 0.0112, skin * (0.95 + (i % 2) * 0.07), { seg: 6 }); b.rod([-0.03, y, z + 0.02], [-0.0335, y + 0.044, z - 0.018], 0.0128, skin * 1.06, { seg: 6 }); sleeve(b, [-0.018, y - 0.026, z + 0.062], [-0.145, y - 0.19, z + 0.32]); }); return l; };
const guard = (b, z) => { b.mid(0, -0.075, z, 0.012, 0.005, 0.07, dark); b.mid(0, -0.058, z - 0.034, 0.012, 0.036, 0.005, dark); b.mid(0, -0.052, z + 0.004, 0.006, 0.026, 0.006, 0.6, 0, 0.3); };
export const MADE = {
  rifle(g, arms) {
    part(g, (b) => {
      b.box(-0.022, 0.022, -0.032, 0.026, -0.28, 0.08, steel); b.box(-0.026, 0.026, -0.03, 0.01, -0.27, 0.07, steel * 0.85); b.box(-0.015, 0.015, 0.026, 0.038, -0.27, 0.06, steel * 1.2); b.box(0.0225, 0.0265, 0, 0.022, -0.14, -0.05, dark);
      b.rod([0, -0.012, -0.27], [0, -0.008, -0.5], 0.029, wood, { seg: 8, end: 0.86, pat: PLANK }); b.box(-0.02, 0.02, 0.012, 0.024, -0.49, -0.27, wood * 1.15); b.rod([0, 0.012, -0.48], [0, 0.012, -0.74], 0.0098, dark, { seg: 8 }); b.rod([0, 0.012, -0.7], [0, 0.012, -0.76], 0.0145, dark * 1.4, { seg: 8 }); b.rod([0, 0.012, -0.5], [0, 0.012, -0.51], 0.022, steel, { seg: 8 });
      b.cut([[0.07, 0.02], [0.07, -0.034], [0.29, -0.115], [0.3, -0.005]], -0.019, 0.019, 0, "z", wood, PLANK); b.mid(0, -0.06, 0.302, 0.042, 0.115, 0.012, 0.12);
      b.mid(0, -0.085, 0.035, 0.032, 0.1, 0.045, wood * 0.85, PLANK, -0.2); guard(b, -0.02); b.mid(0, 0.034, -0.655, 0.005, 0.052, 0.009, dark); b.mid(0, 0.016, -0.655, 0.02, 0.012, 0.016, dark); rear(b, 0.0685, -0.12); b.box(-0.012, 0.012, 0.036, 0.044, -0.14, -0.1, dark); if (arms) grip(b);
    });
    dot(g, 0.0685, -0.655); const clip = part(g, (b) => { b.mid(0, 0, 0, 0.034, 0.13, 0.066, dark * 1.2, 0, 0.1); b.mid(0, -0.068, -0.007, 0.038, 0.012, 0.072, steel, 0, 0.1); }); clip.position.set(0, -0.088, -0.13); const slide = part(g, (b) => { b.rod([0, 0, 0], [0.026, 0, 0], 0.006, 1.1, { seg: 6 }); b.rod([0.024, 0, 0], [0.036, 0, 0], 0.0095, 1.1, { seg: 7 }); }); slide.position.set(0.022, 0.012, -0.08);
    return { clip, slide, left: arms && reach(g, -0.37), tip: [0, 0.012, -0.79], sight: 0.0685, near: 0.36, back: 0.055 };
  },
  pistol(g, arms) {
    const slide = part(g, (b) => { b.box(-0.0165, 0.0165, -0.006, 0.026, -0.275, -0.045, steel * 1.15); b.box(-0.012, 0.012, 0.026, 0.031, -0.27, -0.05, steel * 1.5); for (let i = 0; i < 5; i++) b.box(-0.0175, 0.0175, 0, 0.02, -0.075 + i * 0.006, -0.0725 + i * 0.006, dark); b.box(0.0166, 0.0176, 0.008, 0.02, -0.17, -0.13, dark); rear(b, 0.045, -0.055); b.mid(0, 0.031, -0.265, 0.005, 0.014, 0.01, dark); });
    part(g, (b) => { b.box(-0.0145, 0.0145, -0.026, -0.006, -0.265, -0.035, dark); b.rod([0, 0.011, -0.27], [0, 0.011, -0.296], 0.0082, dark * 1.6, { seg: 8 }); b.mid(0, -0.075, -0.052, 0.029, 0.112, 0.046, dark, 0, -0.17); b.mid(0, -0.075, -0.05, 0.033, 0.08, 0.034, wood * 0.8, PLANK, -0.17); guard(b, -0.1); if (arms) { b.mid(0.006, -0.082, -0.032, 0.05, 0.078, 0.04, skin, 0, -0.17); for (let i = 0; i < 3; i++) b.rod([0.03, -0.062 - i * 0.021, -0.045], [-0.022, -0.066 - i * 0.021, -0.082], 0.0112, skin * (0.98 - i * 0.05), { seg: 6 }); b.rod([0.026, -0.044, -0.05], [0.02, -0.044, -0.115], 0.0102, skin, { seg: 6 }); sleeve(b, [0.014, -0.112, 0.015], [0.075, -0.25, 0.26]); } });
    dot(slide, 0.045, -0.265); const clip = part(g, (b) => { b.mid(0, 0, 0, 0.022, 0.05, 0.034, dark * 1.3, 0, -0.17); b.mid(0, -0.027, 0.004, 0.034, 0.01, 0.048, steel, 0, -0.17); }); clip.position.set(0, -0.112, -0.043);
    return { clip, slide, left: arms && reach(g, -0.055, -0.1), tip: [0, 0.011, -0.33], sight: 0.045, near: 0.44, back: 0.05 };
  },
  shotgun(g, arms) {
    part(g, (b) => {
      b.box(-0.0235, 0.0235, -0.036, 0.03, -0.2, 0.08, steel * 1.1); b.box(-0.016, 0.016, 0.03, 0.036, -0.19, 0.06, steel * 1.5); b.box(0.0236, 0.025, -0.012, 0.016, -0.14, -0.04, dark * 0.6); b.rod([0, 0.019, -0.19], [0, 0.019, -0.78], 0.0132, dark * 1.2, { seg: 9 }); b.rod([0, -0.012, -0.19], [0, -0.012, -0.68], 0.0125, dark, { seg: 9 }); b.rod([0, -0.012, -0.67], [0, -0.012, -0.69], 0.0155, steel, { seg: 9 }); b.mid(0, 0.005, -0.62, 0.032, 0.046, 0.012, steel);
      b.cut([[0.07, 0.022], [0.07, -0.036], [0.32, -0.118], [0.34, -0.006]], -0.02, 0.02, 0, "z", wood * 0.9, PLANK); b.mid(0, -0.062, 0.338, 0.044, 0.118, 0.014, 0.1); b.mid(0, -0.07, 0.055, 0.032, 0.075, 0.05, wood * 0.9, PLANK, -0.5); guard(b, -0.005); b.mid(0, 0.036, -0.75, 0.005, 0.02, 0.008, dark); if (arms) grip(b, 0.06);
    });
    dot(g, 0.05, -0.75, 0.008); const slide = new T.Group(); g.add(slide); part(slide, (b) => { b.rod([0, -0.012, -0.27], [0, -0.012, -0.45], 0.0265, wood, { seg: 9 }); for (let i = 0; i < 7; i++) b.rod([0, -0.012, -0.285 - i * 0.024], [0, -0.012, -0.293 - i * 0.024], 0.0282, wood * 0.6, { seg: 9 }); });
    const left = arms && reach(slide, -0.35, -0.05); return { clip: new T.Group(), slide, left, tip: [0, 0.02, -0.84], sight: 0.052, near: 0.36, back: 0.11, pump: true };
  },
  smg(g, arms) {
    part(g, (b) => {
      b.box(-0.027, 0.027, -0.04, 0.034, -0.26, 0.06, steel * 0.9); b.box(-0.02, 0.02, 0.034, 0.046, -0.25, 0.05, steel * 1.2); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(s * 0.0272 - 0.001, s * 0.0272 + 0.001, -0.004, 0.02, -0.235 + i * 0.026, -0.222 + i * 0.026, dark * 0.7); b.rod([0, 0, -0.26], [0, 0, -0.35], 0.0155, dark, { seg: 9 }); b.rod([0, 0, -0.34], [0, 0, -0.4], 0.0195, dark * 1.4, { seg: 9 });
      b.mid(0, -0.04, -0.17, 0.038, 0.045, 0.056, dark); for (const s of [-1, 1]) b.rod([s * 0.02, 0.008, 0.05], [s * 0.02, 0, 0.215], 0.005, dark * 1.3, { seg: 5 }); b.mid(0, -0.025, 0.218, 0.05, 0.085, 0.012, dark); b.mid(0, -0.085, 0.02, 0.031, 0.1, 0.046, dark * 1.1, 0, -0.18); guard(b, -0.035);
      b.mid(0, 0.052, -0.3, 0.005, 0.05, 0.009, dark); b.mid(0, 0.02, -0.3, 0.02, 0.02, 0.02, dark); b.mid(0, 0.047, 0, 0.032, 0.012, 0.022, dark); rear(b, 0.08, 0); if (arms) grip(b, 0.03);
    });
    dot(g, 0.08, -0.3); const clip = part(g, (b) => { b.mid(0, 0, 0, 0.027, 0.2, 0.042, dark * 1.3); for (let i = 0; i < 3; i++) b.mid(0, 0.03 - i * 0.045, 0, 0.029, 0.007, 0.044, steel); b.mid(0, -0.102, 0, 0.032, 0.01, 0.048, steel); }); clip.position.set(0, -0.155, -0.17);
    const slide = part(g, (b) => { b.rod([0, 0, 0], [-0.024, 0, 0], 0.006, 1.1, { seg: 6 }); b.rod([-0.022, 0, 0], [-0.034, 0, 0], 0.009, 1.1, { seg: 7 }); }); slide.position.set(-0.026, 0.022, -0.1); return { clip, slide, left: arms && reach(g, -0.235, -0.066), tip: [0, 0, -0.43], sight: 0.08, near: 0.4, back: 0.05 };
  },
};
