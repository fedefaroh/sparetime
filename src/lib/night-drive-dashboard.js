// Your own dashboard: it runs along the bottom of everything outside the car, and what you can do is built into it. No React.
const SMALL = 860; // CSS pixels: under this a dashboard is for a phone or a small window
export const isWide = (W, H) => W >= SMALL || (W >= 640 && W > H);
/** How many CSS pixels a drawn one takes, for about `many` of them on the whole screen: always a whole number of the screen's own dots. */
export const scaleFor = (W, H, many, dots = 1) => Math.max(1, Math.round(Math.sqrt((W * H) / many) * Math.min(2, Math.max(1, Math.round(dots)))) / Math.min(2, Math.max(1, Math.round(dots))));

/**
 * Where everything on it goes, in its own pixels, `u` CSS pixels each. `rows` are rows of keys, [id, share of the row]. `body` is how tall what's
 * written in the big window is, in CSS pixels, or 0 for one line of words, and `room` how much of the screen has to be left for the picture.
 */
export function planDashboard(W, H, { u, rows, edge = true, body = 0, room = Math.max(90, H * 0.24) }) {
  const [w, wide] = [Math.ceil(W / u), isWide(W, H)];
  const [key, gap, side, line] = [Math.ceil(46 / u), Math.max(3, Math.ceil(6 / u)), Math.ceil(10 / u), Math.ceil((W < SMALL ? 42 : 46) / u)];
  const keys = [];
  let y = Math.ceil((edge ? 14 : 8) / u);
  const lay = (row, x, across) => {
    const total = row.reduce((sum, [, share = 1]) => sum + share, 0);
    const free = across - gap * (row.length - 1);
    let used = 0;
    row.forEach(([id, share = 1], i) => {
      const [from, to] = [used, used + share].map((at) => Math.round((at / total) * free));
      used += share;
      keys.push({ id, x: x + from + gap * i, y, w: to - from, h: key });
    });
    y += key + gap;
  };
  let well;
  if (!body && wide && rows.length === 1 && rows[0].length < 6) {
    const across = Math.min(Math.round(w * 0.56), rows[0].length * Math.ceil(150 / u));
    well = { x: side, y, w: w - across - side * 2 - gap * 2, h: key };
    lay(rows[0], w - across - side, across);
  } else {
    const most = Math.floor((H - room) / u) - y - rows.length * (key + gap) - gap;
    const tall = body ? Math.max(line, Math.min(Math.ceil(body / u), most)) : line;
    well = { x: side, y, w: w - side * 2, h: tall };
    y += tall + gap + 1;
    for (const row of rows) {
      const across = wide ? Math.min(w - side * 2, Math.ceil((row.length > 5 ? 1400 : 900) / u)) : w - side * 2;
      lay(row, (w - across) >> 1, across);
    }
  }
  return { u, w, h: y + Math.ceil(3 / u), wide, edge, well, keys };
}

/** Draws the dash into `p`, a Light its own size. `edge` is whether its top edge shows, `well` the window and `keys` the keys. */
export function drawDashboard(p, { edge, well, keys, on = new Set(), down = null }) {
  const { width: w, height: h } = p;
  const top = (x) => (edge ? Math.round(((x / w) * 2 - 1) ** 4 * 5) : 0);
  for (let x = 0; x < w; x += 1) {
    p.rect(x, 0, 1, top(x), 0.055);
    p.rect(x, top(x), 1, h, (_, y) => 0.06 + (y % 4 === 1 && (x + y) % 3 === 0 ? 0.022 : 0));
    if (edge) { p.rect(x, top(x), 1, 1, 0.42); p.rect(x, top(x) + 1, 1, 1, 0.17); }
  }
  {
    const { x, y, w: a, h: b } = well;
    p.rect(x - 1, y - 1, a + 2, b + 2, 0); p.rect(x - 1, y + b + 1, a + 2, 1, 0.26); p.rect(x, y, a, b, 0.02);
    for (let i = 0; i < a; i += 1) p.rect(x + i, y + b - 2, 1, 1, 0.09);
  }
  for (const { id, x, y, w: a, h: b } of keys) {
    const pressed = down === id, lit = on.has(id), t = pressed ? 1 : 0;
    p.rect(x - 1, y - 1, a + 2, b + 2, 0); p.rect(x - 1, y + b + 1, a + 2, 1, 0.24);
    p.rect(x, y + t, a, b - t, pressed ? 0.12 : 0.17); p.rect(x, y + t, a, 1, pressed ? 0.05 : 0.46); p.rect(x, y + t + 1, 1, b - 2, 0.26); p.rect(x + a - 1, y + 1, 1, b - 1, 0.1); p.rect(x, y + b - 2, a, 2, 0.07);
    const lamp = Math.min(18, a - 10); p.rect(x + ((a - lamp) >> 1), y + t + 3, lamp, 2, lit ? 1 : 0.05); if (lit) p.glow(x + a / 2, y + 4, 10, 0.2);
  }
}
