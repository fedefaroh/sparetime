// The mouse pointers, drawn on a 16 by 16 grid and shown at 32. Each has a clear tip, a light
// body and a dark edge, so it can be found on any background. K edge, W paper, L light, M mid.
export const INK = { K: 18, W: 247, L: 193, M: 122 };
export const SIZE = 16;

/** Fills a grid from a rule, then puts a dark edge around whatever was filled. */
function draw(rule) {
  const inside = (x, y) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? null : rule(x, y));
  return Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (_, x) => inside(x, y) ?? ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b)) ? "K" : null)),
  );
}

const plane = draw((x, y) => {
  if (x < 1 || y < 1 || x + y > 21) return null;
  const upper = y <= x && y >= x * 0.36 && x <= 13 && y <= 13 - (x - 7) * 1.1 + 2 && !(x > 8 && y > 7 - (x - 8) * 0.45);
  const lower = x <= y && x >= y * 0.36 && y <= 13 && !(y > 8 && x > 7 - (y - 8) * 0.45);
  if (x === y && x <= 8) return "K";
  return upper ? "W" : lower ? "L" : null;
});

// The other two are drawn by hand, a letter to a pixel; the dark edge is added around them.
const byHand = (rows) => draw((x, y) => (rows[y]?.[x] === "." ? null : (rows[y]?.[x] ?? null)));

const pencil = byHand([
  "................",
  ".KK.............",
  ".KLLL...........",
  "..LLLLW.........",
  "..LLLWWL........",
  "...LWWLLM.......",
  "...WWWLMMM......",
  "....WWLLMMM.....",
  ".....WWLLMMM....",
  "......WWLLMMK...",
  ".......WWLLKKW..",
  "........WWKKWWL.",
  ".........KKWWLL.",
  "..........WWLL..",
  "...........LL...",
]);

const feather = byHand([
  "................",
  ".M..............",
  "..M.............",
  "...M............",
  "....MLLL........",
  "...WWMLLL.......",
  "...WWWMLLLL.....",
  "...WWWWMLLLL....",
  "....WWWWMLLL....",
  ".....K.WWMLLL...",
  "....WWWWWWMLL...",
  ".....WWWWWWML...",
  ".......K.WWWML..",
  "......WWWWWWWM..",
  "........WWWWWW..",
  "................",
]);

const exact = (rows) => rows.map((row) => [...row].map((c) => (c === "." ? null : c)));

// A pointing hand in a knitted cuff.
const hand = exact([
  ".....KK.........",
  "....KWWK........",
  "....KWWK........",
  "....KWWK........",
  "....KWWKKK......",
  "....KWWKWWKKK...",
  ".KK.KWWKWWKWWKK.",
  "KWWKKWWKWLKWLKWK",
  "KLWWKWWWWWWWWWLK",
  ".KWWWWWWWWWWWWLK",
  "..KWWWWWWWWWWWLK",
  "...KWWWWWWWWWLK.",
  "...KLWWWWWWWLLK.",
  "..KKKKKKKKKKKKK.",
  "..KMLMLMLMLMLMK.",
  "..KKKKKKKKKKKKK.",
]);

const arrow = exact([
  "K...............",
  "KK..............",
  "KWK.............",
  "KWWK............",
  "KWWWK...........",
  "KWWWWK..........",
  "KWWWWWK.........",
  "KWWWWWWK........",
  "KWWWWWWWK.......",
  "KWWWWWKKKK......",
  "KWWKWWK.........",
  "KWK.KWWK........",
  "KK..KWWK........",
  "K....KWWK.......",
  ".....KWWK.......",
  "......KK........",
]);

export const CURSORS = { arrow, hand, plane, pencil, feather };
