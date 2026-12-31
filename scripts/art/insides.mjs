// Every app as it looks inside, kept simple: one small Sparetime window, the same for all of them,
// in front of the app's own cover, softened. Shown on the app's page in the App Store.
import { blur } from "../../src/lib/misted-glass.js";
import { CARD_W, drawCard } from "./deck.mjs";
import { LAMP, lookAt, openHouse, solve } from "../../src/lib/lamplight.js";
import { HOUSES } from "../../src/lib/lamplight-houses.js";
import { createHouse, drawOutside } from "../../src/lib/lamp-house.js";
import { drawHome, heightOf } from "../../src/lib/lamp-homes.js";
import { drawTree } from "../../src/lib/lamp-lane.js";
import { drawLantern } from "../../src/lib/moth-porch.js";
import { drawMoth } from "../../src/lib/mothlight-draw.js";
import { drawEnvelope, drawSmall } from "../../src/lib/post-things.js";
import { reelAt } from "../../src/lib/signal-room.js";
import { drawPot as fullPot, growPlant, outlined } from "../../src/lib/sill-plants.js";
import { drawTool } from "../../src/lib/sill-things.js";
import { LID } from "../../src/lib/music-box-tunes.js";
import { Turning, createStage, sceneOf } from "../../src/lib/music-stage.js";
import { drawCrank, drawDeck } from "../../src/lib/music-works.js";
import { drawPerson } from "../../src/lib/chat-person.js";
import { createPlace } from "../../src/lib/chat-places.js";
import { drawCork } from "../../src/lib/bulletin-green.js";
import { drawSheet } from "../../src/lib/bulletin-paper.js";
import { PORTRAITS } from "../../src/lib/bulletin-portraits.js";
import { flying } from "../../src/lib/falcon-bird.js";
import { coverPlan, drawJournal } from "../../src/lib/journal-art.js";
import { patternPixels } from "../../src/lib/pattern-math.js";
import { Light } from "../../src/lib/night-drive-light.js";
import { PixelBuffer, limb, mast, poly, ring, seeded, text } from "./kit.mjs";
const W = 122, H = 84; // the inside of the window
const [INK, DIM, MID, SOFT, PALE, PAPER] = [13, 84, 122, 163, 204, 247];

const lines = (p, x, y, widths, gray = MID, gap = 5) => widths.forEach((w, i) => p.rect(x, y + i * gap, w, 1, gray));
const box = (p, x, y, w, h, fill = PAPER, edge = INK) => { p.rect(x, y, w, h, edge); p.rect(x + 1, y + 1, w - 2, h - 2, fill); };
const key = (p, x, y, w, h, on = false) => box(p, x, y, w, h, on ? INK : 232, on ? INK : SOFT);
const middle = (p, y, words, gray, k = 1, x = W / 2) => text(p, Math.round(x - (words.length * 4 - 1) * k / 2), y, words, gray, k);
const hill = (p, from, to, base, size, light, turn = 0) => { for (let x = from; x < to; x += 1) for (let y = Math.round(base + Math.sin(x * 0.07 + turn) * size); y < H; y += 1) p.shade(x, y, light); };
const play = (p, x, y, s, gray) => { for (let i = 0; i < s; i += 1) p.rect(x + i, y + (i >> 1), 1, s - 2 * (i >> 1), gray); };
const sprite = (p, x, y, rows, gray, k = 1) => rows.forEach((row, j) => [...row].forEach((c, i) => c === "#" && p.rect(x + i * k, y + j * k, k, k, gray)));

