// The insides of Bell Row's shut shops, as they're seen: what each one's fitted out with, the stairs and the rooms over them, and the doors. Where it all is comes from blackout-shops.js.
import * as T from "three";
import { Batch, CLOTH, PLANK, PLASTER, STONE, TIN, grey, glowing, painted, shade, surfaced } from "./blackout-make.js";
import { FLIGHT, UP } from "./blackout-shops.js";
import { boxes, doors, fittings, rooms } from "./blackout-street.js";
const { PI, abs, cos, exp, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** One thing off a shelf. */
export function loose(b, g) {
  const { what, x, y, z, tone: t, luck: l, along, s } = g, rod = (y0, y1, r, v, o) => b.rod([x, y + y0, z], [x, y + y1, z], r, v, { seg: 9, ...o }), mid = (dx, dy, dz, w, h, d, v, p) => { const [i, j] = along ? [dx, dz] : [dz, dx]; b.mid(x + i * s, y + dy, z + j, along ? w : d, h, along ? d : w, v, p); };
  if (what === "hat") {
    if (l < 0.5) { rod(0, 0.02, 0.15, t, { seg: 14 }); rod(0.02, 0.19, 0.085, t, { end: 1.06 }); rod(0.02, 0.05, 0.088, t > 0.5 ? 0.1 : 0.9); } // a tall one
    else if (l < 0.75) { b.lump(x, y + 0.05, z, 0.14, 0.02, 0.13, t, CLOTH); b.lump(x, y + 0.1, z, 0.09, 0.075, 0.085, t, CLOTH); rod(0.05, 0.075, 0.094, t > 0.5 ? 0.1 : 0.8); }
    else { rod(0, 0.2, 0.15, 0.75, { seg: 12 }); rod(0.2, 0.25, 0.157, 0.45, { seg: 12 }); } // and one still in its box
  } else if (what === "flask") {
    if (l < 0.6) { rod(0, 0.17, 0.05, t); rod(0.17, 0.2, 0.05, t, { end: 0.5 }); rod(0.2, 0.25, 0.022, 1); mid(-0.051, 0.09, 0, 0.004, 0.06, 0.06, 1); } else { rod(0, 0.15, 0.075, t, { end: 0.35 }); rod(0.15, 0.24, 0.026, t); }
  } else if (what === "jar") { rod(0, 0.15, 0.072, 0.5 + t * 0.4); rod(0.15, 0.18, 0.075, 1.1, { pat: CLOTH }); mid(-0.073, 0.075, 0, 0.004, 0.07, 0.08, 1.1); if (l > 0.7) { rod(0.18, 0.28, 0.055, 0.5 + t * 0.4); rod(0.28, 0.3, 0.058, 1.1, { pat: CLOTH }); } }
  else if (what === "tin") { for (let k = 0; k < (l > 0.55 ? 2 : 1); k++) { rod(k * 0.13, k * 0.13 + 0.125, 0.062, t, { seg: 11 }); rod(k * 0.13 + 0.035, k * 0.13 + 0.09, 0.0635, t > 0.5 ? 0.15 : 0.9, { seg: 11 }); } }
  else if (what === "parcel") { const h = 0.1 + l * 0.14; mid(0, h / 2, 0, 0.2, h, 0.24, 0.45 + t * 0.4); mid(0, h / 2, 0, 0.206, h + 0.006, 0.014, 0.95); mid(0, h / 2, 0, 0.014, h + 0.006, 0.246, 0.95); mid(-0.102, h / 2, 0.06, 0.004, 0.05, 0.07, 1); }
  else if (what === "pot") { if (l < 0.6) { rod(0, 0.14, 0.085, t, { end: 1.12, pat: TIN }); rod(0.14, 0.155, 0.1, t * 0.7); rod(0.155, 0.18, 0.02, 0.2); } else { rod(0, 0.2, 0.07, t, { end: 1.35, pat: TIN }); rod(0.19, 0.205, 0.098, 0.9); } }
  else if (what === "book") for (let k = 0, at = -0.18; at < 0.16; k++) { const w = 0.03 + speck(k, l * 9) * 0.03, h = 0.2 + speck(k, l * 5) * 0.11, v = 0.12 + speck(k, t * 7) * 0.7; mid(0, h / 2, at + w / 2, 0.19, h, w - 0.004, v); mid(-0.096, h * 0.72, at + w / 2, 0.004, 0.022, w - 0.008, v > 0.45 ? 0.1 : 0.95); at += w; }
}
/** Whether you could see into a shop from where you are: you're in it or next door, or its door's open or has no glass, or you're right up against it. */
export function inSight(w, r) {
  if (w.back) return false; if (abs(w.x) > 7.6 && Math.sign(w.x) === r.s && w.z < r.z1 + 8 && w.z > r.z0 - 8) return true;
  const i = doors.findIndex((d) => d.name === r.name), d = doors[i]; return Math.hypot(w.x - d.x, w.z - d.z) < (w.doors[i].open || d.box.hole ? 24 : 7);
}
/** Everything that stays where it is, in one shop. `up` is the floor over it. */
function furniture(b, r, up) {
  for (const f of fittings) {
    if (f.name !== r.name || Boolean(f.floor) !== up) continue;
    const { look, s, z, d0, d1, u0, u1, floor: y, high: h, holds, name } = f, q = (a0, a1, c0, c1, y0, y1, t, p) => b.box(s * (8 + a0), s * (8 + a1), y + y0, y + y1, z - c0, z - c1, t, p), at = (d, u, up) => [s * (8 + d), y + up, z - u], along = u1 - u0 > d1 - d0, du = (d0 + d1) / 2, uu = (u0 + u1) / 2;
    const legs = (top, t = 0.3) => { for (const d of [d0 + 0.03, d1 - 0.08]) for (const u of [u0 + 0.03, u1 - 0.08]) q(d, d + 0.05, u, u + 0.05, 0, top, t, PLANK); };
    if (look === "counter") {
      q(d0 - 0.05, d1 + 0.05, u0 - 0.05, u1 + 0.05, h - 0.06, h, 0.72, PLANK); q(d0, d1, u0, u1, 0.08, h - 0.06, 0.4, PLANK); q(d0 + 0.05, d1, u0 + 0.04, u1 - 0.04, 0, 0.08, 0.16); for (let u = u0 + 0.1; u + 0.5 < u1; u += 0.68) q(d0 - 0.03, d0, u, u + 0.56, 0.18, h - 0.18, 0.55, PLANK);
      if (holds === "till") { const u = u1 - 0.55; q(d0 + 0.12, d1 - 0.05, u, u + 0.4, h, h + 0.16, 0.2); q(d0 + 0.26, d1 - 0.05, u + 0.03, u + 0.37, h + 0.16, h + 0.36, 0.28); q(d0 + 0.25, d0 + 0.27, u + 0.08, u + 0.32, h + 0.25, h + 0.33, 0.95); for (let k = 0; k < 8; k++) b.rod(at(d1 - 0.06 - (k % 2) * 0.05, u + 0.06 + k * 0.035, h + 0.19), at(d1 - 0.02 - (k % 2) * 0.05, u + 0.06 + k * 0.035, h + 0.2), 0.012, 1, { seg: 6 }); q(d0 + 0.1, d0 + 0.34, u0 + 0.3, u0 + 0.62, h, h + 0.03, 0.9); }
      if (holds === "scales") { for (let u = u0 + 0.2; u < u1 - 0.1; u += 0.16) b.rod(at(d0 + 0.3, u, h), at(d0 + 0.3, u, h + 0.72), 0.01, 0.5, { seg: 5 }); q(d0 + 0.27, d0 + 0.33, u0, u1, h + 0.72, h + 0.78, 0.6, PLANK); q(d0 + 0.26, d0 + 0.34, u0 + 1.4, u0 + 1.46, h, h + 0.72, 0.6, PLANK); q(d0 + 0.26, d0 + 0.34, u0 + 3.2, u0 + 3.26, h, h + 0.72, 0.6, PLANK); b.rod(at(d1 - 0.16, u1 - 1, h), at(d1 - 0.16, u1 - 1, h + 0.3), 0.03, 0.9, { seg: 7 }); b.rod(at(d1 - 0.16, u1 - 1, h + 0.3), at(d1 - 0.16, u1 - 1, h + 0.32), 0.13, 0.8, { seg: 12 }); }
      if (name === "CHEMIST") { b.rod(at(du, u0 + 1.2, h), at(du, u0 + 1.2, h + 0.15), 0.07, 0.95, { end: 1.35 }); b.rod(at(du, u0 + 1.2, h + 0.08), at(du + 0.1, u0 + 1.28, h + 0.3), 0.018, 0.9); } if (name === "HONEY") for (let k = 0; k < 4; k++) b.lump(s * (8 + du), y + h + 0.05 + k * 0.065, z - u0 - 1.2, 0.18 - k * 0.032, 0.05, 0.18 - k * 0.032, 0.85, CLOTH);
      if (name === "FINCH") { q(du - 0.1, du + 0.1, u0 + 1, u0 + 1.35, h, h + 0.1, 0.25); b.rod(at(du, u0 + 1.17, h + 0.1), at(du, u0 + 1.17, h + 0.24), 0.02, 0.9); b.rod(at(du, u0 + 1.17, h + 0.24), at(du, u0 + 1.17, h + 0.26), 0.15, 0.95, { seg: 14 }); }
    } else if (["shelf", "rack", "holes"].includes(look)) {
      const one = look === "rack", back = along ? (on) => q(one ? du - 0.015 : d1 - 0.03, one ? du + 0.015 : d1, u0, u1, 0, h, on, PLANK) : (on) => q(d0, d1, one ? uu - 0.015 : u0 < 1 ? u0 : u1 - 0.03, one ? uu + 0.015 : u0 < 1 ? u0 + 0.03 : u1, 0, h, on, PLANK);
      back(0.3); q(d0, d1, u0, u1, 0, 0.1, 0.34, PLANK); for (const up of [0.55, 1.05, 1.55, 2]) if (up <= h + 0.01) q(d0, d1, u0, u1, up, up + 0.05, 0.6, PLANK);
      const from = along ? u0 : d0, to = along ? u1 : d1, n = Math.max(1, Math.round((to - from) / 1.4)); for (let k = 0; k <= n; k++) { const m = from + ((to - from - 0.05) * k) / n; if (along) q(d0, d1, m, m + 0.05, 0, h, 0.46, PLANK); else q(m, m + 0.05, u0, u1, 0, h, 0.46, PLANK); }
      if (look === "holes") for (let m = u0 + 0.22; m < u1; m += 0.24) q(d0 + 0.02, d1, m, m + 0.015, 0.1, h, 0.5, PLANK);
      if (holds === "flask") for (let m = (along ? u0 : d0) + 0.06, k = 0; m + 0.28 < to; m += 0.31, k++) { if (along) { q(d0 - 0.015, d0, m, m + 0.27, 0.13, 0.5, 0.5 + speck(k) * 0.12, PLANK); q(d0 - 0.03, d0 - 0.015, m + 0.1, m + 0.17, 0.3, 0.33, 1); } else if (!one) { q(m, m + 0.27, u1, u1 + 0.015, 0.13, 0.5, 0.5 + speck(k) * 0.12, PLANK); q(m + 0.1, m + 0.17, u1 + 0.015, u1 + 0.03, 0.3, 0.33, 1); } }
    } else if (look === "table") {
      q(d0, d1, u0, u1, h - 0.05, h, 0.66, PLANK); legs(h - 0.05); if (y) { b.rod(at(du, uu, h), at(du, uu, h + 0.1), 0.06, 0.9, { end: 0.9 }); q(d0 + 0.1, d0 + 0.4, u0 + 0.1, u0 + 0.35, h, h + 0.02, 0.95); } else q(d0 - 0.03, d1 + 0.03, u0 - 0.03, u1 + 0.03, h - 0.3, h - 0.045, 0.85, CLOTH);
    } else if (look === "bench") { q(d0, d1, u0, u1, h - 0.05, h, 0.6, PLANK); legs(h - 0.05); q(d0, d1, u0, u0 + 0.04, h + 0.25, h + 0.5, 0.55, PLANK); for (const d of [d0 + 0.05, d1 - 0.1]) q(d, d + 0.05, u0, u0 + 0.05, h, h + 0.5, 0.4, PLANK); }
    else if (look === "barrel") { b.rod(at(du, uu, 0), at(du, uu, h / 2), 0.3, 0.45, { end: 1.15, pat: PLANK }); b.rod(at(du, uu, h / 2), at(du, uu, h), 0.345, 0.45, { end: 0.87, pat: PLANK }); for (const up of [0.16, h - 0.2]) b.rod(at(du, uu, up), at(du, uu, up + 0.05), 0.345, 0.15, { seg: 12 }); for (let k = 0; k < 14; k++) b.lump(s * (8 + du) + sin(k * 2.4) * 0.06 * (k % 4), y + h, z - uu + cos(k * 2.4) * 0.06 * (k % 4), 0.05, 0.045, 0.05, 0.4 + speck(k) * 0.4); }
    else if (look === "glass") { q(d0, d1, u0, u1, 0.1, h, 0.3, PLANK); for (let k = 0; k < 2; k++) q(d0 + 0.08 + k * 1.2, d0 + 1.12 + k * 1.2, u0 - 0.01, u0, 0.3, h - 0.12, 1.4); }
    else if (look === "chair") { b.rod(at(du, uu, 0), at(du, uu, 0.05), 0.27, 0.75, { seg: 14 }); b.rod(at(du, uu, 0.05), at(du, uu, 0.42), 0.06, 0.8); q(d0 + 0.06, d1 - 0.06, u0 + 0.04, u1 - 0.04, 0.42, 0.56, 0.2, CLOTH); q(d0 + 0.08, d1 - 0.08, u0, u0 + 0.12, 0.56, h, 0.2, CLOTH); q(d0 + 0.18, d1 - 0.18, u0, u0 + 0.1, h, h + 0.16, 0.24, CLOTH); for (const d of [d0, d1 - 0.07]) { q(d, d + 0.07, u0 + 0.1, u1 - 0.08, 0.72, 0.77, 0.9); q(d + 0.02, d + 0.05, u1 - 0.2, u1 - 0.15, 0.45, 0.72, 0.8); } q(d0 + 0.14, d1 - 0.14, u1 + 0.02, u1 + 0.2, 0.16, 0.2, 0.8); }
    else if (look === "basins") { q(d0, d1, u0, u1, h - 0.05, h, 1.2, STONE); q(d0, d1, u0 + 0.08, u1, 0.1, h - 0.05, 0.5, PLANK); for (const d of [2.5, 4.1, 5.7]) { b.rod(at(d, uu - 0.02, h), at(d, uu - 0.02, h + 0.06), 0.15, 1.5, { seg: 14, end: 1.15 }); b.rod(at(d, u1 - 0.05, h), at(d, u1 - 0.05, h + 0.2), 0.014, 1); b.rod(at(d, u1 + 0.01, h + 0.72), at(d, u1 - 0.02, h + 0.72), 0.36, 0.3, { seg: 20 }); b.rod(at(d, u1 - 0.02, h + 0.72), at(d, u1 - 0.03, h + 0.72), 0.32, 1.5, { seg: 20 }); q(d + 0.45, d + 0.65, u0 - 0.02, u0, h - 0.45, h - 0.02, 1.3, CLOTH); } }
    else if (look === "seats") for (let u = u0; u + 0.5 < u1 + 0.01; u += 0.54) { q(d0 + 0.02, d0 + 0.4, u + 0.05, u + 0.47, 0.36, 0.46, 0.26, CLOTH); q(d0, d0 + 0.1, u + 0.03, u + 0.49, 0.4, h, 0.3, CLOTH); for (const e of [u, u + 0.49]) { q(d0, d0 + 0.42, e, e + 0.04, 0, 0.6, 0.18); q(d0, d0 + 0.44, e - 0.01, e + 0.05, 0.6, 0.64, 0.6, PLANK); } }
    else if (look === "stage") { q(d0, d1, u0, u1, 0, h, 0.5, PLANK); q(d0 - 0.03, d0, u0, u1, h - 0.06, h, 0.9); q(7.66, 7.69, 1.5, 6.5, 0.75, 2.75, 1.5); for (const [a, c] of [[1.5, 6.5]]) for (const [o0, o1, v0, v1] of [[a - 0.1, a, 0.7, 2.82], [c, c + 0.1, 0.7, 2.82], [a - 0.1, c + 0.1, 2.75, 2.84], [a - 0.1, c + 0.1, 0.68, 0.75]]) q(7.62, 7.69, o0, o1, v0, v1, 0.1); for (const e of [0.25, 6.7]) for (let k = 0; k < 9; k++) b.rod(at(7.5 + (k % 2) * 0.06, e + k * 0.125, 0.32), at(7.5 + (k % 2) * 0.06, e + k * 0.125, 2.95), 0.075, k % 2 ? 0.34 : 0.22, { seg: 6, pat: CLOTH }); q(7.35, 7.5, 0.2, 7.8, 2.72, 2.98, 0.28, CLOTH); }
    else if (look === "organ") { q(d0 + 0.2, d1, u0, u1, 0, h, 0.34, PLANK); q(d0, d0 + 0.24, u0 + 0.04, u1 - 0.04, 0.66, 0.74, 0.5, PLANK); for (let k = 0; k < 22; k++) q(d0 + 0.01, d0 + 0.2, u0 + 0.1 + k * 0.041, u0 + 0.137 + k * 0.041, 0.74, 0.76, 1.3); for (let k = 0; k < 9; k++) b.rod(at(d1 - 0.1, u0 + 0.1 + k * 0.11, h), at(d1 - 0.1, u0 + 0.1 + k * 0.11, h + 0.6 - abs(k - 4) * 0.1), 0.04, 0.95); }
    else if (look === "bed") { q(d0, d1, u0, u1, 0.24, 0.32, 0.4, PLANK); legs(0.3); q(d0 + 0.04, d1 - 0.04, u0 + 0.03, u1 - 0.03, 0.32, 0.5, 1, CLOTH); q(d0 + 0.02, d1 - 0.6, u0 - 0.02, u1 + 0.02, 0.36, h, 0.34, CLOTH); q(d1 - 0.5, d1 - 0.1, u0 + 0.14, u1 - 0.14, 0.5, 0.63, 1.2, CLOTH); q(d1 - 0.05, d1, u0, u1, 0.2, 1, 0.4, PLANK); }
    else if (look === "wardrobe") { q(d0, d1, u0, u1, 0.06, h, 0.42, PLANK); for (const k of [0, 1]) { const a = u0 + 0.04 + (k * (u1 - u0)) / 2; q(d0 - 0.015, d0, a, a + (u1 - u0) / 2 - 0.08, 0.16, h - 0.1, 0.55, PLANK); } q(d0 - 0.04, d0 - 0.015, uu - 0.05, uu - 0.02, 0.95, 1.05, 1.1); q(d0 - 0.03, d1, u0 - 0.02, u1 + 0.02, h - 0.05, h, 0.6, PLANK); }
    else if (look === "drawers") { q(d0, d1, u0, u1, 0.06, h, 0.45, PLANK); for (let k = 0; k < 3; k++) { q(d0 + 0.05, d1 - 0.05, u0 - 0.015, u0, 0.12 + k * 0.29, 0.37 + k * 0.29, 0.58, PLANK); for (const d of [d0 + 0.35, d1 - 0.4]) q(d, d + 0.05, u0 - 0.04, u0 - 0.015, 0.23 + k * 0.29, 0.27 + k * 0.29, 1); } b.rod(at(du, uu, h), at(du, uu, h + 0.2), 0.05, 0.85, { end: 1.3 }); for (let k = 0; k < 5; k++) b.lump(s * (8 + du) + sin(k * 1.3) * 0.06, y + h + 0.3, z - uu + cos(k * 1.3) * 0.06, 0.045, 0.045, 0.045, k % 2 ? 0.9 : 0.4, CLOTH); q(du - 0.3, du + 0.3, u1 - 0.02, u1, h + 0.4, h + 1.15, 0.25); q(du - 0.25, du + 0.25, u1 - 0.03, u1 - 0.02, h + 0.45, h + 1.1, 1.3); }
  }
}
/** What makes each of them that shop and not another. None of it's in anybody's way. */
function oddments(b, r, loft) {
  {
    const { s, z1: z, name } = r, q = (a0, a1, c0, c1, y0, y1, t, p) => b.box(s * (8 + a0), s * (8 + a1), y0, y1, z - c0, z - c1, t, p), at = (d, u, up) => [s * (8 + d), up, z - u];
    if (!loft) {
    q(1.5, 2.5, (z - r.door[1]) - 0.55, (z - r.door[1]) + 0.55, 0.005, 0.02, 0.25, CLOTH); // the mat
    for (const u of r.up ? [2, 6] : [2.2, 5.8]) { const top = r.up ? UP - 0.2 : 3; b.rod(at(3.2, u, top), at(3.2, u, top - 0.45), 0.01, 0.2, { seg: 4 }); b.rod(at(3.2, u, top - 0.42), at(3.2, u, top - 0.58), 0.05, 0.85, { end: 4.4, seg: 12 }); }
    const frame = (d, u, w, h, y, t, out = 0.15) => { q(d - w / 2 - 0.04, d + w / 2 + 0.04, out, out + 0.03, y - h / 2 - 0.04, y + h / 2 + 0.04, 0.2); q(d - w / 2, d + w / 2, out + 0.03, out + 0.036, y - h / 2, y + h / 2, t); void u; };
    if (name === "HATS") for (const [d, t] of [[2.2, 0.9], [4.2, 0.6]]) frame(d, 0, 0.5, 0.4, 2.4, t);
    if (name === "POST") { frame(2.6, 0, 1.3, 0.9, 1.8, 0.85); for (let k = 0; k < 9; k++) q(2.05 + speck(k) * 1.1, 2.1 + speck(k) * 1.1, 0.186, 0.19, 1.45 + speck(k, 2) * 0.7, 1.48 + speck(k, 2) * 0.7, 0.1); for (const [d, u] of [[6.9, 7.3], [6.5, 6.9], [5.6, 7.4]]) { b.rod(at(d, u, 0), at(d, u, 0.5), 0.24, 0.5, { end: 0.8, pat: CLOTH }); b.rod(at(d, u, 0.5), at(d, u, 0.62), 0.1, 0.5, { end: 1.6, pat: CLOTH }); } }
    if (name === "IRON") { for (let k = 0; k < 7; k++) { const d = 1.8 + k * 0.55; if (d > 4.5) break; b.rod(at(d, 0.17, 1.5), at(d, 0.17, 2.35), 0.016, 0.6, { pat: PLANK }); q(d - 0.11, d + 0.11, 0.15, 0.19, 1.3 - (k % 3) * 0.05, 1.52, k % 2 ? 0.8 : 0.3); } for (let k = 0; k < 4; k++) { b.rod(at(3, 2.6 + k * 0.8, 3), at(3, 2.6 + k * 0.8, 2.72), 0.008, 0.5, { seg: 4 }); b.rod(at(3, 2.6 + k * 0.8, 2.42), at(3, 2.6 + k * 0.8, 2.68), 0.1, 0.7, { end: 1.3, pat: TIN }); } for (const e of [0, 0.42]) b.rod(at(6.9, 7.1 + e * 0.9, 0), at(7.6, 7.1 + e * 0.9, 2.6), 0.03, 0.6, { seg: 6 }); for (let k = 1; k < 8; k++) b.rod(at(6.9 + k * 0.0875, 7.1, k * 0.325), at(6.9 + k * 0.0875, 7.48, k * 0.325), 0.018, 0.6, { seg: 5 }); }
    if (name === "BARBER") { for (let k = 0; k < 10; k++) b.rod(at(1.5, 5, 1.2 + k * 0.1), at(1.5, 5, 1.3 + k * 0.1), 0.07, k % 2 ? 0.2 : 1.1, { seg: 10 }); frame(3.4, 0, 0.9, 0.5, 1.7, 1); for (let k = 0; k < 16; k++) b.mid(s * (8 + 2 + speck(k) * 4), 0.01, z - 5.9 - speck(k, 2) * 1.2, 0.09, 0.006, 0.02, 0.1, 0, 0, k); }
    if (name === "HONEY" || name === "CHEMIST" || name === "FINCH") { const t = name === "HONEY" ? 0.8 : 0.5; frame(6.1, 0, 0.5, 0.6, 1.6, t); if (name === "FINCH") for (let k = 0; k < 4; k++) { b.rod(at(2.2 + k * 0.7, 5.6, 2.74), at(2.2 + k * 0.7, 5.6, 2.55), 0.008, 0.5, { seg: 4 }); b.lump(s * (10.2 + k * 0.7), 2.35, z - 5.6, 0.1, 0.21, 0.1, 0.5 + speck(k) * 0.2); } }
    if (name === "BOOKS") { for (const [d, u, n] of [[2.2, 1.2, 5], [6.9, 2.9, 7]]) for (let k = 0; k < n; k++) b.mid(s * (8 + d), 0.03 + k * 0.055, z - u, 0.24, 0.05, 0.18, 0.15 + speck(k, d) * 0.7, 0, 0, speck(k, u) * 0.9); for (const e of [0, 0.44]) b.rod(at(4.4 + e, 6.95, 0), at(4.4 + e, 7.4, 2.5), 0.025, 0.7, { seg: 6 }); for (let k = 1; k < 8; k++) b.rod(at(4.4, 6.95 + k * 0.056, k * 0.31), at(4.84, 6.95 + k * 0.056, k * 0.31), 0.018, 0.7, { seg: 5 }); }
    if (name === "REGAL") { q(2.5, 5.6, 3.55, 4.25, 0.005, 0.016, 0.3, CLOTH); for (const d of [2, 3.6, 5.2]) for (const u of [0.17, 7.83]) { q(d - 0.06, d + 0.06, u - 0.02, u + 0.02, 1.5, 1.75, 0.8); b.rod(at(d, u + (u < 1 ? 0.06 : -0.06), 1.72), at(d, u + (u < 1 ? 0.06 : -0.06), 1.95), 0.05, 0.9, { end: 1.9 }); } }
    }
    if (loft) { // the rooms over it
      const { u0, run, steps, d0, d1 } = FLIGHT, far = u0 + run * steps; b.rod(at(d0 - 0.03, u0 + 0.5, UP + 0.95), at(d0 - 0.03, far - 0.1, UP + 0.95), 0.03, 0.7, { seg: 7 }); b.rod(at(d0, u0 + 0.53, UP + 0.95), at(d1, u0 + 0.53, UP + 0.95), 0.03, 0.7, { seg: 7 }); for (let u = u0 + 0.55; u < far; u += 0.2) b.rod(at(d0 - 0.03, u, UP), at(d0 - 0.03, u, UP + 0.95), 0.014, 0.5, { seg: 5 }); for (let d = d0 + 0.1; d < d1; d += 0.2) b.rod(at(d, u0 + 0.53, UP), at(d, u0 + 0.53, UP + 0.95), 0.014, 0.5, { seg: 5 }); b.rod(at(d0 - 0.02, u0, 0.9), at(d0 - 0.02, far, UP + 0.72), 0.026, 0.7, { seg: 7 }); for (let k = 0; k < steps; k += 1) b.rod(at(d0 - 0.02, u0 + (k + 0.5) * run, ((k + 1) * UP) / steps), at(d0 - 0.02, u0 + (k + 0.5) * run, ((k + 0.5) * (UP - 0.18)) / steps + 0.9), 0.012, 0.5, { seg: 5 });
      q(2.4, 5.4, 2, 5.6, UP + 0.004, UP + 0.016, 0.3, CLOTH); q(2.55, 5.25, 2.15, 5.45, UP + 0.016, UP + 0.02, 0.6, CLOTH); for (const u of [2, 6]) { for (const e of [-1, 1]) for (let k = 0; k < 3; k++) b.rod(at(0.27, u + e * (0.66 + k * 0.09), UP + 0.35), at(0.27, u + e * (0.66 + k * 0.09), UP + 2.1), 0.05, 0.5 + (k % 2) * 0.1, { seg: 6, pat: CLOTH }); b.rod(at(0.27, u - 1, UP + 2.1), at(0.27, u + 1, UP + 2.1), 0.02, 0.3, { seg: 6 }); q(0.2, 0.32, u - 0.62, u + 0.62, 3.5, 3.55, 0.8, PLANK); }
      b.rod(at(3.9, 4, 5.35), at(3.9, 4, 4.85), 0.01, 0.2, { seg: 4 }); b.rod(at(3.9, 4, 4.9), at(3.9, 4, 4.68), 0.06, 0.9, { end: 4, seg: 12 });
    }
  }
}
/** All of it, built. Gives back the doors, and a lamp somebody left burning low. */
export function fitOut(scene, woodOf) {
  const shut = rooms.filter((r) => r.door[0] * r.s < 8.7), skin = surfaced({ inside: true }), insides = [], lofts = [];
  for (const r of shut) for (const up of r.up ? [false, true] : [false]) { const b = new Batch(true); furniture(b, r, up); oddments(b, r, up); const m = b.mesh(skin, { cast: !up }); scene.add(m); (up ? lofts : insides).push({ m, r }); }
  const b = new Batch(true); for (const q of boxes) if (q.kind === "floor" || q.kind === "step") { b.box(q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, 0.46, PLANK); if (q.kind === "floor") b.box(q.x0, q.x1, q.y0 - 0.004, q.y0, q.z0, q.z1, 0.7, PLASTER); else b.box(q.x0 - 0.02, q.x1 + 0.02, q.y1 - 0.03, q.y1 + 0.002, q.z0 - 0.01, q.z1 + 0.02, 0.62, PLANK); }
  scene.add(b.mesh(skin, { cast: false }));
  const open = painted(64, 32, (p) => { p.fillStyle = shade(0.92); p.fillRect(0, 0, 64, 32); p.fillStyle = shade(0.08); p.font = '700 15px "Anybody", "Arial Black", sans-serif'; p.textAlign = "center"; p.textBaseline = "middle"; p.fillText("SHUT", 32, 17); });
  const leaves = doors.map((d) => {
    const g = new T.Group(), c = new Batch(), w = d.wide, q = (u0, u1, y0, y1, f0, f1, t, p) => c.box(u0, u1, y0, y1, f0, f1, t, p), t = d.shop ? woodOf(d) : 0.5; // along x from its hinge, with its street side at -z
    const pane = d.shop ? [w / 2 - 0.38, w / 2 + 0.38, 1.15, 2.02] : null;
    if (pane) { q(0.02, pane[0], 0.02, 2.19, -0.03, 0.03, t, PLANK); q(pane[1], w - 0.02, 0.02, 2.19, -0.03, 0.03, t, PLANK); q(pane[0], pane[1], 0.02, pane[2], -0.03, 0.03, t, PLANK); q(pane[0], pane[1], pane[3], 2.19, -0.03, 0.03, t, PLANK); for (const e of [-1, 1]) { const o = e * 0.036; for (const a of [pane[0] - 0.03, pane[1]]) q(a, a + 0.03, pane[2] - 0.03, pane[3] + 0.03, o - 0.008, o + 0.008, t * 1.4); for (const a of [pane[2] - 0.03, pane[3]]) q(pane[0], pane[1], a, a + 0.03, o - 0.008, o + 0.008, t * 1.4); } }
    else q(0.02, w - 0.02, 0.02, 2.19, -0.03, 0.03, t, PLANK);
    for (const e of [-1, 1]) { for (const [u0, u1] of [[0.16, w / 2 - 0.05], [w / 2 + 0.05, w - 0.16]]) for (const [y0, y1] of pane ? [[0.2, 0.95]] : [[0.2, 0.95], [1.15, 2]]) q(u0, u1, y0, y1, e > 0 ? 0.03 : -0.042, e > 0 ? 0.042 : -0.03, t * 1.35, PLANK); c.rod([w - 0.14, 1.03, 0], [w - 0.14, 1.03, e * 0.085], 0.032, 1.3, { seg: 8 }); q(w - 0.19, w - 0.09, 0.9, 1.1, e > 0 ? 0.03 : -0.036, e > 0 ? 0.036 : -0.03, 0.9); }
    g.add(c.mesh(surfaced({ inside: true }))); let glass = null, card = null;
    if (pane) { glass = new T.Mesh(new T.PlaneGeometry(0.76, 0.87), new T.MeshLambertMaterial({ color: grey(0.05), transparent: true, opacity: 0.82, depthWrite: false })); glass.material.side = T.DoubleSide; glass.position.set(w / 2, 1.585, 0); card = new T.Mesh(new T.PlaneGeometry(0.24, 0.12), new T.MeshLambertMaterial({ map: open })); card.position.set(w / 2, 1.26, -0.035); card.rotation.y = PI; g.add(glass, card); }
    const hold = new T.Group(); if (d.along === "x") hold.position.set(d.x - w / 2, 0, d.z); else { hold.position.set(d.x, 0, d.z + (d.s > 0 ? w / 2 : -w / 2)); hold.rotation.y = d.s > 0 ? PI / 2 : -PI / 2; } // the lock's `LOCK` along from the middle
    hold.add(g); scene.add(hold); return { g, hold, glass, card, v: 0, was: false, shake: 0 };
  });
  // The lamp. There's one light between all of them, and it's wherever you are.
  const light = new T.PointLight(0xffffff, 0, 8.5, 1.3), flame = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ color: grey(1) })), halo = new T.Sprite(new T.SpriteMaterial({ map: glowing(128, 2.6), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.35 })); halo.scale.setScalar(0.55); const stand = new Batch(); stand.rod([0, -0.16, 0], [0, -0.06, 0], 0.06, 0.4, { end: 0.6 }); stand.rod([0, -0.06, 0], [0, 0.1, 0], 0.045, 1.2, { end: 0.8, seg: 8 }); const lamp = new T.Group(); lamp.add(stand.mesh(surfaced(), { cast: false }), flame, halo); lamp.visible = false; scene.add(light, lamp);
  const spotOf = (r, up) => { const f = fittings.find((o) => o.name === r.name && (up ? o.look === "table" && o.floor : o.look === "counter" && !o.floor)) ?? fittings.find((o) => o.name === r.name && o.look === "organ"); return [(f.x0 + f.x1) / 2, f.floor + f.high + 0.16, f.look === "counter" ? f.z0 + (f.z1 - f.z0) * 0.55 : (f.z0 + f.z1) / 2]; }; let lit = 0;
  return {
    leaves,
    /** Which door a hole in the wood belongs on. */
    nail(i, m) { leaves[i].g.updateWorldMatrix(true, false); leaves[i].g.attach(m); },
    rattle(i) { leaves[i].shake = 0.35; },
    tick(w, dt, calm) {
      for (const { m, r } of insides) m.visible = inSight(w, r); for (const { m, r } of lofts) m.visible = Math.hypot(w.x - r.s * 12, w.z - r.out[1]) < 30;
      leaves.forEach((one, i) => {
        if (!doors[i].shop) one.hold.visible = !w.back && Math.sign(w.x) === Math.sign(doors[i].x) && abs(w.x) > 5 && abs(w.z - doors[i].z) < 14; // only ever seen from indoors, or near enough
        const { open, way, hard } = w.doors[i], d = doors[i], turn = d.along === "x" ? way : -d.s * way, to = open ? turn * (hard ? 1.75 : 1.5) : 0;
        if (calm || (open && one.was === null)) { one.g.rotation.y = to; one.v = 0; }
        else if (open && hard) { one.v += ((to - one.g.rotation.y) * 90 - one.v * 9) * Math.min(dt, 0.03); one.g.rotation.y += one.v * Math.min(dt, 0.03); } // it hits the stop and comes back a bit
        else one.g.rotation.y += (to - one.g.rotation.y) * (1 - exp(-dt * (open ? 5 : 14)));
        if (one.shake > 0) { one.shake -= dt; if (!calm) one.g.rotation.y = one.shake > 0 ? sin(one.shake * 70) * 0.02 * one.shake * 3 : 0; }
        if (one.glass) { const g = w.place.glass.find((o) => o.leaf === i), gone = Boolean(w.broken?.[g.i]); one.glass.visible = !gone; one.card.visible = !gone; }
      });
      const up = w.y > 1.5, r = shut.find((o) => w.x > o.x0 - 1 && w.x < o.x1 + 0.5 && w.z > o.z0 && w.z < o.z1 && (!up || o.up)); lamp.visible = Boolean(r) && !w.back;
      if (r) { const [x, y, z] = spotOf(r, up); lamp.position.set(x, y, z); light.position.set(x, y + 0.25, z); }
      const inside = r && abs(w.x) > 8.1; lit += ((inside && !w.back ? 1 : 0) - lit) * (1 - exp(-dt * 6)); light.intensity = lit * (2.3 + (calm ? 0 : sin(w.time * 9) * 0.05 + sin(w.time * 23) * 0.04)); halo.material.opacity = 0.35 * lit;
    },
  };
}
