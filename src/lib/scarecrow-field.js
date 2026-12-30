// Hangman's field: corn under the mast, a scarecrow going up a piece at a time, and a word on boards along the fence. Each
// letter that's found is brought by a crow. Drawn pixels, and what moves in them. No React.
import { opaque } from "./joinery.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { drawValley } from "./valley-view.js";
import { HOUR, lay, tint } from "./wood.js";

const INK = 13;
export const LANDS = 640; // ms before a crow is down with its letter
export const PUTS = 460; // ms before a piece of him is in its place
const LEAVES = 1500, STARTLED = 900, SWAYS = 1100, SETTLES = 420;
const LETTER = /[a-z]/;

/** Where each letter's board goes: as big as will fit, broken between words, in up to three rows along the fence. */
export function boardsFor({ w, h }, word) {
  const most = w >= 380 ? 27 : 23, room = Math.round(h * 0.42);
  for (let size = most; ; size -= 1) {
    const tall = Math.round(size * 1.24), gap = size > 15 ? 3 : 2, across = Math.max(1, Math.floor((w - 12 + gap) / (size + gap))), rows = [[]];
    let at = 0;
    for (const part of word.split(" ")) {
      if (rows.at(-1).length && rows.at(-1).length + 1 + part.length > across) rows.push([]);
      else if (rows.at(-1).length) rows.at(-1).push(null);
      for (const letter of part) { if (rows.at(-1).length >= across) rows.push([]); rows.at(-1).push({ letter, at }); at += 1; }
      at += 1;
    }
    const step = tall + 5;
    if (size > 8 && (rows.length > 3 || rows.length * step > room || (rows.length > 1 && !word.includes(" ") && size > 10))) continue;
    const y = h - rows.length * step - 2;
    return { size, tall, y, rows: rows.length, step, boards: rows.flatMap((row, r) => { const x = Math.round((w - row.length * (size + gap) + gap) / 2); return row.flatMap((one, i) => (one ? [{ ...one, x: x + i * (size + gap), y: y + 3 + r * step, w: size, h: tall }] : [])); }) };
  }
}

const TONES = {
  morning: { earth: 122, far: [163, 122, 204], near: [84, 52, 232], rim: 232, crow: INK, edge: 232 },
  day: { earth: 122, far: [163, 122, 204], near: [84, 52, 232], rim: 247, crow: INK, edge: 247 },
  evening: { earth: 52, far: [84, 52, 122], near: [30, 52, 163], rim: 163, crow: INK, edge: 163 },
  night: { earth: 30, far: [52, 30, 84], near: [30, 13, 84], rim: 122, crow: INK, edge: 122 },
};
const CROW = ["...XXX....", "..X.XXX...", "XXXXXXXX..", "...XXXXXX.", "...XXXXXXX", "....XXXXXX", ".....X.X..", ".....X.X.."];
const PECK = ["..........", "......XX..", "....XXXXX.", "..XXXXXXXX", ".XXXXXX.XX", "XXXX.X.X..", "X.XX.X.X..", "X....X.X.."];
const UP = ["X.........X", "XX.......XX", ".XXX...XXX.", "..XXXXXXX..", "....XXX....", ".....X....."];
const DOWN = ["....XXX....", "..XXXXXXX..", ".XXXXXXXXX.", "XX...X...XX", "X.........X"];
const flip = (rows) => rows.map((row) => [...row].reverse().join(""));
const SIT = [CROW, flip(CROW)], EAT = [PECK, flip(PECK)]; // looking left, and right

