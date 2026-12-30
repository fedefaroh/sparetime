// Lettering drawn by hand for the room, one pixel at a time. Upright strokes are five wide and level ones two,
// every bowl is the same on both sides, and the S is the same turned upside down.
const turn = (rows) => rows.map((row) => [...row].reverse().join("")).reverse();
const bowl = ["#####.#######...", "###############.", "#######...######", "######.....#####"];
const topOfS = ["....###########....", "..###############..", ".#################.", "######.......######", "#####.........#####", "#####..............", "######.............", ".##############....", "..###############.."];
const smallS = ["...##########..", ".#############.", "######...#####.", "#####..........", "############...", ".#############."];
const mirror = (rows) => rows.map((row) => [...row].reverse().join(""));
// Each letter: its rows, and how far above the small letters' top line it starts.
const GLYPHS = {
  S: [[...topOfS, ...turn(topOfS)], 5],
  p: [[...bowl, ...Array(5).fill("#####......#####"), ...[...bowl].reverse(), ...Array(4).fill("#####...........")], 0],
  a: [["...#########....", "..############..", ".#####...######.", "..........#####.", "....###########.", "..#############.", ".######...#####.", "#####.....#####.", "#####.....#####.", "#####....######.", ".#####..#######.", "..#############.", "...######.#####."], 0],
  r: [["#####.#####", "###########", "###########", "#######.###", "######.....", ...Array(8).fill("#####......")], 0],
  e: [["....########....", "..############..", ".######..######.", ".#####....#####.", "#####......#####", "################", "################", "#####...........", "#####...........", ".#####.....####.", ".######..######.", "..############..", "....########...."], 0],
  t: [[...Array(4).fill("...#####...."), ...Array(3).fill("############"), ...Array(7).fill("...#####...."), "...######.##", "....########", ".....######."], 4],
  i: [["#####", "#####", "#####", "#####", ".....", ...Array(13).fill("#####")], 5],
  m: [["#####.#######..#######...", "########################.", "#######..#######..#######", "######....#####....######", ...Array(9).fill("#####.....#####.....#####")], 0],
  n: [[...bowl, ...Array(9).fill("#####......#####")], 0],
  g: [[...mirror(bowl), ...Array(5).fill("#####......#####"), ...mirror([...bowl].reverse()), "...........#####", "#####.....######", ".##############.", "..############.."], 0],
  s: [[...smallS, "..###########..", ...turn(smallS)], 0],
};
// The rest of the letters the other rooms are named with. The ones that lean are ruled, five wide all the way down.
const fill = (n, row) => Array(n).fill(row);
const ruled = (wide, tall, strokes) => Array.from({ length: tall }, (_, j) => {
  const row = Array(wide).fill(".");
  for (const [x, long = 5] of strokes(j)) for (let i = 0; i < long; i += 1) if (Math.round(x) + i >= 0 && Math.round(x) + i < wide) row[Math.round(x) + i] = "#";
  return row.join("");
});
const vee = (wide, tall, lean) => ruled(wide, tall, (j) => [[Math.min(6, j * lean)], [wide - 5 - Math.min(6, j * lean)]]);
const roundO = ["....########....", "..############..", ".######..######.", ".#####....#####."];
const bowlD = ["#############....", "###############..", "################.", "#####.....######.", "#####......######"];
Object.assign(GLYPHS, {
  c: [["....########....", "..############..", ".######..######.", ".#####....#####.", "#####......#####", ...fill(3, "#####..........."), "#####......#####", ".#####....#####.", ".######..######.", "..############..", "....########...."], 0],
  x: [ruled(17, 13, (j) => [[j * 0.97, 6], [11 - j * 0.97, 6]]), 0],
  C: [["....###########....", "..###############..", ".#################.", "######.......######", "#####.........#####", ...fill(8, "#####.............."), "#####.........#####", "######.......######", ".#################.", "..###############..", "....###########...."], 5],
  E: [[...fill(4, "################"), ...fill(3, "#####..........."), ...fill(4, "##############.."), ...fill(3, "#####..........."), ...fill(4, "################")], 5],
  b: [[...fill(5, "#####..........."), ...bowl, ...fill(5, "#####......#####"), ...[...bowl].reverse()], 5],
  d: [[...fill(5, "...........#####"), ...mirror(bowl), ...fill(5, "#####......#####"), ...mirror([...bowl].reverse())], 5],
  f: [["....########", "...#########", "...#########", ...fill(2, "...#####...."), ...fill(3, "############"), ...fill(10, "...#####....")], 5],
  h: [[...fill(5, "#####..........."), ...GLYPHS.n[0]], 5],
  k: [ruled(16, 18, (j) => [[0], ...(j > 4 && j < 12 ? [[10.5 - (j - 5) * 1.15, 6]] : []), ...(j > 9 ? [[4 + (j - 10) * 0.95, 6]] : [])]), 5],
  o: [[...roundO, ...fill(5, "#####......#####"), ...[...roundO].reverse()], 0],
  u: [turn(GLYPHS.n[0]), 0],
  v: [vee(17, 13, 0.52), 0],
  B: [["#############...", "###############.", "################", ...fill(4, "#####......#####"), "###############.", "#############...", "###############.", "################", ...fill(4, "#####......#####"), "################", "###############.", "#############..."], 5],
  l: [fill(18, "#####"), 5],
  D: [[...bowlD, ...fill(8, "#####.......#####"), ...[...bowlD].reverse()], 5],
  G: [["....###########....", "..###############..", ".#################.", "######.......######", "#####.........#####", ...fill(3, "#####.............."), ...fill(3, "#####....##########"), ...fill(3, "#####.........#####"), "######.......######", ".#################.", "..###############..", "....###########...."], 5],
  H: [[...fill(7, "#####.......#####"), ...fill(4, "#################"), ...fill(7, "#####.......#####")], 5],
  I: [fill(18, "#####"), 5],
  J: [[...fill(12, ".........#####"), ...fill(2, "#####....#####"), "######..######", ".############.", "..##########..", "....######...."], 5],
  M: [ruled(23, 18, (j) => [[0], [18], ...(j < 11 ? [[1 + j * 0.8], [17 - j * 0.8]] : [])]), 5],
  N: [ruled(17, 18, (j) => [[0], [12], [1 + j * 0.59, 6]]), 5],
  R: [["##############...", "################.", "#################", "#####......######", ...fill(3, "#####.......#####"), "#####......######", "#################", "################.", "##############...", "#####.######.....", "#####..######....", "#####...######...", "#####....######..", "#####.....######.", "#####......######", "#####.......#####"], 5],
  P: [["##############...", "################.", "#################", "#####......######", ...fill(3, "#####.......#####"), "#####......######", "#################", "################.", "##############...", ...fill(7, "#####............")], 5],
  w: [ruled(23, 13, (j) => [[j * 0.42], [18 - j * 0.42], [9 - j * 0.36], [9 + j * 0.36]]), 0],
  T: [[...fill(4, "#################"), ...fill(14, "......#####......")], 5],
  Y: [vee(17, 18, 0.7), 5],
  "-": [fill(4, "##########"), -5],
});
/** A word as a list of pixels from its top left corner, its width, and its height above the line it stands on. A `slim` one has two columns taken from the middle of each letter, for the narrowest phones. */
export const spell = (word, gap, slim = false) => {
  const pixels = [];
  let x = 0;
  for (const letter of word) {
    if (letter === " ") {
      x += gap < 2 ? 6 : 10;
      continue;
    }
    const [whole, above] = GLYPHS[letter], half = whole[0].length >> 1;
    const rows = slim ? whole.map((row) => row.slice(0, half - 1) + row.slice(half + 1)) : whole;
    rows.forEach((row, j) => [...row].forEach((mark, i) => mark === "#" && pixels.push([x + i, 5 - above + j])));
    x += rows[0].length + gap;
  }
  return { pixels, wide: x - gap, base: 18, tall: 22 };
};
export const WORDMARK = spell("Sparetime", 3);
/** The same letters set closer, for the narrowest phones. */
export const CLOSE = spell("Sparetime", 1);
export const SETTINGS = spell("Settings", 3);
export const SETTINGS_CLOSE = spell("Settings", 1);

