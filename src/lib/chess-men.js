// The chessmen: turned wood, each drawn from its outline at whatever size the board is, so its lines are always whole
// pixels. White is pale with a dark edge, and Black is dark with the light on its left. No React.
import { opaque } from "./joinery.js";

export const MEN = ["p", "r", "n", "b", "q", "k"];
const INK = 13;
/** How tall each stands, against a square, and its outline: [how far up, half its width], both against its height. */
const TALL = { p: 0.7, r: 0.78, n: 0.88, b: 0.9, q: 0.92, k: 0.94 };
const FOOT = [[0, 0.32], [0.09, 0.32], [0.1, 0.25], [0.15, 0.23]];
const TURNED = {
  p: [...FOOT, [0.3, 0.12], [0.48, 0.11], [0.5, 0.2], [0.55, 0.2], [0.57, 0.1], [0.61, 0.17], [0.68, 0.225], [0.8, 0.235], [0.91, 0.18], [1, 0.05]],
  r: [...FOOT, [0.24, 0.17], [0.6, 0.15], [0.64, 0.24], [0.68, 0.26], [1, 0.26]],
  n: FOOT.map(([up, wide]) => [up, wide * 0.94]),
  b: [...FOOT, [0.28, 0.11], [0.48, 0.09], [0.5, 0.17], [0.54, 0.17], [0.56, 0.09], [0.62, 0.15], [0.7, 0.175], [0.8, 0.13], [0.89, 0.04], [0.9, 0.065], [0.97, 0.065], [1, 0.03]],
  q: [...FOOT, [0.28, 0.12], [0.5, 0.09], [0.52, 0.17], [0.56, 0.17], [0.58, 0.1], [0.68, 0.13], [0.8, 0.2], [0.9, 0.23]],
  k: [...FOOT, [0.28, 0.13], [0.48, 0.1], [0.5, 0.18], [0.54, 0.18], [0.56, 0.11], [0.62, 0.13], [0.76, 0.19], [0.8, 0.19], [0.84, 0.07]],
};
/** The knight above its foot, the cover's: ears up, nose to the right. */
const HORSE = [[-0.2, 0.15], [-0.27, 0.36], [-0.27, 0.58], [-0.2, 0.76], [-0.08, 0.88], [-0.07, 1], [0.03, 0.92], [0.15, 0.78], [0.27, 0.62], [0.3, 0.5], [0.23, 0.43], [0.08, 0.5], [0.03, 0.47], [0.13, 0.33], [0.2, 0.15]];

const within = (points, x, y) => { let inside = false; for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) { const [[a, b], [c, d]] = [points[i], points[j]]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside; } return inside; };
const widthAt = (outline, up) => { for (let i = 1; i < outline.length; i += 1) { const [[a, r], [b, s]] = [outline[i - 1], outline[i]]; if (up <= b) return b === a ? s : r + ((s - r) * (up - a)) / (b - a); } return 0; };

/** Whether a man of this `type` is there, `x` from the middle and `up` from the foot, both against its height. */
function solid(type, x, up, line) {
  if (type === "n" && up > 0.15) return within(HORSE, x, up);
  if (type === "r" && up > 0.84) return Math.abs(x) < 0.26 && (Math.abs(x) < 0.065 || Math.abs(x) > 0.145);
  if (type === "q" && line > 0.035 && up > 0.66) { // small, three tall points are plainer than four
    const peak = Math.min(...[-0.27, 0, 0.27].map((at) => Math.abs(x - at)));
    return Math.abs(x) < 0.31 && up < 0.76 + Math.max(0, 0.24 - peak * 2.4);
  }
  if (type === "q" && up > 0.8) { const peak = Math.min(...[-0.24, -0.08, 0.08, 0.24].map((at) => Math.abs(x - at))); return Math.abs(x) <= 0.27 && up < 0.8 + (up < 0.86 ? 0.06 : 0) + Math.max(0, 0.2 - peak * 2.2); }
  if (type === "k" && up > 0.82) return Math.abs(x) < Math.max(0.035, line * 0.8) || (up > 0.89 && up < 0.89 + Math.max(0.05, line * 1.6) && Math.abs(x) < 0.12);
  return Math.abs(x) <= widthAt(TURNED[type], up);
}

const STOUT = 1.12; // a little wider than turned wood would be, to tell apart when they're small
/** How big the picture of a man is, for squares `size` across. */
export const manBox = (size) => ({ w: size, h: size });

