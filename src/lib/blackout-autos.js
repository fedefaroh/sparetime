// Cars, the crew's van, and what's on the airfield (two small planes, a big one, a fuel tanker and a fire engine): where their glass, tires, lights and mirrors are, for any place to park one. No drawing. Each is worked out along its length (`a`, from the front), up, and across (`c`).
const { max, min } = Math;
/** What you can shoot out of each. A window's four corners go round it, as [a, y, c], looking at it from outside. */
const car = (L, W) => {
  const side = (c, points) => points.map(([a, y]) => [a * L, y, c]);
  const sides = [["front", [[0.275, 0.99], [0.345, 1.34], [0.5, 1.36], [0.5, 0.99]]], ["back", [[0.53, 0.99], [0.53, 1.36], [0.69, 1.34], [0.785, 0.99]]]];
  return {
    sheets: [
      [[0.2502 * L, 0.99, 0.2], [0.3228 * L, 1.345, 0.2], [0.3228 * L, 1.345, W - 0.2], [0.2502 * L, 0.99, W - 0.2]],
      [[0.8236 * L, 0.99, 0.2], [0.7475 * L, 1.345, 0.2], [0.7475 * L, 1.345, W - 0.2], [0.8236 * L, 0.99, W - 0.2]],
      ...sides.flatMap(([, points]) => [side(0.118, points), side(W - 0.118, points)]),
    ],
    wheels: { a: [0.18 * L, 0.8 * L], c: [0.12, W - 0.12], r: 0.31 },
    lights: [[-0.05, 0.09, 0.56, 0.78, 0.08, 0.38, true], [-0.05, 0.09, 0.56, 0.78, W - 0.38, W - 0.08, true], [L - 0.09, L + 0.05, 0.56, 0.78, 0.08, 0.38, false], [L - 0.09, L + 0.05, 0.56, 0.78, W - 0.38, W - 0.08, false]],
    mirrors: [[0.3 * L, 1.02, -0.07], [0.3 * L, 1.02, W + 0.07]],
  };
};
const van = (L, W) => ({
  sheets: [
    [[0.67, 1.24, 0.14], [1.092, 2.05, 0.14], [1.092, 2.05, W - 0.14], [0.67, 1.24, W - 0.14]],
    ...[0, W].map((c) => [[0.78, 1.24, c], [1.2, 2.02, c], [1.9, 2.02, c], [1.9, 1.24, c]]),
    ...[[0.25, 0.95], [1.2, 1.9]].map(([c0, c1]) => [[L, 1.35, c0], [L, 1.95, c0], [L, 1.95, c1], [L, 1.35, c1]]),
  ],
  wheels: { a: [1.0, 4.2], c: [0.15, W - 0.15], r: 0.36 },
  lights: [[-0.08, 0.06, 0.68, 0.92, 0.28, 0.62, true], [-0.08, 0.06, 0.68, 0.92, W - 0.62, W - 0.28, true], [L - 0.06, L + 0.06, 0.66, 0.9, 0.04, 0.2, false], [L - 0.06, L + 0.06, 0.66, 0.9, W - 0.2, W - 0.04, false]],
  mirrors: [[0.86, 1.34, -0.12], [0.86, 1.34, W + 0.12]],
});
/** One more for the other side of it: the same corners, at another `c`. */
const both = (c0, c1, points) => [c0, c1].map((c) => points.map(([a, y]) => [a, y, c]));
const across = (a0, y0, a1, y1, c0, c1) => [[a0, y0, c0], [a1, y1, c0], [a1, y1, c1], [a0, y0, c1]];
const lamp = (a, y, c, front, r = 0.15) => [a - 0.07, a + 0.07, y - r, y + r, c - r, c + r, front];
/** A small plane, by its nose. Its wheels are two under the wing and a little one at the back. */
const plane = (L, W) => ({
  sheets: [across(1.5, 1.56, 2.02, 2.04, 0.13, W - 0.13), across(4.1, 1.52, 3.78, 2.04, 0.13, W - 0.13), ...[[[1.84, 1.53], [2.16, 2.02], [2.72, 2.02], [2.72, 1.53]], [[2.82, 1.53], [2.82, 2.02], [3.66, 2.02], [3.86, 1.53]]].flatMap((points) => both(0.1, W - 0.1, points))],
  wheels: { a: [2.05, 6.4], c: [W / 2 - 0.9, W / 2 + 0.9], r: 0.3, all: [[0, 0, 2.05, W / 2 - 0.9, 0.3, 0.09], [0, 1, 2.05, W / 2 + 0.9, 0.3, 0.09], [1, null, 6.4, W / 2, 0.14, 0.05]] },
  lights: [lamp(2.2, 2.13, W / 2 - 5.02, true, 0.09), lamp(2.2, 2.13, W / 2 + 5.02, true, 0.09)], mirrors: [],
});
/** The big one: the cockpit, a row of windows down each side, and a wheel under the nose and each engine. */
const liner = (L, W) => ({
  sheets: [across(0.52, 3.08, 1, 3.6, 0.34, W / 2 - 0.04), across(0.52, 3.08, 1, 3.6, W / 2 + 0.04, W - 0.34), ...both(0.31, W - 0.31, [[0.72, 3.08], [1.08, 3.56], [1.9, 3.56], [1.9, 3.08]]),
    ...Array.from({ length: 6 }, (_, i) => 2.8 + i * 1.12).flatMap((a, i) => both(-0.045, W + 0.045, [[a - 0.2, 2.54], [a - 0.2, 2.98], [a + 0.2, 2.98], [a + 0.2, 2.54]]).filter((_, j) => j || i < 5))],
  wheels: { a: [1.35, 5.35], c: [W / 2 - 5.6, W / 2 + 5.6], r: 0.57, all: [[0, null, 1.35, W / 2, 0.42, 0.18], [1, 0, 5.35, W / 2 - 5.6, 0.57, 0.24], [1, 1, 5.35, W / 2 + 5.6, 0.57, 0.24]] },
  lights: [lamp(4.75, 2.51, W / 2 - 13.02, true, 0.12), lamp(4.75, 2.51, W / 2 + 13.02, true, 0.12), lamp(4.6, 2.3, W / 2 - 7.5, true, 0.14), lamp(4.6, 2.3, W / 2 + 7.5, true, 0.14)], mirrors: [],
});
/** The tanker and the fire engine: a cab with a screen and two side windows, and wheels under the rest. `b` is where the back ones are. */
const truck = (L, W, { screen, side, a, b, y }) => ({
  sheets: [across(...screen, 0.2, W - 0.2), ...both(0.06, W - 0.06, side)],
  wheels: { a: [a, b.reduce((s, v) => s + v, 0) / b.length], c: [0.22, W - 0.22], r: 0.45, all: [a, ...b].flatMap((at, i) => [0, 1].map((j) => [i ? 1 : 0, j, at, j ? W - 0.22 : 0.22, 0.45, 0.16, i ? 1 / b.length : 1])) },
  lights: [lamp(-0.04, y, 0.4, true), lamp(-0.04, y, W - 0.4, true), lamp(L + 0.03, y, 0.3, false, 0.09), lamp(L + 0.03, y, W - 0.3, false, 0.09)], mirrors: [[screen[0] + 0.1, 1.72, -0.12], [screen[0] + 0.1, 1.72, W + 0.12]],
});
const bowser = (L, W) => truck(L, W, { screen: [0.72, 1.5, 0.88, 2.24], side: [[1, 1.5], [1.08, 2.2], [1.84, 2.2], [1.84, 1.5]], a: 1.1, b: [4.6, 5.6], y: 0.95 });
const engine = (L, W) => { const one = truck(L, W, { screen: [0.5, 1.55, 0.68, 2.2], side: [[0.76, 1.56], [0.82, 2.14], [1.22, 2.14], [1.22, 1.56]], a: 0.8, b: [4.2], y: 0.95 }); one.lights.push([0.8, 1, 2.34, 2.54, W / 2 - 0.14, W / 2 + 0.14, true]); return one; };
/** The snowplough: a cab over the front wheels, with a lamp on its roof, and two pairs under the back. */
const plough = (L, W) => ({
  sheets: [across(1.13, 1.62, 1.34, 2.5, 0.16, W - 0.16), across(2.72, 1.72, 2.72, 2.44, 0.24, W - 0.24), ...both(0.02, W - 0.02, [[1.3, 1.62], [1.5, 2.46], [2.5, 2.46], [2.5, 1.62]])],
  wheels: { a: [1.2, 5.05], c: [0.17, W - 0.17], r: 0.5, all: [1.2, 4.5, 5.6].flatMap((a, i) => [0, 1].map((j) => [i ? 1 : 0, j, a, j ? W - 0.17 : 0.17, 0.5, 0.17, i ? 0.5 : 1])) },
  lights: [lamp(0.04, 1.15, 0.3, true), lamp(0.04, 1.15, W - 0.3, true), lamp(L + 0.04, 0.95, 0.3, false, 0.09), lamp(L + 0.04, 0.95, W - 0.3, false, 0.09), [1.78, 2.02, 2.74, 2.98, W / 2 - 0.12, W / 2 + 0.12, true]], mirrors: [[1.22, 1.95, -0.14], [1.22, 1.95, W + 0.14]],
});
const MAKES = { car, van, plane, liner, bowser, engine, plough };
const around = (points) => { const [x, y, z] = [0, 1, 2].map((k) => points.map((p) => p[k])); return { x0: min(...x), x1: max(...x), y0: min(...y), y1: max(...y), z0: min(...z), z1: max(...z) }; };

