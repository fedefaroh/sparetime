// The mast's dishes, which catch and send. One shot takes the horn off the end of its arm, and the third knocks the whole thing off its bracket.
const { hypot } = Math;
/** A dish, made of rings, pointing along `way`. */
export function bowl(b, [x, y, z], r, way, horn = true) {
  const l = hypot(...way), d = way.map((v) => v / l), at = (t) => [x + d[0] * t, y + d[1] * t, z + d[2] * t];
  for (let k = 0; k < 4; k++) b.rod(at(k * r * 0.1), at((k + 1) * r * 0.1), r * [0.35, 0.65, 0.85, 1][k], [0.5, 0.6, 0.7, 0.8][k], { seg: 14, end: [1.7, 1.25, 1.14, 1.03][k] });
  b.rod(at(r * 0.4), at(r * 0.42), r * 0.94, 0.3, { seg: 14 }); b.rod(at(r * 0.4), at(r * (horn ? 1.1 : 0.62)), 0.03, 0.6, { seg: 4 }); if (horn) b.rod(at(r * 1.05), at(r * 1.2), 0.09, 0.9, { seg: 7 });
}
/** One of them, after `hits` shots, with the holes in it. */
export function dish(b, g, hits, one) {
  const { at, r, way } = g; if (hits >= 3) { bowl(b, [at[0], at[1] - 0.2, at[2]], r, [way[0] * 0.9 + 0.12, -0.55, way[2] * 0.9], false); return; }
  bowl(b, at, r, way, !hits); const l = hypot(...way), d = way.map((v) => v / l);
  for (const p of one?.at ?? []) { const t = (p[0] - at[0]) * d[0] + (p[1] - at[1]) * d[1] + (p[2] - at[2]) * d[2], q = p.map((v, k) => v - d[k] * t - at[k]), far = hypot(...q), k = far > r * 0.8 ? (r * 0.8) / far : 1, c = q.map((v, n) => at[n] + v * k), on = (o) => c.map((v, n) => v + d[n] * o); b.rod(on(r * 0.42), on(r * 0.435), 0.05, 0.02, { seg: 7 }); b.rod(on(r * 0.415), on(r * 0.428), 0.085, 1.1, { seg: 7 }); }
}
