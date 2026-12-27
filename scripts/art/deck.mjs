// Sparetime's own deck: fifty-two cards and four backs, 44 by 62 each, on one sheet.
// Spades and clubs are solid; hearts and diamonds are hollow, so the two colors never need color.
// Each suit is a part of the valley: spades the mast at night, hearts the town, clubs the wood, diamonds the hills.
import { PixelBuffer, mast, poly, seeded } from "./kit.mjs";
export const CARD_W = 44, CARD_H = 62;
const [INK, DIM, MID, SOFT, PALE, PAPER] = [13, 84, 122, 163, 204, 247];
const SPADE = 0, HEART = 1, CLUB = 2;

const PIPS = [
  ["...#...", "..###..", ".#####.", "#######", "#######", "##.#.##", "..###.."],
  [".##.##.", "#######", "#######", "#######", ".#####.", "..###..", "...#..."],
  ["..###..", "..###..", "#######", "#######", "##.#.##", "...#...", "..###.."],
  ["...#...", "..###..", ".#####.", "#######", ".#####.", "..###..", "...#..."],
];
const GLYPHS = {
  A: ["..###..", ".#####.", "##...##", "##...##", "#######", "#######", "##...##", "##...##", "##...##"],
  2: [".#####.", "#######", "##...##", ".....##", "...###.", ".###...", "##.....", "#######", "#######"],
  3: ["######.", "#######", ".....##", "..####.", "..####.", ".....##", ".....##", "#######", "######."],
  4: ["....##.", "...###.", "..####.", ".##.##.", "##..##.", "#######", "#######", "....##.", "....##."],
  5: ["#######", "#######", "##.....", "######.", "#######", ".....##", "##...##", "#######", ".#####."],
  6: [".#####.", "######.", "##.....", "######.", "#######", "##...##", "##...##", "#######", ".#####."],
  7: ["#######", "#######", ".....##", "....##.", "....##.", "...##..", "...##..", "..##...", "..##..."],
  8: [".#####.", "#######", "##...##", ".#####.", ".#####.", "##...##", "##...##", "#######", ".#####."],
  9: [".#####.", "#######", "##...##", "##...##", "#######", ".######", ".....##", ".######", ".#####."],
  10: ["##.####.", "##.####.", "##.#..#.", "##.#..#.", "##.#..#.", "##.#..#.", "##.#..#.", "##.####.", "##.####."].map((r) => r.replace(/^##\.####\.$/, "##.#####").replace(/^##\.#\.\.#\.$/, "##.##.##")),
  J: ["....###", "....###", ".....##", ".....##", ".....##", "##...##", "##...##", "#######", ".#####."],
  Q: [".#####.", "#######", "##...##", "##...##", "##...##", "##.#.##", "##.####", "######.", ".###.##"],
  K: ["##...##", "##..##.", "##.##..", "####...", "####...", "##.##..", "##.##..", "##..##.", "##...##"],
};
export const NAMES = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const stamp = (p, x, y, rows, g) => rows.forEach((row, j) => [...row].forEach((c, i) => c === "#" && p.set(x + i, y + j, g)));
export function pip(p, suit, x, y, ink = INK, paper = PAPER) {
  const rows = PIPS[suit], on = (i, j) => rows[j]?.[i] === "#";
  stamp(p, x, y, rows, ink);
  if (suit % 2) for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (on(i, j) && on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1)) p.set(x + i, y + j, paper);
}
/** Whether a point of the big pip, -1 to 1 each way, is inside it. */
const heart = (x, y) => { const a = x * 1.18, b = -y * 1.12 + 0.12; return (a * a + b * b - 1) ** 3 - a * a * b ** 3 < 0; };
const stem = (x, y) => y > 0.2 && Math.abs(x) < 0.07 + Math.max(0, y - 0.45) * 0.55 && y < 1;
const BIG = [
  (x, y) => heart(x, -(y + 0.12)) || stem(x, y), heart,
  (x, y) => Math.hypot(x, y + 0.5) < 0.45 || Math.hypot(x - 0.5, y - 0.18) < 0.45 || Math.hypot(x + 0.5, y - 0.18) < 0.45 || Math.hypot(x, y) < 0.3 || stem(x, y),
  (x, y) => Math.abs(x) / 0.82 + Math.abs(y) < 1,
];
const LAYOUT = { 2: [[22, 22], [22, 54]], 3: [[22, 22], [22, 38], [22, 54]], 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0 };
const pairs = (...ys) => ys.flatMap((y) => [[11, y], [33, y]]);
LAYOUT[4] = pairs(22, 54); LAYOUT[5] = [...LAYOUT[4], [22, 38]]; LAYOUT[6] = pairs(22, 38, 54); LAYOUT[7] = [...LAYOUT[6], [22, 30]]; LAYOUT[8] = [...LAYOUT[7], [22, 46]];
LAYOUT[9] = [...pairs(22, 33, 43, 54), [22, 38]]; LAYOUT[10] = [...pairs(22, 33, 43, 54), [22, 27], [22, 49]];

const land = (p, f, light, x0 = 3, x1 = 41, y1 = 59) => { for (let x = x0; x < x1; x++) for (let y = Math.round(f(x)); y < y1; y++) p.shade(x, y, light); };
const tree = (p, x, foot, tall, g) => { for (let j = 0; j < tall; j++) { const h = Math.round(j * 0.32 * (1 - (j % 3) * 0.12)); p.rect(x - h, foot - tall + j, h * 2 + 1, 1, g); } p.rect(x, foot, 1, 2, g); };
const home = (p, x, foot, w, h, wall, roof, lit) => { p.rect(x, foot - h, w, h, wall); for (let q = 0; q <= w / 2; q++) p.rect(x - 1 + q, foot - h - q, w + 2 - q * 2, 1, roof); p.rect(x + 2, foot - h + 2, 2, 2, lit); if (w > 8) p.rect(x + w - 4, foot - h + 2, 2, 2, lit); };
/** The suit's place, behind a portrait. */
const PLACES = [
  (p) => { p.wash(3, 17, 38, 42, (x, y) => 0.04 + (y / 42) * 0.2); const r = seeded(8); for (let i = 0; i < 16; i++) p.set(4 + r() * 36, 18 + r() * 18, PAPER); mast(p, 36, 48, 24, SOFT, 3); land(p, (x) => 47 + Math.sin(x * 0.2) * 1.6, 0.3); },
  (p) => { p.wash(3, 17, 38, 42, (x, y) => 0.92 - (y / 42) * 0.3); home(p, 4, 48, 9, 9, PALE, INK, INK); home(p, 31, 48, 9, 13, PAPER, DIM, INK); p.rect(3, 48, 38, 11, DIM); },
  (p) => { p.wash(3, 17, 38, 42, (x, y) => 0.4 + (y / 42) * 0.35); for (const [x, t] of [[5, 22], [11, 15], [34, 18], [39, 25]]) tree(p, x, 50, t, INK); p.rect(3, 50, 38, 9, INK); },
  (p) => { p.wash(3, 17, 38, 42, (x, y) => 0.98 - (y / 42) * 0.22); p.disc(34, 24, 4, PAPER); for (let a = 0; a < 6.28; a += 0.2) p.set(34 + Math.round(Math.cos(a) * 5), 24 + Math.round(Math.sin(a) * 5), INK); land(p, (x) => 40 + Math.sin(x * 0.16 + 1) * 4, 0.62); land(p, (x) => 47 + Math.sin(x * 0.14 + 4) * 3, 0.36); },
];
/** Jack, Queen and King: one person from that part of the valley. */
function portrait(p, suit, rank) {
  PLACES[suit](p);
  const dark = suit % 2 === 0, hair = [PAPER, INK, PALE, DIM][suit], cloth = dark ? PALE : INK, trim = dark ? INK : PAPER, edge = suit === SPADE ? PAPER : suit === CLUB ? PAPER : INK;
  const body = [[8, 59], [10, 50], [16, 45], [28, 45], [34, 50], [36, 59]];
  poly(p, body.map(([x, y]) => [x + (x < 22 ? -1 : 1), y - 1]), edge); poly(p, body, cloth);
  const oval = (rx, ry, cy, g, cx = 22) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 <= 1) p.set(cx + x, cy + y, g); };
  if (rank === 12) { oval(9, 9, 34, edge); oval(8, 8, 34, hair); p.rect(14, 34, 17, 13, hair); p.rect(13, 34, 1, 13, edge); p.rect(31, 34, 1, 13, edge); } else { oval(8, 9, 34, edge); }
  p.rect(19, 42, 7, 5, SOFT); oval(6, 8, 35, PAPER); // neck and face
  for (let y = 29; y < 43; y++) p.set(28 - (y > 40 ? 1 : 0), y, SOFT);
  if (rank !== 12) { p.rect(15, 29, 2, 6, hair); p.rect(28, 29, 2, 6, hair); p.rect(16, 28, 13, 2, hair); } else { p.rect(16, 28, 13, 2, hair); p.rect(16, 30, 4, 1, hair); p.rect(25, 30, 4, 1, hair); }
  // eyes, nose, mouth
  for (const x of [19, 25]) { p.rect(x - 1, 32, 3, 1, INK); p.rect(x, 34, 1, 2, INK); } p.rect(22, 35, 1, 3, MID); p.set(23, 37, MID); p.rect(21, 40, 3, 1, INK);
  if (rank === 13) { poly(p, [[15, 37], [19, 39], [26, 39], [30, 37], [28, 46], [22, 51], [16, 46]], hair); p.rect(19, 38, 7, 1, hair === INK ? DIM : hair); p.rect(20, 41, 5, 1, hair === INK || hair === DIM ? PAPER : INK); for (let y = 43; y < 49; y += 2) p.rect(22, y, 1, 1, hair === INK || hair === DIM ? PALE : MID); }
  // what they wear on their heads
  if (rank === 13) { poly(p, [[13, 29], [12, 18], [17, 23], [22, 16], [28, 23], [33, 18], [32, 29]], INK); poly(p, [[15, 27], [14, 21], [18, 25], [22, 19], [27, 25], [31, 21], [30, 27]], PAPER); p.rect(14, 26, 18, 2, INK); for (let x = 16; x < 31; x += 4) p.rect(x, 26, 2, 1, PAPER); }
  if (rank === 12) { p.rect(15, 26, 15, 2, INK); for (const [x, h] of [[15, 3], [18, 4], [22, 6], [26, 4], [29, 3]]) { p.rect(x, 26 - h, 1, h, INK); p.set(x, 25 - h, PAPER); } p.set(22, 26, PAPER); }
  if (rank === 11) { poly(p, [[13, 29], [15, 22], [22, 20], [30, 23], [33, 29]], INK); p.rect(13, 28, 20, 1, PALE); p.line(29, 25, 36, 17, PAPER); p.line(30, 25, 37, 18, PAPER); p.line(30, 26, 38, 19, INK); }
  // the collar, and the suit worn on it
  if (rank !== 13) { poly(p, [[16, 45], [22, 52], [29, 45], [26, 44], [22, 48], [18, 44]], trim); }
  for (const [x, y] of [[12, 53], [32, 53], [14, 57], [30, 57]]) p.rect(x, y, 2, 2, trim);
  if (rank !== 13) { p.rect(18, 51, 9, 8, trim); pip(p, suit, 19, 51, cloth, trim); }
}
function ace(p, suit) {
  const cx = 22, cy = 38, s = 18, shape = BIG[suit], on = (x, y) => shape((x - cx) / s, (y - cy) / s);
  for (let y = 18; y < 60; y++) for (let x = 2; x < 42; x++) if (on(x, y)) { const edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1); p.set(x, y, suit % 2 && !edge ? PAPER : INK); }
  const inside = (draw) => { const q = new PixelBuffer(CARD_W, CARD_H); q.pixels.fill(1); draw(q); for (let y = 0; y < CARD_H; y++) for (let x = 0; x < CARD_W; x++) { const v = q.pixels[y * CARD_W + x]; if (v !== 1 && on(x, y) && on(x - 2, y) && on(x + 2, y) && on(x, y - 2) && on(x, y + 2)) p.set(x, y, v); } };
  inside((q) => {
    const r = seeded(3 + suit);
    if (suit === SPADE) { for (let i = 0; i < 22; i++) q.set(8 + r() * 28, 24 + r() * 20, i % 3 ? SOFT : PAPER); mast(q, 22, 46, 18, PALE, 4); }
    if (suit === HEART) { for (const [x, w, h] of [[10, 9, 7], [26, 9, 9], [18, 9, 12]]) home(q, x, 47, w, h, PALE, INK, INK); q.rect(4, 47, 38, 2, INK); for (let i = 0; i < 9; i++) q.set(6 + r() * 32, 27 + r() * 6, SOFT); }
    if (suit === CLUB) for (const [x, f, t] of [[22, 38, 16], [13, 48, 11], [31, 48, 11]]) { tree(q, x, f, t, SOFT); q.rect(x, f - t, 1, 3, PAPER); }
    if (suit === 3) { q.disc(22, 34, 5, INK); q.disc(22, 34, 4, PAPER); for (let a = 0; a < 6.28; a += 0.785) q.line(22 + Math.cos(a) * 7, 34 + Math.sin(a) * 7, 22 + Math.cos(a) * 9, 34 + Math.sin(a) * 9, INK); land(q, (x) => 45 + Math.sin(x * 0.22) * 2, 0.3, 3, 41, 60); }
  });
}
const frame = (p, g = INK) => { p.rect(0, 0, CARD_W, 1, g); p.rect(0, CARD_H - 1, CARD_W, 1, g); p.rect(0, 0, 1, CARD_H, g); p.rect(CARD_W - 1, 0, 1, CARD_H, g); for (const [x, y] of [[1, 1], [CARD_W - 2, 1], [1, CARD_H - 2], [CARD_W - 2, CARD_H - 2]]) p.set(x, y, g); };
/** `rank` 1 to 13. */
export function drawCard(suit, rank) {
  const p = new PixelBuffer(CARD_W, CARD_H); p.rect(0, 0, CARD_W, CARD_H, PAPER);
  if (rank === 1) ace(p, suit); else if (rank > 10) { p.rect(2, 16, 40, 44, INK); portrait(p, suit, rank); } else for (const [x, y] of LAYOUT[rank]) pip(p, suit, x - 3, y - 3);
  if (rank > 10) for (let y = 16; y < 60; y++) for (const x of [2, 41]) p.set(x, y, INK);
  stamp(p, 4, 4, GLYPHS[NAMES[rank - 1]], INK); pip(p, suit, rank === 10 ? 15 : 14, 5); frame(p); return p;
}
export const BACKS = {
  window(p) { // the window at home, with the rain on it
    p.rect(3, 3, 38, 56, INK); for (const [x, y] of [[5, 5], [23, 5], [5, 32], [23, 32]]) p.wash(x, y, 16, 25, (i, j) => 0.3 + ((y - 5 + j) / 56) * 0.5);
    const r = seeded(12); for (let i = 0; i < 26; i++) { const x = r() > 0.5 ? 5 + r() * 15 : 23 + r() * 15, y = r() > 0.5 ? 5 + r() * 21 : 32 + r() * 10; p.rect(x, y, 1, 3, PAPER); }
    for (const x0 of [5, 23]) { for (let x = x0; x < x0 + 16; x++) for (let y = Math.round(48 + Math.sin(x * 0.2 + 1) * 3); y < 57; y++) p.set(x, y, DIM); } mast(p, 31, 50, 13, INK, 3);
  },
  moths(p) { // moths in a net of diamonds
    p.rect(3, 3, 38, 56, INK); for (let y = 4; y < 58; y++) for (let x = 4; x < 40; x++) if ((x + y - 5) % 18 === 0 || (x - y + 72) % 18 === 0) p.set(x, y, SOFT);
    const M = ["##...##", "###.###", "#######", ".#####.", ".##.##.", ".#...#."]; for (const [x, y] of [[21.5, 10], [21.5, 28], [21.5, 46], [12.5, 19], [30.5, 19], [12.5, 37], [30.5, 37]]) stamp(p, Math.round(x - 3), y - 1, M, PAPER);
  },
  tide(p) { // waves, one behind another
    p.rect(3, 3, 38, 56, PAPER); for (let k = 0; k < 11; k++) for (let x = 3; x < 41; x++) { const a = ((x + (k % 2) * 6) % 12) - 5.5, y = 6 + k * 5 - Math.sqrt(Math.max(0, 36 - a * a)) * 0.8 + 4; for (const [d, g] of [[0, INK], [1, INK], [3, SOFT], [4, SOFT]]) if (y + d > 3 && y + d < 58) p.set(x, Math.round(y + d), g); } p.rect(3, 3, 38, 1, INK); p.rect(3, 58, 38, 1, INK); p.rect(3, 3, 1, 56, INK); p.rect(40, 3, 1, 56, INK);
  },
  compass(p) { // the falcon's compass, the same whichever way up
    p.rect(3, 3, 38, 56, INK); p.rect(5, 5, 34, 52, PALE); p.rect(6, 6, 32, 50, INK); const cx = 21.5, cy = 30.5;
    for (let y = 7; y < 55; y++) for (let x = 7; x < 37; x++) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if ((d > 12.6 && d < 13.8) || (d > 9.4 && d < 10)) p.set(x, y, PALE); }
    for (const [a, l, w] of [[0.785, 11, 2.4], [2.356, 11, 2.4], [0, 14, 3.2], [1.571, 19, 3.2]]) for (const s of [0, Math.PI]) { const c = Math.cos(a + s), n = Math.sin(a + s), at = (u, v) => [cx + 0.5 + c * u - n * v, cy + 0.5 + n * u + c * v]; poly(p, [at(0, 0), at(w, w), at(l, 0)], PAPER); poly(p, [at(0, 0), at(w, -w), at(l, 0)], SOFT); }
    for (const [x, y] of [[9, 9], [31, 9], [9, 49], [31, 49]]) { p.rect(x + 1, y, 2, 4, PALE); p.rect(x, y + 1, 4, 2, PALE); }
  },
};
export function drawBack(id) { const p = new PixelBuffer(CARD_W, CARD_H); p.rect(0, 0, CARD_W, CARD_H, PAPER); BACKS[id](p); frame(p); return p; }
/** Thirteen across: a row for each suit, then the backs. */
export function drawDeck() {
  const sheet = new PixelBuffer(CARD_W * 13, CARD_H * 5);
  const put = (card, col, row) => { for (let y = 0; y < CARD_H; y++) for (let x = 0; x < CARD_W; x++) sheet.set(col * CARD_W + x, row * CARD_H + y, card.pixels[y * CARD_W + x]); };
  for (let suit = 0; suit < 4; suit++) for (let rank = 1; rank <= 13; rank++) put(drawCard(suit, rank), rank - 1, suit);
  Object.keys(BACKS).forEach((id, i) => put(drawBack(id), i, 4));
  return sheet;
}