export const INSIDES = {
  falcon(p) {
    // The valley at dawn, two rocks to get through, and the strap along the foot.
    const q = new Light(W, 64);
    q.rect(0, 0, W, 64, (x, y) => 0.2 + (y / 64) * 0.34 + 0.5 * Math.max(0, 1 - Math.hypot(x - 74, y - 48) / 52) ** 2); q.disc(74, 48, 8, 0.99);
    for (const [base, size, turn, tone] of [[48, 5, 1, 0.36], [56, 4, 4, 0.13]]) for (let x = 0; x < W; x += 1) q.rect(x, Math.round(base + Math.sin(x * 0.07 + turn) * size), 1, 64, tone);
    for (const [x, top, gap] of [[58, 15, 32], [102, 27, 28]]) for (const [y, h, cap] of [[0, top, top - 3], [top + gap, 64, top + gap]]) { q.rect(x, y, 14, h, (a, b) => ((b + a * 0.4) % 6 < 1.4 ? 0.36 : 0.22)); q.rect(x, y, 1, h, 0.75); q.rect(x - 2, cap, 18, 3, 0.05); q.rect(x - 2, cap, 18, 1, 0.9); }
    const { light, x, y } = flying(0.78, 0.8, -0.16);
    light.level.forEach((v, n) => v >= 0 && q.set(30 - x + (n % light.width), 33 - y + Math.floor(n / light.width), v));
    q.level.forEach((v, n) => p.shade(n % W, Math.floor(n / W), Math.max(0, Math.min(1, v))));
    p.wash(0, 64, W, 20, 0.26); p.rect(0, 64, W, 1, INK); for (let a = 1; a < W; a += 5) p.rect(a, 66, 3, 1, PALE);
    p.rect(4, 70, 22, 11, DIM); p.rect(29, 70, 52, 11, INK); text(p, 33, 73, "12", PAPER); p.rect(84, 70, 34, 11, PAPER); middle(p, 73, "FLAP", INK, 1, 101);
  },
  hangman(p) {
    // The cornfield: three pieces of him up, a word half found on the fence with its crows, and the letters on their nails.
    p.wash(0, 0, W, 52, (x, y) => 0.95 - y / 420); hill(p, 0, W, 27, 3, 0.6); hill(p, 0, W, 33, 1, 0.3); mast(p, 101, 28, 22, INK);
    const random = seeded(7); for (let y = 34; y < 52; y += 1) for (let x = 0; x < W; x += 1) p.shade(x, y, 0.66 - (y - 34) / 130);
    for (let i = 0; i < 150; i += 1) { const x = (random() * W) | 0, y = 34 + ((random() * 16) | 0); p.rect(x, y, 1, 3, i % 3 ? DIM : PAPER); }
    p.rect(55, 16, 2, 34, INK); p.rect(38, 17, 36, 2, INK); poly(p, [[47, 17], [65, 17], [68, 39], [44, 39]], INK); p.rect(38, 16, 12, 5, INK);
    for (let y = 18; y < 38; y += 3) for (let x = 47 + (y % 2) * 2; x < 66; x += 4) p.rect(x, y, 2, 2, DIM);
    for (const [dx, dy] of [[-5, -1], [-6, 1], [-5, 3]]) p.line(38, 18, 38 + dx, 18 + dy, INK);
    p.disc(56, 10, 6, INK); p.disc(56, 10, 5, PAPER); for (const x of [53, 58]) p.rect(x, 8, 2, 2, INK); p.rect(53, 12, 6, 1, INK);
    p.rect(0, 50, W, 4, SOFT); p.rect(0, 50, W, 1, INK); p.rect(0, 54, W, 1, INK); p.rect(0, 55, W, 6, DIM);
    "CR  E".split("").forEach((c, i) => { const x = 23 + i * 16; p.rect(x + 1, 50, 14, 14, INK); box(p, x, 48, 14, 14); if (c === " ") p.rect(x + 3, 58, 8, 1, MID); else text(p, x + 4, 50, c, INK, 2); });
    for (const x of [26, 90]) { p.rect(x, 44, 6, 3, INK); p.rect(x + 5, 42, 3, 3, INK); p.set(x + 8, 43, INK); p.set(x - 1, 45, INK); p.rect(x + 2, 47, 1, 1, INK); }
    p.rect(0, 63, W, 21, 190); p.rect(0, 63, W, 1, INK); for (let x = 14; x < W; x += 19) p.rect(x, 64, 1, 20, SOFT);
    for (let i = 0; i < 26; i += 1) { const x = 4 + (i % 13) * 9, y = i < 13 ? 66 : 75, on = [2, 4, 17].includes(i), out = [0, 8, 25].includes(i); if (out) p.rect(x + 1, y + 1, 5, 5, SOFT); else box(p, x, y, 7, 7, on ? INK : PAPER); if (!on && !out) p.rect(x + 3, y + 2, 1, 3, DIM); }
  },
  dice(p) {
    // The lookout table in the middle of The Point: two boats waiting off the headland, solid dice in the well, and the harbour on its board.
    p.wash(0, 0, W, 16, (x, y) => 0.94 - y / 260); hill(p, 0, W, 14, 2, 0.6); p.wash(0, 16, W, 14, (x, y) => 0.5 - y / 200);
    for (let i = 0; i < 16; i += 1) p.rect((i * 37) % W, 18 + ((i * 5) % 11), 5, 1, i % 3 ? SOFT : DIM);
    poly(p, [[48, 21], [54, 14], [68, 14], [74, 21]], INK); p.rect(59, 3, 5, 12, INK); p.rect(60, 5, 3, 9, PAPER); p.rect(60, 8, 3, 2, INK); p.rect(60, 12, 3, 1, INK); p.rect(58, 4, 7, 1, INK);
    for (const x of [24, 96]) { p.rect(x - 6, 25, 13, 1, INK); p.rect(x - 5, 26, 11, 2, INK); p.rect(x, 16, 1, 9, INK); for (let i = 0; i < 7; i += 1) p.rect(x - 1 - (i >> 1), 17 + i, (i >> 1) + 1, 1, PAPER); }
    p.rect(0, 30, W, 10, PALE); p.rect(0, 30, W, 1, INK); p.rect(0, 39, W, 1, INK);
    [4, 5, 6, 7, 8, 9, 10].forEach((n, i) => { const x = Math.round((i * W) / 7), on = i === 1 || i === 5; if (on) p.rect(x, 30, 18, 10, INK); text(p, x + (n > 9 ? 5 : 7), 33, String(n), on ? PAPER : INK); });
    p.rect(0, 40, W, 44, 178); for (const y of [54, 70]) p.rect(0, y, W, 1, DIM); p.rect(3, 43, 72, 38, INK); p.rect(4, 44, 70, 36, PALE); p.rect(6, 46, 66, 32, INK); p.wash(7, 48, 64, 30, 0.3);
    const die = (x, y, pips) => { p.rect(x + 17, y + 5, 6, 17, INK); p.rect(x, y, 18, 23, INK); p.rect(x + 1, y + 1, 16, 15, PAPER); p.rect(x + 1, y + 17, 16, 5, SOFT); for (const n of pips) p.rect(x + 3 + (n % 3) * 5, y + 3 + ((n / 3) | 0) * 4, 3, 3, INK); for (const at of [4, 11]) p.rect(x + at, y + 19, 3, 1, INK); };
    die(14, 51, [0, 2, 4, 6, 8]); die(43, 53, [0, 2, 6, 8]);
    p.rect(79, 43, 41, 38, INK); p.rect(80, 44, 39, 36, 226); p.rect(82, 62, 35, 1, SOFT);
    for (const [y, n, boats] of [[46, "7", 4], [65, "4", 5]]) { text(p, 111, y, n, INK, 1); p.rect(83, y + 1, 14, 1, DIM); p.rect(83, y + 3, 9, 1, SOFT); for (let i = 0; i < 5; i += 1) { const x = 83 + i * 7; if (i < boats) { p.rect(x, y + 11, 5, 1, INK); p.rect(x + 1, y + 12, 3, 1, INK); p.rect(x + 2, y + 7, 1, 4, INK); p.rect(x + 1, y + 9, 1, 2, DIM); } else p.rect(x, y + 12, 5, 1, SOFT); } }
  },
  cards(p) {
    // The table on the train: the valley out of the window, a game on the felt, and nine cards of the house.
    p.wash(0, 0, W, 26, (x, y) => 0.12 + y / 80); hill(p, 0, W, 16, 2, 0.34); p.rect(0, 21, W, 5, INK);
    p.disc(19, 9, 5, PAPER); p.rect(16, 7, 2, 2, PALE); mast(p, 103, 20, 16, INK);
    for (const [x, w] of [[36, 13], [66, 11], [82, 13]]) { for (let i = 0; i < 5; i += 1) p.rect(x - 1 + i, 14 - i, w + 2 - i * 2, 1, INK); p.rect(x, 14, w, 8, INK); p.rect(x + 2, 16, 2, 3, PAPER); p.rect(x + w - 4, 16, 2, 3, PAPER); }
    for (const x of [5, 30, 55, 60, 112]) for (let i = 0; i < 9; i += 1) p.rect(x - (i >> 2), 13 + i, (i >> 2) * 2 + 1, 1, INK);
    p.rect(0, 26, W, 3, 226); p.rect(0, 29, W, 1, INK); p.rect(0, 30, W, H - 30, 178);
    p.rect(3, 32, 79, 50, INK); p.rect(4, 33, 77, 48, 226); p.rect(6, 35, 73, 44, INK); p.rect(7, 36, 71, 42, 52);
    p.rect(85, 32, 34, 50, INK); p.rect(86, 33, 32, 48, 226); lines(p, 90, 36, [24, 16], DIM, 3); [3, 2, 1].forEach((pairs, storey) => { for (let n = 0; n < pairs; n += 1) for (let i = 0; i < 7; i += 1) { const x = 88 + storey * 5 + n * 9 + (storey ? -storey + 1 : 0), y = 66 - storey * 8 - i; p.rect(x + (i >> 1), y, 2, 1, INK); p.rect(x + 7 - (i >> 1), y, 2, 1, i % 2 ? INK : DIM); } if (pairs > 1) p.rect(90 + storey * 4, 59 - storey * 8, pairs * 9 - 4, 1, INK); }); key(p, 88, 70, 13, 9); key(p, 103, 70, 13, 9, true);
    // each card at a third of its size, so only its place and its suit are left
    const put = (x, y, suit, rank) => { if (suit < 0) { box(p, x, y, 14, 20, DIM); p.rect(x + 2, y + 2, 10, 16, SOFT); p.rect(x + 3, y + 3, 8, 14, DIM); return; } const card = drawCard(suit, rank); box(p, x, y, 14, 20); for (let j = 0; j < 7; j += 1) for (let i = 0; i < 7; i += 1) if (card.pixels[(5 + j) * CARD_W + 14 + i + (rank === 10 ? 1 : 0)] === INK) { p.set(x + 3 + i, y + 3 + j, INK); p.set(x + 3 + i, y + 11 + j, y > 50 || rank > 6 ? INK : PAPER); } };
    [[1, [[0, 11]]], [2, [[1, 8]]], [1, [[2, 10], [1, 9]]], [0, [[3, 12]]]].forEach(([down, up], i) => { let y = 38; for (let n = 0; n < down; n += 1) { put(9 + i * 17, y, -1); y += 4; } for (const [suit, rank] of up) { put(9 + i * 17, y, suit, rank); y += 10; } });
  },
  "night-drive"(p) {
    // the road from the seat: as far as the lamps reach, and no further
    p.wash(0, 0, W, H, (x, y) => (y < 30 ? 0.1 + y / 400 : 0.12)); const cx = 61;
    for (let y = 30; y < 62; y += 1) { const d = y - 28, half = d * 1.75; for (let x = 0; x < W; x += 1) { const u = Math.abs(x - cx - 3) / half, lamp = Math.exp(-(((x - cx) / (9 + d * 1.1)) ** 2)) * (1 - Math.abs(d - 19) / 34); if (u < 1) p.shade(x, y, 0.12 + lamp * 0.62); else p.shade(x, y, 0.08 + lamp * 0.24); if (Math.abs(u - 0.95) < 0.04) p.set(x, y, lamp > 0.1 ? PAPER : MID); } if ([31, 32, 35, 36, 37, 43, 44, 45, 46, 56, 57, 58, 59, 60, 61].includes(y)) p.rect(cx + 2, y, Math.max(1, Math.round(d / 9)), 1, PAPER); }
    for (const [x, y, h] of [[24, 40, 9], [101, 40, 9], [42, 33, 4], [83, 33, 4]]) p.rect(x, y - h, h > 5 ? 2 : 1, h, PAPER);
    p.rect(0, 62, W, H - 62, INK); p.rect(0, 62, W, 1, DIM); ring(p, 30, 88, 21, PALE, 3); p.rect(66, 68, 42, 11, DIM); p.rect(68, 70, 38, 5, PAPER); p.rect(82, 70, 2, 5, INK);
  },
  windowsill(p) {
    // The kitchen window: three pots in front of the valley, and the shelf with its tools. The plants, pots and tools are the app's own drawing.
    const l = new Light(W, 64), piece = (w, h, x, y, draw) => { const q = new Light(w, h); q.level.fill(-1); draw(q); q.level.forEach((v, i) => { if (v >= 0) l.set(x + (i % w), y + ((i / w) | 0), v); }); };
    l.rect(0, 0, W, 64, (_, y) => 0.78 + y / 500); for (const [y, high, long, v] of [[34, 3, 15, 0.64], [42, 2, 10, 0.48]]) for (let x = 0; x < W; x += 1) l.rect(x, Math.round(y + Math.sin(x / long) * high), 1, 64, v);
    for (const x of [0, 40, 79, 118]) { l.rect(x - 1, 0, 6, 57, 0.03); l.rect(x, 0, 4, 57, 0.92); } l.rect(0, 0, W, 4, 0.92); l.rect(0, 4, W, 1, 0.03); l.rect(0, 56, W, 8, 0.92); l.rect(0, 56, W, 1, 0.03); l.rect(0, 63, W, 1, 0.03);
    for (const [kind, x, face] of [["cress", 22, 0], ["geranium", 61, 1], ["cactus", 100, 2]]) { piece(48, 50, x - 24, -4, (q) => { growPlant(q, kind, 24, 48, 0.72, { along: 1 }); outlined(q, 0.03); }); fullPot(l, face, x, 43, 0.72); }
    l.level.forEach((v, i) => p.shade(i % W, (i / W) | 0, v)); p.rect(0, 64, W, 20, SOFT); p.rect(0, 64, W, 1, 232);
    [["water", 3], ["pick", 28], ["seeds", 53]].forEach(([id, x]) => { p.rect(x, 66, 24, 16, INK); const q = new Light(22, 14); q.level.fill(0.56); drawTool(q, 22, 14, id); q.level.forEach((v, i) => p.shade(x + 1 + (i % 22), 67 + ((i / 22) | 0), v)); });
    p.rect(81, 67, 37, 14, INK); middle(p, 72, "WATER", PAPER, 1, 99.5);
  },
  "music-box"(p) {
    // The theatre in the lid with the last number four on it, and under it the strip that plays it, the wheels and the crank. All the app's own drawings.
    const strip = LID[1], at = new Turning(sceneOf(strip)), out = new Uint32Array(118 * 48); at.tick(100, false); at.curtain = 0; at.moveTo(9); [2, 5, 9, 12].forEach((tooth, i) => at.ring(tooth, 99.95 - i * 0.12));
    p.rect(0, 0, W, H, SOFT); p.rect(1, 1, 120, 50, INK); createStage(118, 48).paint(out, at); out.forEach((value, i) => p.shade(2 + (i % 118), 2 + ((i / 118) | 0), (value & 255) / 247));
    const onto = (x, y, w, h, draw) => { const l = new Light(w, h); l.level.fill(-1); draw(l); l.level.forEach((v, i) => { if (v >= 0) p.shade(x + (i % w), y + ((i / w) | 0), v); }); };
    p.rect(0, 52, W, 1, INK); p.rect(0, 53, W, 1, PAPER); onto(2, 55, 87, 27, (l) => drawDeck(l, strip, at)); p.disc(106, 68, 14, INK); p.disc(106, 68, 13, MID); onto(92, 54, 28, 28, (l) => drawCrank(l, 28, 0.12));
  },
  "sparetime-chat"(p) {
    // An owl up in the lighthouse, and what's been said beside it. The owl and the place are the app's own drawing.
    const l = new Light(74, 82), spot = createPlace("lighthouse", 74, 82, "night"); spot.back(l, { t: 3, lamp: true }); drawPerson(l, 40, spot.table, 0.64, { who: "owl", hair: "short", hairShade: 2, face: "plain", wear: "cardigan", wearShade: 1, hat: "cap", hatShade: 3, glasses: "none" }, { t: 1, eyes: [0.6, 0] }); spot.front(l, { lamp: true });
    p.rect(0, 0, W, H, SOFT); p.rect(0, 0, 76, H, INK); l.level.forEach((v, i) => p.shade(1 + (i % 74), 1 + ((i / 74) | 0), v)); p.rect(78, 2, 42, 64, INK); p.rect(80, 6, 38, 58, PAPER); p.rect(79, 3, 40, 3, PALE); for (let y = 9; y < 62; y += 5) for (const x of [81, 115]) p.rect(x, y, 2, 2, DIM);
    lines(p, 86, 12, [22, 26, 14], INK); p.rect(86, 30, 1, 9, INK); lines(p, 89, 32, [20, 12], MID); lines(p, 86, 46, [26, 21, 24], INK); p.rect(78, 69, 42, 13, INK); lines(p, 82, 75, [15], PALE); p.rect(102, 70, 17, 11, PALE);
  },
  "night-post"(p) {
    // The desk under the lamp: a smudged letter, the others along its edge, and pigeonholes with the houses painted in them. All but the smudges are the app's own drawings.
    const onto = (x, y, w, h, draw) => { const l = new Light(w, h); l.level.fill(-1); draw(l); l.level.forEach((v, i) => { if (v >= 0) p.shade(x + (i % w), y + ((i / w) | 0), v); }); };
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) p.shade(x, y, 0.1 + Math.max(0, 0.42 - Math.hypot(x - 36, (y - 12) * 1.2) / 110));
    p.rect(36, 0, 1, 5, INK); for (let i = 0; i < 5; i += 1) p.rect(33 - i * 2, 5 + i, 7 + i * 4, 1, INK); p.rect(35, 10, 3, 2, PAPER);
    onto(4, 15, 66, 43, (l) => drawEnvelope(l, 66, 43, { side: "front", seed: 3, from: "Town", shape: "key" }));
    text(p, 10, 38, "THE", INK); text(p, 10, 48, "ALDER ST", INK); text(p, 42, 38, "RY", INK); const r = seeded(8); for (let i = 0; i < 60; i += 1) p.disc(25 + r() * 13, 38 + r() * 5, r() > 0.6 ? 1 : 0, r() > 0.35 ? INK : DIM);
    p.rect(0, 77, 74, 7, SOFT); p.rect(0, 77, 74, 1, PAPER); for (let i = 0; i < 4; i += 1) onto(4 + i * 17, 61, 16, 19, (l) => drawSmall(l, 16, 19, { n: i + 1, state: i === 1 ? "hand" : "" }));
    p.rect(75, 0, 47, H, INK); ["cottages-1", "street-1", "cottages-2", "hill-2"].forEach((id, i) => { const y = 2 + i * 21; p.rect(77, y, 45, 13, 30); p.rect(77, y + 13, 45, 6, SOFT); p.rect(77, y + 13, 45, 1, PALE); lines(p, 80, y + 16, [[21, 17, 24, 15][i]], INK); onto(98, y, 24, 13, (l) => drawHome(l, id, 11, 13, 12 / (heightOf(id) + 2), { near: 0.5, far: true })); if (i === 1 || i === 2) onto(79, y, 16, 13, (l) => drawSmall(l, 16, 13, { n: i === 1 ? 6 : 5 })); });
  },
  lamplight(p) {
    // Fern Cottage with its front off and one lamp still to find, and the lamplighter's cart beside it. The house is the app's own drawing.
    const plan = { w: W, h: H + 34, shape: "narrow", cell: 12, thick: 2, board: { x: 5, y: 43, w: 72, h: 72 }, roof: { y: 41, h: 8 }, panel: { y: H + 36 }, ground: H + 34 }, entry = HOUSES[0], house = openHouse(entry.plan), marks = [...solve(house).marks].map((c) => (c === LAMP ? c : ".")).join("").replace(LAMP, ".");
    const scene = createHouse({ plan, house, place: entry.place, id: entry.id, ...drawOutside(plan, entry.id) }), out = new Uint32Array(scene.area.w * scene.area.h); scene.set(marks, lookAt(house, marks), 0, true); scene.paint(out, 1, true);
    out.forEach((value, i) => { if (i < W * H) p.shade(i % W, (i / W) | 0, (value & 255) / 247); });
    const lamp = ["..###..", ".#...#.", "#######", "#.....#", "#..#..#", "#.###.#", "#######"]; p.rect(83, 24, 36, 2, SOFT); for (const x of [84, 116]) p.rect(x, 24, 2, 16, SOFT); sprite(p, 89, 31, lamp, SOFT); p.rect(90, 34, 5, 3, PAPER); p.rect(92, 34, 1, 3, INK); for (let i = 0; i < 4; i += 1) p.rect(102 + i * 3, 33 + (i % 2) * 2, 2, 5 - (i % 2) * 2, PAPER);
    for (const x of [91, 111]) { p.disc(x, 78, 5, INK); p.disc(x, 78, 4, MID); p.disc(x, 78, 2, INK); } box(p, 82, 38, 38, 38, SOFT); text(p, 86, 43, "FERN", INK); lines(p, 86, 52, [29, 25, 28, 16], DIM, 4); for (const x of [86, 97, 108]) key(p, x, 67, 9, 6, x === 86);
  },
  chess(p) {
    // The table by the fire: a game begun on the board, what's been taken on the mantelpiece, and the panel under the fire.
    p.rect(0, 0, W, H, DIM); for (let y = 0; y < H; y += 6) { p.rect(83, y, W - 83, 1, INK); for (let x = 83 + ((y / 6) % 2) * 6; x < W; x += 12) p.rect(x, y, 1, 6, INK); }
    for (let y = 3; y < H; y += 7) p.rect(0, y, 82, 1, 52);
    p.rect(82, 0, 1, H, INK); p.rect(2, 3, 78, 78, INK); p.rect(3, 4, 76, 76, 52); p.rect(4, 5, 74, 74, INK); const at = (x, y) => [5 + x * 9, 6 + y * 9];
    for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) p.rect(...at(x, y), 9, 9, (x + y) % 2 ? MID : 226);
    const PAWN = [".....", "..#..", ".###.", "..#..", ".###.", "#####"], ROOK = ["#.#.#", "#####", ".###.", ".###.", ".###.", "#####"], KING = ["..#..", ".###.", "#.#.#", "#####", ".###.", "#####"], QUEEN = ["#.#.#", "#.#.#", ".###.", "..#..", ".###.", "#####"], BISHOP = ["..#..", ".###.", ".###.", "..#..", ".###.", "#####"], HORSE = [".##..", "####.", "#.##.", "..##.", ".###.", "#####"];
    const set = (a, b, piece, dark) => { if (!dark) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) sprite(p, a + i, b + j, piece, INK); sprite(p, a, b, piece, dark ? INK : PAPER); }, put = (x, y, piece, dark) => { const [a, b] = at(x, y); set(a + 2, b + 2, piece, dark); };
    [ROOK, null, BISHOP, QUEEN, KING, BISHOP, HORSE, ROOK].forEach((piece, x) => { if (piece) put(x, 0, piece, true); }); [ROOK, HORSE, BISHOP, QUEEN, KING, BISHOP, null, ROOK].forEach((piece, x) => { if (piece) put(x, 7, piece, false); });
    for (const x of [0, 1, 2, 5, 6, 7]) { put(x, 1, PAWN, true); put(x, 6, PAWN, false); } put(4, 3, PAWN, true); put(4, 4, PAWN, false); put(5, 5, HORSE, false);
    p.rect(83, 0, W - 83, 10, SOFT); p.rect(83, 5, 9, 1, MID); p.rect(98, 5, 12, 1, MID); [PAWN, HORSE].forEach((piece, i) => set(87 + i * 8, 4, piece, true)); set(112, 4, PAWN, false);
    p.rect(84, 10, 37, 7, INK); p.rect(85, 11, 35, 2, 226); p.rect(85, 13, 35, 3, SOFT); p.rect(86, 17, 33, 24, INK); p.rect(87, 17, 31, 23, SOFT); p.rect(90, 19, 25, 21, INK);
    for (let x = 0; x < 19; x += 1) { const high = Math.round((1 - ((x - 9) / 10) ** 2) * (11 + 4 * Math.sin(x * 1.9))); for (let up = 0; up < high; up += 1) p.rect(93 + x, 36 - up, 1, 1, up < high * 0.5 ? PAPER : up < high * 0.78 ? PALE : MID); }
    p.rect(92, 36, 21, 3, INK); p.rect(93, 37, 19, 1, MID);
    p.rect(84, 43, 37, 38, INK); p.rect(85, 44, 35, 36, 226); lines(p, 93, 48, [19], INK); p.rect(88, 52, 29, 13, INK); p.rect(89, 53, 27, 11, PAPER); lines(p, 91, 55, [9, 9, 9], MID, 3); lines(p, 104, 55, [9, 9], MID, 3); key(p, 88, 69, 13, 8); key(p, 104, 69, 13, 8);
  },
  roundhouse(p) {
    p.wash(0, 0, W, H, (x, y) => (y > 58 ? 0.86 : 0.66)); p.rect(0, 58, W, 1, INK);
    for (const y of [20, 31, 42]) p.rect(0, y, W, 2, PAPER);
    for (const x of [6, 113]) p.rect(x, 14, 3, 44, INK);
    const fighter = (x, side, gray, kick) => { const a = (n) => x + n * side; const l = (...q) => { limb(p, a(q[0]), q[1], a(q[2]), q[3], q[4] + 1, q[5] + 1, INK); limb(p, a(q[0]), q[1], a(q[2]), q[3], q[4], q[5], gray); };
      l(0, 46, -3, 68, 2.4, 1.6); if (kick) l(1, 45, 26, 33, 2.4, 1.8); else l(1, 46, 8, 68, 2.4, 1.6); l(0, 28, 0, 45, 3.4, 3); l(1, 29, 9, 33, 1.6, 1.6); l(9, 33, 12, 26, 1.6, 2.2); p.disc(a(1), 20, 5, INK); p.disc(a(1), 20, 4, gray); };
    fighter(41, 1, PAPER, true); fighter(80, -1, DIM, false);
    p.rect(8, 5, 46, 5, INK); p.rect(9, 6, 38, 3, PAPER); p.rect(68, 5, 46, 5, INK); p.rect(85, 6, 28, 3, PAPER);
  },
  exchange(p) {
    // The hall: the clocks, the rail that says where you are, a chart with a trade on it, and the watch list on the board.
    p.wash(0, 0, W, H, (x, y) => 0.5 + 0.08 * Math.sin(y * 0.6 + Math.sin(x * 0.06) * 2));
    for (const [x, lit, hands] of [[11, true, [[0, -5], [4, 2]]], [31, false, [[-3, -3], [0, 5]]], [51, false, [[5, 0], [-2, -4]]], [71, true, [[-4, 3], [1, -6]]]]) { p.disc(x, 9, 8, INK); p.disc(x, 9, 6, lit ? PAPER : DIM); for (const [a, b] of hands) p.line(x, 9, x + a, 9 + b, lit ? INK : PALE); }
    p.rect(0, 19, W, 1, INK); p.rect(0, 20, W, 8, PALE); p.rect(0, 28, W, 1, INK); p.rect(3, 20, 24, 8, INK); p.rect(8, 23, 14, 2, PAPER); p.rect(33, 23, 16, 2, INK); p.rect(57, 23, 14, 2, INK);
    p.rect(84, 20, 35, 8, INK); p.rect(89, 23, 25, 2, PAPER);
    p.rect(3, 31, 77, 50, INK);
    for (const y of [36, 50, 64]) for (let x = 5; x < 79; x += 3) p.set(x, y, 52);
    [[66, 58], [60, 63], [63, 52], [54, 57], [57, 47], [49, 53], [52, 60], [58, 50], [51, 42], [44, 48], [47, 38], [40, 45], [44, 35]].forEach(([o, c], i) => { const x = 7 + i * 5, top = Math.min(o, c), rose = c < o; p.rect(x + 1, top - 3, 1, Math.abs(o - c) + 6, rose ? PAPER : SOFT); p.rect(x, top, 3, Math.abs(o - c), rose ? PAPER : MID); });
    for (let x = 4; x < 79; x += 6) p.rect(x, 74, 4, 1, PALE);
    for (let i = 0; i < 4; i += 1) p.rect(43 - i, 65 + i, i * 2 + 1, 1, PAPER); p.rect(42, 69, 3, 3, PAPER);
    p.rect(84, 31, 35, 50, INK);
    [[0, 3, 1, 4, 2], [4, 3, 3, 1, 0], [2, 0, 2, 3, 4], [3, 4, 2, 1, 1]].forEach((path, i) => {
      const y = 34 + i * 12; if (i) p.rect(85, y - 2, 33, 1, 52);
      p.rect(87, y + 2, 5, 3, PAPER); p.set(87, y + 2, INK); p.set(91, y + 2, INK); p.set(87, y + 4, INK); p.set(91, y + 4, INK); p.set(89, y + 3, INK);
      p.rect(95, y + 1, [12, 9, 13, 10][i], 2, PAPER); p.rect(110, y + 1, 7, 2, PALE); path.slice(1).forEach((to, k) => p.line(95 + k * 4, y + 4 + path[k], 99 + k * 4, y + 4 + to, SOFT));
    });
  },
  bulletin(p) {
    // The cork, with the papers on it, a picture among them.
    const tone = (x, y, v) => (v === 1 ? p.set(x, y, INK) : p.shade(x, y, Math.max(0, Math.min(1, (v - 13) / 234))));
    const lay = (piece, x, y) => { const w = piece.width; piece.pixels.forEach((v, n) => v && tone(x + (n % w), y + Math.floor(n / w), v)); };
    lay({ width: 128, pixels: drawCork("day", 128).pixels }, 0, 0);
    lay(drawSheet(62, 46, { paper: "lined", seed: 5, hold: "tack", first: 11 }), 3, 0); lines(p, 26, 13, [30, 24, 18], INK, 8);
    lay(drawSheet(50, 36, { paper: "night", seed: 8, hold: "staples" }), 8, 45); lines(p, 15, 57, [30, 34], PALE, 6);
    lay(drawSheet(54, 80, { paper: "plain", seed: 11, hold: "clip" }), 65, 1);
    const face = PORTRAITS.badger(0); p.rect(71, 14, 38, 38, INK);
    for (let y = 0; y < 36; y += 1) for (let x = 0; x < 36; x += 1) tone(72 + x, 15 + y, face.pixels[Math.floor((y * 64) / 36) * 64 + Math.floor((x * 64) / 36)]);
    lines(p, 71, 57, [34, 26], INK, 6);
  },
  mothlight(p) {
    // The back porch: lanterns along the beam with the moth at the lit one, the valley, and the wood with the key. The lanterns and the moth are the app's own drawing.
    const l = new Light(W, 64), hill = (y, high, long, v) => { for (let x = 0; x < W; x += 1) { const top = Math.round(y + Math.sin(x / long) * high); l.rect(x, top, 1, 64 - top, v); } }, random = seeded(12);
    l.rect(0, 0, W, 64, (_, y) => 0.05 + (y / 64) ** 2 * 0.16); for (let i = 0; i < 34; i += 1) l.set(random() * W, 7 + random() * 34, 0.5 + random() * 0.45);
    hill(46, 2.5, 13, 0.13); for (const [x, y] of [[43, 49], [46, 49], [51, 51], [66, 50], [69, 50], [83, 48], [87, 51]]) l.rect(x, y, 1, 2, 0.95); hill(55, 1.6, 9, 0.04); for (const x of [6, 13, 57, 76, 104, 113]) drawTree(l, x, 57, 9 + (x % 4), 0.03);
    const hung = [[17, 9, 0.8], [46, 15, 1], [76, 10, 0.5], [105, 14, 0]]; for (const [x, y, flame] of hung) { if (flame) l.glow(x, y + 15, 14 + flame * 13, 0.12 + flame * 0.34); l.rect(x, 5, 1, y - 4, 0.5); }
    for (const [x, y, flame] of hung) drawLantern(l, x, y, 27, { flame, rays: flame === 1 }); drawMoth(l, 63, 52, 2, { flap: 1, tilt: -0.35 });
    l.level.forEach((v, i) => p.shade(i % W, (i / W) | 0, v)); p.rect(0, 0, W, 5, DIM); p.rect(0, 4, W, 1, INK);
    p.rect(0, 59, W, 5, INK); p.rect(0, 60, W, 1, MID); for (let x = 3; x < W; x += 7) p.rect(x, 62, 1, 2, DIM);
    p.rect(0, 64, W, 20, SOFT); p.rect(0, 64, W, 1, 232); text(p, 5, 69, "THE LONG LANE", INK); lines(p, 5, 77, [46], DIM); p.rect(74, 67, 44, 14, INK); middle(p, 72, "FLY", PAPER, 1, 96);
  },
  "pattern-maker"(p) {
    // The print room: the block in its iron bed, the paper off the roller, one on the line, and the bench.
    p.rect(0, 0, W, 68, PALE); for (let x = 9; x < W; x += 17) p.rect(x, 0, 1, 68, SOFT);
    const tile = Uint8Array.from("0010010001111110110110110111111001111110110110110111111000100100", Number);
    box(p, 3, 3, 46, 46, DIM); for (const x of [5, 46]) for (const y of [5, 46]) p.set(x, y, PALE); p.rect(6, 6, 40, 40, SOFT); tile.forEach((on, i) => p.rect(6 + (i % 8) * 5, 6 + (i >> 3) * 5, on ? 5 : 4, on ? 5 : 4, on ? INK : PAPER));
    p.rect(55, 6, 60, 37, INK); p.rect(56, 6, 58, 36, PAPER); const print = patternPixels(tile, "mirror"); for (let y = 0; y < 36; y += 1) for (let x = 0; x < 58; x += 1) if (print[(y % 32) * 32 + (x % 32)]) p.set(56 + x, 6 + y, INK);
    box(p, 52, 2, 66, 5, PALE); p.rect(53, 5, 64, 1, MID); for (const x of [51, 116]) p.rect(x, 1, 3, 7, INK);
    p.rect(54, 47, 62, 1, INK); for (let n = 0; n < 2; n += 1) { box(p, 58 + n * 21, 49, 16, 16); for (let y = 0; y < 14; y += 1) for (let x = 0; x < 14; x += 1) if (n ? (x + y) % 5 < 2 : print[y * 32 + x]) p.set(59 + n * 21 + x, 50 + y, INK); box(p, 65 + n * 21, 45, 3, 7, SOFT); }
    p.rect(0, 68, W, 1, INK); p.rect(0, 69, W, 3, 232); p.rect(0, 72, W, 1, INK); p.rect(0, 73, W, 11, SOFT); for (const x of [30, 61, 91]) p.rect(x, 74, 1, 10, DIM);
    p.rect(32, 74, 28, 9, INK); for (let t = 0; t < 12; t += 1) p.rect(9 + t, 66 - t, 3, 3, t < 3 ? INK : DIM); for (const x of [1, 63, 93]) p.rect(x + 6, 78, 16, 2, INK);
  },
  "high-street"(p) {
    // The town in the window with the banner over the line, and the counter under it: whoever keeps the shop, the dice, and four purses.
    p.wash(0, 0, W, 44, (x, y) => 0.93 - y / 300); for (const [x, y, w] of [[8, 3, 14], [100, 5, 16]]) p.rect(x, y, w, 2, PAPER);
    for (const [x, y] of [[29, 5], [35, 3], [92, 3]]) { p.rect(x, y, 2, 1, INK); p.rect(x + 3, y, 2, 1, INK); p.rect(x + 2, y + 1, 1, 1, INK); }
    const shop = (x, name, wall, cloth) => { p.rect(x, 14, 24, 27, INK); p.rect(x + 1, 15, 22, 25, wall); for (const k of [4, 14]) box(p, x + k, 17, 5, 5, PAPER); p.rect(x + 1, 24, 22, 7, cloth ? PAPER : DIM); middle(p, 25, name, cloth ? INK : PAPER, 1, x + 12); if (cloth) for (let i = 0; i < 22; i += 1) p.rect(x + 1 + i, 31, 1, 3, cloth(i)); box(p, x + 3, 34, 11, 6, cloth ? PAPER : DIM); p.rect(x + 16, 33, 5, 7, INK); };
    shop(1, "TEA", PALE, (i) => ((i >> 1) % 2 ? INK : PAPER)); shop(25, "HATS", SOFT); shop(73, "INN", PALE, (i) => (i % 6 < 3 ? DIM : PAPER)); shop(97, "TOYS", SOFT, (i) => ((i >> 2) % 2 ? INK : PAPER));
    p.rect(0, 41, W, 3, MID); poly(p, [[57, 14], [65, 14], [71, 44], [51, 44]], DIM); for (let y = 15, k = 2; y < 44; y += k, k += 1) p.rect(Math.round(58 - (y - 14) / 5), y, Math.round(6 + (y - 14) / 2.5), 1, INK); for (const s of [-1, 1]) limb(p, 61 + s * 2, 14, 61 + s * 6, 44, 0.6, 0.6, PAPER);
    for (let x = 37; x < 86; x += 1) { const y = 3 + Math.round(3 * Math.sin((Math.PI * (x - 37)) / 48)); p.rect(x, y, 1, 9, INK); } [..."HIGH STREET"].forEach((c, i) => text(p, 40 + i * 4, 5 + Math.round(3 * Math.sin((Math.PI * (4 + i * 4)) / 48)), c, PAPER));
    p.rect(0, 44, W, 2, INK); p.rect(0, 46, W, 38, MID); for (let y = 50; y < H; y += 7) p.rect(0, y, W, 1, 104);
    p.rect(3, 49, 42, 32, INK); p.rect(4, 50, 40, 30, DIM); box(p, 33, 53, 9, 11, PALE); for (const x of [8, 13, 18]) p.rect(x, 57, 3, 3, SOFT); p.rect(6, 60, 14, 1, INK); p.disc(24, 60, 4, SOFT); p.rect(20, 55, 9, 3, PAPER); p.rect(22, 60, 1, 1, INK); p.rect(26, 60, 1, 1, INK); p.rect(18, 65, 13, 7, PAPER); p.rect(4, 72, 40, 8, INK); for (let x = 5; x < 44; x += 6) p.rect(x, 73, 3, 6, PAPER);
    p.rect(49, 49, 38, 32, INK); p.rect(50, 50, 36, 30, PALE); lines(p, 53, 53, [22, 16], INK, 3); p.rect(53, 60, 30, 17, INK); for (const [x, pips] of [[56, [[1, 1]]], [70, [[0, 0], [2, 0], [0, 2], [2, 2]]]]) { p.rect(x, 63, 11, 11, PAPER); for (const [i, j] of pips) p.rect(x + 2 + i * 3, 65 + j * 3, 1, 1, INK); }
    for (let i = 0; i < 4; i += 1) { box(p, 91, 49 + i * 8, 28, 8, i ? PALE : INK); p.rect(93, 51 + i * 8, 6, 4, PAPER); for (let k = 0; k < 24; k += 1) { const [a, b] = [k % 6, (k / 6) | 0]; if ([a % 2 === 0, (a >> 1) % 2 === (b >> 1), a % 3 === 1 && b % 2 === 1, false][i]) p.rect(93 + a, 51 + i * 8 + b, 1, 1, INK); } lines(p, 103, 53 + i * 8, [12 - i * 2], i ? INK : PAPER); }
  },
  blackout(p) {
    // up the street, through your own eyes
    p.wash(0, 0, W, H, (x, y) => 0.05 + Math.max(0, 0.2 - Math.hypot(x - 78, y - 34) / 160));
    for (const s of [-1, 1]) { const X = (d) => Math.round(61 + s * d); poly(p, [[X(61), 0], [X(16), 24], [X(16), 44], [X(61), 74]], (x, y) => 0.14 + ((x + y * 2) % 9 === 0 ? 0.06 : 0)); for (const [d, y, w, h] of [[24, 28, 5, 7], [36, 23, 7, 10], [51, 16, 8, 14]]) p.rect(X(d) - (w >> 1), y, w, h, 13); }
    poly(p, [[45, 44], [77, 44], [122, 74], [122, 84], [0, 84], [0, 74]], (x, y) => 0.12 + 0.5 * Math.exp(-(((x - 78) / 22) ** 2) - ((y - 54) / 13) ** 2) + (y % 4 === 0 ? -0.05 : 0));
    p.rect(77, 24, 1, 23, DIM); p.rect(75, 23, 5, 4, PAPER); for (const [x, y, k] of [[69, 36, 1], [87, 39, 1.2]]) { p.rect(x, y, 3, 3, INK); p.rect(x - 1, y + 3, 5, Math.round(7 * k), INK); p.rect(x - 1, y + 9, 2, Math.round(6 * k), INK); p.rect(x + 2, y + 9, 2, Math.round(6 * k), INK); p.rect(x - 4, y + 5, 4, 1, INK); }
    for (const [x, y, w, h] of [[60, 33, 2, 5], [60, 46, 2, 5], [52, 41, 5, 2], [65, 41, 5, 2]]) p.rect(x, y, w, h, PAPER);
    poly(p, [[74, 84], [70, 66], [75, 63], [82, 66], [96, 84]], INK); poly(p, [[77, 84], [73, 67], [76, 66], [80, 68], [91, 84]], DIM); poly(p, [[84, 84], [82, 74], [88, 72], [100, 84]], SOFT); p.rect(73, 60, 2, 6, INK);
    lines(p, 5, 6, [34, 22], PAPER, 4); text(p, 104, 74, "20", PAPER);
  },
  plot(p) {
    // through your own eyes: the gable, the pond, a block just dug, and what you've got to hand
    p.wash(0, 0, W, 34, (x, y) => 0.72 + y / 160); for (const [x, y, w] of [[10, 7, 26], [18, 10, 30], [84, 5, 22]]) p.rect(x, y, w, 3, PAPER);
    for (let x = 0; x < W; x += 6) p.rect(x, 25 - ((x * 7) % 5), 6, 12, x % 4 ? MID : DIM); p.wash(0, 33, W, 51, (x, y) => 0.36 + ((((x - 61) / (y - 24)) * 5 + 40) & 1) * 0.05 + ((Math.floor(190 / (y - 28)) & 1) * 0.05));
    for (let y = 9; y < 44; y += 5) for (let x = 64; x < 106; x += 7) if (y > 13 || (x > 70 && x < 99)) { p.rect(x, y, 7, 5, SOFT); p.rect(x, y + 4, 7, 1, MID); p.rect(x + 6, y, 1, 5, MID); } p.rect(78, 24, 8, 10, INK); p.rect(79, 25, 6, 8, PAPER); p.rect(81, 25, 1, 8, INK); p.rect(94, 29, 8, 15, INK); p.rect(95, 30, 6, 14, DIM);
    poly(p, [[0, 44], [34, 41], [44, 47], [30, 54], [0, 56]], SOFT); for (const [x, y, w] of [[4, 47, 12], [18, 50, 14], [22, 45, 9]]) p.rect(x, y, w, 1, PAPER);
    poly(p, [[52, 47], [68, 47], [71, 55], [49, 55]], INK); poly(p, [[53, 49], [67, 49], [69, 54], [51, 54]], DIM); p.rect(60, 39, 1, 5, PAPER); p.rect(58, 41, 5, 1, PAPER);
    lines(p, 5, 5, [40], INK, 4); for (let i = 0; i < 9; i++) { p.rect(10 + i * 11, 70, 10, 11, i === 3 ? PAPER : INK); p.rect(11 + i * 11, 71, 8, 9, i === 3 ? DIM : 52); if (i < 7) p.rect(13 + i * 11, 73, 4, 4, [SOFT, PALE, MID, PAPER, PAPER, MID, SOFT][i]); }
    poly(p, [[96, 84], [98, 60], [110, 56], [121, 62], [122, 84]], INK); poly(p, [[98, 84], [100, 62], [109, 66], [109, 84]], SOFT); poly(p, [[100, 61], [110, 58], [119, 62], [109, 65]], PALE); poly(p, [[111, 66], [120, 63], [121, 84], [111, 84]], MID);
  },
  "sports-ground"(p) {
    p.wash(0, 0, W, H, (x, y) => (y < 26 ? 0.08 + y / 260 : 0.32 + ((x >> 4) % 2) * 0.07));
    for (let x = 2; x < W; x += 5) { p.rect(x, 20 + (x % 3), 4, 6, x % 2 ? DIM : 52); p.set(x + 1, 18 + (x % 3), PALE); } p.rect(0, 25, W, 3, MID);
    box(p, 29, 3, 64, 11, INK, SOFT); text(p, 33, 6, "2", PAPER); text(p, 54, 6, "0", PAPER); p.set(59, 7, PAPER); p.set(59, 9, PAPER); text(p, 61, 6, "45", PAPER); text(p, 86, 6, "1", PAPER);
    p.rect(0, 30, W, 1, PALE); p.rect(60, 30, 1, H, PALE); ring(p, 60, 56, 13, PALE); p.rect(108, 42, 1, 30, PAPER); for (let y = 42; y < 72; y += 3) p.rect(109, y, 9, 1, SOFT);
    for (const [x, y, g] of [[22, 44, PAPER], [40, 66, PAPER], [74, 48, PAPER], [48, 40, INK], [84, 64, INK], [98, 50, INK]]) { p.rect(x, y + 11, 9, 1, INK); p.rect(x + 2, y, 3, 3, PALE); p.rect(x + 1, y + 3, 5, 5, g); p.rect(x + 1, y + 8, 2, 4, g); p.rect(x + 4, y + 8, 2, 3, g); }
    ring(p, 77, 60, 6, PAPER); p.disc(83, 60, 1, PAPER);
  },
  "signal-room"(p) {
    // The listening desk: the tape machine under the lamp with a tape running, the dial let into the front, and the case on its clipboard. The reels are the app's own drawing, and the dial is nowhere near the signal.
    for (let y = 0; y < 48; y += 1) for (let x = 0; x < 78; x += 1) p.shade(x, y, 0.1 + Math.max(0, 0.46 - Math.hypot(x - 52, (y - 10) * 1.2) / 90));
    p.rect(3, 2, 30, 13, INK); p.wash(4, 3, 28, 11, 0.1); p.rect(18, 3, 1, 11, INK); for (const [x, y] of [[7, 5], [12, 10], [15, 6], [22, 8], [28, 11], [30, 5]]) p.rect(x, y, 1, 2, SOFT); p.rect(2, 15, 32, 2, PALE); p.rect(2, 17, 32, 1, INK);
    p.rect(52, 0, 1, 4, INK); for (let i = 0; i < 4; i += 1) p.rect(50 - i * 2, 4 + i, 5 + i * 4, 1, INK); p.rect(51, 8, 3, 2, PAPER);
    box(p, 2, 19, 74, 28, DIM); p.rect(3, 20, 72, 1, MID); for (const [i, x] of [15, 62].entries()) { p.disc(x + 1, 34, 12, INK); reelAt((a, c, gray) => p.set(Math.round(a), Math.round(c), [INK, 30, 52, DIM, MID, SOFT, PALE, 232, PAPER].reduce((best, tone) => (Math.abs(tone - gray) < Math.abs(best - gray) ? tone : best))), { x, y: 33, r: 11 }, 0.5 + i, i ? 0.45 : 0.85); }
    box(p, 29, 22, 19, 9, PAPER); p.line(38, 30, 43, 24, INK); lines(p, 31, 24, [2], DIM); lines(p, 45, 24, [2], DIM); box(p, 29, 34, 19, 10, INK, INK); play(p, 36, 36, 6, PAPER);
    p.rect(0, 47, 78, 3, PALE); p.rect(0, 50, 78, 34, MID); p.rect(0, 50, 78, 1, INK); p.rect(2, 53, 74, 28, INK); p.rect(3, 54, 72, 26, PAPER); p.rect(3, 54, 72, 2, SOFT); for (const [x, word] of [[12, "0"], [39, "50"], [65, "100"]]) middle(p, 59, word, INK, 1, x); p.rect(9, 74, 60, 1, INK); for (let i = 0; i <= 10; i += 1) p.rect(12 + Math.round(i * 5.3), i % 5 ? 70 : 67, 1, i % 5 ? 4 : 7, INK); p.rect(21, 56, 3, 24, INK); p.rect(22, 56, 1, 24, SOFT); box(p, 19, 75, 7, 5, SOFT);
    p.rect(78, 0, 44, H, SOFT); p.rect(78, 0, 1, H, INK); box(p, 81, 6, 38, 58); p.rect(92, 3, 16, 6, INK); p.rect(93, 4, 14, 4, SOFT); text(p, 84, 13, "THE CASE", INK); lines(p, 84, 23, [30, 26, 31, 18], DIM, 4); p.rect(84, 41, 32, 1, INK);
    for (let i = 0; i < 4; i += 1) { box(p, 84, 43 + i * 5, 4, 4); lines(p, 91, 45 + i * 5, [[20, 16, 22, 14][i]], MID); }
    for (let i = 0; i < 3; i += 1) key(p, 81 + i * 13, 68, 12, 11, i === 0);
  },
  internet(p) {
    // The line room: the wire outside, the board with its cord, the map on the glass, and the drawer.
    p.rect(0, 0, W, H, SOFT); for (let x = 10; x < W; x += 15) p.rect(x, 0, 1, H, MID);
    box(p, 2, 2, 42, 36, DIM); p.rect(4, 4, 38, 32, PALE); for (let x = 4; x < 42; x += 1) { const y = 26 + Math.round(Math.sin(x * 0.14) * 2); p.rect(x, y, 1, 36 - y, DIM); }
    mast(p, 35, 25, 13, INK); p.rect(17, 9, 2, 27, INK); p.rect(12, 12, 12, 1, INK); for (let x = 4; x < 42; x += 1) p.set(x, 12 + Math.round(Math.abs(Math.sin((x - 18) * 0.07)) * 4), INK); for (const x of [8, 26, 30]) { const y = 9 + Math.round(Math.abs(Math.sin((x - 18) * 0.07)) * 4); p.rect(x, y, 3, 2, INK); p.rect(x + 2, y - 1, 2, 1, INK); } p.rect(1, 37, 44, 3, 232); p.rect(1, 40, 44, 1, INK);
    box(p, 2, 43, 42, 29, 232); for (let i = 0; i < 4; i += 1) { const y = 47 + i * 7; if (i) p.rect(3, y - 4, 40, 1, SOFT); p.rect(5, y - 1, 3, 3, i === 2 ? DIM : INK); if (i !== 2) p.set(6, y, PAPER); p.rect(11, y, [17, 14, 16, 12][i], 1, INK); p.disc(37, y, 2, INK); p.set(37, y, i ? DIM : PAPER); }
    p.rect(10, 73, 20, 3, INK); p.rect(11, 74, 18, 2, PAPER); box(p, 2, 75, 42, 9, 232); p.rect(14, 79, 18, 1, INK);
    box(p, 48, 2, 73, 81, 232); p.rect(50, 5, 69, 8, INK); p.rect(53, 9, 24, 1, PALE); p.rect(110, 6, 8, 6, PAPER); p.rect(50, 15, 69, 66, INK); p.rect(51, 16, 67, 39, 52);
    for (let x = 51; x < 118; x += 1) p.rect(x, 39 + Math.round(Math.sin(x * 0.09) * 2), 1, 4, 30); const road = [[60, 47], [70, 47], [77, 31], [97, 31], [104, 35], [110, 35]]; for (let i = 1; i < road.length; i += 1) for (const d of [0, 1]) p.line(road[i - 1][0], road[i - 1][1] + d, road[i][0], road[i][1] + d, SOFT);
    for (const r of [7, 12]) ring(p, 110, 27, r, DIM, 1); p.rect(118, 14, 1, 41, INK); p.rect(119, 14, 1, 41, 232); p.rect(120, 14, 1, 41, INK); p.rect(121, 14, 1, 41, SOFT); box(p, 79, 20, 17, 10, 232); for (let x = 81; x < 95; x += 3) p.rect(x, 23, 1, 5, INK); mast(p, 110, 34, 12, PAPER); box(p, 54, 39, 13, 9, PALE); for (let x = 55; x < 66; x += 4) p.rect(x, 39, 2, 3, PAPER); p.rect(57, 43, 5, 3, INK); box(p, 85, 45, 7, 6, DIM); p.rect(87, 47, 3, 3, PAPER); box(p, 72, 36, 7, 5, PAPER);
    p.rect(55, 59, 36, 3, PAPER); for (const x of [55, 88]) for (let i = 0; i < 3; i += 1) p.rect(x, 67 + i * 5, [24, 18, 22][(i + (x & 1)) % 3], 1, i ? SOFT : PAPER);
    for (let i = 0; i <= 60; i += 1) { const t = i / 60, x = 37 * (1 - t) ** 3 + 129 * t * (1 - t) ** 2 + 120 * t * t * (1 - t) + 48 * t ** 3, y = 47 * (1 - t) ** 3 + 174 * t * (1 - t) ** 2 + 231 * t * t * (1 - t) + 72 * t ** 3; p.rect(Math.round(x), Math.round(y), 2, 2, INK); }
  },
  "pixel-draw"(p) {
    // The art room: the page on its easel, the valley at the window, two drawings on the line, and the bench.
    p.rect(0, 0, W, 30, 232); p.rect(0, 30, W, 44, PALE); p.rect(0, 30, W, 1, INK); for (let x = 9; x < W; x += 17) p.rect(x, 31, 1, 38, SOFT); p.rect(0, 74, 62, 10, MID); p.rect(0, 74, 62, 1, INK);
    for (const [x, by] of [[12, -1], [47, 1]]) for (let y = 62; y < 82; y += 1) p.rect(x + Math.round(by * (y - 62) * 0.15), y, 3, 1, INK); p.rect(29, 0, 3, 6, INK);
    box(p, 3, 5, 56, 56, SOFT); p.rect(5, 7, 52, 52, INK); p.rect(6, 8, 50, 50, PAPER);
    const art = ["........##..", ".......####.", "...#...####.", "..###...##..", ".#####......", "#######.....", ".#...#......", ".#.#.#...#..", ".#.#.#..###.", "############", "############"]; art.forEach((row, y) => [...row].forEach((c, x) => c === "#" && p.rect(7 + x * 4, 12 + y * 4, 4, 4, INK)));
    box(p, 0, 61, 62, 4, 232); box(p, 27, 3, 8, 4, 232);
    box(p, 66, 2, 53, 27, DIM); for (const [x, w] of [[68, 24], [94, 23]]) { p.rect(x, 4, w, 23, PAPER); for (let i = 0; i < w; i += 1) { const y = 18 + Math.round(Math.sin((x + i) * 0.13) * 2); p.rect(x + i, y, 1, 27 - y, i % 3 ? DIM : 52); } } mast(p, 107, 20, 12, INK);
    p.rect(65, 34, 55, 1, INK); for (const [x, draw] of [[68, (a, b) => Math.abs(Math.hypot(a - 7, b - 7) - 4) < 1], [89, (a, b) => b > 9 || Math.abs(a - 7) + 2 < b - 2]]) { box(p, x, 36, 17, 17); for (let b = 0; b < 15; b += 1) for (let a = 0; a < 15; a += 1) if (draw(a, b)) p.set(x + 1 + a, 37 + b, INK); box(p, x + 7, 32, 3, 7, SOFT); }
    p.rect(62, 67, 60, 1, INK); p.rect(62, 67, 1, 17, INK); p.rect(63, 68, 59, 3, 232); p.rect(63, 71, 59, 1, INK); p.rect(63, 72, 59, 12, SOFT); p.rect(84, 73, 18, 10, INK); for (const x of [83, 102]) p.rect(x, 73, 1, 11, DIM);
    for (let t = 0; t < 11; t += 1) p.rect(67 + t, 66 - t, 3, 3, t < 3 ? INK : DIM); box(p, 106, 59, 11, 10, INK); box(p, 108, 56, 7, 4, PALE); p.rect(109, 63, 5, 3, PAPER); for (const x of [68, 106]) p.rect(x, 77, 11, 2, INK);
  },
  "tic-tac-toe"(p) {
    // The bus shelter: a round on the misted window, the valley where a sleeve has been, the panes to choose from, and the stop.
    p.rect(0, 0, W, H, SOFT); for (let x = 9; x < W; x += 17) p.rect(x, 0, 1, H, MID);
    box(p, 1, 1, 82, 73, 232); p.rect(3, 3, 78, 69, INK); p.rect(4, 4, 76, 67, PALE);
    for (let y = 48; y < 71; y += 1) for (let x = 4; x < 80; x += 1) if (x > 66 + Math.round(Math.sin(y * 0.6) * 3)) p.set(x, y, y > 63 + Math.sin(x * 0.2) * 2 ? 30 : DIM);
    mast(p, 75, 63, 12, INK); for (const [x, y] of [[71, 51], [78, 54], [73, 58]]) p.rect(x, y, 1, 3, PALE);
    for (const n of [0, 1]) { p.rect(27 + n * 19, 8, 2, 58, DIM); p.rect(10, 26 + n * 19, 55, 2, DIM); }
    "XO..XO..X".split("").forEach((mark, i) => { const x = 11 + (i % 3) * 19, y = 10 + ((i / 3) | 0) * 19; if (mark === "O") ring(p, x + 7, y + 7, 5, DIM, 2); else if (mark === "X") for (let t = 0; t < 11; t += 1) { p.rect(x + 2 + t, y + 2 + t, 2, 2, DIM); p.rect(x + 12 - t, y + 2 + t, 2, 2, DIM); } });
    for (let t = 0; t < 51; t += 1) p.rect(12 + t, 11 + t, 3, 2, 52);
    box(p, 86, 2, 34, 41, 232); for (let i = 0; i < 4; i += 1) { const x = 88 + (i % 2) * 16, y = 5 + (i >> 1) * 19, on = i === 1, ink = on ? INK : DIM; box(p, x, y, 14, 12, on ? PAPER : SOFT); p.rect(x + 3, y + 14, 8, 1, INK); if (i === 0) { ring(p, x + 5, y + 6, 2, ink, 1); p.rect(x + 3, y + 9, 8, 1, ink); p.rect(x + 10, y + 5, 1, 4, ink); } else if (i === 3) for (const a of [4, 9]) ring(p, x + a, y + 6, 2, ink, 1); else { ring(p, x + 7, y + 6, 3, ink, 1); p.rect(x + 4, y + 2, 1, 3, ink); p.rect(x + 10, y + 2, 1, 3, ink); p.set(x + 6, y + 6, ink); p.set(x + 8, y + 6, ink); } }
    p.disc(103, 58, 10, INK); p.disc(103, 58, 8, PAPER); text(p, 100, 53, "4", INK, 2);
    p.rect(0, 74, W, 10, 232); p.rect(0, 74, W, 1, INK); p.rect(5, 78, 22, 3, INK); box(p, 53, 76, 28, 7, PAPER); p.rect(59, 79, 16, 1, INK);
  },
  radio(p) {
    // The set on its ledge, with a station's hill and mast outside.
    p.wash(0, 0, W, 80, (x, y) => 0.05 + y / 260); const r = seeded(3); for (let i = 0; i < 16; i += 1) p.set(r() * W, r() * 22, r() > 0.5 ? PAPER : MID); p.disc(22, 12, 5, PAPER); p.disc(24, 10, 4, 30);
    for (let x = 0; x < W; x += 1) { const t = Math.round(30 + Math.sin(x * 0.08) * 3); p.rect(x, t, 1, 80 - t, 52); } mast(p, 66, 33, 23, SOFT); for (const n of [5, 9, 13]) for (const s of [-1, 1]) for (let t = -0.6; t <= 0.6; t += 0.1) p.set(66 + s * Math.cos(t) * n, 9 + Math.sin(t) * n, PALE);
    p.rect(0, 80, W, 4, PALE); p.rect(0, 80, W, 1, INK);
    box(p, 7, 36, 108, 44, MID); p.rect(8, 37, 106, 1, PALE); p.line(104, 35, 97, 15, PALE); p.disc(97, 14, 1, PAPER);
    p.rect(11, 41, 24, 35, INK); for (let x = 14; x < 34; x += 4) p.rect(x, 43, 2, 33, SOFT);
    box(p, 38, 41, 73, 18, PAPER); p.rect(41, 44, 26, 3, INK); p.rect(42, 53, 65, 1, INK); for (let i = 0; i < 10; i += 1) p.rect(42 + i * 7, i % 2 ? 53 : 50, 1, 4, INK); p.rect(69, 48, 2, 10, INK);
    for (const [x, a] of [[45, -0.8], [104, 0.6]]) { p.disc(x, 68, 7, INK); p.disc(x, 68, 5, PALE); p.line(x, 68, x + Math.round(Math.sin(a) * 4), 68 - Math.round(Math.cos(a) * 4), INK); }
    for (let i = 0; i < 3; i += 1) key(p, 55 + i * 6, 63, 7, 11, i === 1); p.rect(76, 63, 20, 11, INK); for (const x of [83, 87]) p.rect(x, 66, 2, 5, PAPER);
  },
  video(p) {
    p.wash(0, 0, W, H, 0.97); for (let i = 0; i < 4; i += 1) { const x = 6 + (i % 2) * 57, y = 5 + (i >> 1) * 40; p.wash(x, y, 53, 28, (a, b) => 0.3 + b / 120); for (let a = 0; a < 53; a += 1) { const t = Math.round(20 + Math.sin(a * 0.12 + i * 2) * 4); p.rect(x + a, y + t, 1, 28 - t, DIM); } p.disc(x + 26, y + 13, 7, PAPER); play(p, x + 24, y + 9, 8, INK); p.rect(x, y + 31, 30 - i * 3, 1, INK); }
  },
  notes(p) {
    // The desk, and two journals on it.
    p.wash(0, 0, W, H, (x, y) => 0.44 + 0.1 * Math.sin(y * 0.55 + Math.sin(x * 0.05) * 2.4) + 0.12 * Math.max(0, 1 - Math.hypot(x - 60, y - 34) / 60));
    for (const [x, look] of [[4, { cover: "ferns", thing: "moth" }], [63, { cover: "sky", thing: "moon" }]]) {
      const book = drawJournal(56, 76, look), { label } = coverPlan(56, 76, look.thing);
      book.pixels.forEach((v, n) => { const [a, b] = [x + (n % 56), 4 + Math.floor(n / 56)]; if (v === 1) p.set(a, b, 52); else if (v) p.shade(a, b, (v - 13) / 234); });
      p.rect(x + label.x + 4, 4 + label.y + 11, label.w - 8, 2, INK); p.rect(x + label.x + 7, 4 + label.y + 16, label.w - 14, 2, INK);
    }
  },
  calendar(p) {
    // The kitchen wall: December's page under its picture, and the day on its leaf.
    p.wash(0, 0, W, 58, 0.62); p.rect(0, 58, W, 26, SOFT); p.rect(0, 57, W, 2, PALE); p.rect(0, 59, W, 1, DIM); for (let x = 6; x < W; x += 9) p.rect(x, 60, 1, 24, MID);
    for (const s of [-1, 1]) p.line(39, 2, 39 + s * 9, 6, INK); p.rect(77, 9, 2, 72, DIM); p.rect(8, 79, 70, 2, DIM); box(p, 5, 6, 72, 73);
    p.rect(7, 8, 68, 27, 46); p.rect(7, 28, 68, 7, PAPER); const r = seeded(8); for (let i = 0; i < 22; i += 1) p.set(8 + r() * 66, 9 + r() * 18, PAPER);
    for (const x of [13, 58]) { p.rect(x, 22, 11, 7, MID); p.rect(x + 2, 24, 2, 2, PAPER); p.rect(x + 7, 24, 2, 2, PAPER); for (let j = 0; j < 4; j += 1) p.rect(x - 1 + j, 21 - j, 13 - j * 2, 1, PAPER); }
    for (let j = 0; j < 18; j += 1) p.rect(41 - (j >> 1), 12 + j, (j >> 1) * 2 + 1, 1, INK); p.rect(40, 30, 3, 2, INK); p.rect(40, 11, 3, 1, PAPER); p.rect(41, 10, 1, 3, PAPER); for (const [x, y] of [[41, 17], [39, 21], [43, 23], [37, 27], [41, 27], [45, 28]]) p.set(x, y, PAPER);
    p.rect(6, 36, 70, 1, INK); for (let x = 9; x < 74; x += 4) p.rect(x, 35, 1, 4, INK); p.rect(28, 41, 26, 2, INK); p.rect(8, 45, 66, 1, SOFT);
    for (let i = 2; i < 33; i += 1) { const x = 9 + (i % 7) * 9, y = 48 + ((i / 7) | 0) * 5, on = i === 25; if (on) p.rect(x - 1, y - 1, 8, 5, INK); p.rect(x + 1, y, i > 10 ? 4 : 2, 2, on ? PAPER : DIM); }
    p.rect(117, 14, 2, 61, DIM); p.rect(86, 74, 32, 2, DIM); box(p, 83, 10, 34, 64); p.rect(82, 9, 36, 4, INK); text(p, 87, 17, "24", INK, 2); p.rect(103, 18, 11, 2, INK); p.rect(103, 23, 8, 1, DIM); p.rect(86, 30, 28, 1, INK);
    lines(p, 86, 38, [28, 28, 28, 28], PALE, 7); lines(p, 87, 35, [21, 14], DIM, 7);
  },
  clock(p) {
    // Vera's bench: the wall clock in hand, its plate, cities on the shelves, and three things waiting.
    p.wash(0, 0, W, 72, 0.7);
    const face = (x, y, r, h, m, night = false) => { p.disc(x, y, r, INK); p.disc(x, y, r - 1, MID); p.disc(x, y, r - (r > 9 ? 4 : 2), INK); p.disc(x, y, r - (r > 9 ? 5 : 3), night ? 30 : PAPER); const ink = night ? PAPER : INK, at = (turn, far) => [Math.round(x + Math.sin(turn * Math.PI * 2) * far), Math.round(y - Math.cos(turn * Math.PI * 2) * far)]; if (r > 9) for (let i = 0; i < 12; i += 1) p.set(...at(i / 12, r - 7), ink); p.line(x, y, ...at((h + m / 60) / 12, r * 0.33), ink); p.line(x, y, ...at(m / 60, r * 0.55), ink); };
    box(p, 19, 32, 16, 13, MID); p.rect(21, 35, 12, 8, INK); p.line(27, 34, 29, 39, SOFT); p.disc(29, 40, 1, PAPER); box(p, 17, 44, 20, 3, SOFT); face(27, 18, 17, 10, 10);
    box(p, 3, 49, 48, 13, PALE); p.rect(6, 52, 19, 2, INK); p.rect(6, 56, 30, 1, DIM);
    box(p, 55, 3, 64, 59, SOFT); for (let j = 0; j < 2; j += 1) { p.rect(56, 25 + j * 29, 62, 7, PALE); p.rect(56, 32 + j * 29, 62, 1, INK); for (let i = 0; i < 3; i += 1) { const x = 66 + i * 20, y = 14 + j * 29; box(p, x - 6, y + 6, 13, 5, DIM); face(x, y, 8, [10, 11, 4, 10, 3, 7][j * 3 + i], [10, 10, 10, 10, 40, 10][j * 3 + i], j === 1); p.rect(61 + i * 20, 28 + j * 29, 11, 1, INK); } } p.rect(56, 25, 20, 7, INK); p.rect(60, 28, 12, 1, PAPER);
    p.rect(0, 72, W, 12, SOFT); p.rect(0, 71, W, 1, INK); p.rect(0, 72, W, 2, PALE); p.rect(3, 76, 26, 6, INK); p.rect(8, 78, 16, 2, PAPER); for (let i = 1; i < 4; i += 1) { p.rect(i * 30, 76, 1, 6, DIM); p.rect(8 + i * 30, 78, 16, 2, INK); }
  },
  calculator(p) {
    // The adding machine on the shop's counter: its paper, its wheels, its keys, and the bill, the scales and the day beside it.
    p.rect(0, 0, W, 48, INK); for (let j = 0; j < 4; j += 1) for (let i = 0; i < 6; i += 1) { const x = 1 + i * 20 + (i > 2 ? 1 : 0), y = 1 + j * 12; p.rect(x, y, 18, 10, MID); p.rect(x, y, 18, 1, SOFT); p.rect(x + 5, y + 2, 8, 3, (i + j) % 3 ? SOFT : PALE); p.rect(x + 6, y + 7, 6, 2, INK); }
    p.rect(0, 48, W, 25, SOFT); p.rect(0, 48, W, 2, PALE); p.rect(0, 50, W, 1, INK); for (let x = 8; x < W; x += 13) p.rect(x, 51, 1, 22, MID); p.rect(0, 72, W, 12, PALE); p.rect(0, 72, W, 1, INK); p.rect(0, 77, W, 1, INK); p.rect(0, 78, W, 6, SOFT);
    box(p, 6, 24, 27, 27); for (let i = 0; i < 3; i += 1) { p.rect(9, 28 + i * 7, [10, 7, 12][i], 1, DIM); text(p, 23, 26 + i * 7, ["19", "16", "35"][i], INK); }
    box(p, 3, 50, 33, 25, DIM); p.rect(4, 51, 31, 1, MID); p.rect(7, 54, 25, 6, INK); box(p, 7, 63, 25, 8, SOFT);
    box(p, 34, 14, 46, 61, DIM); p.rect(35, 15, 44, 1, MID); p.rect(37, 17, 40, 13, INK); for (let i = 0; i < 5; i += 1) p.rect(38 + i * 8, 20, 7, 9, i > 2 ? PAPER : MID); text(p, 64, 22, "3", INK); text(p, 72, 22, "5", INK);
    for (let j = 0; j < 5; j += 1) for (let i = 0; i < 5; i += 1) box(p, 37 + i * 8, 32 + j * 8, 8, 8, !j || i === 4 ? (j === 4 ? INK : SOFT) : i === 3 ? 52 : PAPER);
    p.rect(81, 36, 4, 30, INK); p.rect(82, 36, 2, 30, PALE); p.disc(82, 35, 3, INK); p.disc(82, 35, 1, PALE); p.disc(82, 66, 3, INK); p.disc(82, 66, 1, SOFT);
    p.rect(91, 57, 1, 14, INK); for (let i = 0; i < 3; i += 1) box(p, 86 + (i % 2), 60 + i * 3, 11, 4); p.rect(88, 71, 7, 3, INK);
    p.rect(104, 59, 1, 13, INK); p.rect(100, 60, 9, 1, INK); for (const x of [100, 108]) { p.rect(x, 61, 1, 5, DIM); p.rect(x - 1, 66, 3, 2, INK); } p.rect(101, 71, 7, 3, INK);
    box(p, 111, 62, 5, 8); box(p, 115, 62, 5, 8); p.rect(110, 69, 11, 5, INK);
  },
};

