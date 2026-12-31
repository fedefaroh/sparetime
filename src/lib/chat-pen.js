// What the person in Sparetime Chat is drawn with, in units rather than pixels, so they're the same at any size. No React.
const { sin, hypot, max, min, floor, PI } = Math;
export const INK = 0.04;
export const HAIRS = [0.1, 0.27, 0.45, 0.66, 0.9], CLOTH = [0.16, 0.34, 0.52, 0.7, 0.9];
export const flat = (n, of) => of[max(0, min(of.length - 1, n | 0))];

/** Draws in units, from (`x0`, `y0`) on `l`. Shapes catch the light from the upper left, in three steps. `broad` widens everything. */
export class Pen {
  constructor(l, x0, y0, u, broad = 1) { Object.assign(this, { l, x0, y0, u, ux: u * broad }); }
  each(x, y, rx, ry, draw) {
    const { x0, y0, u, ux, l } = this, [cx, cy, a, b] = [x0 + x * ux, y0 + y * u, max(0.5, rx * ux), max(0.5, ry * u)];
    for (let j = floor(cy - b); j <= cy + b; j += 1) for (let i = floor(cx - a); i <= cx + a; i += 1) { const [dx, dy] = [(i + 0.5 - cx) / a, (j + 0.5 - cy) / b]; if (dx * dx + dy * dy > 1.02) continue; const v = draw((i + 0.5 - x0) / ux, (j + 0.5 - y0) / u, dx, dy); if (v !== null) l.set(i, j, v); }
  }
  el(x, y, rx, ry, v, much = 1) { this.each(x, y, rx, ry, (_, __, dx, dy) => { const d = -dx * 0.55 - dy * 0.75; return v + (d > 0.52 ? 0.07 : d < -0.62 ? -0.12 : 0) * much; }); }
  dot(x, y, r, v) { if (r * this.u < 0.8) this.l.set(floor(this.x0 + x * this.ux), floor(this.y0 + y * this.u), v); this.each(x, y, r, r, () => v); }
  shape(points, v) { const { x0, y0, u, ux, l } = this; l.shape(points.map(([x, y]) => [x0 + x * ux, y0 + y * u]), typeof v === "function" ? (i, j) => v((i + 0.5 - x0) / ux, (j + 0.5 - y0) / u) : v); }
  /** A line `r` thick either side, going thinner or fatter to `r2`. */
  limb(x, y, x2, y2, r, r2, v) {
    const { x0, y0, u, ux, l } = this, long = max(1, hypot(x2 - x, y2 - y) * u * 1.6), from = []; for (let i = 0; i <= long; i += 1) { const k = i / long; from.push([x0 + (x + (x2 - x) * k) * ux, y0 + (y + (y2 - y) * k) * u, max(0.5, (r + (r2 - r) * k) * u)]); }
    const of = (cx, cy) => (typeof v === "function" ? v((cx - x0) / ux, (cy - y0) / u) : v);
    // A line's never so thin that it slips between the pixels.
    for (const [cx, cy] of from) l.set(floor(cx), floor(cy), of(cx, cy));
    for (const [cx, cy, q] of from) for (let j = floor(cy - q); j <= cy + q; j += 1) for (let i = floor(cx - q); i <= cx + q; i += 1) if (hypot(i + 0.5 - cx, j + 0.5 - cy) <= q) l.set(i, j, of(i + 0.5, j + 0.5));
  }
  line(x, y, x2, y2, v, r = 0.45) { this.limb(x, y, x2, y2, r, r, v); }
  /** A curve from one end to the other, `deep` in the middle. */
  bow(x, y, wide, deep, v, r = 0.5) { let was = null; for (let i = 0; i <= 8; i += 1) { const k = i / 8, at = [x - wide + wide * 2 * k, y + sin(k * PI) * deep]; if (was) this.line(...was, ...at, v, r); was = at; } }
}
export const check = (x, y, size) => (floor(x / size + 100) + floor(y / size + 100)) % 2;
