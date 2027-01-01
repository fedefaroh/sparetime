// What's picked in the orchard and what it's picked into: an apple, and a slatted crate that comes apart a board at a time.
import * as T from "three";
import { PLANK } from "./blackout-make.js";
const { abs, min } = Math;
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const M = new T.Matrix4(), skin = new T.SphereGeometry(1, 8, 4); skin.setAttribute("normal", skin.attributes.position.clone()); // few corners, and lit as though it had none

/** One apple, by its middle. */
export const apple = (b, x, y, z, r, tone) => b.put(skin, M.makeScale(r, r * 0.9, r).setPosition(x, y, z), tone);
/** Something round on a tree, no finer than it needs to be. */
export const knob = (b, x, y, z, w, h, d, tone, pat) => b.put(skin, M.makeScale(w, h, d).setPosition(x, y, z), tone, pat);
/** A layer of them, filling a space. `y` is how high they come. */
export function layer(b, x0, x1, z0, z1, y, gap = 0.135) {
  const nx = Math.max(1, Math.floor((x1 - x0) / gap)), nz = Math.max(1, Math.floor((z1 - z0) / gap));
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const s = speck(i + x0 * 9, k + z0 * 7), r = gap * (0.46 + s * 0.08); apple(b, x0 + ((i + 0.5 + (speck(k, i + x0) - 0.5) * 0.3) * (x1 - x0)) / nx, y - r + (s - 0.5) * 0.05, z0 + ((k + 0.5 + (speck(i, k + z0) - 0.5) * 0.3) * (z1 - z0)) / nz, r, 0.4 + speck(k * 7, i + z0) * 0.55); }
}
/** Which side of a crate a shot went in by: [1 if that's up and down the orchard, which end of it, how far along it was]. */
export function sideOf([x0, x1, , , z0, z1], at) {
  const [[, along, end]] = [[abs(at[0] - x0), 0, 0], [abs(at[0] - x1), 0, 1], [abs(at[2] - z0), 1, 0], [abs(at[2] - z1), 1, 1]].sort((a, b) => a[0] - b[0]);
  return [along, end, along ? at[0] : at[2]];
}
const ROWS = 3;
/** A crate, with every shot there's been in it. Each breaks a board and the last takes the side out, so half of what was in it is on the ground. */
export function crate(b, g, one) {
  const [x0, x1, y0, y1, z0, z1] = g.draw, h = (y1 - y0) / ROWS, hits = (one?.at ?? []).map((at) => ({ side: sideOf(g.draw, at), row: min(ROWS - 1, Math.max(0, Math.floor((at[1] - y0) / h))) })), gone = one?.down ? hits.at(-1).side : null, seed = x0 * 3 + y0 * 7 + z0;
  for (const x of [x0, x1 - 0.075]) for (const z of [z0, z1 - 0.075]) b.box(x, x + 0.075, y0, y1, z, z + 0.075, g.tone * 1.35, PLANK);
  const full = gone ? y0 + (y1 - y0) * 0.5 : y1 - 0.045; b.box(x0 + 0.05, x1 - 0.05, y0 + 0.01, full - 0.09, z0 + 0.05, z1 - 0.05, 0.2); if (g.top || gone) layer(b, x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05, full); // what's in it
  for (const along of [0, 1]) for (const end of [0, 1]) {
    const from = along ? x0 : z0, to = along ? x1 : z1, flat = along ? (end ? z1 - 0.026 : z0) : end ? x1 - 0.026 : x0, out = end ? 1 : -1, open = gone && gone[0] === along && gone[1] === end;
    const board = (a, c, y, tip, off = 0) => { const mid = (a + c) / 2, deep = flat + 0.013 + off; if (along) b.mid(mid, y, deep, c - a, h - 0.05, 0.026, g.tone * (1.1 + speck(seed, y * 9 + end) * 0.35), PLANK, 0, 0, tip); else b.mid(deep, y, mid, 0.026, h - 0.05, c - a, g.tone * (1.1 + speck(seed, y * 9 + end + 3) * 0.35), PLANK, tip, 0, 0); };
    for (let r = 0; r < ROWS; r++) {
      const y = y0 + h * (r + 0.5), hit = hits.find((one) => one.row === r && one.side[0] === along && one.side[1] === end), s = speck(seed + r, along * 2 + end);
      if (!hit && !open) { board(from, to, y, 0); continue; }
      const at = hit ? min(to - 0.2, Math.max(from + 0.2, hit.side[2])) : from + (to - from) * (0.3 + s * 0.4), wide = open ? 0.22 + s * 0.12 : 0.07;
      board(from, at - wide, y - 0.02, along ? -0.05 - s * 0.08 : 0.05 + s * 0.08, out * 0.02); board(at + wide, to, y - 0.03, along ? 0.06 + s * 0.06 : -0.06 - s * 0.06, out * 0.02);
      for (let k = 0; k < 4; k++) { const u = at + (k % 2 ? 1 : -1) * (wide - 0.01), v = y + (k > 1 ? 0.045 : -0.05), l = (k % 2 ? -1 : 1) * (0.05 + speck(k, seed + r) * 0.07), p = along ? [u, v, flat + 0.013] : [flat + 0.013, v, u], q = along ? [u + l, v + 0.02, flat + 0.013 + out * 0.03] : [flat + 0.013 + out * 0.03, v + 0.02, u + l]; b.rod(p, q, 0.02, 0.95, { end: 0.1, seg: 3 }); } // the pale ends of it
      if (!open) for (let k = 0; k < 3; k++) { const u = at + (k - 1) * 0.1, o = flat - out * 0.05; apple(b, along ? u : o, y + (k % 2) * 0.03, along ? o : u, 0.055, 0.5 + speck(k, seed) * 0.4); }
    }
  }
}
/** What's come out of a crate with its side gone, over the ground in front of it. */
export function spilled(b, g, one) {
  const [x0, x1, y0, , z0, z1] = g.draw, [along, end] = sideOf(g.draw, one.at.at(-1)), out = end ? 1 : -1, seed = x0 * 5 + z0 + y0 * 11, flat = along ? (end ? z1 : z0) : end ? x1 : x0, [from, to] = along ? [x0, x1] : [z0, z1], put = (u, o) => (along ? [u, flat + out * o] : [flat + out * o, u]);
  for (let i = 0; i < 30; i++) { const o = 0.06 + speck(i, seed) ** 1.7 * (1 + y0 * 0.9), u = from + (to - from) * (0.5 + (speck(i, seed + 1) - 0.5) * (0.7 + o * 0.5)), [x, z] = put(u, o); apple(b, x, 0.055 + (i < 9 ? 0.07 * speck(i, 3) : 0), z, 0.055 + speck(i, 5) * 0.012, 0.4 + speck(i, seed + 2) * 0.55); }
  for (let i = 0; i < 3; i++) { const [x, z] = put(from + (to - from) * (0.25 + i * 0.25), 0.25 + speck(i, seed + 4) * 0.5); b.mid(x, 0.03 + i * 0.012, z, along ? 0.5 : 0.11, 0.022, along ? 0.11 : 0.5, g.tone * 1.3, PLANK, 0, (speck(i, seed + 6) - 0.5) * 1.8, 0); }
}
