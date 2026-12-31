// The finer detail, for when a car is standing close: rounded sides, wheels you can tell apart, and glass with something behind it. See drawBody. No React.
const ringOf = (n, radius) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * radius, Math.sin((i / n) * Math.PI * 2) * radius]);
export function fineWheel({ flat, seen, place, p, body }, right, forward, turn, tone) {
  const { tyre, tread = 0.09, rim, driven } = body;
  const [ts, tc] = [Math.sin(turn), Math.cos(turn)];
  const on = (inset, points) => points.map(([along, rise]) => [right + inset * tc + along * ts, tyre + rise, forward + along * tc - inset * ts]);
  const side = Math.sign(right);
  for (let k = 0; k <= 8; k += 1) flat(on(side * tread * (k / 4 - 1), ringOf(30, tyre * (k === 0 || k === 8 ? 0.97 : 1))), k % 2 ? 0.025 : 0.055, true);
  const lugs = rim === "truck" || rim === "rally";
  const face = side * (tread + 0.01);
  const put = (points, value) => flat(on(face, points), value, true);
  if (lugs) for (let i = 0; i < 20; i += 1) { const a = (i / 20) * Math.PI * 2; const at = (t, r) => [Math.cos(a + t) * r * tyre, Math.sin(a + t) * r * tyre]; put([at(-0.09, 0.86), at(0.09, 0.86), at(0.09, 1.02), at(-0.09, 1.02)], 0.1); }
  if (!tone) return;
  put(ringOf(30, tyre * 0.93), 0.085);
  put(ringOf(30, tyre * 0.88), 0.045);
  const size = rim === "truck" ? 0.52 : rim === "rally" ? 0.6 : rim === "wide" ? 0.78 : rim === "wire" ? 0.78 : 0.68;
  put(ringOf(30, tyre * size), tone * 1.5);
  put(ringOf(30, tyre * (size - 0.055)), 0.05);
  const spoke = (count, wide, from, to, value) => { for (let i = 0; i < count; i += 1) { const a = (i / count) * Math.PI * 2 + 0.3; const [c, s] = [Math.cos(a), Math.sin(a)]; const at = (l, w) => [(c * l - s * w) * tyre, (s * l + c * w) * tyre]; put([at(from, wide), at(to, wide * 0.8), at(to, -wide * 0.8), at(from, -wide)], value); } };
  if (rim === "wire") {
    const [outer, hub] = [on(face, ringOf(24, tyre * 0.72)), on(face, ringOf(24, tyre * 0.14))].map((ring) => ring.map((point) => seen(place(point, true))));
    for (let i = 0; i < 24; i += 1) p.line(...outer[i], ...hub[(i + (i % 2 ? 5 : 19)) % 24], tone * (i % 2 ? 1.5 : 1.05));
  } else if (rim === "wide") spoke(5, 0.1, 0.1, 0.74, tone * 1.35);
  else {
    // Pressed steel, with holes round it.
    put(ringOf(30, tyre * (size - 0.075)), tone * (rim === "rally" ? 1.5 : 1.05));
    put(ringOf(30, tyre * (size - 0.2)), tone * (rim === "rally" ? 1.35 : 0.8));
    const holes = rim === "truck" ? 6 : 8;
    for (let i = 0; i < holes; i += 1) { const a = (i / holes) * Math.PI * 2; put(ringOf(8, tyre * 0.055).map(([x, y]) => [x + Math.cos(a) * tyre * (size - 0.15), y + Math.sin(a) * tyre * (size - 0.15)]), 0.03); }
  }
  if (rim === "chains") {
    const [outer, inner] = [on(face, ringOf(14, tyre)), on(face, ringOf(14, tyre * 0.76))].map((ring) => ring.map((point) => seen(place(point, true))));
    for (let i = 0; i < 14; i += 1) { p.line(...outer[i], ...inner[i], tone * 1.6); p.line(...inner[i], ...inner[(i + 1) % 14], tone * 1.1); }
  }
  // The wheels that push have a bright middle.
  const pushes = !driven || driven === "all" || (forward > 0) === (driven === "front");
  put(ringOf(14, tyre * 0.17), pushes ? tone * 1.9 + 0.1 : 0.04);
  put(ringOf(10, tyre * 0.07), pushes ? 0.3 : tone);
}
/** The side is rounded: a bright shoulder, then darker and darker down to the sill. */
export function fineSide({ beside, body, sill, rear, nose, paint }) {
  const top = body.lower.slice(1, -1).filter(([, up]) => up > sill + 0.05);
  const strip = (from, to, value) => {
    for (let i = 1; i < top.length; i += 1) {
      const [[a, h], [b, k]] = [top[i - 1], top[i]];
      const low = (high) => sill + (high - sill) * (1 - to);
      const up = (high) => sill + (high - sill) * (1 - from);
      if (b - a > 0.02) beside([[a, low(h)], [b, low(k)], [b, up(k)], [a, up(h)]], value);
    }
  };
  const shape = [0.95, 1.75, 1.3, 1.18, 1.1, 1.03, 0.97, 0.9, 0.62, 0.86, 0.78, 0.7, 0.62, 0.54, 0.46, 0.4];
  shape.forEach((much, i) => strip(i / shape.length, (i + 1) / shape.length, paint * much + (much > 1.5 ? 0.05 : 0.01)));
  // Bumpers that come round the corner.
  const tone = body.chrome ? body.chrome : 0.16 + paint * 0.3;
  for (const [a, b] of [[rear - 0.03, rear + 0.3], [nose - 0.34, nose + 0.03]]) { beside([[a, sill + 0.02], [b, sill + 0.02], [b, sill + 0.14], [a, sill + 0.14]], tone * 0.7, body.half + 0.02); beside([[a, sill + 0.09], [b, sill + 0.09], [b, sill + 0.135], [a, sill + 0.135]], tone * 1.4, body.half + 0.02); }
  // Small lamps on the corners.
  const up = body.lamp.up;
  beside([[nose - 0.3, up - 0.035], [nose - 0.18, up - 0.035], [nose - 0.18, up + 0.03], [nose - 0.3, up + 0.03]], 0.55);
}
/** The back of your own car, close to: pressed metal that catches the light in one place, the gaps round the boot lid, and its lock. */
export function fineBack({ panel, half, sill, end, low, high, paint }) {
  const [from, to] = [sill + 0.17, end - 0.075];
  const shape = [0.44, 0.5, 0.56, 0.62, 0.7, 0.82, 1.02, 1.16, 0.92, 0.8];
  shape.forEach((much, i) => panel(-half + 0.03, half - 0.03, from + ((to - from) * i) / shape.length, from + ((to - from) * (i + 1)) / shape.length + 0.002, paint * much));
  const lid = half - 0.4;
  panel(-lid, lid, low - 0.055, low - 0.045, 0.02);
  panel(-lid, lid, low - 0.066, low - 0.056, paint * 1.1);
  for (const side of [-1, 1]) panel(side * lid - 0.006, side * lid + 0.006, low - 0.055, end - 0.03, 0.02);
  panel(-0.022, 0.022, high + 0.0, high + 0.044, 0.5);
  panel(-0.006, 0.006, high + 0.008, high + 0.036, 0.03);
}
export function fineArches({ beside, body, paint }) {
  for (const forward of body.axles) {
    const arch = (more) => Array.from({ length: 17 }, (_, i) => [forward + Math.cos((i / 16) * Math.PI) * (body.tyre + more), body.tyre + Math.sin((i / 16) * Math.PI) * (body.tyre + more)]);
    beside(arch(0.125), paint * 1.25 + 0.03);
    beside(arch(0.095), 0.018);
  }
}
export function fineGlass({ onCabin, light, paint, body }, window) {
  const middle = [0, 1].map((k) => window.reduce((sum, point) => sum + point[k], 0) / window.length);
  const grown = (more) => window.map(([f, u]) => { const [a, b] = [f - middle[0], u - middle[1]]; const d = Math.hypot(a, b) || 1; return [f + (a / d) * more, u + (b / d) * more]; });
  onCabin(grown(0.035), body.chrome ? body.chrome * 0.9 : paint * 0.4);
  onCabin(window, (x, y) => 0.05 + light * 0.05 + ((x + y * 2) % 46 < 9 ? 0.09 : (x + y * 2) % 46 < 13 ? 0 : (x + y * 2) % 46 < 16 ? 0.06 : 0));
  const [low, high] = [Math.min(...window.map(([, u]) => u)), Math.max(...window.map(([, u]) => u))];
  const [from, to] = [Math.min(...window.map(([f]) => f)), Math.max(...window.map(([f]) => f))];
  if (to - from > 0.35 && high - low > 0.2) { const at = from + (to - from) * 0.24; const tall = low + (high - low) * 0.62; onCabin([[at - 0.09, low], [at + 0.11, low], [at + 0.07, tall], [at - 0.06, tall]], 0.03); }
}
export function fineRoof({ onCabin, body, top, light, paint }) {
  const points = body.cabin;
  const tone = (body.roofPaint === undefined ? paint : body.roofPaint * (0.35 + light)) * 1.6 + 0.05;
  for (let i = 1; i < points.length; i += 1) {
    const [[a, h], [b, k]] = [points[i - 1], points[i]];
    onCabin([[a, h], [b, k], [b, k - 0.028], [a, h - 0.028]], h > top - 0.12 && k > top - 0.12 ? tone : tone * 0.7);
  }
}
export function fineLens({ front, light }, right, high, round) {
  front(right - round * 1.3 - 0.03, right + round * 1.3 + 0.03, high - round * 0.8 - 0.03, high + round * 0.8 + 0.03, 0.4 + light * 0.3);
}
/** A round one lies flat on the nose, so it narrows as the car turns: a bright rim, and glass with a glint in it. */
export function fineRound({ flat, nose, light }, right, high, round, on) {
  const ring = (radius, value, x = 0, y = 0) => flat(ringOf(20, radius).map(([along, rise]) => [right + x + along, high + y + rise, nose + 0.01]), value);
  ring(round + 0.035, 0.42 + light * 0.35);
  ring(round + 0.01, 0.05);
  ring(round, on ? 1.4 : 0.35);
  if (on) return;
  ring(round * 0.7, 0.24);
  ring(round * 0.28, 0.8, -round * 0.3, round * 0.35);
}
