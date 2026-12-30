// The bus shelter's glass, misted over, with the valley in the rain behind it. A finger rubs it clear; what's drawn for the round
// stays, and anything else mists over again. Drawn pixels, and time in milliseconds. No React.
import { opaque } from "./joinery.js";
import { PixelBuffer, seeded } from "./pixel-buffer.js";
import { drawValley } from "./valley-view.js";

const INK = 13, DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** How pale the mist is, and how much of the light outside comes through where it's rubbed away. */
const MIST = { morning: [198, 0.4], day: [208, 0.4], evening: [150, 0.5], night: [126, 0.8] };
const HOLD = 1.1, MISTS = 0.42; // a finger's trail stays clear a while, then goes at so much a second
const WIPE = 460, BACK = 1500; // the sleeve goes across three times; then the mist comes back
const BUS = 5200;
const LINES = { X: [[0, 130], [190, 130]], O: [[0, 340]], line: [[500, 320]] }; // when each stroke starts and how long it takes, in time with its sound

const between = (from, to, bow = 0) => Array.from({ length: 41 }, (_, i) => { const t = i / 40, b = Math.sin(t * Math.PI) * bow; return [from[0] + (to[0] - from[0]) * t + b, from[1] + (to[1] - from[1]) * t + b]; });
/** The squares of a board `size` across at (x, y). */
export const cellsOf = ({ x, y, size }) => Array.from({ length: 9 }, (_, i) => { const at = (n) => Math.round((n * size) / 3), [c, r] = [i % 3, Math.floor(i / 3)]; return { x: x + at(c), y: y + at(r), w: at(c + 1) - at(c), h: at(r + 1) - at(r) }; });
/** An X or an O as a finger draws it: no two quite alike, but the same one always the same. */
export function strokesOf(mark, { x, y, w, h }, i) {
  const lean = Math.sin(i * 2.4 + 1), [cx, cy, r] = [x + w / 2 + lean, y + h / 2 - lean * 0.7, w * 0.27];
  if (mark === "X") return [between([cx - r, cy - r * 1.02], [cx + r, cy + r * 1.05], lean * 1.4), between([cx + r * 1.02, cy - r * 1.05], [cx - r, cy + r], -1.2)];
  return [Array.from({ length: 81 }, (_, k) => { const a = -1.5 + lean * 0.3 + (k / 80) * 6.7; return [cx + Math.cos(a) * r * (1.04 - k * 0.0006), cy + Math.sin(a) * r * 1.08]; })];
}

