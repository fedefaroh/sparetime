// A road from the Road Maker, from above at night: the land it goes through, the road in its own light, and along the
// foot of it how it climbs. No React.
import { traceOf } from "./night-drive-maker.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const speck = (x, y = 0) => {
  let h = Math.imul((x | 0) ^ Math.imul(y | 0, 668265263), 374761393);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const STRIP = 26; // rows at the foot, for the climb
const LAID = { tar: 0.62, cobbles: 0.56, gravel: 0.54, dirt: 0.48 };

/** How the map fits a picture this big: { scale: pixels to a metre, x, z: what's in the middle }. `about` is a piece to come in close to. */
export function frameOf({ points }, width, height, about = null) {
  const near = about === null ? points : points.filter(({ piece }) => piece === about);
  const [xs, zs] = [near.map(({ x }) => x), near.map(({ z }) => z)];
  const [left, right, low, high] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const space = about === null ? 36 : 130; // metres of land round it
  const scale = Math.min(width / (right - left + space * 2), (height - STRIP) / (high - low + space * 2), 1.1);
  return { scale, x: (left + right) / 2, z: (low + high) / 2 };
}
/** From the map to the picture, and back. */
export const toPicture = ({ scale, x, z }, width, height) => (px, pz) => [width / 2 + (px - x) * scale, (height - STRIP) / 2 - (pz - z) * scale];
export const toMap = ({ scale, x, z }, width, height) => (column, row) => [x + (column - width / 2) / scale, z - (row - (height - STRIP) / 2) / scale];

/** The same map with the road over to the left, where there's room to spare beside it. */
export function toOneSide({ points }, frame, width) {
  const across = points.map(({ x }) => x);
  const spare = (width - (Math.max(...across) - Math.min(...across)) * frame.scale) / 2 - 14;
  return { ...frame, x: frame.x + Math.max(0, spare) / frame.scale };
}
/** Where to pin something `w` by `h` on the map so it hides the least of the road: [left, top], clear of the climb along the foot. */
export function clearSpot({ points }, frame, width, height, w, h) {
  const put = toPicture(frame, width, height);
  const road = points.map(({ x, z }) => put(x, z));
  const [edge, near] = [8, 7];
  const [right, low] = [Math.max(edge, width - w - edge), Math.max(edge, height - STRIP - h - edge)];
  let [best, least] = [[edge, edge], Infinity];
  for (const down of [1, 0, 0.5, 0.25, 0.75]) for (const over of [0, 1, 0.5, 0.25, 0.75]) {
    const [left, top] = [edge + (right - edge) * over, edge + (low - edge) * down];
    const hidden = road.filter(([x, y]) => x > left - near && x < left + w + near && y > top - near && y < top + h + near).length;
    if (hidden < least) [best, least] = [[left, top], hidden];
  }
  return best;
}

/** Which piece is at a place in the picture, or null: on the map, or on the climb along its foot. */
export function pieceAt(trace, frame, width, height, column, row, reach = 12) {
  if (row > height - STRIP) return trace.points.findLast(({ at }) => at <= (clamp((column - 4) / (width - 8)) * trace.long))?.piece ?? null;
  const put = toPicture(frame, width, height);
  let [near, best] = [reach, null];
  for (const { x, z, piece } of trace.points) {
    const [px, py] = put(x, z);
    const away = Math.hypot(px - column, py - row);
    if (away < near) [near, best] = [away, piece];
  }
  return best;
}

