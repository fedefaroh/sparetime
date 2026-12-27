// The kinds of wood a road can go through: which trees, what grows under them, and whether they meet overhead. No React.
import { drawSprite, plant } from "./night-drive-scenery.js";

const mix = (from, to, share) => from + (to - from) * share;
const speck = (x, y = 0) => {
  // Mixed twice, or trees that stand next to each other come out the same.
  let h = Math.imul((x | 0) ^ Math.imul(y | 0, 668265263), 374761393);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// trees: [kind, how much of the wood is them]. roof: how much of the sky the branches cover.
export const WOODS = Object.freeze({
  mixed: { trees: [["broadleaf", 0.4], ["conifer", 0.35], ["birch", 0.25]], under: ["bush", "fern"], roof: 0 },
  birch: { trees: [["birch", 0.85], ["broadleaf", 0.15]], under: ["fern", "grass", "fern"], roof: 0.25 },
  pines: { trees: [["pine", 0.9], ["conifer", 0.1]], under: ["fern", "grass"], roof: 0 },
  oaks: { trees: [["oak", 0.8], ["birch", 0.2]], under: ["fern", "bush", "fern"], roof: 0.85 },
  firs: { trees: [["conifer", 0.9], ["pine", 0.1]], under: ["fern", "bush"], roof: 0 },
  dark: { trees: [["dead", 0.45], ["conifer", 0.35], ["pine", 0.2]], under: ["fern", "grass"], roof: 0.3, mist: true, eyes: true },
});
const TALL = { broadleaf: [7, 4], conifer: [8, 7], birch: [9, 4], pine: [16, 6], oak: [11, 4], dead: [8, 5] }; // metres, and how much more some are

/** Four metres of wood on one side of the road. `edge` is where the ground stops being the road's; `see` as in drawBeside. */
export function drawWood(p, name, { post, next, side, which, edge, bank, floor, air, tick, clear, own, was, see }) {
  const { trees, under, roof, mist, eyes } = WOODS[name];
  const { seen, stretch, glowing, fogAt } = see;
  // What grows where goes by the road as it was planned, so it's the same wood from either way.
  const [i, whose] = [own, was > 0 ? 1 : 0];
  const grows = (kind, n, out, up, tall, dim, hides = floor) => {
    const [x, y, s, wx, wz] = seen(post, side * out, up);
    // One right beside you is only a blur.
    if (s && (wz > (kind === "bough" ? 10 : 5) || tall < 3)) drawSprite(p, plant(kind, n), x, y, tall * s, glowing(wx, wz, post.i, which) * dim, air.haze, fogAt(wz), hides, speck(n, 3) > 0.5);
  };
  for (let row = 3; row >= 0; row -= 1) {
    const n = i * 5 + row * 11 + whose;
    if (speck(n, 21) > 0.94 - row * 0.08 || (clear && row < 3)) continue;
    let chance = speck(n, 22);
    const kind = (trees.find(([, share]) => (chance -= share) < 0) ?? trees[0])[0];
    // Oaks need room; the rest stand close.
    if (kind === "oak" && (i + row + whose) % 3) continue;
    const [least, more] = TALL[kind];
    grows(kind, n, edge + 1.7 + bank * 0.3 + row * 4 + speck(n, 23) * 2.6, bank, least + speck(n, 24) * more, [0.95, 0.72, 0.5, 0.34][row]);
    if (mist && row === 1 && next) {
      // Mist lying between the trunks, thicker in some places.
      const [low, high] = [stretch(post, next, side * (edge + 3)), stretch(post, next, side * (edge + 3), 1.5)];
      const thick = 0.12 + speck(i >> 2, 25) * 0.16;
      if (low && high) p.shape([low[0], low[1], high[1], high[0]].map(([x, y]) => [x, y]), (cx, cy) => mix(p.level[cy * p.width + cx], 0.16 + air.haze * 0.7 + air.dark * 0.4, thick), floor);
    }
  }
  // Somebody watching, further in. They blink.
  if (eyes && speck(i, was + 26) > 0.86 && (tick + i * 53) % 260 > 9) {
    const [x, y, s, , z] = seen(post, side * (edge + 4 + speck(i, 27) * 4), 0.5 + speck(i, 28) * 1.8);
    if (s > 2.2 && s < 40) for (const at of [-0.11, 0.11]) p.rect(x + at * s, y, Math.max(1, 0.07 * s), Math.max(1, 0.07 * s), 0.85 * (1 - fogAt(z)), floor);
  }
  for (let k = 1; k >= 0; k -= 1) if (speck(i * 2 + k, was + 29) > 0.2) grows(under[(i + k) % under.length], i * 2 + k, edge + 0.6 + k * 2.1 + speck(i, 30 + k), bank ? bank - 0.25 : -0.05, 0.75 + speck(i, 32 + k) * 0.75, 0.9 - k * 0.2);
  // Branches over the road. They're well above it, so they never hide where it goes.
  if (roof && i % 2 === whose && speck(i, 33) < roof) grows("bough", i, 2.6 + speck(i, 34) * 2.4, 7.9 + speck(i, 35) * 0.9, 4 + speck(i, 36) * 1.2, 0.62, Infinity);
}