// Him, a hundred high from the crown of his hat to the ground, with the post at 0 across. Each part says what gray it is at a place, or nothing.
const within = (x, y, a, b, c, d) => x >= a && x < c && y >= b && y < d;
const straw = (x, y, seed) => ((Math.round(x * 0.34 + y * 1.7) * 7 + Math.round(y) * 5 + seed) % 6 < 4 ? 204 : 122);
const cloth = (x, y) => (((Math.floor((x + y) / 4) + Math.floor((x - y) / 4)) & 1) ? 30 : 52);
const arm = (side) => (x0, y) => {
  const x = x0 * side;
  if (within(x, y, 12, 37, 32, 46.5 + (x - 12) * 0.05)) return y > 45 ? INK : cloth(x, y);
  return x >= 32 && x < 40 && Math.abs(y - 41) < 2 + (x - 32) * 0.5 && Math.round(y * 1.2 + x * 0.3) % 2 ? (Math.round(y) % 3 ? 84 : 204) : null;
};
const PARTS = [
  (x, y, { eyes, lost }) => { // his head: a sack, stitched
    if ((x / 10) ** 2 + ((y - 24) / 10.5) ** 2 > 1) return within(x, y, -7, 33, 7, 37) ? 84 : null;
    if ((x / 8.9) ** 2 + ((y - 24) / 9.4) ** 2 > 1) return INK;
    for (const eye of [-4.2, 4.2]) { const [a, b] = [x - eye - eyes[0], y - 21.5 - eyes[1]]; if (Math.abs(a) < 2 && Math.abs(b) < 2 && Math.abs(Math.abs(a) - Math.abs(b)) < 0.8) return INK; }
    const smile = 28.5 - (lost ? (x * x) / 14 - 1.2 : 0); // and once he's finished, he likes it here
    if (Math.abs(x) < 6 && Math.abs(y - smile) < 0.6) return INK;
    return Math.abs(x) < 5.6 && Math.abs(y - smile) < 1.7 && Math.abs((Math.abs(x) % 2.6) - 1.3) < 0.5 ? INK : 232;
  },
  (x, y) => { // his coat
    const half = 12.5 + (y - 36) * 0.09;
    if (!within(x, y, -half, 36, half, 76)) return null;
    if (within(x, y, -10, 55, -2, 65)) return within(x, y, -9, 56, -3, 64) ? 163 : 232;
    if (Math.abs(x - 1) < 0.6) return 122;
    if ([45, 53, 61].some((b) => Math.abs(x - 4.5) < 1.3 && Math.abs(y - b) < 1.3)) return 232;
    return y > 74.6 || Math.abs(x) > half - 1 ? INK : cloth(x, y);
  },
  arm(-1), arm(1),
  (x, y) => { // his trousers, too short for him
    const one = Math.abs(x);
    if (one >= 2 && one < 10.5 && y >= 75 && y < 91) return one < 3 || one > 9.6 ? INK : Math.floor(x / 2) % 2 ? 84 : 122;
    return one >= 3 && one < 9.5 && y >= 91 && y < 96 && Math.round(one * 1.3) % 2 ? straw(y, x, 1) : null;
  },
  (x, y) => { // and last of all, his hat
    if (Math.abs(x) < 17.5 - Math.abs(y - 14.6) && y >= 13 && y < 17) return INK;
    const half = 8.5 + (y > 3 ? 0.8 : (y - 3) * 0.9);
    return within(x, y, -half, 0, half, 13) ? (y > 9.6 && y < 12 ? 204 : 30) : null;
  },
];
const BOUNDS = [[-11, 13, 11, 38], [-17, 36, 17, 77], [-41, 34, -11, 49], [11, 34, 41, 49], [-11, 74, 11, 97], [-18, -1, 18, 18]];

const ease = (t) => 1 - (1 - t) ** 3;
const share = (now, from, long) => Math.max(0, Math.min(1, (now - from) / long));