/** One of them, parked. `n` is its place in the list of them, `hollow` the box a shot can go through once the glass is out, `along` whether it points up the road, `flip` whether it points back down it, and `alarm` whether it'll make a noise about it. */
export function auto(n, { x0, x1, z0, z1, along = true, kind = "car", tone = 0.5, alarm = false, flip = false, load }, boxes, hollow) {
  const [a0, a1, c0, c1] = along ? [z0, z1, x0, x1] : [x0, x1, z0, z1], L = a1 - a0, W = c1 - c0, at = ([a, y, c]) => (flip ? [c1 - c, y, a1 - a] : along ? [c0 + c, y, a0 + a] : [a0 + a, y, c0 + c]), made = MAKES[kind](L, W);
  const one = { n, kind, x0, x1, z0, z1, a0, c0, L, W, along, flip, tone, alarm, load, x: (x0 + x1) / 2, z: (z0 + z1) / 2, hollow, at, made };
  for (const b of boxes) b.auto = n;
  const block = ([a, b, y0, y1, c, d]) => around([at([a, y0, c]), at([b, y1, d])]), mid = at([L / 2, 1, W / 2]);
  one.glass = [
    ...made.sheets.map((points) => {
      const poly = points.map(at), [p, q, r] = poly, u = q.map((v, k) => v - p[k]), v = r.map((m, k) => m - p[k]); let way = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const long = Math.hypot(...way), out = way.reduce((sum, m, k) => sum + m * (p[k] - mid[k]), 0) < 0 ? -1 : 1; way = way.map((m) => (m / long) * out);
      return { kind: "sheet", auto: n, poly, way, shots: 2, ...around(poly) };
    }),
    ...made.wheels.all ? made.wheels.all.map(([i, j, a, c, r, wide, share = 1]) => ({ kind: "tire", auto: n, wheel: [i, j], r, wide, share, side: c > W / 2 ? 1 : -1, hub: at([a, r, c]), ...block([a - r, a + r, 0, r * 2, c - wide, c + wide]) })) : made.wheels.a.flatMap((a, i) => made.wheels.c.map((c, j) => ({ kind: "tire", auto: n, wheel: [i, j], r: made.wheels.r, side: j ? 1 : -1, hub: at([a, made.wheels.r, c]), ...block([a - made.wheels.r, a + made.wheels.r, 0, made.wheels.r * 2, j ? c - 0.1 : -0.02, j ? W + 0.02 : c + 0.1]) }))),
    ...made.lights.map((l) => ({ kind: "light", auto: n, front: l[6], ...block(l) })),
    ...made.mirrors.map(([a, y, c]) => ({ kind: "mirror", auto: n, ...block([a - 0.06, a + 0.06, y - 0.09, y + 0.09, c - 0.1, c + 0.1]) })),
  ];
  return one;
}

