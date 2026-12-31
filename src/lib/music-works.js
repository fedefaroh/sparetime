// The works of Music Box, in view: the paper going under the comb, the wheels that pull it, the crank, and a strip rolled up
// with its own holes in it. No React.
import { TEETH, barSteps, stepsOf } from "./music-box.js";

const { round, floor, max, min, sin, cos, PI } = Math, INK = 0.03;

/** A cog standing at `cx`, `cy`, with `teeth` round it, `turn` of the way round. */
function drawCog(p, cx, cy, r, teeth, turn, v) {
  for (let y = -r - 2; y <= r + 2; y += 1) for (let x = -r - 2; x <= r + 2; x += 1) {
    const d = Math.hypot(x, y), e = Math.atan2(y, x) / (PI * 2) - turn, up = ((e * teeth) % 1 + 1) % 1 < 0.5, rim = r - (up ? 0 : max(2, r * 0.16)); if (d > rim + 1) continue;
    if (d > rim) { p.set(cx + x, cy + y, INK); continue; }
    const spoke = ((e * 5) % 1 + 1) % 1, open = d > r * 0.3 && d < r * 0.66 && spoke > 0.24; if (open) continue;
    p.set(cx + x, cy + y, d < r * 0.12 ? INK : v + (x + y < -r * 0.5 ? 0.16 : x + y > r * 0.6 ? -0.14 : 0) + (d > r * 0.66 && d < r * 0.72 ? -0.1 : 0));
  }
}

/** Where things are on the deck: `step` and `row` are the size of a place on the paper there. */
export function planDeck(w, h) { const row = max(2, floor((h - 7) / TEETH)), comb = max(14, round(w * 0.075)), wheels = round(h * 1.06), roller = max(5, round(w * 0.02)); return { row, step: row * 2, comb, wheels, roller, top: floor((h - row * TEETH) / 2), run: w - comb - roller - wheels }; }

/** The paper going by, close to: `place` is where the comb is on the strip, and `rung(tooth)` how hard each tooth is ringing. */
export function drawDeck(p, strip, { place, gone, rung }) {
  const { width: w, height: h } = p, { row, step, comb, roller, top, run } = planDeck(w, h), all = stepsOf(strip), size = barSteps(strip), end = comb + run, tall = row * TEETH; p.rect(0, 0, w, h, 0.07);
  const at = (s) => comb + (s - place - 0.5) * step; // where the left edge of a step is
  const [from, to] = [max(comb, at(0)), min(end, at(all))]; if (to > from) { p.rect(from, top - 2, to - from, tall + 4, 0.93); for (let s = max(0, floor(place)); s <= all && at(s) < end; s += 1) { const x = round(at(s)); if (x < comb) continue; if (s % size === 0) p.rect(x, top - 2, 1, tall + 4, 0.52); else if (s % 2 === 0) p.rect(x, top - 2, 1, tall + 4, 0.8); } p.rect(from, top - 2, to - from, 1, 0.6); p.rect(from, top + tall + 1, to - from, 1, 0.6); }
  for (const hole of strip.holes) { const x = at(floor(hole / TEETH)); if (x + step <= comb || x >= end) continue; const y = top + (TEETH - 1 - (hole % TEETH)) * row; p.rect(max(comb, round(x + step * 0.16)), y, min(end, round(x + step * 0.84)) - max(comb, round(x + step * 0.16)), max(1, row - 1), 0.04); }
  p.rect(0, 0, comb, h, 0.3); for (let tooth = 0; tooth < TEETH; tooth += 1) { const ring = rung(tooth), long = comb - 1 - round(((TEETH - 1 - tooth) / TEETH) * comb * 0.28) - (ring > 0.55 ? 2 : 0), y = top + (TEETH - 1 - tooth) * row; p.rect(0, y, long + 1, row, INK); p.rect(0, y, long, max(1, row - 1), 0.6 + ring * 0.39); if (row > 3) p.rect(0, y, long, 1, 0.84); }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < roller; x += 1) { const e = x / (roller - 1); p.set(end + x, y, 0.2 + 0.66 * Math.exp(-(((e - 0.35) / 0.26) ** 2)) - (((y + round(gone * 2) + 9000) % 5) < 1 ? 0.1 : 0)); }
  // Three wheels, each turned by the one before.
  const x = end + roller, spin = gone / 8, big = h * 0.35, mid = h * 0.24, small = h * 0.15; drawCog(p, x + big * 0.92, h * 0.62, big, 16, spin, 0.56); drawCog(p, x + big * 0.92 + (big + mid) * 0.78, h * 0.62 - (big + mid) * 0.6, mid, 11, -spin * (16 / 11) + 0.03, 0.72); drawCog(p, x + big * 0.92 + (big + small) * 0.96, h * 0.62 + (big + small) * 0.26, small, 7, -spin * (16 / 7), 0.8);
  p.rect(0, 0, w, 1, INK); p.rect(0, h - 1, w, 1, INK); p.rect(w - 1, 0, 1, h, INK);
}

