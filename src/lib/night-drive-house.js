// The last houses: stone cottages with a gable end, a tiled roof, paned windows and a light on inside,
// drawn four metres at a time so you pass them like anything else beside the road. No React.
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (from, to, share) => from + (to - from) * share;
const speck = (x, y) => {
  const h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263, 1274126177);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

export const HOUSE = Object.freeze({ bays: 3, near: 9.6, deep: 6.4, tall: 3.3, roof: 2.5 });

/** A window with four panes at (u, v) from its middle, in metres, or null if this isn't it. */
function pane(u, v, wide, tall, on, wall) {
  const [across, down] = [Math.abs(u), Math.abs(v)];
  if (across > wide / 2 + 0.13 || v < -tall / 2 - 0.24 || v > tall / 2 + 0.13) return null;
  if (v < -tall / 2) return on ? 0.7 : Math.min(0.8, wall * 1.7); // the sill
  if (across > wide / 2 || down > tall / 2) return Math.min(0.85, wall * 1.5 + 0.08);
  if (across < 0.05 || Math.abs(v - 0.1) < 0.045) return on ? 0.3 : wall * 1.2;
  return on ? 0.98 - down * 0.22 : 0.07;
}

/**
 * One bay. `near` and `far` are [column, foot row, pixels to a metre] at the front wall; `backs` and `ridge` the same at the
 * back wall and under the roof's peak. `bay` counts from the end you see first. `lights` says who's still up.
 */
export function drawHouse(p, { near, far, back, ridge, farRidge, bay, which, light, dim, lights, snow, haze, fog }, floor) {
  const { tall, roof, deep } = HOUSE;
  const airy = (tone) => mix(tone, haze, fog);
  const stone = 0.46 + speck(which, 3) * 0.2;
  const course = (along, up, wall) => {
    const row = Math.floor(up / 0.3);
    const block = along / 0.62 + (row % 2) * 0.5;
    return wall * (0.8 + speck(Math.floor(block) + which * 31, row) * 0.36) * (up / 0.3 - row < 0.14 || block - Math.floor(block) < 0.09 ? 0.7 : 1);
  };
  const [[x, y, s], [nx, ny, ns]] = [near, far];
  if (Math.abs(nx - x) > 0.4) {
    const place = (cx) => {
      const share = clamp((cx - x) / (nx - x));
      const size = mix(s, ns, share);
      return [clamp((share * ns) / size), size, mix(y, ny, share)];
    };
    p.shape([[x, y], [x, y - tall * s], [nx, ny - tall * ns], [nx, ny]], (cx, cy) => {
      const [u, size, foot] = place(cx);
      const [along, up] = [u * 4, (foot - cy) / size];
      const wall = course(along + bay * 4, up, stone * light);
      if (bay === 1) {
        // The door, with a step, a lamp over it and a window in its top half.
        const across = Math.abs(along - 2);
        if (across < 0.62 && up < 2.3) return airy(across > 0.5 || up > 2.18 ? wall * 1.6 : up > 1.45 && up < 1.95 && across < 0.3 ? (lights[1] ? 0.9 : 0.08) : 0.12 + light * 0.1);
        if (across < 0.18 && up > 2.45 && up < 2.75) return 1;
        return airy(wall + Math.exp(-((along - 2) ** 2) - (up - 2.3) ** 2) * 0.3);
      }
      const on = lights[bay ? 1 : 0];
      const glass = pane(along - 2, up - 1.75, 1.5, 1.25, on, wall);
      if (glass !== null) return airy(glass);
      // A box of flowers under each window.
      if (Math.abs(along - 2) < 0.95 && up > 0.72 && up < 1.02) return airy(up > 0.86 ? (speck(cx, cy) > 0.6 ? 0.9 : 0.3) * (0.4 + light * 0.6) : 0.1);
      return airy(up > tall - 0.18 ? wall * 0.55 : wall + (on ? Math.exp(-((along - 2) ** 2) * 0.7 - (up - 1.2) ** 2) * 0.12 : 0));
    }, floor);
    const [[rx, ry, rs], [fx, fy, fs]] = [ridge, farRidge];
    const slate = (cx, cy) => {
      const [u, size, foot] = place(cx);
      const up = (foot - tall * size - cy) / size;
      const row = Math.floor(up / 0.26);
      const tile = u * 4 / 0.36 + (row % 2) * 0.5;
      return airy(mix((0.2 + speck(Math.floor(tile) + which * 7, row + bay * 17) * 0.13) * (up / 0.26 - row < 0.22 ? 0.55 : 1) * (0.35 + light), 0.75 * (0.4 + light * 0.6), snow));
    };
    p.shape([[x - (nx - x) * 0.03, y - (tall - 0.15) * s], [rx, ry - (tall + roof) * rs], [fx, fy - (tall + roof) * fs], [nx, ny - (tall - 0.15) * ns]], slate, floor);
    p.line(rx, Math.min(floor, ry - (tall + roof) * rs), fx, Math.min(floor, fy - (tall + roof) * fs), airy(0.4 * light + 0.1));
  }
  if (bay) return;
  // The end you come up to: a wall to the peak of the roof, one window upstairs, and the chimney.
  const [bx, by] = back;
  const wide = bx - x;
  p.rect(ridge[0] - 0.5 * s, y - (tall + roof + 1.1) * s, s, 1.5 * s, airy(0.3 * dim + 0.06), floor);
  p.rect(ridge[0] - 0.62 * s, y - (tall + roof + 1.2) * s, 1.24 * s, Math.max(1, 0.2 * s), airy(0.5 * dim + 0.08), floor);
  p.shape([[x, y], [x, y - tall * s], [ridge[0], y - (tall + roof) * s], [bx, by - tall * s], [bx, by]], (cx, cy) => {
    const [along, up] = [(Math.abs(cx - x) / Math.max(1, Math.abs(wide))) * deep, (y - cy) / s];
    const wall = course(along, up, stone * dim);
    const glass = pane(along - deep / 2, up - 3.6, 1.1, 1.15, lights[2], wall) ?? pane(along - deep / 2, up - 1.5, 1.4, 1.2, lights[0], wall);
    return airy(glass ?? wall);
  }, floor);
  const edge = (from, to) => p.line(from[0], Math.min(floor, from[1]), to[0], Math.min(floor, to[1]), airy(0.6 * dim + 0.08));
  edge([x, y - tall * s], [ridge[0], y - (tall + roof) * s]);
  edge([ridge[0], y - (tall + roof) * s], [bx, by - tall * s]);
}