/**
 * Cuts pixels into the wood that's there. The cut is dark, darkest under its upper edge, and the grain still shows on its
 * floor. Light lies only along the foot of a letter: inside its curves the wood is left alone, so no line crosses it.
 */
export function engrave(p, x, y, pixels, lip) {
  const cut = new Set(pixels.map(([a, b]) => a + b * 1000));
  const has = (a, b) => cut.has(a + b * 1000);
  const feet = new Map();
  for (const [a, b] of pixels) feet.set(a, Math.max(b, feet.get(a) ?? 0));
  for (const [a, b] of pixels) {
    const at = (y + b) * p.width + x + a;
    const floor = 14 + p.pixels[at] * 0.17;
    p.pixels[at] = !has(a, b - 1) ? 4 : !has(a, b - 2) ? 11 : !has(a - 1, b) ? 14 : !has(a, b + 1) ? floor + 20 : !has(a + 1, b) ? floor + 12 : floor;
  }
  for (const [a, b] of feet) if (b > 12) p.pixels[(y + b + 1) * p.width + x + a] = lip;
}

const top = ["..######..", ".########.", "###....###"];
const end = [".########.", "..######.."];
const r = (n, row) => Array(n).fill(row);
const six = [...top, "###.......", "###.......", "###.####..", "#########.", "####...###", ...r(4, "###....###"), ...end];
const DIGITS = [
  [...top, ...r(9, "###....###"), ...end],
  ["....###...", "...####...", "..#####...", ...r(9, "....###..."), "..#######.", "..#######."],
  [...top, ".......###", ".......###", "......###.", ".....###..", "....###...", "...###....", "..###.....", ".###......", "###.......", "##########", "##########"],
  [...top, ".......###", ".......###", "...######.", "...#####..", "...######.", ".......###", ".......###", ".......###", "###....###", ...end],
  ["......###.", ".....####.", "....#####.", "...######.", "..###.###.", ".###..###.", "###...###.", "###...###.", "##########", "##########", ...r(4, "......###.")],
  ["##########", "##########", "###.......", "###.......", "########..", "#########.", "##.....###", ...r(4, ".......###"), "###....###", ...end],
  six,
  ["##########", "##########", ".......###", ".......###", "......###.", "......###.", ".....###..", ".....###..", "....###...", "....###...", ...r(4, "...###....")],
  [...top, ...r(2, "###....###"), ".########.", ".########.", ...r(5, "###....###"), ...end],
  turn(six),
];
/** One of the calendar's figures as rows, ten wide, or eight for a narrow place. */
export const figureRows = (digit, slim = false) => (slim ? DIGITS[digit].map((row) => row.slice(0, 4) + row.slice(6)) : DIGITS[digit]);
/** A number in the calendar's figures, centred on x. */
export function figures(p, x, y, number, gray, k = 1) {
  const all = [...String(number)];
  const wide = (all.length * 12 - 2) * k;
  all.forEach((digit, i) => DIGITS[digit].forEach((row, j) => [...row].forEach((mark, c) => mark === "#" && p.rect(Math.round(x - wide / 2) + (i * 12 + c) * k, y + j * k, k, k, gray))));
}

const SMALL = { A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644", G: "34553", H: "55755", I: "72227", J: "11152", K: "55655", L: "44447", M: "57755", N: "65555", O: "25552", P: "65644", Q: "25563", R: "65655", S: "34216", T: "72222", U: "55557", V: "55552", W: "55775", X: "55255", Y: "55222", Z: "71247" };
/** Small capitals, three by five, centred on x. */
export function capitals(p, x, y, words, gray) {
  const from = Math.round(x - (words.length * 4 - 1) / 2);
  [...words].forEach((letter, i) => [...SMALL[letter]].forEach((row, j) => { for (let k = 0; k < 3; k += 1) if (row & (4 >> k)) p.set(from + i * 4 + k, y + j, gray); }));
}