/** The handle, `turn` of the way round, on the plate that's in the wood already. */
export function drawCrank(p, size, turn) {
  const c = size / 2, k = size / 80, e = turn * PI * 2 - PI / 2, [dx, dy] = [cos(e), sin(e)], long = size * 0.29, arm = (wide, from, to, v) => p.shape([[from, -wide], [to, -wide], [to, wide], [from, wide]].map(([a, b]) => [c + dx * a - dy * b, c + dy * a + dx * b]), v);
  arm(5.5 * k, -9 * k, long, INK); arm(3.8 * k, -7.5 * k, long, 0.6); arm(1.2 * k, -6 * k, long, 0.86);
  p.disc(c, c, 8 * k, INK); p.disc(c, c, 6.4 * k, 0.72); p.disc(c, c, 2 * k, INK); const [x, y] = [c + dx * long, c + dy * long]; p.disc(x, y, 12.5 * k, INK); p.disc(x, y, 10.8 * k, 0.34); p.disc(x - 1.6 * k, y - 1.6 * k, 7.5 * k, 0.54); p.disc(x - 3.4 * k, y - 3.4 * k, 3 * k, 0.9);
}

/** A strip rolled up, with the beginning of it pulled out so its holes can be seen. A `clean` one has only its bar lines, and a mark to say it's new. */
export function drawStrip(p, w, h, strip, clean = false) {
  const k = max(1, floor(min((h - 5) / 17, w / 22))), tall = 16 * k + 1, y0 = round((h - tall) / 2), r = min(tall / 2 + 2, w * 0.24), cx = r + 2, cy = y0 + tall / 2, steps = max(1, floor((w - cx - 4) / k)), all = clean ? steps : stepsOf(strip), end = cx + min(steps, all + 1) * k, size = barSteps(strip);
  p.rect(cx, y0 - 1, end - cx + 1, tall + 2, INK); p.rect(cx, y0, end - cx, tall, 0.93);
  for (let s = 0; cx + r + s * k < end; s += 1) if (s % size === 0) p.rect(cx + r + s * k, y0, 1, tall, 0.66);
  if (!clean) for (const hole of strip.holes) { const x = cx + r + floor(hole / TEETH) * k; if (x + k < end) p.rect(x, y0 + (TEETH - 1 - (hole % TEETH)) * k + 1, max(1, k - (k > 2 ? 1 : 0)), max(1, k - (k > 2 ? 1 : 0)), 0.04); }
  for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const d = Math.hypot(x, y); if (d <= r) p.set(cx + x, cy + y, d > r - 1 ? INK : d < 1.6 ? INK : floor((d + Math.atan2(y, x) / (PI * 2) * 3) / 1.5) % 2 ? 0.94 : 0.66); }
  if (clean) { const [x, a] = [(cx + r + end) / 2, max(3, round(tall * 0.22))], b = max(1, round(a / 3)); p.rect(x - a, cy - b, a * 2, b * 2, INK); p.rect(x - b, cy - a, b * 2, a * 2, INK); }
}
