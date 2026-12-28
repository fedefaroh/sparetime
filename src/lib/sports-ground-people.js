// What everything at the Sports Ground is drawn with: a grain that's always the same, limbs, and what each side wears. No React.
export const speck = (x, y = 0) => { let h = Math.imul((x | 0) ^ Math.imul(y | 0, 668265263), 374761393); h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const mix = (a, b, t) => a + (b - a) * t;
/** A limb or a pole: a line with some thickness. */
export function limb(p, ax, ay, bx, by, thick, tone) {
  const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1) * 1.5);
  for (let i = 0; i <= steps; i += 1) p.rect(Math.round(mix(ax, bx, i / steps) - thick / 2), Math.round(mix(ay, by, i / steps) - thick / 2), thick, thick, tone);
}
export const KITS = {
  harbour: { shirt: 0.93, trim: 0.5, shorts: 0.2, socks: 0.9, bars: true },
  farms: { shirt: 0.1, trim: 0.78, shorts: 0.82, socks: 0.1, sash: true },
  town: { shirt: 0.12, trim: 0.92, shorts: 0.12, socks: 0.9, vest: true },
  keeper: { shirt: 0.5, trim: 0.75, shorts: 0.1, socks: 0.5, gloves: true },
};