/** `chosen` is the piece being worked on, or null for just the map, and `thing` which of the things beside it is. */
export function drawMap(p, plan, { frame = null, chosen = null, thing = null } = {}) {
  const { width, height } = p;
  const trace = traceOf(plan);
  const { points, ends, meets, long } = trace;
  const view = frame ?? frameOf(trace, width, height);
  const { scale } = view;
  const [put, back] = [toPicture(view, width, height), toMap(view, width, height)];
  const floor = height - STRIP;
  // Fields with hedges between them, hardly there.
  for (let row = 0; row < floor; row += 1) for (let column = 0; column < width; column += 1) {
    const [x, z] = back(column, row);
    const [a, b] = [(x + Math.sin(z / 97) * 26) / 92, (z + Math.sin(x / 113) * 34) / 118];
    const [m, n] = [Math.floor(a), Math.floor(b)];
    const edge = Math.min((a - m) * 92, (b - n) * 118) * scale;
    p.level[row * width + column] = 0.085 + speck(m, n) * 0.035 + (edge < 1 ? 0.05 : 0) + speck(Math.floor(x / 9), Math.floor(z / 9)) * 0.012;
  }
  const count = points.length - 1;
  const way = (i) => { const [one, other] = [points[Math.max(0, i - 1)], points[Math.min(count, i + 1)]]; const far = Math.hypot(other.x - one.x, other.z - one.z) || 1; return [(other.x - one.x) / far, (other.z - one.z) / far]; };
  const beside = (i, out) => { const [dx, dz] = way(i); return put(points[i].x + dz * out, points[i].z - dx * out); };
  const band = (i, near, far, value) => p.shape([beside(i, near), beside(i + 1, near), beside(i + 1, far), beside(i, far)], value, floor);
  const each = (draw) => { for (let i = 0; i < count; i += 1) draw(i, plan.pieces[points[i].piece]); };
  // The sea and the lake first, for everything else to stand on.
  const waves = (column, row) => { const [x, z] = back(column, row); return 0.23 + (speck(Math.floor(z / 9 * Math.max(1, scale * 3)), Math.floor(x / 26)) > 0.78 ? 0.13 : 0); };
  for (const { things, id } of plan.pieces) for (const { kind, at, out } of things) if (kind === "lake") {
    const i = clamp(points.findIndex((point) => point.at >= ends[plan.pieces.findIndex((piece) => piece.id === id)].at + at), 0, count);
    const [cx, cy] = beside(i, out);
    for (let row = Math.floor(cy - 200 * scale); row < Math.min(floor, cy + 200 * scale); row += 1) for (let column = Math.floor(cx - 260 * scale); column < cx + 260 * scale; column += 1) if (Math.hypot((column - cx) / 250, (row - cy) / 185) / scale + Math.sin(Math.atan2(row - cy, column - cx) * 3) * 0.1 < 0.95) p.set(column, row, waves(column, row));
  }
  each((i, piece) => { for (const side of [-1, 1]) if ((side > 0 ? piece.right : piece.left) === "sea") band(i, side * 7, side * 120, waves); });
  each((i, piece) => {
    for (const side of [-1, 1]) {
      const lie = side > 0 ? piece.right : piece.left;
      const own = i * 2 + (side > 0 ? 1 : 0);
      const dot = (out, size, tone) => { const [x, y] = beside(i, side * out); if (y < floor - 1) p.rect(x - size / 2, y - size / 2, size, size, tone, floor); };
      const tick = (from, to, tone) => { const [[ax, ay], [bx, by]] = [beside(i, side * from), beside(i, side * to)]; if (Math.max(ay, by) < floor) p.line(ax, ay, bx, by, tone); };
      if (piece.side === "field") band(i, side * 5, side * 24, 0.2 + speck(i >> 1, side) * 0.03);
      if (lie === "drop" && piece.side !== "bridge" && i % 2 === 0) tick(9, 9 + 9 + speck(own) * 10, 0.27);
      if (lie === "rock") tick(8, 15, 0.46);
      if (lie === "turf" && i % 2) tick(8, 13, 0.32);
      if (piece.side === "wood") for (let k = 0; k < 4; k += 1) {
        const out = 13 + k * 12 + speck(own, k) * 9;
        if (speck(own, k + 9) > 0.18 + k * 0.12) dot(out, Math.max(2, 5.5 * scale), 0.2 + speck(own, k + 20) * 0.2);
      }
      if (piece.side === "moor" && speck(own, 3) > 0.4) dot(14 + speck(own, 4) * 40, 1, 0.3);
      if (piece.side === "wall" && i % 2) dot(9, 1, 0.42);
      if ((piece.side === "houses" && i % 3 === 1) || piece.side === "street") {
        dot(piece.side === "street" ? 13 : 16, Math.max(3, 9 * scale), 0.34 + speck(own, 6) * 0.14);
        if (speck(own, 7) > 0.45) dot(piece.side === "street" ? 13 : 16, 1, 0.95);
      }
    }
  });
  // The road: dark at its edges, so it stands out from whatever it goes through.
  const half = Math.max(1.5, 4.6 * scale);
  const stroke = (i, wide, value) => {
    const [[ax, ay], [bx, by]] = [put(points[i].x, points[i].z), put(points[i + 1].x, points[i + 1].z)];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let k = 0; k <= steps; k += 1) {
      const [x, y] = [ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps];
      if (y < floor - wide) p.disc(x, y, wide, value);
    }
  };
  each((i) => stroke(i, half + 1.4, 0.02));
  each((i, piece) => { if (points[i].piece !== chosen) stroke(i, half, piece.laid === "gravel" && i % 2 ? LAID.gravel * 0.72 : piece.laid === "cobbles" && i % 2 ? 0.42 : LAID[piece.laid]); });
  each((i, piece) => { if (piece.side === "bridge") for (const side of [-1, 1]) { const [[ax, ay], [bx, by]] = [beside(i, (side * (half + 1.6)) / scale), beside(i + 1, (side * (half + 1.6)) / scale)]; if (Math.max(ay, by) < floor) p.line(ax, ay, bx, by, 0.8); } });
  if (chosen !== null) each((i) => { if (points[i].piece === chosen) stroke(i, half + 0.6, 1); });
  // Where the ends still have to meet.
  const square = ([x, y], size, tone) => { if (y > size && y < floor - size) { p.rect(x - size / 2 - 1, y - size / 2 - 1, size + 2, size + 2, 0.02, floor); p.rect(x - size / 2, y - size / 2, size, size, tone, floor); } };
  const [first, last] = [put(points[0].x, points[0].z), put(points[count].x, points[count].z)];
  if (!meets) {
    const steps = Math.floor(Math.hypot(last[0] - first[0], last[1] - first[1]) / 5);
    for (let k = 1; k < steps; k += 1) { const [x, y] = [last[0] + ((first[0] - last[0]) * k) / steps, last[1] + ((first[1] - last[1]) * k) / steps]; if (y < floor - 2) p.rect(x - 1, y - 1, 2, 2, 0.75, floor); }
  }
  if (chosen !== null) for (const { x, z } of ends.slice(1)) square(put(x, z), 2, 0.95);
  // What stands beside it.
  plan.pieces.forEach((piece, i) => piece.things.forEach(({ kind, at, out }, n) => {
    if (kind === "lake") return;
    const point = Math.max(0, points.findIndex((each) => each.at >= ends[i].at + at));
    square(beside(point, Math.sign(out || 1) * Math.max(Math.abs(out), (half + 4) / scale)), i === chosen && n === thing ? 5 : 3, i === chosen && n === thing ? 1 : 0.85);
  }));
  // The start: a chequered line, and which way it goes.
  const [dx, dz] = way(0);
  for (let k = -3; k < 3; k += 1) for (let j = 0; j < 2; j += 1) p.rect(first[0] + dz * (k + 0.5) * 2 - dx * j * 2 - 1, first[1] + dx * (k + 0.5) * 2 + dz * j * 2 - 1, 2, 2, (k + j) & 1 ? 1 : 0.02, floor);
  const tip = [first[0] + dx * 13, first[1] - dz * 13];
  p.shape([tip, [tip[0] - dx * 7 + dz * 4, tip[1] + dz * 7 + dx * 4], [tip[0] - dx * 7 - dz * 4, tip[1] + dz * 7 - dx * 4]], 0.02, floor);
  p.shape([[tip[0] - dx, tip[1] + dz], [tip[0] - dx * 6 + dz * 2.6, tip[1] + dz * 6 + dx * 2.6], [tip[0] - dx * 6 - dz * 2.6, tip[1] + dz * 6 - dx * 2.6]], 1, floor);

  // How it climbs.
  p.rect(0, floor, width, STRIP, 0.035);
  p.rect(0, floor, width, 1, 0.24);
  const ups = points.map(({ up }) => up);
  const [low, high] = [Math.min(...ups), Math.max(...ups)];
  let i = 0;
  let before = null;
  for (let column = 4; column < width - 4; column += 1) {
    const at = ((column - 4) / (width - 8)) * long;
    while (i < count - 1 && points[i + 1].at <= at) i += 1;
    const share = clamp((at - points[i].at) / Math.max(0.1, points[i + 1].at - points[i].at));
    const y = Math.round(height - 5 - ((points[i].up + (points[i + 1].up - points[i].up) * share - low) / Math.max(24, high - low)) * (STRIP - 11));
    const on = points[i].piece === chosen;
    p.rect(column, y + 1, 1, height - y, on ? 0.3 : 0.1);
    p.rect(column, Math.min(y, before ?? y), 1, Math.max(1, Math.abs((before ?? y) - y)) + (on ? 1 : 0), on ? 1 : 0.55);
    before = y;
  }
}