/** The whole picture: the cover, softened and dimmed, with the app's window in front of it. */
export function drawInside(id, title, drawCover) {
  const back = new PixelBuffer(160, 120), p = new PixelBuffer(160, 120), inside = new PixelBuffer(W, H);
  drawCover(back); INSIDES[id](inside);
  const soft = blur(blur(back.pixels, 160, 120, 3), 160, 120, 3);
  // Shaded by light, not by gray: find where each softened gray falls among the tones.
  const TONES = [13, 30, 52, 84, 122, 163, 204, 232, 247];
  const lightOf = (g) => { const i = Math.max(0, TONES.findLastIndex((t) => t <= g)); return i > 7 ? 1 : (i + (g - TONES[i]) / (TONES[i + 1] - TONES[i])) / 8; };
  for (let y = 0; y < 120; y += 1) for (let x = 0; x < 160; x += 1) p.shade(x, y, 0.12 + lightOf(soft[y * 160 + x]) * 0.62);
  const x0 = 18, y0 = 12;
  p.rect(x0, y0, W + 2, H + 12, INK); p.rect(x0 + 1, y0 + 1, W, 9, PALE); p.rect(x0 + 1, y0 + 10, W, 1, INK);
  text(p, x0 + 4, y0 + 3, title.toUpperCase(), INK); p.line(x0 + W - 6, y0 + 3, x0 + W - 2, y0 + 7, INK); p.line(x0 + W - 2, y0 + 3, x0 + W - 6, y0 + 7, INK);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) p.set(x0 + 1 + x, y0 + 11 + y, inside.pixels[y * W + x]);
  return p;
}
