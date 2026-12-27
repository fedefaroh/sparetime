// The things you'd know the hill road by: a chapel, a phone box, a bus shelter, barns, standing
// stones, a signpost, and the sheep. Each stands on [x, y] at `s` pixels to a metre. No React.

const DRAWN = {
  chapel(p, x, y, s, tone, floor) {
    const roof = tone * 0.5;
    p.shape([[x - 1 * s, y - 3.4 * s], [x + 4 * s, y - 6.6 * s], [x + 9 * s, y - 3.4 * s]], roof, floor);
    p.rect(x - 0.6 * s, y - 3.4 * s, 9.2 * s, 3.4 * s, tone, floor);
    for (const at of [2.6, 4.7, 6.8]) {
      p.rect(x + at * s, y - 2.6 * s, 0.7 * s, 1.5 * s, 0.86, floor);
      p.disc(x + (at + 0.35) * s, Math.min(floor - 1, y - 2.6 * s), 0.35 * s, 0.86);
      p.rect(x + (at + 0.3) * s, y - 2.9 * s, Math.max(1, 0.08 * s), 1.8 * s, 0.1, floor);
    }
    p.rect(x - 3 * s, y - 7.4 * s, 2.9 * s, 7.4 * s, tone * 1.15, floor);
    p.shape([[x - 3.2 * s, y - 7.4 * s], [x - 1.55 * s, y - 11 * s], [x + 0.1 * s, y - 7.4 * s]], roof, floor);
    p.rect(x - 1.6 * s, y - 12 * s, Math.max(1, 0.12 * s), 1.2 * s, tone, floor);
    p.rect(x - 1.9 * s, y - 11.7 * s, Math.max(1, 0.7 * s), Math.max(1, 0.12 * s), tone, floor);
    p.rect(x - 1.95 * s, y - 6.5 * s, 0.8 * s, 1.1 * s, 0.03, floor);
    p.rect(x - 2.1 * s, y - 2.2 * s, 1.1 * s, 2.2 * s, 0.03, floor);
  },
  phone(p, x, y, s, tone, floor) {
    p.glow(x, y - 1.4 * s, Math.min(46, 2.6 * s), 0.34, floor);
    p.rect(x - 0.52 * s, y - 2.5 * s, 1.04 * s, 2.5 * s, 0.12 + tone * 0.4, floor);
    p.rect(x - 0.38 * s, y - 2.1 * s, 0.76 * s, 1.7 * s, 0.94, floor);
    for (let bar = 0; bar < 4; bar += 1) p.rect(x - 0.38 * s, y - (2.1 - bar * 0.44) * s, 0.76 * s, Math.max(1, 0.05 * s), 0.12, floor);
    p.rect(x - 0.03 * s, y - 2.1 * s, Math.max(1, 0.06 * s), 1.7 * s, 0.12, floor);
    p.rect(x - 0.44 * s, y - 2.36 * s, 0.88 * s, Math.max(1, 0.16 * s), 0.8, floor);
  },
  shelter(p, x, y, s, tone, floor) {
    p.rect(x - 1.7 * s, y - 2.2 * s, 3.4 * s, 2.2 * s, tone * 0.5 + 0.08, floor);
    p.glow(x, y - 1.9 * s, Math.min(50, 2.4 * s), 0.4, floor);
    p.rect(x - 1.9 * s, y - 2.45 * s, 3.8 * s, 0.26 * s, tone * 1.2, floor);
    p.rect(x + 0.6 * s, y - 1.9 * s, 0.8 * s, 1.2 * s, 0.9, floor);
    p.rect(x + 0.7 * s, y - 1.6 * s, 0.6 * s, Math.max(1, 0.1 * s), 0.2, floor);
    p.rect(x - 1.4 * s, y - 0.55 * s, 1.8 * s, Math.max(1, 0.14 * s), 0.04, floor);
    for (const post of [-1.7, 1.6]) p.rect(x + post * s, y - 2.2 * s, Math.max(1, 0.12 * s), 2.2 * s, 0.05, floor);
  },
  barn(p, x, y, s, tone, floor) {
    p.shape([[x - 5 * s, y - 3.6 * s], [x - 3.8 * s, y - 5.8 * s], [x, y - 7 * s], [x + 3.8 * s, y - 5.8 * s], [x + 5 * s, y - 3.6 * s]], tone * 0.6, floor);
    p.rect(x - 4.6 * s, y - 3.6 * s, 9.2 * s, 3.6 * s, tone, floor);
    if (s > 3) for (let plank = -4; plank < 5; plank += 1) p.rect(x + plank * s, y - 3.6 * s, 1, 3.6 * s, tone * 0.72, floor);
    p.rect(x - 1.5 * s, y - 3 * s, 3 * s, 3 * s, 0.04, floor);
    p.rect(x + 0.7 * s, y - 3 * s, 0.35 * s, 3 * s, 0.9, floor);
    p.rect(x - 0.5 * s, y - 5.4 * s, s, s, 0.04, floor);
  },
  stone(p, x, y, s, tone, floor) {
    p.shape([[x - 0.75 * s, y], [x - 0.62 * s, y - 2.3 * s], [x - 0.1 * s, y - 3 * s], [x + 0.5 * s, y - 2.6 * s], [x + 0.72 * s, y]], (at) => tone * (at < x ? 1.35 : 0.8), floor);
  },
  signpost(p, x, y, s, tone, floor) {
    p.rect(x - 0.06 * s, y - 2.7 * s, Math.max(1, 0.13 * s), 2.7 * s, tone, floor);
    for (const [turn, up, words] of [[1, 2.65, "MAST"], [-1, 2.2, "TOWN"]]) {
      const tip = x + turn * 1.6 * s;
      p.shape([[x, y - up * s], [tip - turn * 0.25 * s, y - up * s], [tip, y - (up - 0.17) * s], [tip - turn * 0.25 * s, y - (up - 0.34) * s], [x, y - (up - 0.34) * s]], Math.min(0.95, tone * 1.9), floor);
      if (s > 17) p.text(Math.min(x, tip) + 0.35 * s, y - up * s + 0.17 * s - 2, words, 0.05);
    }
  },
  sheep(p, x, y, s, tone, floor, eyes, turn) {
    if (s < 1.4) return;
    const wool = Math.min(0.95, tone * 2);
    for (const leg of [-0.32, -0.18, 0.2, 0.34]) p.rect(x + leg * s, y - 0.35 * s, Math.max(1, 0.07 * s), 0.35 * s, 0.03, floor);
    p.rect(x - 0.52 * s, y - 0.82 * s, 1.04 * s, 0.5 * s, wool, floor);
    p.rect(x - 0.42 * s, y - 0.92 * s, 0.84 * s, 0.68 * s, wool, floor);
    const face = x + turn * 0.6 * s;
    p.rect(face - 0.13 * s, y - 0.95 * s, 0.26 * s, 0.38 * s, 0.04, floor);
    // They look at the headlamps, and their eyes give them away.
    if (eyes > 0.2) for (const eye of [-0.09, 0.06]) p.rect(face + eye * s, y - 0.84 * s, Math.max(1, 0.05 * s), Math.max(1, 0.05 * s), eyes, floor);
  },
};

export const KINDS = Object.keys(DRAWN);
/** `eyes` is how much of the lamps an animal's eyes send back; `turn`, which way it faces. */
export const drawPlace = (p, kind, [x, y, s], tone, floor, eyes = 0, turn = 1) => {
  if (s > 0.6 && x > -14 * s && x < p.width + 14 * s) DRAWN[kind](p, x, y, s, tone, floor, eyes, turn);
};