/** Where along a line it goes through a flat piece of glass: { t, out }, where `out` is whether it's on the way out of whatever it's the window of. Or null. */
export function through(g, from, way) {
  const facing = way[0] * g.way[0] + way[1] * g.way[1] + way[2] * g.way[2]; if (Math.abs(facing) < 1e-6) return null;
  const t = ((g.poly[0][0] - from[0]) * g.way[0] + (g.poly[0][1] - from[1]) * g.way[1] + (g.poly[0][2] - from[2]) * g.way[2]) / facing; if (t <= 0) return null;
  const on = [0, 1, 2].map((k) => from[k] + way[k] * t); let turn = 0;
  for (let i = 0; i < g.poly.length; i++) {
    const p = g.poly[i], q = g.poly[(i + 1) % g.poly.length], u = q.map((v, k) => v - p[k]), v = on.map((m, k) => m - p[k]);
    const s = (u[1] * v[2] - u[2] * v[1]) * g.way[0] + (u[2] * v[0] - u[0] * v[2]) * g.way[1] + (u[0] * v[1] - u[1] * v[0]) * g.way[2]; if (Math.abs(s) < 1e-9) continue;
    if (turn && Math.sign(s) !== turn) return null; turn = Math.sign(s);
  }
  return { t, out: facing > 0 };
}