/** A pane `w` by `h`, with the board on it. `show` says what's drawn, `rub` is a finger, and `paint` draws it all as it is at `now`. */
export function createPane(w, h, board, part) {
  // The valley's a little wider than the glass, so its mast stands clear of the board, or out of sight when the board fills it.
  const wide = Math.round(w * (board.size > w * 0.8 ? 1.27 : 1.13)), valley = new PixelBuffer(wide, h), beacon = drawValley(valley, wide, h, part), out = new PixelBuffer(w, h), [pale, through] = MIST[part], dim = part === "day" || part === "morning", random = seeded(5);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) out.set(x, y, valley.pixels[y * wide + x]);
  const road = Math.round(h * 0.93);
  out.rect(0, road, w, h - road, dim ? 100 : 40); out.rect(0, road, w, 1, INK); out.rect(0, road + 2, w, 1, dim ? 163 : 84);
  const view = Uint8Array.from(out.pixels, (gray) => Math.max(INK, Math.round(gray * through)));
  const mist = Float32Array.from({ length: w * h }, (_, i) => { const [x, y] = [i % w, Math.floor(i / w)]; return pale + (y / h) * 12 - 6 + Math.sin(x * 0.05 + Math.sin(y * 0.04) * 2) * 3; });
  for (let i = 0; i < (w * h) / 46; i += 1) mist[Math.floor(random() * mist.length)] += random() > 0.5 ? 16 : -16; // beads on the glass
  const trail = new Float32Array(w * h).fill(1), cut = new Float32Array(w * h).fill(1), cells = cellsOf(board), q = Math.max(1.6, board.size / 74);
  const drops = Array.from({ length: Math.round((w * h) / 420) }, () => [Math.floor(random() * w), random() * h, 90 + random() * 80, 3 + Math.floor(random() * 4)]);
  let marks = [], line = null, drawn = [], last = null, wiped = null, bus = null, ghost = null;

  const dab = (field, x, y, r, k) => { for (let b = Math.floor(y - r - 1); b <= y + r + 1; b += 1) for (let a = Math.floor(x - r - 1); a <= x + r + 1; a += 1) { if (a < 0 || b < 0 || a >= w || b >= h) continue; const d = Math.hypot(a - x, b - y), at = b * w + a; if (d <= r) field[at] = Math.min(field[at], k); } };
  const { x: bx, y: by, size } = board, third = size / 3;
  const grid = [between([bx + third + 1, by + 2], [bx + third - 1, by + size - 3], 1.4), between([bx + third * 2 - 1, by - 1], [bx + third * 2 + 1, by + size - 1], -1.3), between([bx + 1, by + third + 1], [bx + size - 2, by + third - 1], 1.2), between([bx - 1, by + third * 2], [bx + size - 1, by + third * 2 + 1], -1.4)];
  /** Everything drawn for the round: its strokes, how thick, and when each begins and how long it takes. */
  const add = (strokes, times, thick, at) => strokes.forEach((points, i) => drawn.push({ points, thick, at: at + times[i][0], long: times[i][1], done: 0 }));
  // Water runs down from where a finger lifted: the feet of an X, the foot of an O.
  const drips = (mark, cell, i, at) => { for (const k of [0, 1]) if ((i * 5 + k * 3) % 4 !== 3) { const x = cell.x + cell.w * (mark === "X" ? (k ? 0.76 : 0.24) : 0.44 + k * 0.13), y = cell.y + cell.h * (mark === "X" ? 0.76 : 0.78), long = 5 + ((i * 7 + k * 11) % 5) * size * 0.012; drawn.push({ points: between([x, y], [x, Math.min(h - 2, y + long)]), thick: 0.95, at: at + 900 + k * 1700, long: long * 420, done: 0 }); } };
  const begin = (at) => { drawn = []; cut.fill(1); add(grid, [[0, 160], [120, 160], [240, 160], [360, 160]], q * 0.92, at); };
  const LONG_AGO = -1e9;
  begin(LONG_AGO);

  return {
    /** `next` is every mark in order ({ mark, cell }), and `three` the squares of a finished line. Without `now` it's simply there. */
    show(next, three, now = null) {
      const same = next.length >= marks.length && marks.every(({ mark, cell }, i) => next[i].mark === mark && next[i].cell === cell);
      if (!same || (line && !three)) { marks = []; line = null; if (now === null) begin(LONG_AGO); else { wiped = now; begin(now + WIPE + 260); } }
      for (const { mark, cell } of next.slice(marks.length)) { const at = now ?? LONG_AGO; add(strokesOf(mark, cells[cell], cell), LINES[mark], q * 1.15, at); if (now !== null) drips(mark, cells[cell], cell, at); }
      if (three && !line) {
        const [a, c] = [cells[three[0]], cells[three[2]]].map((s) => [s.x + s.w / 2, s.y + s.h / 2]), far = Math.hypot(c[0] - a[0], c[1] - a[1]), [dx, dy] = [((c[0] - a[0]) / far) * third * 0.42, ((c[1] - a[1]) / far) * third * 0.42];
        add([between([a[0] - dx, a[1] - dy], [c[0] + dx, c[1] + dy], 1)], LINES.line, q * 1.5, now ?? LONG_AGO);
      }
      marks = next; line = three;
    },
    /** A finger going from one place to another. It mists over again. */
    rub(from, to) { const far = Math.max(1, Math.hypot(to[0] - from[0], to[1] - from[1])); for (let i = 0; i <= far; i += 1) dab(trail, from[0] + ((to[0] - from[0]) * i) / far, from[1] + ((to[1] - from[1]) * i) / far, q * 1.05, -HOLD); },
    clear() { trail.fill(1); },
    /** Where a mark would go, breathed on the glass. */
    hint(mark, cell) { ghost = null; if (mark) { ghost = new Float32Array(w * h).fill(1); for (const points of strokesOf(mark, cells[cell], cell)) for (const [x, y] of points) dab(ghost, x, y, q * 1.15, 0.72); } },
    pass(now) { if (bus === null || now - bus > BUS) bus = now; },
    /** Whether something's moving that ought to be drawn often. */
    busy: (now) => (wiped !== null && now - wiped < WIPE + BACK) || (bus !== null && now - bus < BUS) || drawn.some(({ at, long, done }) => done < 1 && now > at - 40 && now < at + Math.min(long, 900)),
    paint(target, now, still = false) {
      const gone = last === null ? 0 : Math.min(6000, now - last) / 1000; last = now; // long enough that a window left alone has misted over by the time it's looked at again
      const sweep = wiped === null ? Infinity : now - wiped;
      if (still) wiped = null;
      else if (sweep < WIPE) {
        for (let band = 0; band < 3; band += 1) { const t = Math.min(1, (sweep - band * 160) / 140); if (t > 0) for (let y = Math.floor((band * h) / 3); y < Math.ceil(((band + 1) * h) / 3); y += 1) for (let i = 0, to = Math.min(w, t * (w + 16) - 8 + Math.sin(y * 0.16) * 6 + (y % 3)); i < to; i += 1) trail[y * w + (band % 2 ? w - 1 - i : i)] = -0.12; }
      } else if (sweep < Infinity && sweep > WIPE + BACK) wiped = null;
      const heal = gone * (sweep >= WIPE && sweep < WIPE + BACK ? 1.05 : MISTS);
      if (!still && sweep >= WIPE) for (let i = 0; i < trail.length; i += 1) if (trail[i] < 1) trail[i] = Math.min(1, trail[i] + heal);
      for (const stroke of drawn) {
        const to = still ? 1 : Math.max(0, Math.min(1, (now - stroke.at) / stroke.long));
        if (to <= stroke.done) continue;
        const n = stroke.points.length - 1;
        for (let i = Math.floor(stroke.done * n); i < to * n; i += 1) { const [a, b] = [stroke.points[i], stroke.points[Math.min(n, i + 1)]]; for (const t of [0, 0.34, 0.67, 1]) dab(cut, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, stroke.thick, 0); }
        stroke.done = to;
      }
      // The number four, going by with its lights on.
      const long = Math.round(Math.min(130, w * 0.5)), tall = Math.round(long * 0.42), run = bus === null || still ? 1 : (now - bus) / BUS, left = Math.round(w + 40 - run * (w + long + 130)), foot = road + 5, lit = run < 1;
      const busAt = (x, y) => {
        const [a, b] = [x - left, y - (foot - tall)];
        if (a < 0 || a >= long || b < 0 || b >= tall + 3) return null;
        const wheel = [0.2, 0.8].some((k) => Math.hypot(a - long * k, b - tall + 1) < tall * 0.13);
        if (wheel) return INK;
        if (b >= tall) return null;
        if (!a || !b || a === long - 1 || b === tall - 1) return INK;
        if (b > tall * 0.18 && b < tall * 0.56) return a % Math.round(long / 7) < 2 ? INK : 247;
        return b === Math.round(tall * 0.7) ? 204 : 84;
      };
      for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
        const f = Math.max(0, Math.min(trail[i], cut[i], ghost ? ghost[i] : 1));
        let behind = view[i], fog = mist[i];
        if (lit && y > foot - tall * 2.2) { const there = busAt(x, y); if (there !== null) behind = there; const near = Math.exp(-(((x - left - long * 0.42) / (long * 0.42)) ** 2) - (((y - foot + tall * 0.62) / (tall * 0.6)) ** 2)); fog += near * (dim ? 36 : 84); }
        // Water stands along the edge of whatever's been rubbed.
        const edge = f > 0.9 && y > 0 && Math.min(trail[i - w], cut[i - w]) < 0.1 ? 26 : 0, value = behind * (1 - f) + (fog + edge) * f, step = value / 8, low = Math.floor(step);
        target[i] = opaque(Math.max(INK, Math.min(247, (low + (step - low > (DITHER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 1 : 0)) * 8)));
      }
      const clear = (x, y) => x >= 0 && y >= 0 && x < w && y < h && Math.min(trail[y * w + x], cut[y * w + x]) < 0.4;
      const wet = opaque(dim ? 163 : 146);
      for (const [x, y, speed, l] of drops) { const from = Math.floor((y + (still ? 0 : (now / 1000) * speed)) % h); for (let j = from; j < from + l; j += 1) if (clear(x, j)) target[j * w + x] = wet; }
      if (now % 2600 < 1300) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (clear(beacon.x + a, beacon.y + b)) target[(beacon.y + b) * w + beacon.x + a] = opaque(247);
    },
  };
}