/** Draws one, standing on the bottom of its picture. What isn't it is left clear. */
export function drawMan(type, color, size) {
  const { w, h } = manBox(size), picture = new Uint32Array(w * h), tall = Math.max(8, Math.round(size * TALL[type])), foot = h - 1 - Math.max(1, Math.round(size * 0.04)), mid = (w - 1) / 2, white = color === "w";
  const is = (x, y) => { const up = (foot - y + 0.5) / tall; return up > 0 && up <= 1 && x >= 0 && x < w && solid(type, (x - mid) / tall / STOUT, up, 1 / tall); };
  for (let y = 0; y < h; y += 1) {
    let from = 0, to = w - 1;
    while (from < w && !is(from, y)) from += 1;
    while (to >= 0 && !is(to, y)) to -= 1;
    for (let x = from; x <= to; x += 1) {
      if (!is(x, y)) continue;
      const edge = !is(x - 1, y) || !is(x + 1, y) || !is(x, y - 1) || !is(x, y + 1), side = to > from ? (x - from) / (to - from) : 0.5;
      const ring = is(x, y - 1) && !edge && (!is(x - 1, y - 1) || !is(x + 1, y - 1) || !is(x - 1, y + 1) || !is(x + 1, y + 1));
      let gray = white ? (edge ? INK : side > 0.72 ? 163 : side > 0.56 ? 204 : 247) : edge ? INK : side < 0.2 ? 122 : side < 0.36 ? 62 : 30;
      if (!edge && ring) gray = white ? 204 : 52;
      if (!white && edge && !is(x - 1, y) && is(x + 1, y)) gray = 163;
      picture[y * w + x] = opaque(gray);
    }
  }
  const at = (x, up) => { const a = Math.round(mid + x * tall * STOUT), b = Math.round(foot - up * tall); return b >= 0 && b < h && a >= 0 && a < w ? b * w + a : -1; }, cut = opaque(white ? INK : 232);
  const mark = (x, up) => { const spot = at(x, up); if (spot >= 0) picture[spot] = cut; };
  if (type === "n") { mark(0.05, 0.74); if (size > 26) { mark(0.05 + 1 / tall, 0.74); mark(0.05, 0.74 - 1 / tall); for (let i = 0; i < 4; i += 1) for (let j = 0; j < Math.max(2, size * 0.09); j += 1) picture[at(-0.21 + j / tall, 0.72 - i * 0.12)] = opaque(white ? 122 : 122); } }
  if (type === "b") for (let i = 0; i < Math.max(2, size * 0.13); i += 1) mark(0.02 + (i * 0.7) / tall, 0.7 + i / tall);
  return picture;
}
/** Every man on one sheet, White above Black, for squares `size` across. */
export function menSheet(size) {
  const { w, h } = manBox(size), sheet = new Uint32Array(w * 6 * h * 2);
  ["w", "b"].forEach((color, row) => MEN.forEach((type, column) => { const man = drawMan(type, color, size); for (let y = 0; y < h; y += 1) sheet.set(man.subarray(y * w, (y + 1) * w), (row * h + y) * w * 6 + column * w); }));
  return { w: w * 6, h: h * 2, pixels: sheet };
}

const AWAY = { r: [[0, 1], [0, -1], [1, 0], [-1, 0]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] };
AWAY.q = [...AWAY.r, ...AWAY.b]; AWAY.k = AWAY.q;
/** How one goes, on five squares by five with it in the middle: where it can go, and for a pawn where it takes, as [across, down]. */
export function waysOf(type) {
  if (type === "p") return { goes: [[0, -1], [0, -2]], takes: [[-1, -1], [1, -1]] };
  return { goes: AWAY[type].flatMap(([x, y]) => (type === "n" || type === "k" ? [[x, y]] : [[x, y], [x * 2, y * 2]])), takes: [] };
}

const colorOf = (piece) => (piece === piece.toUpperCase() ? "w" : "b");
/** Which man is on every square after each move, so each keeps being the same one: its number is the square it began on. */
export function followMen(positions) {
  const walk = [positions[0].board.map((piece, square) => (piece ? square : null))];
  for (let i = 1; i < positions.length; i += 1) {
    const [before, after, was] = [positions[i - 1].board, positions[i].board, walk[i - 1]], left = before.flatMap((piece, square) => (piece && after[square] !== piece ? [square] : []));
    walk.push(after.map((piece, square) => {
      if (!piece) return null;
      if (piece === before[square]) return was[square];
      const mine = left.filter((from) => colorOf(before[from]) === colorOf(piece)), from = mine.find((one) => before[one] === piece) ?? mine[0];
      return was[from];
    }));
  }
  return walk;
}
