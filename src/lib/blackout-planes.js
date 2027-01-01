// What's parked on the airfield, as it's seen: the small planes, the big one, the tanker and the fire engine. Where their glass, tires and lights are comes from
// blackout-autos.js, and blackout-cars.js puts those on. Everything here is where it stands on the map.
import { CLOTH, PLANK } from "./blackout-make.js";
const { PI, cos, max, min, sin } = Math;

const ring = (b, [x, y, z], r, thick, tone) => { for (let i = 0; i < 12; i++) { const at = (k) => { const t = (k / 12) * PI * 2; return [x + cos(t) * r, y + sin(t) * r * 0.86, z + sin(t) * r * 0.4]; }; b.rod(at(i), at(i + 1), thick, tone, { seg: 5 }); } };
const wheel = (b, x, y, z, r, wide) => { b.rod([x - wide, y, z], [x + wide, y, z], r, 0.08, { seg: 12 }); b.rod([x - wide - 0.02, y, z], [x + wide + 0.02, y, z], r * 0.5, 0.6, { seg: 8 }); };
/** A small one. Up in the air nobody can see in, so there's nothing in it. */
export function smallPlane(b, x, z, way, up) {
  const p = (u) => z + way * u, tone = up ? 0.8 : 0.78, span = (u, v) => [min(p(u), p(v)), max(p(u), p(v))];
  b.rod([x, 1.15, p(-0.9)], [x, 1.15, p(1.7)], 0.54, tone, { seg: 14 }); b.rod([x, 1.15, p(-0.9)], [x, 1.42, p(-3.5)], 0.54, tone, { seg: 14, end: 0.28 }); b.rod([x, 1.15, p(1.7)], [x, 1.12, p(2.75)], 0.52, 0.45, { seg: 14, end: 0.72 }); b.rod([x, 1.12, p(2.75)], [x, 1.12, p(3)], 0.13, 1, { seg: 10, end: 0.2 });
  for (const s of [-1, 1]) b.rod([x + s * 0.3, 0.86, p(2.72)], [x + s * 0.3, 0.86, p(2.78)], 0.09, 0.06, { seg: 8 }); // where it breathes in
  if (up) { b.box(x - 0.44, x + 0.44, 1.5, 2.06, ...span(-0.7, 1.2), 0.08); for (const s of [-1, 1]) for (const u of [-0.7, 0.25, 1.2]) b.box(x + s * 0.42, x + s * 0.47, 1.5, 2.06, p(u) - 0.04, p(u) + 0.04, tone); } else {
    // The cabin: a sill, what holds the wing up, two seats, and a stick to hold.
    b.box(x - 0.4, x + 0.4, 1.46, 1.535, ...span(-1, 1.35), 0.09);
    for (const s of [-1, 1]) { const at = x + s * 0.45; b.box(at - 0.04, at + 0.04, 1.4, 1.54, ...span(-1.1, 1.5), tone); for (const [u, v] of [[1.5, 1.0], [0.23, 0.23], [-1.1, -0.78]]) b.rod([at, 1.5, p(u)], [at, 2.08, p(v)], 0.035, tone, { seg: 6 });
      const c = x + s * 0.2; b.box(c - 0.15, c + 0.15, 1.52, 1.62, ...span(-0.15, 0.25), 0.3, CLOTH); b.mid(c, 1.76, p(-0.2), 0.3, 0.36, 0.07, 0.34, CLOTH, way * 0.16); }
    b.box(x - 0.38, x + 0.38, 1.53, 1.68, ...span(1.02, 1.16), 0.14); for (let i = 0; i < 4; i++) b.rod([x - 0.24 + i * 0.16, 1.61, p(1.015)], [x - 0.24 + i * 0.16, 1.61, p(1)], 0.05, 0.85, { seg: 10 });
    for (const s of [-1, 1]) { b.rod([x + s * 0.2, 1.52, p(0.62)], [x + s * 0.2, 1.7, p(0.78)], 0.014, 0.2, { seg: 5 }); b.box(x + s * 0.2 - 0.08, x + s * 0.2 + 0.08, 1.69, 1.715, ...span(0.77, 0.8), 0.12); }
  }
  b.box(x - 5, x + 5, 2.06, 2.2, z - 0.72, z + 0.72, tone * 1.1); b.box(x - 5.02, x + 5.02, 2.09, 2.17, z - 0.8, z + 0.8, tone * 0.8); for (const s of [-1, 1]) { b.rod([x + s * 0.5, 0.85, p(0.3)], [x + s * 2.9, 2.08, p(0.3)], 0.045, 0.7, { seg: 6 }); b.box(x + s * 3.4, x + s * 4.3, 2.2, 2.21, z - 0.5, z + 0.5, 0.25); b.rod([x + s * 0.4, 0.8, p(0.95)], [x + s * 0.85, 0.32, p(0.95)], 0.05, 0.6, { seg: 6 }); if (up) wheel(b, x + s * 0.9, 0.3, p(0.95), 0.3, 0.08); }
  b.box(x - 1.5, x + 1.5, 1.42, 1.49, ...span(-3.55, -2.9), tone); b.cut([[way * -2.7, 1.45], [way * -3.3, 2.35], [way * -3.7, 2.35], [way * -3.7, 1.35]], x - 0.04, x + 0.04, z, "z", tone); if (up) wheel(b, x, 0.95, p(-3.4), 0.12, 0.04); else b.rod([x, 1.3, p(-3.25)], [x, 0.16, p(-3.4)], 0.03, 0.5, { seg: 6 });
  if (up) b.rod([x, 1.12, p(2.9)], [x, 1.12, p(2.92)], 0.95, 0.35, { seg: 14 }); else for (const s of [-1, 1]) b.mid(x + s * 0.47 * cos(0.35), 1.12 + s * 0.47 * sin(0.35), p(2.88), 0.92, 0.13, 0.035, 0.3, PLANK, 0.35 * s, 0, 0.35);
  for (const s of [-1, 1]) b.box(x + s * 0.5, x + s * 0.56, 1.05, 1.17, ...span(-1, 1.6), 0.2);
}
/** The big one, with its nose to the runway and its door left open. */
export function bigPlane(b, { x, nose, tail, engines }) {
  const y = 2.42, r = 1.24;
  b.rod([x, y, -48.4], [x, y, -41.4], r, 0.72, { seg: 18 }); b.rod([x, y, -41.4], [x, y + 0.45, tail], r, 0.72, { seg: 18, end: 0.2 }); b.rod([x, y, -48.4], [x, y - 0.12, -49.7], r, 0.7, { seg: 18, end: 0.66 }); b.rod([x, y - 0.12, -49.7], [x, y - 0.2, nose], r * 0.66, 0.3, { seg: 18, end: 0.4 });
  // The cockpit: a sill, the posts between the glass, a roof that runs back into the body, and two seats.
  b.box(x - 0.9, x + 0.9, 2.9, 3.06, -49.5, -48.1, 0.7); b.box(x - 0.84, x + 0.84, 3.05, 3.075, -49.4, -48.1, 0.06); b.cut([[-49.02, 3.58], [-48.95, 3.66], [-47.5, 3.67], [-47.5, 3.5], [-48.1, 3.56]], x - 0.92, x + 0.92, 0, "z", 0.72); b.box(x - 0.9, x + 0.9, 3.05, 3.58, -48.1, -47.9, 0.2);
  for (const s of [-1, 0, 1]) b.rod([x + s * 0.88, 3.05, -49.5], [x + s * 0.88, 3.62, -49], 0.035, 0.72, { seg: 6 }); for (const s of [-1, 1]) { b.rod([x + s * 0.89, 3.05, -48.08], [x + s * 0.89, 3.6, -48.08], 0.035, 0.72, { seg: 6 }); b.box(x + s * 0.42 - 0.2, x + s * 0.42 + 0.2, 3.08, 3.4, -48.4, -48.3, 0.36, CLOTH); ring(b, [x + s * 0.42, 3.24, -48.85], 0.12, 0.012, 0.3); }
  b.box(x - 0.8, x + 0.8, 3.07, 3.2, -49.25, -49.1, 0.12); for (let i = 0; i < 6; i++) b.rod([x - 0.6 + i * 0.24, 3.14, -49.1], [x - 0.6 + i * 0.24, 3.14, -49.085], 0.05, 0.9, { seg: 10 });
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const z = -47.2 + i * 1.12; if (s < 0 && i === 5) continue; b.box(x + s * 1.15, x + s * 1.228, y + 0.1, y + 0.58, z - 0.22, z + 0.22, 0.03); b.box(x + s * 1.19, x + s * 1.22, y + 0.06, y + 0.62, z - 0.26, z + 0.26, 0.9); } b.box(x + s * 1.2, x + s * 1.255, y - 0.28, y - 0.12, -48.4, -41.4, 0.16); }
  b.box(x - 1.27, x - 1.2, y - 0.75, y + 0.75, -41.9, -41.1, 0.05); b.box(x - 1.9, x - 1.24, y - 0.72, y + 0.76, -41.05, -40.98, 0.7); // the door's been left open
  b.box(x - 13, x + 13, 2.4, 2.62, -45.3, -43.1, 0.78); b.box(x - 8, x + 8, 2.36, 2.66, -45.75, -42.85, 0.72); for (const s of [-1, 1]) { b.rod([x + s * 13, 2.51, -45.2], [x + s * 13, 2.51, -43.2], 0.13, 0.9, { seg: 6 }); b.box(x + s * 9, x + s * 12.6, 2.62, 2.64, -43.6, -43.1, 0.45); }
  for (const e of engines) { b.rod([e, y, -47.4], [e, y, -45], 0.62, 0.6, { seg: 16 }); b.rod([e, y, -45], [e, y + 0.02, -42.9], 0.62, 0.6, { seg: 16, end: 0.3 }); b.rod([e, y, -47.5], [e, y, -47.38], 0.54, 0.08, { seg: 16 }); b.rod([e, y, -47.4], [e, y, -47.95], 0.17, 0.95, { seg: 10, end: 0.2 }); for (let i = 0; i < 9; i++) { const a = (i * PI * 2) / 9; b.rod([e + cos(a) * 0.2, y + sin(a) * 0.2, -47.52], [e + cos(a) * 0.48, y + sin(a) * 0.48, -47.52], 0.06, 0.3, { seg: 6 }); } for (let k = 0; k < 3; k++) { const a = PI / 2 + (k * PI * 2) / 3; b.mid(e + cos(a) * 0.62, y + sin(a) * 0.62, -47.72, 1.2, 0.17, 0.05, 0.28, 0, 0, 0, a); } for (const s of [-1, 1]) b.rod([e + s * 0.32, 0.57, -44.65], [e + s * 0.2, 2, -44.6], 0.06, 0.8, { seg: 6 }); }
  b.rod([x, 0.5, -48.65], [x, 1.5, -48.6], 0.08, 0.8, { seg: 6 });
  b.box(x - 4.2, x + 4.2, 2.92, 3.04, -37.5, -36.1, 0.76); b.cut([[-38.6, 3], [-36.9, 5.7], [-35.7, 5.7], [-35.6, 2.8]], x - 0.09, x + 0.09, 0, "z", 0.76); b.cut([[-37.25, 4.6], [-36.95, 5.1], [-35.72, 5.1], [-35.7, 4.6]], x - 0.1, x + 0.1, 0, "z", 0.25);
}
/** A cab you can see into. `at(a)` is how far along it is, from the front, and `edge` its outline as [a, y], from the foot of the screen back: [screen, top, top at the back]. */
function cab(b, x0, x1, at, { low, sill, screen, top, back, tone }) {
  const cut = (pts, c0, c1, t, pat) => b.cut(pts.map(([a, y]) => [at(a), y]), c0, c1, 0, "z", t, pat), [[s0, y0], [s1, y1]] = screen;
  cut([[0.02, low], [0.02, sill - 0.14], [s0 - 0.06, sill - 0.02], [back, sill - 0.02], [back, low]], x0 + 0.06, x1 - 0.06, tone); cut([[s0, sill - 0.01], [s0, sill], [back - 0.08, sill], [back - 0.08, sill - 0.01]], x0 + 0.1, x1 - 0.1, 0.07);
  cut([[s1 - 0.02, y1 - 0.02], [s1 + 0.04, top], [back, top], [back, y1 - 0.02]], x0 + 0.05, x1 - 0.05, tone * 1.1); cut([[back - 0.08, sill - 0.02], [back - 0.08, top], [back, top], [back, sill - 0.02]], x0 + 0.06, x1 - 0.06, tone);
  for (const c of [x0 + 0.06, x1 - 0.13]) { cut([[s0 - 0.03, y0 - 0.04], [s1 - 0.03, y1], [s1 + 0.1, y1], [s0 + 0.25, y0 - 0.04]], c, c + 0.07, tone); cut([[s0, sill - 0.1], [s0, sill], [back, sill], [back, sill - 0.1]], c, c + 0.07, tone); cut([[back - 0.32, sill], [back - 0.32, y1], [back, y1], [back, sill]], c, c + 0.07, tone); }
  for (const c of [x0 + 0.24, x1 - 0.24 - 0.7]) { b.box(c, c + 0.7, sill - 0.01, sill + 0.06, min(at(back - 0.6), at(back - 0.12)), max(at(back - 0.6), at(back - 0.12)), 0.3, CLOTH); b.box(c, c + 0.7, sill + 0.05, sill + 0.46, min(at(back - 0.2), at(back - 0.11)), max(at(back - 0.2), at(back - 0.11)), 0.34, CLOTH); }
  ring(b, [x0 + 0.6, sill + 0.16, at(s1 + 0.14)], 0.17, 0.014, 0.12);
}
const FLAT = (b, x, lights, y, z, d) => { for (const s of [-1, 1]) b.rod([x + s * lights, y, z + d * 0.02], [x + s * lights, y, z - d * 0.02], 0.17, 0.75, { seg: 12 }); };
/** The tanker: a cab, and a tank behind it with a strap round it every so often. */
function bowser(b, { x0, x1, z0, tone }) {
  const x = (x0 + x1) / 2, at = (a) => z0 + a; b.rod([x, 1.62, -57.1], [x, 1.62, -53.3], 1.02, 0.62, { seg: 20 }); for (const z of [-57, -55.8, -54.6, -53.45]) b.rod([x, 1.62, z], [x, 1.62, z + 0.08], 1.05, 0.4, { seg: 20 });
  b.box(x0 + 0.3, x1 - 0.3, 0.55, 0.72, -59.4, -53.2, 0.22); b.rod([x, 2.5, -55.2], [x, 2.72, -55.2], 0.22, 0.5, { seg: 10 }); cab(b, x0, x1, at, { low: 0.45, sill: 1.5, screen: [[0.72, 1.5], [0.88, 2.24]], top: 2.4, back: 2.15, tone });
  b.box(x - 0.55, x + 0.55, 0.62, 1.2, z0 - 0.01, z0 + 0.05, 0.1); for (let i = 0; i < 6; i++) b.box(x - 0.55, x + 0.55, 0.66 + i * 0.09, 0.69 + i * 0.09, z0 - 0.03, z0, 0.75); b.box(x0 + 0.05, x1 - 0.05, 0.4, 0.55, z0 - 0.08, z0 + 0.04, 0.85); FLAT(b, x, 0.8, 0.95, z0, 1);
  for (const s of [-1, 1]) { b.box(x + s * 1.02, x + s * 1.12, 0.7, 0.95, -57, -53.4, 0.75); for (const z of [-58.5, -55, -54]) b.rod([x + s * 0.72, 0.5, z], [x + s * 1.1, 0.5, z], 0.52, 0.05, { seg: 14 }); b.rod([x + s * 0.5, 0.8, -53.3], [x + s * 0.5, 0.8, -53.12], 0.1, 0.9, { seg: 10 }); }
}
/** The fire engine, with its ladder on top and its bell. It looks out of the shed, so its front is its near end. */
function engine(b, { x0, x1, z0, z1, tone }) {
  const m = (x0 + x1) / 2, at = (a) => z1 - a; b.box(x0 + 0.02, x1 - 0.02, 0.5, 1.5, z0, at(1.3), tone); b.box(x0 + 0.1, x1 - 0.1, 1.5, 1.95, z0 + 0.2, at(1.55), 0.25); cab(b, x0, x1, at, { low: 0.45, sill: 1.55, screen: [[0.5, 1.55], [0.68, 2.2]], top: 2.32, back: 1.5, tone: tone * 1.1 });
  b.box(m - 0.5, m + 0.5, 0.62, 1.25, z1 - 0.05, z1 + 0.01, 0.1); for (let i = 0; i < 7; i++) b.box(m - 0.47 + i * 0.145, m - 0.43 + i * 0.145, 0.64, 1.23, z1, z1 + 0.03, 0.85); b.box(x0 + 0.05, x1 - 0.05, 0.38, 0.52, z1 - 0.04, z1 + 0.1, 0.95); FLAT(b, m, 0.7, 0.95, z1, -1);
  for (const s of [-1, 1]) { b.rod([m + s * 0.3, 2.42, z0 - 0.3], [m + s * 0.3, 2.42, at(1.3)], 0.05, 0.9, { seg: 6 }); b.box(m + s * 1.07, m + s * 1.12, 0.7, 1.3, z0 + 0.4, at(1.8), 0.7); for (let i = 1; i < 4; i++) b.box(m + s * 1.11, m + s * 1.13, 0.72, 1.28, z0 + 0.4 + i * 0.8, z0 + 0.43 + i * 0.8, 0.2); for (const a of [0.8, 4.2]) b.rod([m + s * 0.72, 0.5, at(a)], [m + s * 1.11, 0.5, at(a)], 0.52, 0.05, { seg: 14 }); }
  for (let i = 0; i < 9; i++) b.rod([m - 0.3, 2.42, z0 - 0.2 + i * 0.46], [m + 0.3, 2.42, z0 - 0.2 + i * 0.46], 0.03, 0.9, { seg: 5 }); b.rod([m + 0.8, 1.5, at(0.28)], [m + 0.8, 1.72, at(0.28)], 0.02, 0.8, { seg: 5 }); b.rod([m + 0.8, 1.72, at(0.28)], [m + 0.8, 1.58, at(0.28)], 0.05, 1.1, { seg: 10, end: 1.9 });
}
/** The snowplough. The blade's on the map by itself, in front. */
function plough(b, { x0, x1, z0, tone }) {
  const x = (x0 + x1) / 2, at = (a) => z0 + a; b.box(x0 + 0.1, x1 - 0.1, 0.5, 0.75, at(0), at(6.4), 0.25); b.cut([[at(0.06), 0.7], [at(0.06), 1.45], [at(1), 1.58], [at(1), 0.7]], x0 + 0.04, x1 - 0.04, 0, "z", tone);
  cab(b, x0, x1, (a) => at(a + 1), { low: 0.7, sill: 1.6, screen: [[0.12, 1.6], [0.36, 2.52]], top: 2.68, back: 1.75, tone }); b.box(x0 + 0.1, x1 - 0.1, 2.68, 2.74, at(1.5), at(1.76), 1.5); b.box(x0 + 0.1, x1 - 0.1, 2.68, 2.74, at(2.06), at(2.7), 1.5);
  for (let i = 0; i < 7; i++) b.box(x - 0.45, x + 0.45, 0.8 + i * 0.08, 0.84 + i * 0.08, at(0.02), at(0.06), 0.14); for (const s of [-1, 1]) { b.rod([x + s * 0.7, 1.15, at(0.1)], [x + s * 0.7, 1.15, at(0.05)], 0.17, 0.75, { seg: 12 }); for (const a of [1.2, 4.5, 5.6]) b.rod([x + s * 0.68, 0.5, at(a)], [x + s * 1, 0.5, at(a)], 0.56, 0.05, { seg: 14 }); b.box(x + s * 0.98, x + s * 1.04, 0.75, 1.45, at(1.9), at(1.93), 0.2); }
  // What it throws: a bed of grit, with the sides slatted, and snow on the top of it.
  b.box(x0, x1, 0.8, 0.9, at(2.9), at(6.4), 0.3); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.box(x + s * 0.97, x + s * 1.02, 0.92 + i * 0.2, 1.08 + i * 0.2, at(2.9), at(6.4), 0.44, PLANK); for (const a of [2.9, 6.36]) b.box(x0 + 0.03, x1 - 0.03, 0.9, 1.9, at(a), at(a + 0.04), 0.44, PLANK); for (const a of [2.95, 4.6, 6.3]) for (const s of [-1, 1]) b.box(x + s * 1.02 - 0.03, x + s * 1.02 + 0.03, 0.8, 1.95, at(a), at(a + 0.08), 0.25);
  b.box(x0 + 0.06, x1 - 0.06, 0.9, 1.72, at(2.95), at(6.35), 0.34); b.rod([x - 0.2, 1.6, at(4.5)], [x - 0.2, 1.98, at(4.5)], 0.8, 1.45, { seg: 9, end: 0.3, flat: 1 }); b.rod([x, 2.66, at(1.9)], [x, 2.76, at(1.9)], 0.1, 0.3, { seg: 10 });
}
/** Whichever of them this is, drawn where it stands. */
export const PARKED = { plane: (b, one) => smallPlane(b, one.x, one.z, one.flip ? 1 : -1), liner: (b, one) => bigPlane(b, { x: one.x, nose: -50.4, tail: -35.6, engines: [one.x - 5.6, one.x + 5.6] }), bowser, engine, plough };
