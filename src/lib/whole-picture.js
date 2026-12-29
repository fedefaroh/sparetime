// A program's own picture, whole, made again in the room's pixels at whatever size it hangs: every old pixel is
// shared out among the new ones, so nothing is cut off and no line is lost. No React.
export const FROM = { width: 160, height: 120 }; // the covers, as they were drawn
const TONES = [13, 30, 52, 84, 122, 163, 204, 232, 247];

/** How much of each old pixel falls inside each new one, along one side. */
const shares = (from, to) => Array.from({ length: to }, (_, i) => {
  const [a, b] = [(i * from) / to, ((i + 1) * from) / to];
  return Array.from({ length: Math.ceil(b) - Math.floor(a) }, (__, k) => {
    const at = Math.floor(a) + k;
    return [at, Math.min(b, at + 1) - Math.max(a, at)];
  }).filter(([, much]) => much > 1e-6);
});

export const heightFor = (width) => Math.round((width * FROM.height) / FROM.width);

/** `grays` is the picture at its own size. Gives it back `width` pixels wide, in Sparetime's nine tones. */
export function shrink(grays, width) {
  const height = heightFor(width);
  const [across, down] = [shares(FROM.width, width), shares(FROM.height, height)];
  const made = new Uint8Array(width * height);
  down.forEach((ys, y) => across.forEach((xs, x) => {
    let [sum, all] = [0, 0];
    for (const [b, m] of ys) for (const [a, k] of xs) {
      sum += grays[b * FROM.width + a] * m * k;
      all += m * k;
    }
    made[y * width + x] = TONES.reduce((best, tone) => (Math.abs(tone - sum / all) < Math.abs(best - sum / all) ? tone : best));
  }));
  return made;
}
