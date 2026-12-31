// The patterns everything in Plot is made of: 16 by 16, drawn here, a few greys each.
import { ITEMS } from "./plot-items.js";
import { TILES } from "./plot-land.js";
const S = 16, WIDE = TILES * S;
const chance = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const pick = (list, r) => list[Math.floor(r * list.length)];
// Each gives a grey from 0 to 1 for a dot, or -1 for nothing there. y goes down.
const speck = (x, y, k, base, by) => base + (chance(x, y, k) - 0.5) * by + (chance(x >> 1, y >> 1, k + 1) - 0.5) * by * 0.7;
// The old things out of the ground, dot by dot: 1 is darkest, 5 is lightest.
const THINGS = [
  ".333333..../31122113.../3......3.../3......3.../31111113.../.333333..../...43....../...43....../...43....../...433...../...43....../...4333....", // key
  "....22...../...2..2..../....33...../...3453..../..345533.../..345533.../..345533.../.34555533../.34555533../3333333333./....11.....", // bell
  "444......../545......../545.......3/545......43/4554...443./.4554443.../..44443....", // pipe
  "..2222222../.233333332./2331...1332/231.....132/23.......32/232.....232/.32.....23./.232...232./..22...22..", // shoe
  "5555555555./4333333334./5444444445./5454554545./5445445445./5454554545./.54444445../.55444455../..555555.../...4444....", // cup
  "...333333..../..35555553.../..31153113.../.4444444444../444444444444./434444444443./411344443114./.11.....11...", // car
  "...22.../...33.../...44.../...44.../..4444../.454443./.455443./.411143./.415143./.411143./.454443./.444433.", // bottle
  ".3333333333./344444444443/341111111143/341555555143/341111111143/344444444443/.3333333333./.2222222222.", // tin
  "..3333../.344443./34455443/34533443/34533443/34455443/.344443./..3333..", // penny
  "....5.5..../...55555.../..5515555../.555555555./.5555.5555./..55.55555./.....5555../....5555.../...55555.../..5555555../...44444.../..5555555../.444444444.", // knight
  ".......1.../......111../1.....1111./11...11113./.11.11111../.11111111../..111111.../...1111..../....11...../....11...../.111111111./....11...../...2222....", // cock
  "....33..../....22..../..333333../.35555553./3555155553/3555155553/3555111553/3555555553/.35555553./..333333..", // watch
];
/** A picture written out dot by dot, standing on the bottom of its square, or in the middle of it. */
const written = (rows, middle) => { const list = rows.split("/"), left = 8 - Math.ceil(Math.max(...list.map((r) => r.length)) / 2), top = middle ? Math.floor((16 - list.length) / 2) : 16 - list.length; return (x, y) => { const v = list[y - top]?.[x - left]; return v && v !== "." ? [0, 0.09, 0.22, 0.38, 0.6, 0.9][v] : -1; }; };
const lumps = (rock, dark, light, seed) => (x, y) => { let v = -1; for (let i = 0; i < 6; i++) { const cx = 2 + chance(i, 1, seed) * 12, cy = 2 + chance(i, 2, seed) * 12, d = Math.abs(x - cx) + Math.abs(y - cy) * 1.2; if (d < 2.6) v = x < cx && y < cy ? light : dark; } return v < 0 ? rock(x, y) : v; };
const DRAW = [
  (x, y) => { let v = 0.335 + (chance(x >> 1, y >> 1, 1) - 0.5) * 0.035; for (const [a, b] of [[2, 3], [9, 1], [13, 7], [5, 9], [11, 12], [1, 14], [7, 5]]) { if ((x === a - 1 || x === a + 1) && y === b - 1) v = 0.42; if (x === a && y === b) v = 0.24; } return v; }, // turf from above: short, with a few blades catching the light
  (x, y) => { const long = 2 + pick([0, 1, 1, 3, 2, 5], chance(x, 0, 3)); return y < long ? 0.3 - y * 0.018 + (chance(x, 0, 4) - 0.5) * 0.07 : y === long ? 0.1 : DRAW[2](x, y); }, // turf from the side: it hangs over
  (x, y) => { for (const [a, b, w] of [[3, 7, 2], [10, 12, 3], [12, 5, 2], [6, 14, 2]]) if (x >= a && x < a + w && (y === b || y === b + 1)) return y === b ? 0.33 : 0.24; return speck(x >> 1, y, 5, 0.165, 0.035); }, // earth, with stones in it
  (x, y) => { const band = (y + pick([0, 0, 1], chance(x >> 2, 1, 7))) % 7; return speck(x, y >> 1, 8, 0.33, 0.08) - (band === 0 ? 0.12 : 0) + (band === 1 ? 0.05 : 0); }, // rough stone
  (x, y) => { // walling: flat stones, no two rows alike
    const rows = [0, 4, 7, 12, 16], r = rows.findIndex((v, i) => y >= v && y < rows[i + 1]), cuts = [[0, 6, 11], [3, 9], [0, 5, 12], [2, 8, 13]][r], top = y === rows[r], start = cuts.includes(x); let n = cuts.filter((v) => v <= x).length; if (!n) n = cuts.length;
    return top || start ? 0.2 : 0.38 + chance(n, r, 9) * 0.17 + (y === rows[r] + 1 ? 0.07 : 0) + (chance(x, y, 10) - 0.5) * 0.05; },
  (x, y) => speck(x, y, 11, 0.52, 0.07) - ((y + Math.round(Math.sin(x / 2.5))) % 5 === 0 ? 0.05 : 0), // sand
  (x, y) => { const v = pick([0.14, 0.2, 0.24, 0.17], chance(x, 0, 12)); return v + (chance(x, y >> 2, 13) > 0.8 ? 0.07 : 0) - (chance(x, y >> 1, 14) > 0.88 ? 0.06 : 0); }, // bark
  (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 7 ? 0.17 : Math.floor(d) % 2 ? 0.5 : 0.4; }, // the end of a log
  (x, y) => { const row = y >> 2, end = x === [2, 13, 7, 10][row]; return (y % 4 === 3 ? 0.31 : 0.42 + [0, 0.05, -0.02, 0.03][row]) - (end && y % 4 !== 3 ? 0.07 : 0) + (chance(x >> 3, y, 15) - 0.5) * 0.07; }, // boards
  (x, y) => { const v = chance(x >> 1, y >> 1, 16) * 0.6 + chance(x, y, 17) * 0.4; return v < 0.3 ? -1 : 0.08 + v * 0.13; }, // leaves, further in
  (x, y) => { const row = y >> 2, off = row % 2 ? 4 : 0; return y % 4 === 3 || (x + off) % 8 === 7 ? 0.42 : 0.23 + chance((x + off) >> 3, row, 18) * 0.08; }, // brick
  (x, y) => { const row = y >> 2, off = row % 2 ? 2 : 0, low = y % 4 === 3; return low ? 0.05 : (x + off) % 5 === 4 ? 0.07 : 0.14 + chance(Math.floor((x + off) / 5), row, 19) * 0.08 + (y % 4 === 0 ? 0.05 : 0); }, // slate
  (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? 0.6 : (x + y === 9 && x > 2 && x < 7) || (x + y === 12 && x > 3 && x < 7) || (x + y === 21 && x > 9 && x < 13) ? 0.85 : x % 4 === 2 && y % 4 === (x % 8 === 2 ? 1 : 3) ? 0.62 : -1), // glass, with just enough on it to catch a light
  (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? 0.22 : x === 7 || x === 8 ? 0.55 : 1), // lamp
  (x, y) => speck(x, y, 20, 0.76, 0.05) - (chance(x >> 2, y >> 1, 21) > 0.95 ? 0.1 : 0), // whitewash
  (x, y) => speck(x >> 1, y, 22, 0.44, 0.05), // clay
  (x, y) => pick([0.24, 0.36, 0.44, 0.3, 0.5], chance(x >> 1, y >> 1, 23)) + (chance(x, y, 24) - 0.5) * 0.09, // gravel
  (x, y) => ((y + (x >> 3)) % 6 === 0 && chance(x >> 2, y, 25) > 0.45 ? 0.34 : 0.13), // water
  (x, y) => (x === 0 || x === 15 ? 0.15 : x % 5 === 0 ? 0.13 : y === 3 || y === 4 || y === 11 || y === 12 ? 0.42 : x === 12 && (y === 7 || y === 8) ? 0.75 : 0.27), // door
  (x, y) => (x > 1 && x < 5 || x > 10 && x < 14 ? 0.4 : y % 4 === 1 || y % 4 === 2 ? 0.52 - (y % 4 === 2 ? 0.12 : 0) : -1), // ladder
  (x, y) => (y % 5 === 4 ? 0.26 : 0.46) + (chance(x, y >> 2, 26) - 0.5) * 0.2, // thatch
  (x, y) => { for (const [at, tall, lean] of [[2, 6, 0.12], [4, 9, -0.1], [6, 5, 0.3], [8, 11, 0.12], [9, 7, -0.3], [11, 8, 0.2], [13, 10, -0.12], [14, 5, 0.1]]) { const up = 15 - y; if (up < tall && Math.round(at + lean * up * (0.5 + up / 14)) === x) return 0.2 + up * 0.026; } return -1; }, // long grass
  (x, y) => { for (const [a, b] of [[4, 7], [11, 5], [8, 11]]) { const d = Math.abs(x - a) + Math.abs(y - b); if (d === 0) return 0.55; if (d === 1) return 0.95; if (x === a && y > b) return 0.25; } return -1; }, // daisies
  (x, y) => { // a spray of leaves, for the outside of a tree
    let v = -1; for (let i = 0; i < 30; i++) { const a = chance(i, 1, 30) * 6.283, r = Math.sqrt(chance(i, 2, 30)) * 6.4, cx = 7.5 + Math.cos(a) * r, cy = 7.5 + Math.sin(a) * r * 0.95, dx = Math.round(x - cx), dy = Math.round(y - cy); if (Math.abs(dx) + Math.abs(dy) <= 1 && !(dx === 1 && i % 2)) v = 0.15 + (1 - cy / 16) * 0.13 + (dy < 0 ? 0.05 : dy > 0 ? -0.03 : 0) + (i % 5 === 0 ? 0.05 : 0); } return v; },
  (x, y) => { for (const [at, tall, lean] of [[1, 5, 0.3], [3, 8, -0.1], [4, 4, 0.4], [6, 7, 0.15], [8, 10, -0.15], [9, 5, 0.4], [11, 8, 0.12], [13, 6, -0.3], [15, 9, -0.1]]) { const up = 15 - y; if (up < tall && Math.round(at + lean * up * 0.7) === x) return 0.29 + up * 0.014; } return -1; }, // the edge of the turf
  (x, y) => { const mid = Math.abs(x - 7.5), row = y % 4, wide = 1 + row * 1.7 + y * 0.12; return mid > wide || (row === 3 && x % 2) ? -1 : 0.1 + (3 - row) * 0.035 + (chance(x, y, 32) - 0.5) * 0.03; }, // a spray of pine
  (x, y) => { const d = Math.abs(x - 8) + Math.abs(y - 8) * 1.3; return d < 3 ? (y < 8 ? 0.62 : 0.46) : d < 4.4 ? 0.07 : DRAW[2](x, y); }, // something in the earth
  (x, y) => (y > 3 && y < 7 && Math.abs(x - 7.5) < 4 ? (x + y) % 2 ? 0.2 : 0.27 : y >= 7 && Math.hypot((x - 7.5) * 1.25, y - 8) < 5 ? (x < 7 ? 0.5 : 0.38) : y > 0 && y < 4 && x === 8 ? 0.2 : -1), // acorn
  ...[5, 9, 13].map((tall) => (x, y) => { const up = 15 - y; if (up >= tall) return -1; if (x === 7 || (tall > 9 && x === 8 && up < 5)) return 0.17; const row = Math.floor((up - 2) / 2), wide = tall < 8 ? 2.4 : 1.6 + Math.sin((up / tall) * 3) * tall * 0.36; return up > 1 && Math.abs(x - 7) < wide && chance(x, row, 200 + tall) > 0.36 ? 0.24 + chance(x, y, 201) * 0.12 + up * 0.006 : -1; }), // an oak coming up
  (x, y) => { const d = Math.hypot((x - 7.5) * 1.3, y - 8.5); return d > 6 ? -1 : (x + y) % 3 === 0 || (x - y + 30) % 3 === 0 ? 0.17 : 0.4 - d * 0.02; }, // pine cone
  ...[5, 9, 14].map((tall) => (x, y) => { const up = 15 - y, d = Math.abs(x - 7.5); if (up >= tall) return -1; if (up < 2) return d < 1 ? 0.16 : -1; const row = (tall - up) % 3; return d < 0.6 + (tall - up) * 0.34 - (2 - row) * 0.6 ? 0.13 + row * 0.03 + chance(x, y, 202) * 0.05 : -1; }), // a pine coming up
  (x, y) => { for (const [a, b] of [[4, 5], [9, 4], [6, 9], [11, 9], [4, 12], [9, 12]]) { const d = Math.abs(x - a) * 1.4 + Math.abs(y - b); if (d < 2.3) return d < 1 ? 0.75 : 0.5; } return -1; }, // barley seed
  ...[4, 8, 12, 14].map((tall, s) => (x, y) => { for (const [at, less, lean] of [[1, 1, 0.1], [3, 0, -0.06], [5, 2, 0.1], [7, 0, 0.05], [9, 1, -0.1], [11, 0, 0.08], [13, 2, -0.05], [14, 1, 0.06]]) { const up = 15 - y, top = tall - less, mid = Math.round(at + lean * up); if (up >= top) continue; const ear = s > 1 && up > top - (s > 2 ? 6 : 4); if (x === mid) return ear ? (s > 2 ? 0.8 - (up % 2) * 0.16 : 0.42) : s > 2 ? 0.52 : 0.26 + up * 0.014; if (ear && Math.abs(x - mid) === 1 && up % 2 === at % 2) return s > 2 ? 0.7 : 0.36; } return -1; }), // barley
  (x, y) => { for (const [a, b] of [[5, 9], [11, 11]]) { const d = Math.hypot(x - a, (y - b) * 0.85); if (d < 3.4) return x < a ? 0.62 : 0.45; if (x === a && y < b && y > b - 6) return 0.35; } return -1; }, // bulbs
  ...[3, 7, 10, 12].map((tall, s) => (x, y) => { const up = 15 - y; for (const [at, less] of [[3, 2], [8, 0], [12, 3]]) { const top = tall - less, d = Math.abs(x - at); if (s > 1 && up >= top - 1 && up < top + 3) { const wide = s > 2 ? 2 - (up === top - 1 ? 1 : 0) : 1; if (d <= wide && !(s > 2 && up === top + 2 && d === 1)) return s > 2 ? (d === 0 ? 0.8 : 0.96) : 0.5; } if (up < top && (d === 0 || (up < top * 0.65 && d === (up > 1 ? 1 : 0) && (x < at) === (up % 4 < 3)))) return d ? 0.24 : 0.3; } return -1; }), // tulips
  ...THINGS.map((rows) => { const list = rows.split("/"), left = 8 - Math.ceil(list[0].length / 2); return (x, y) => { const v = list[y - 16 + list.length]?.[x - left]; return v && v !== "." ? [0, 0.09, 0.2, 0.34, 0.54, 0.8][v] : -1; }; }),
  lumps((x, y) => DRAW[3](x, y), 0.05, 0.16, 301), // coal
  lumps((x, y) => DRAW[3](x, y), 0.52, 0.72, 302), // iron
  lumps((x, y) => DRAW[3](x, y) * 0.8, 0.8, 1, 303), // moonstone
  (x, y) => (x < 1 || y < 1 || x > 14 || y > 14 ? 0.16 : (x === 5 || x === 10 || y === 5 || y === 10) && x > 1 && y > 1 && x < 14 && y < 14 ? 0.24 : DRAW[8](x, y) * 0.95), // workbench from above: marked out in squares
  (x, y) => { if (y < 3) return 0.2 + (y === 0 ? 0.14 : 0); if (x < 2 || x > 13) return 0.2; if (y > 4 && y < 13 && (x === 5 || (y < 8 && x > 3 && x < 8))) return y < 8 ? 0.62 : 0.12; if (y > 4 && y < 13 && x > 8 && x < 12) return (x + y) % 3 ? 0.55 : 0.3; return 0.32; }, // and the side: a hammer and a saw hung up
  (x, y) => { if (y > 7 && y < 14 && x > 3 && x < 12) return y > 11 ? ((x + y) % 2 ? 0.95 : 0.6) : 0.04; if (y === 7 && x > 2 && x < 13) return 0.5; return DRAW[4](x, y) * 0.85; }, // furnace
  (x, y) => DRAW[3](x, y) * (x < 1 || y < 1 || x > 14 || y > 14 ? 0.7 : 1.1), // its top
  (x, y) => { if (y >= 2 && y <= 16 && (x < 2 || x > 13 || y < 4 || y > 14)) return 0.14; if (y === 7) return 0.08; if (x > 6 && x < 9 && y > 5 && y < 10) return 0.85; return 0.36 + (chance(x >> 3, y, 304) - 0.5) * 0.08; }, // chest
  (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? 0.14 : 0.38 + (y % 4 === 1 ? -0.1 : 0)),
  (x, y) => (x < 6 || x > 9 || y < 6 ? -1 : y < 8 ? 1 : y < 9 ? 0.8 : x < 8 ? 0.3 : 0.2), // torch
  (x, y) => ((x >> 2) + (y >> 2)) % 2 ? 0.62 : (x % 4 === 1 && y % 4 === 1 ? 0.8 : 0.4), // quilt
  (x, y) => (x > 1 && x < 14 && y > 2 && y < 11 ? 0.92 - (y > 8 ? 0.12 : 0) : 0.5), // pillow
  (x, y) => (y > 13 ? (x < 3 || x > 12 ? 0.16 : 0.05) : y > 11 ? 0.2 : ((x >> 2) % 2 ? 0.55 : 0.36)), // side of a bed
  (x, y) => 0.7 + (chance(x >> 1, y >> 1, 305) - 0.5) * 0.12 + ((x + y * 2) % 5 === 0 ? 0.05 : 0), // wool
  (x, y) => (y === 3 || y === 12 ? 0.6 : x % 4 === 0 ? 0.12 : y > 5 && y < 10 && x > 4 && x < 12 ? (x + y) % 2 ? 0.8 : 0.1 : 0.28), // keg
  (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 1.6 ? 0.9 : d > 7 ? 0.55 : d > 6 ? 0.12 : 0.28; },
  (x, y) => { const v = chance(x >> 1, y >> 1, 306) * 0.6 + chance(x, y, 307) * 0.4; return v > 0.62 ? 1 : v > 0.48 ? 0.6 : 0.14; }, // hot rock
  written("...44444.../..4454454../.444444544./.33333333../....55...../....55...../....55....."),
  (x, y) => { const a = x - 7.5, b = y - 7.5, r = Math.hypot(a, b), way = Math.atan2(b, a) / (Math.PI / 4), spoke = Math.abs(way - Math.round(way)) * r < 0.42; return spoke && r < 10 ? 0.75 : Math.abs((r % 3) - 1.4 - Math.abs(way - Math.round(way)) * 0.9) < 0.3 ? 0.6 : -1; }, // web
  (x, y) => (x < 1 || y < 1 ? 0.82 : x > 14 || y > 14 ? 0.36 : (x === 3 || x === 12) && (y === 3 || y === 12) ? 0.3 : 0.62 + (chance(0, y, 308) - 0.5) * 0.08), // iron
  (x, y) => { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); return x < 1 || y < 1 || x > 14 || y > 14 ? 0.5 : d < 4 ? 1 : Math.abs(x - y) < 2 || Math.abs(x + y - 15) < 2 ? 0.7 : 0.88; }, // moonstone, cut
  (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? 0.3 : Math.abs(x - 7.5) + Math.abs(y - 7.5) < 5 ? 1 : 0.6), // keeper's light
  ...[0, 1, 2].map((s) => (x, y) => { const up = 15 - y, r = [4, 6.5, 6.5][s], d = Math.hypot((x - 7.5) * 0.95, (up - r * 0.8)); if (d > r || chance(x, y, 309) < 0.22) return -1; return s === 2 && [[4, 6], [9, 4], [7, 9], [11, 8], [5, 10]].some(([a, b]) => Math.abs(x - a) + Math.abs(up - b) <= 1 && !(x === a + 1 && up === b)) ? 0.85 : 0.12 + chance(x >> 1, y >> 1, 310) * 0.16; }), // a berry bush
  () => -1, () => -1, // two spare
  ...Object.values(ITEMS).map(({ art }) => written(art, true)),
];
/** Whether there's anything at a dot of a pattern. */
export const dotAt = (tile, x, y) => x >= 0 && y >= 0 && x < S && y < S && DRAW[tile](x, y) >= 0;
/** The whole sheet as { size, levels }, where levels are smaller and smaller copies that keep each pattern to itself. */
export function sheet() {
  const first = new Uint8Array(WIDE * WIDE * 4);
  DRAW.forEach((draw, i) => { const [tx, ty] = [(i % TILES) * S, Math.floor(i / TILES) * S]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = draw(x, y), k = ((ty + y) * WIDE + tx + x) * 4, g = v < 0 ? 40 : Math.round(Math.max(0, Math.min(1, v)) * 255); first[k] = first[k + 1] = first[k + 2] = g; first[k + 3] = v < 0 ? 0 : 255; } });
  const levels = [{ data: first, width: WIDE, height: WIDE }];
  for (let w = WIDE / 2; w >= TILES; w /= 2) { const from = levels.at(-1), data = new Uint8Array(w * w * 4); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { let sum = 0, n = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = ((y * 2 + b) * from.width + x * 2 + a) * 4; if (from.data[k + 3]) { sum += from.data[k]; n++; } } const k = (y * w + x) * 4; data[k] = data[k + 1] = data[k + 2] = n ? sum / n : 40; data[k + 3] = n > 1 ? 255 : 0; } levels.push({ data, width: w, height: w }); }
  return { size: WIDE, levels };
}
let pic = null;
/** Draws one thing as a small block seen from above one corner. */
export function icon(canvas, tiles, plain) {
  if (!pic) { const { size, levels } = sheet(); pic = document.createElement("canvas"); pic.width = pic.height = size; const c = pic.getContext("2d"), d = c.createImageData(size, size); d.data.set(levels[0].data); for (let i = 0; i < d.data.length; i += 4) { const v = Math.pow(d.data[i] / 255, 0.7) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; } c.putImageData(d, 0, 0); }
  const g = canvas.getContext("2d"), W = canvas.width; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.imageSmoothingEnabled = false;
  const put = (t, dark) => { g.drawImage(pic, (t % TILES) * S, Math.floor(t / TILES) * S, S, S, 0, 0, S, S); if (dark) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, S, S); } }, k = W / 32;
  if (plain) { // as big as it'll go, and a little paler, so that dark things show on dark wood
    const [ox, oy] = [(tiles[1] % TILES) * S, Math.floor(tiles[1] / TILES) * S], d = pic.getContext("2d").getImageData(ox, oy, S, S).data, on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3] > 99;
    let [l, t, r, b] = [S, S, 0, 0]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (on(x, y)) [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x + 1), Math.max(b, y + 1)];
    const z = Math.min(W / 11, (W * 0.92) / Math.max(r - l, b - t)), dx = (W - (r - l) * z) / 2 - l * z, dy = (W - (b - t) * z) / 2 - t * z, dot = (x, y, v) => { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.round(dx + x * z), Math.round(dy + y * z), Math.ceil(z), Math.ceil(z)); };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (on(x, y)) dot(x, y, Math.round(64 + d[(y * S + x) * 4] * 0.75)); return;
  }
  g.setTransform(k * 0.875, k * 0.4375, -k * 0.875, k * 0.4375, 16 * k, 1.5 * k); put(tiles[0], 0);
  g.setTransform(k * 0.875, k * 0.4375, 0, k * 0.95, 2 * k, 8.5 * k); put(tiles[1], 0.22);
  g.setTransform(k * 0.875, -k * 0.4375, 0, k * 0.95, 16 * k, 15.5 * k); put(tiles[1], 0.45);
}