/** What's round on each, where the box that stopped it is that part: [the middle of it across, and up, and how wide]. */
const ROUND = {
  bowser: (one, z, b) => (b.y1 > 2.5 ? [one.x, 1.62, 1.02] : null), plane: (one, z, b) => (b.y1 < 1.6 ? [one.x, 1.15, 0.54] : null),
  liner: (one, z, b) => (b.auto === undefined || b.x1 - b.x0 > 3 || b === one.hollow ? null : [one.x, z > -41.4 ? 2.42 + (z + 41.4) * 0.078 : 2.42, z > -41.4 ? 1.24 - (z + 41.4) * 0.171 : z < -48.4 ? 1.24 + (z + 48.4) * 0.32 : 1.24]),
};
/** Where a mark on its side goes: the boxes that stop a shot are square, and it isn't. `out` is back from the box to what you can see. */
export function bodywork(one, [x, y, z], n, b) {
  const tube = ROUND[one.kind]?.(one, z, b); // a tank, or the body of a plane, is round where its box is square
  if (tube) { const [cx, cy, r] = tube, off = n[0] ? y - cy : x - cx, up = r * r - off * off; if (n[2]) return { stuff: "metal", out: 0.01, bare: Math.hypot(x - cx, y - cy) > r }; return up < 0.01 ? { stuff: "metal", out: 0, bare: true } : { stuff: "metal", out: Math.sqrt(up) - (n[0] > 0 ? b.x1 - cx : n[0] < 0 ? cx - b.x0 : n[1] > 0 ? b.y1 - cy : cy - b.y0) + 0.006 }; }
  if (n[1] || (one.kind !== "van" && one.kind !== "car")) return { stuff: "metal", out: 0.01 };
  const end = one.along ? n[2] : n[0], a = (one.along ? z : x) - one.a0;
  if (one.kind === "van") return { stuff: "metal", out: end < 0 && y > 1 ? 0.015 - (y < 1.16 ? (y - 1) * 4.06 : y < 2.12 ? 0.65 + (y - 1.16) * 0.52 : 1.15 + (y - 2.12) * 1.14) : 0.01 };
  if (b !== one.hollow || !end) return { stuff: "metal", out: 0.008 };
  return { stuff: "metal", out: end < 0 ? a - one.L * (0.24 + ((min(1.38, y) - 0.94) / 0.44) * 0.09) : one.L * (0.83 - (max(0, min(1.38, y) - 0.96) / 0.42) * 0.09) - a };
}
