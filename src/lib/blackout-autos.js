// Cars, and the crew's van: where their glass, tires, lights and mirrors are, for any place to park one. No drawing. Each is worked out along its length (`a`, from the front), up, and across (`c`).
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
const around = (points) => { const [x, y, z] = [0, 1, 2].map((k) => points.map((p) => p[k])); return { x0: min(...x), x1: max(...x), y0: min(...y), y1: max(...y), z0: min(...z), z1: max(...z) }; };

/** One of them, parked. `n` is its place in the list of them, `hollow` the box a shot can go through once the glass is out, `along` whether it points up the road, and `alarm` whether it'll make a noise about it. */
export function auto(n, { x0, x1, z0, z1, along = true, kind = "car", tone = 0.5, alarm = false }, boxes, hollow) {
  const [a0, a1, c0, c1] = along ? [z0, z1, x0, x1] : [x0, x1, z0, z1], L = a1 - a0, W = c1 - c0, at = ([a, y, c]) => (along ? [c0 + c, y, a0 + a] : [a0 + a, y, c0 + c]), made = (kind === "van" ? van : car)(L, W);
  const one = { n, kind, x0, x1, z0, z1, a0, c0, L, W, along, tone, alarm, x: (x0 + x1) / 2, z: (z0 + z1) / 2, hollow, at, made };
  for (const b of boxes) b.auto = n;
  const block = ([a, b, y0, y1, c, d]) => around([at([a, y0, c]), at([b, y1, d])]), mid = at([L / 2, 1, W / 2]);
  one.glass = [
    ...made.sheets.map((points) => {
      const poly = points.map(at), [p, q, r] = poly, u = q.map((v, k) => v - p[k]), v = r.map((m, k) => m - p[k]); let way = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const long = Math.hypot(...way), out = way.reduce((sum, m, k) => sum + m * (p[k] - mid[k]), 0) < 0 ? -1 : 1; way = way.map((m) => (m / long) * out);
      return { kind: "sheet", auto: n, poly, way, shots: 2, ...around(poly) };
    }),
    ...made.wheels.a.flatMap((a, i) => made.wheels.c.map((c, j) => ({ kind: "tire", auto: n, wheel: [i, j], r: made.wheels.r, side: j ? 1 : -1, hub: at([a, made.wheels.r, c]), ...block([a - made.wheels.r, a + made.wheels.r, 0, made.wheels.r * 2, j ? c - 0.1 : -0.02, j ? W + 0.02 : c + 0.1]) }))),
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

/** Where a mark on its side goes: the boxes that stop a shot are square, and it isn't. `out` is back from the box to what you can see. */
export function bodywork(one, [x, y, z], n, b) {
  if (n[1]) return { stuff: "metal", out: 0.01 };
  const end = one.along ? n[2] : n[0], a = (one.along ? z : x) - one.a0;
  if (one.kind === "van") return { stuff: "metal", out: end < 0 && y > 1 ? 0.015 - (y < 1.16 ? (y - 1) * 4.06 : y < 2.12 ? 0.65 + (y - 1.16) * 0.52 : 1.15 + (y - 2.12) * 1.14) : 0.01 };
  if (b !== one.hollow || !end) return { stuff: "metal", out: 0.008 };
  return { stuff: "metal", out: end < 0 ? a - one.L * (0.24 + ((min(1.38, y) - 0.94) / 0.44) * 0.09) : one.L * (0.83 - (max(0, min(1.38, y) - 0.96) / 0.42) * 0.09) - a };
}
