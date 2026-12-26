// The floor of the exchange: the big board, the clerk on his ladder, the rail and the bell.
import { makePen } from "./lastkick-pen.js";

export const FLOOR = { width: 240, height: 72 };
const RING = 2600; // ms the bell swings for

/** `lines` is each company's last prices; `since` is ms since the bell was rung, or null. */
export function drawFloor(ctx, { ink, soft, faint, surface }, { lines, day, since }, t) {
  const p = makePen(ctx, { fg: ink, mid: soft, low: faint, lit: surface, on: surface });
  const { c } = p;
  p.rect(0, 0, 240, 72, c.lit);
  p.fill(0, 0, 240, 58, c.low, 6);
  p.rect(0, 58, 240, 14, c.low); // the floor, in boards
  for (let y = 0; y < 3; y++) { p.rect(0, 58 + y * 5, 240, 1, c.mid); for (let x = 0; x < 8; x++) p.rect(x * 32 + (y % 2) * 16, 58 + y * 5, 1, 5, c.mid); }
  p.rect(0, 52, 240, 6, c.fg); // skirting

  p.rect(24, 3, 164, 46, c.fg); // the board
  p.rect(26, 5, 160, 42, c.mid);
  p.rect(27, 6, 158, 40, c.fg);
  lines.forEach((prices, i) => { // a chalk line for each company, five to a row
    const x = 31 + (i % 5) * 31;
    const y = 9 + Math.floor(i / 5) * 19;
    const low = Math.min(...prices);
    const range = Math.max(...prices) - low || 1;
    const at = (k) => [x + (prices.length > 1 ? (k / (prices.length - 1)) * 24 : 12), y + 12 - ((prices[k] - low) / range) * 11];
    p.rect(x, y + 15, 25, 1, c.mid);
    if (prices.length === 1) p.rect(x, y + 7, 25, 1, c.lit);
    for (let k = 1; k < prices.length; k++) p.line(...at(k - 1), ...at(k), c.lit);
  });

  const rung = ((day * 7) % 5) * 31 + 40; // the clerk works his way along it
  const reach = since !== null && since < RING ? Math.floor(t / 2) % 2 : 0;
  p.line(rung - 5, 66, rung - 1, 14, c.on, 2);
  p.line(rung + 9, 66, rung + 5, 14, c.on, 2);
  p.line(rung - 6, 66, rung - 2, 14, c.fg);
  p.line(rung + 11, 66, rung + 7, 14, c.fg);
  for (let i = 0; i < 9; i++) p.rect(rung - 5 + i * 0.4, 62 - i * 5.5, 15 - i * 0.8, 1, c.fg);
  p.oval(rung + 2, 28, 3, 3, c.on);
  p.oval(rung + 2, 27, 2, 2, c.mid);
  p.rect(rung - 1, 31, 8, 11, c.on);
  p.rect(rung, 32, 6, 10, c.mid);
  p.rect(rung, 42, 2, 6, c.mid);
  p.rect(rung + 4, 42, 2, 6, c.mid);
  p.line(rung + 6, 33, rung + 11, 27 - reach * 2, c.on, 2);
  p.line(rung + 6, 33, rung + 11, 27 - reach * 2, c.mid);

  p.rect(204, 4, 30, 2, c.fg); // the bell, on its bracket
  p.line(232, 5, 232, 20, c.fg);
  const lean = since !== null && since < RING ? Math.sin(since / 130) * 6 * (1 - since / RING) : 0;
  p.fill(200, 6, 34, 20, c.fg, 1, (i, j) => { const middle = 17 + (j / 14) * lean; return j < 13 ? Math.abs(i - middle) <= 2 + j * 0.42 + (j > 10 ? (j - 10) * 1.2 : 0) : false; });
  p.oval(217 + lean * 1.3, 20, 1, 1, c.fg);
  p.line(217, 20, 217 - lean * 0.4, 38, c.mid); // and its rope

  p.rect(0, 50, 240, 2, c.fg); // the rail
  for (let i = 0; i < 9; i++) p.rect(3 + i * 29, 50, 2, 14, c.fg);
  const people = [[10, 0], [18, 1], [198, 2], [208, 3], [228, 4]].filter((_, i) => (day + i * 3) % 4);
  people.forEach(([x, n]) => { // whoever has come in today, seen from behind
    const nod = Math.floor((t + n * 23) / 31) % 4 === 0 ? 1 : 0;
    p.oval(x, 45 + nod, 3, 3, c.fg);
    if (n % 2) { p.rect(x - 5, 42 + nod, 11, 1, c.fg); p.rect(x - 2, 39 + nod, 6, 3, c.fg); }
    p.rect(x - 4, 48 + nod, 9, 17 - nod, c.fg);
  });
}