/** The field at one size and hour, for one word on its boards. */
export function createField(w, h, fence, part) {
  const c = TONES[part], hour = HOUR[part], ground = Math.round(fence.y * 0.66), dark = part === "night" || part === "evening";
  const base = new PixelBuffer(w, h), beacon = drawValley(base, w, Math.round(ground / 0.86), part);
  for (let y = ground; y < h; y += 1) for (let x = 0; x < w; x += 1) base.shade(x, y, (c.earth - (y - ground) * 0.25) / 247);
  // He stands clear of the mast, with his hat under the sky.
  const k = Math.max(0.52, (fence.y - 3) / 102), cx = Math.round(w >= 380 ? w * 0.47 : w * 0.46), top = Math.round(fence.y - 100 * k);
  const random = seeded(41), corn = [], rows = Math.max(4, Math.min(9, Math.round((fence.y - ground) / 9)));
  for (let r = 0; r < rows; r += 1) {
    const near = r / (rows - 1), foot = Math.round(ground + 6 + (fence.y - ground + 6) * near), step = 4 + near * 4;
    for (let x = random() * step; x < w; x += step * (0.75 + random() * 0.5)) corn.push({ x, foot, near, tall: (6 + near * 17) * (0.8 + random() * 0.4) * Math.min(1.25, Math.max(0.7, k)), lean: random() * 2 - 1, tone: near < 0.45 ? c.far : c.near, r, pale: random() });
  }
  for (const deep of [12, 26]) for (let x = random() * 7; x < w; x += 6 + random() * 4) corn.push({ x, foot: fence.y + deep * Math.max(0.7, k), near: 1, tall: 23 * (0.8 + random() * 0.4) * Math.max(0.7, Math.min(1.25, k)), lean: random() * 2 - 1, tone: c.near, r: rows, pale: random() });
  const isNear = corn.findIndex(({ foot }) => foot > top + 96 * k);
  // The fence, and a plank to cut the boards from. Wood takes a while to grow, so it's grown once.
  const rails = new PixelBuffer(w, h - fence.y), post = w >= 380 ? 7 : 5;
  rails.rect(0, 0, w, rails.height, 0);
  for (let r = 0; r < fence.rows; r += 1) for (const [dy, tall] of [[r ? 0 : 1, 5], [fence.tall - 3, 5]]) { const y = dy + r * fence.step; rails.rect(0, y - 1, w, tall + 2, INK); lay(rails, 0, y, w, tall, hour.wood - 14, 61 + r * 3 + dy, { knots: 3 }); tint(rails, 0, y, w, 1, 40); tint(rails, 0, y + tall - 1, w, 1, -40); }
  const posts = [Math.round(w * 0.025), Math.round(w * 0.975) - post];
  for (const x of posts) { rails.rect(x - 1, 0, post + 2, rails.height, INK); lay(rails, x, 1, post, rails.height, hour.wood - 24, 71 + x, { upright: true }); tint(rails, x, 1, 1, rails.height, 36); tint(rails, x + post - 1, 1, 1, rails.height, -36); }
  const plank = new PixelBuffer(fence.size + 60, fence.tall); lay(plank, 0, 0, plank.width, fence.tall, Math.min(236, hour.lip + 10), 83, { strength: 0.75, knots: 2 });

  const big = w >= 380 && fence.y > 105 ? 2 : 1, wide = 10 * big, perchY = fence.y - 8 * big + 1;
  const pieces = PARTS.map(() => ({ on: false, at: -1e9 })), leaving = [];
  let crows = [], state = null, dealt = -1e9, pointer = null, nudged = -1e9;

  const perchFor = (letter) => {
    const board = fence.boards.find((one) => one.letter === letter), want = board ? board.x + board.w / 2 : w / 2;
    const free = (x) => x > wide / 2 + 2 && x < w - wide / 2 - 2 && crows.every((other) => Math.abs(other.x - x) >= wide + 1);
    for (let off = 0; off < w; off += 2) for (const x of [want + off, want - off]) if (free(x)) return Math.round(x);
    return Math.round(want);
  };
  const eatsAt = (i) => ({ x: Math.round(w * (0.1 + ((i * 0.37 + 0.12) % 0.8))), y: Math.round(ground + (fence.y - ground) * (0.45 + (i % 3) * 0.16) - 4 * big) });
  const LONG_AGO = -1e8;

  const placeOf = (crow, now) => {
    const from = crow.from, t = share(now, crow.at, crow.long);
    if (t >= 1) return { x: crow.to.x, y: crow.to.y, flying: false };
    const e = ease(t);
    return { x: from.x + (crow.to.x - from.x) * e, y: from.y + (crow.to.y - from.y) * e - Math.sin(t * Math.PI) * 12 * big * (crow.arc ?? 1), flying: true };
  };
  const send = (crow, to, now, long, arc = 1) => { const { x, y } = placeOf(crow, now); Object.assign(crow, { from: { x, y }, to, at: now, long, arc }); };

  const self = {
    hat: { x: cx, y: top },
    /** How the round stands. With `now` what's new happens; without it, it's simply so. */
    show(next, now) {
      const still = now === null || !state, when = still ? LONG_AGO : now;
      pieces.forEach((piece, i) => { const on = i < next.misses; if (on !== piece.on) Object.assign(piece, { on, at: when }); });
      const over = next.status !== "playing", was = state?.word === next.word ? state.status : "playing";
      for (const letter of next.right) if (!crows.some((one) => one.letter === letter)) {
        const x = perchFor(letter), side = x < w / 2 ? -1 : 1;
        crows.push({ letter, x, from: { x: x - side * w * 0.42, y: -14 }, to: { x, y: perchY }, at: when, long: LANDS, arc: 0, brings: true, side: side < 0 ? 1 : 0, startled: LONG_AGO });
      }
      if (over && was === "playing") crows.forEach((crow, i) => {
        const later = still ? when : when + (next.status === "won" ? LANDS + 380 : 300) + i * 70;
        crow.then = { at: later, to: next.status === "won" ? eatsAt(i) : { x: crow.x + (crow.x < w / 2 ? -1 : 1) * w * 0.7, y: -30 }, long: next.status === "won" ? 620 : LEAVES };
      });
      state = next;
      return self;
    },
    /** This word follows another: `last` is how that stood and `birds` its crows, who go off over the hills while he's taken down. */
    follow(last, birds, next, now) {
      self.show({ ...next, right: [], misses: last.misses }, null);
      for (const { x, y } of birds) leaving.push({ from: { x, y }, to: { x: x + (x < w / 2 ? -1 : 1) * w * 0.6, y: -24 }, at: now, long: LEAVES, arc: 0.4 });
      dealt = now;
      self.show(next, now);
    },
    birds: (now) => crows.map((crow) => placeOf(crow, now)).filter(({ x, y }) => x > 0 && x < w && y > 0),
    over(at) { pointer = at; },
    /** A press on the picture. A crow flutters up, and he shakes on his post. Returns what was pressed. */
    press(x, y, now) {
      const crow = crows.find((one) => { const at = placeOf(one, now); return !at.flying && Math.abs(at.x - x) < wide * 0.75 && y > at.y - 5 && y < at.y + 9 * big; });
      if (crow) { crow.startled = now; return "crow"; }
      if (Math.abs(x - cx) < 20 * k && y > top && y < fence.y) { nudged = now; return "him"; }
      return null;
    },
    busy: (now) => pointer !== null || leaving.length > 0 || now - dealt < 1200 || now - nudged < SWAYS || pieces.some(({ at }) => now - at < PUTS + SETTLES) || crows.some((one) => now - one.at < one.long || now - one.startled < STARTLED || one.then),
    paint(target, now, still = false) {
      const p = new PixelBuffer(w, h);
      p.pixels.set(base.pixels);
      if (!still && now % 2400 < 1200) p.rect(beacon.x - 1, beacon.y - 1, 2 + beacon.size, 2 + beacon.size, 247);
      const wind = still ? 0 : now / 900;
      const stalk = ({ x, foot, near, tall, lean, tone, pale }) => {
        let bend = lean + (still ? 0 : Math.sin(wind + x / 38 + foot / 30) * (0.7 + near * 1.3));
        if (pointer && !still) { const [dx, dy] = [x - pointer.x, foot - tall / 2 - pointer.y], far = Math.hypot(dx, dy * 1.4); if (far < 34) bend += Math.sign(dx || 1) * (34 - far) * 0.24; }
        const head = Math.round(foot - tall);
        for (let y = head; y < foot; y += 1) { const t = (foot - y) / tall; const a = Math.round(x + bend * t * t); p.set(a, y, tone[y & 1 && pale > 0.5 ? 1 : 0]); if (near > 0.6) p.set(a + 1, y, tone[1]); }
        const at = (t) => [Math.round(x + bend * t * t), Math.round(foot - tall * t)], leaf = 2 + near * 3;
        for (const [t, side] of [[0.45, -1], [0.62, 1]]) { const [a, b] = at(t); p.line(a, b, a + side * leaf * 0.6, b - leaf * 0.7, tone[pale > 0.8 ? 2 : 0]); p.line(a + side * leaf * 0.6, b - leaf * 0.7, a + side * leaf * 1.2, b - leaf * 0.3, tone[pale > 0.8 ? 2 : 0]); }
        const [a, b] = at(1); p.rect(a, b - 1, near > 0.45 ? 2 : 1, 2 + Math.round(near * 3), tone[2]);
      };
      corn.slice(0, isNear < 0 ? corn.length : isNear).forEach(stalk);

      // The post, its crosspiece, the straw he's made of, and as much of him as there is.
      const shake = now - nudged < SWAYS && !still ? Math.sin((now - nudged) / 55) * 2.2 * (1 - (now - nudged) / SWAYS) : 0;
      const breeze = still ? 0 : Math.sin(wind * 1.3) * 0.5, hung = (x, y) => [(x - cx) / k - (shake + breeze) * Math.max(0, 1 - (y - top) / (96 * k)), (y - top) / k];
      const bale = { x: Math.round(cx + 30 * k), y: Math.round(top + 80 * k), w: Math.round(24 * k), h: Math.round(20 * k) }, left = PARTS.length - pieces.filter(({ on }) => on).length;
      p.rect(cx - 2, top + 38 * k, 5, 70 * k, INK); p.rect(cx - 1, top + 39 * k, 2, 68 * k, dark ? 84 : 122);
      if (!pieces[2].on || !pieces[3].on || !pieces[1].on) { p.rect(cx - 27 * k, top + 40 * k, 54 * k, 4, INK); p.rect(cx - 26 * k, top + 41 * k, 52 * k, 2, dark ? 84 : 122); }
      if (left) { const tall = Math.round((bale.h * (left + 2)) / 8), y = bale.y + bale.h - tall; p.rect(bale.x - 1, y - 1, bale.w + 2, tall + 2, INK); for (let b = 0; b < tall; b += 1) for (let a = 0; a < bale.w; a += 1) p.set(bale.x + a, y + b, dark ? straw(a, b, 2) - 80 : straw(a, b, 2)); for (const at of [0.28, 0.7]) p.rect(bale.x + bale.w * at, y, 1, tall, INK); }
      const look = pointer ? [Math.max(-1.4, Math.min(1.4, (pointer.x - cx) / (30 * k))), Math.max(-1, Math.min(1, (pointer.y - top - 22 * k) / (30 * k)))] : [0, 0], mood = { eyes: look, lost: state?.status === "lost" };
      const draws = (i, dx, dy) => {
        const [a, b, c1, d] = BOUNDS[i], part1 = PARTS[i];
        const toneAt = (x, y) => { const [u, v] = hung(x, y); return part1(u, v, mood); };
        const [x0, x1, y0, y1] = [Math.floor(cx + a * k) - 3, Math.ceil(cx + c1 * k) + 3, Math.floor(top + b * k) - 1, Math.ceil(top + d * k) + 1];
        const spots = [];
        for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) { const gray = toneAt(x, y); if (gray !== null) spots.push([x + dx, y + dy, gray]); }
        for (const [x, y] of spots) { p.set(x - 1, y, c.rim); p.set(x + 1, y, c.rim); p.set(x, y - 1, c.rim); }
        return spots;
      };
      const all = [4, 1, 2, 3, 0, 5].flatMap((i) => { // the order they lie over one another
        const { on, at } = pieces[i], t = still ? 1 : share(now, at, PUTS);
        if (!on && t >= 1) return [];
        const e = on ? 1 - ease(t) : ease(t), [a, b, c1, d] = BOUNDS[i];
        const dx = Math.round(e * (bale.x + bale.w / 2 - cx - ((a + c1) / 2) * k)), dy = Math.round(e * (bale.y - top - ((b + d) / 2) * k) - Math.sin(t * Math.PI) * 26 * k * (on ? 1 : 0.4));
        const settle = on && t >= 1 && !still && now - at < PUTS + SETTLES ? Math.round(Math.sin(((now - at - PUTS) / SETTLES) * Math.PI) * 1.6) : 0;
        return [draws(i, dx, dy + settle)];
      });
      for (const spots of all) for (const [x, y, gray] of spots) p.set(x, y, dark && gray > 100 ? gray - 24 : gray);
      if (isNear >= 0) corn.slice(isNear).forEach(stalk);

      // The fence, and its boards. A new word's boards are knocked on one after another.
      rails.pixels.forEach((gray, i) => { if (gray) p.pixels[(fence.y + ((i / w) | 0)) * w + (i % w)] = gray; });
      fence.boards.forEach(({ letter, x, y, w: bw, h: bh }, i) => {
        const t = still ? 1 : share(now, dealt + i * 45, 260), dy = Math.round((1 - ease(t)) * -7);
        if (!LETTER.test(letter)) return;
        for (let b = 0; b < bh + 2; b += 1) p.rect(x + 1, y + dy + 1 + b, bw + 1, 1, INK);
        p.rect(x - 1, y + dy - 1, bw + 2, bh + 2, INK);
        const cut = (i * 29) % 56;
        for (let b = 0; b < bh; b += 1) for (let a = 0; a < bw; a += 1) p.set(x + a, y + dy + b, plank.pixels[b * plank.width + a + cut]);
        tint(p, x, y + dy, bw, 1, 30); tint(p, x, y + dy, 1, bh, 16); tint(p, x, y + dy + bh - 1, bw, 1, -56); tint(p, x + bw - 1, y + dy, 1, bh, -40);
        if (bw > 13) { p.set(x + (bw >> 1), y + dy + 1, INK); p.set(x + (bw >> 1), y + dy + 2, 204); }
        const line = Math.round(bw * 0.55); p.rect(x + ((bw - line) >> 1), y + dy + bh - Math.round(bh * 0.18), line, bw > 15 ? 2 : 1, 84); tint(p, x + ((bw - line) >> 1), y + dy + bh - Math.round(bh * 0.18) + (bw > 15 ? 2 : 1), line, 1, 34);
      });

      // The crows. A pale edge keeps them clear of the corn.
      const bird = (rows2, x, y, n = big) => {
        const [bx, by] = [Math.round(x - (rows2[0].length * n) / 2), Math.round(y)];
        for (const edge of [true, false]) rows2.forEach((row, j) => { for (let i = 0; i < row.length; i += 1) if (row[i] === "X") { if (edge) p.rect(bx + i * n - 1, by + j * n - 1, n + 2, n + 2, c.edge); else p.rect(bx + i * n, by + j * n, n, n, c.crow); } });
      };
      crows.forEach((crow, i) => {
        if (crow.then && (still || now >= crow.then.at)) { send(crow, crow.then.to, still ? LONG_AGO : crow.then.at, crow.then.long); if (state.status === "won") crow.eats = true; else crow.gone = true; crow.then = null; }
        const at = placeOf(crow, now), hop = !still && now - crow.startled < STARTLED ? Math.sin(((now - crow.startled) / STARTLED) * Math.PI) : 0;
        if (crow.gone && !at.flying) return;
        if (at.flying || hop) {
          bird(Math.floor(now / 85 + i) % 2 ? UP : DOWN, at.x, at.y - hop * 15 * big);
          if (crow.brings && !crow.eats && !crow.gone && at.flying) { p.rect(at.x - 3 * big, at.y + 6 * big, 6 * big, 6 * big, INK); p.rect(at.x - 3 * big + 1, at.y + 6 * big + 1, 6 * big - 2, 6 * big - 2, 236); }
          return;
        }
        const near = pointer && Math.hypot(pointer.x - at.x, pointer.y - at.y) < 60, turn = near ? Number(pointer.x > at.x) : !still && Math.floor(now / 1100 + i * 2.3) % 5 === 0 ? 1 - crow.side : crow.side;
        bird(crow.eats && (still || Math.floor(now / 420 + i * 1.7) % 3) ? EAT[turn] : SIT[turn], at.x, at.y);
      });
      for (let i = leaving.length - 1; i >= 0; i -= 1) { const at = placeOf(leaving[i], now); if (!at.flying || still) leaving.splice(i, 1); else bird(Math.floor(now / 85 + i) % 2 ? UP : DOWN, at.x, at.y); }
      for (let i = 0; i < target.length; i += 1) target[i] = opaque(p.pixels[i]);
    },
  };
  return self;
}
