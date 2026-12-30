// What's on Vera's bench, drawn at any size: the wall clock, a clock for a shelf, an alarm clock, a sandglass and a
// stopwatch. The same drawing is the one being held and the small one on its shelf, and all of them show the truth. 0 is clear, 1 is shadow. No React.
import { figures } from "./home-lettering.js";
import { PixelBuffer } from "./pixel-buffer.js";
import { HOUR, lay, tint } from "./wood.js";

const [CLEAR, SHADOW, INK] = [0, 1, 13];
const FACE = { light: [240, INK, 122, 204], dark: [30, 232, 122, 60] }; // paper, ink, the small marks, and a ring round the edge
const TURN = Math.PI * 2;
const step = (gray) => Math.max(INK, Math.min(247, Math.round(gray / 8) * 8));

const kept = new Map(); // the parts that never move are only made once
function still(key, w, h, make) {
  if (!kept.has(key)) {
    if (kept.size > 90) kept.clear();
    const p = new PixelBuffer(w, h);
    make(p);
    kept.set(key, p);
  }
  const copy = new PixelBuffer(w, h);
  copy.pixels.set(kept.get(key).pixels);
  return copy;
}
const round = (p, cx, cy, r, paint) => {
  for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) {
    const away = Math.hypot(x, y);
    if (away <= r + 0.3) p.set(cx + x, cy + y, paint(away, x, y));
  }
};
/** Turned metal: light from the upper left. */
const metal = (x, y, base = 146, much = 62) => step(base + Math.cos(Math.atan2(x, -y) + 0.75) * much);
/** A hand from the middle: `long` out, `tail` back, `half` as wide at its root as it gets, narrowing to its end. */
function hand(p, cx, cy, turn, long, tail, half, gray) {
  const dx = Math.sin(turn), dy = -Math.cos(turn), far = Math.ceil(long) + 1;
  for (let y = -far; y <= far; y += 1) for (let x = -far; x <= far; x += 1) {
    const along = x * dx + y * dy, off = Math.abs(x * dy - y * dx);
    if (along < -tail || along > long) continue;
    if (off <= Math.max(0.55, half * (along < 0 ? 0.8 : 1 - 0.62 * (along / long)))) p.set(cx + x, cy + y, gray);
  }
}
/** A dial's paper and marks, `r` to the edge of the paper. */
function dial(p, cx, cy, r, dark = false) {
  const [paper, ink, soft, edge] = FACE[dark ? "dark" : "light"];
  round(p, cx, cy, r, (away, x, y) => (away > r - 0.8 ? INK : y < -r * 0.2 && away > r - 2.4 ? (dark ? INK : 178) : paper));
  const out = r - (r > 30 ? 4 : 2), mark = (turn, from, to, half, gray) => { for (let d = to; d <= from; d += 0.5) for (let s = -half; s <= half; s += 0.5) p.set(Math.round(cx + Math.sin(turn) * d + Math.cos(turn) * s), Math.round(cy - Math.cos(turn) * d + Math.sin(turn) * s), gray); };
  if (r > 30) {
    round(p, cx, cy, out - 5, (away, x, y) => (away > out - 5.8 ? edge : p.pixels[(cy + y) * p.width + cx + x]));
    for (let i = 0; i < 60; i += 1) mark((i / 60) * TURN, out, i % 5 ? out - 1 : out - 4, i % 5 ? 0 : 0.5, i % 5 ? soft : ink);
  } else for (let i = 0; i < 12; i += 1) mark((i / 12) * TURN, out, out - (i % 3 ? 0 : r > 11 ? 2 : 1), 0, i % 3 ? soft : ink);
  if (r >= 52) for (let i = 1; i <= 12; i += 1) figures(p, Math.round(cx + Math.sin((i / 12) * TURN) * (r * 0.72)), Math.round(cy - Math.cos((i / 12) * TURN) * (r * 0.72)) - 7, i, ink);
  else if (r > 30) for (let i = 0; i < 12; i += 1) mark((i / 12) * TURN, out, out - (i % 3 ? 5 : 8), i % 3 ? 0.5 : 1, ink); // too small for its numbers to be read: strong marks instead
}
/** The hands at `minutes` past midnight, and a second hand when there's a second. */
function hands(p, cx, cy, r, minutes, second = null, dark = false, set = null) {
  const [, ink, soft] = FACE[dark ? "dark" : "light"], big = r > 30;
  // The hand it's set by is short and pale, with an arrow for its end, so it's never taken for another.
  if (set !== null) {
    const turn = ((set % 720) / 720) * TURN, [dx, dy] = [Math.sin(turn), -Math.cos(turn)], tip = r * 0.6, head = Math.max(4, r * 0.17);
    hand(p, cx, cy, turn, tip - head, r * 0.1, 1, soft);
    for (const [grow, gray] of [[1.2, ink], [0, dark ? 122 : 178]]) for (let y = -Math.ceil(tip) - 2; y <= tip + 2; y += 1) for (let x = -Math.ceil(tip) - 2; x <= tip + 2; x += 1) { const back = tip - (x * dx + y * dy); if (back >= -grow && back <= head + grow && Math.abs(x * dy - y * dx) <= Math.max(0, back) * 0.55 + grow) p.set(cx + x, cy + y, gray); }
  }
  hand(p, cx, cy, ((minutes % 720) / 720) * TURN, r * (big ? 0.5 : 0.48), big ? r * 0.12 : 1, big ? r * 0.055 : r > 13 ? 1.05 : 0.8, ink);
  hand(p, cx, cy, ((minutes % 60) / 60) * TURN, r * (big ? 0.82 : 0.74), big ? r * 0.12 : 1, big ? r * 0.036 : 0.6, ink);
  if (second !== null) hand(p, cx, cy, (second / 60) * TURN, r * 0.86, r * 0.2, 0.5, dark ? 178 : 104);
  if (big) { p.disc(cx, cy, 4, ink); p.disc(cx, cy, 2, dark ? INK : 204); p.set(cx, cy, dark ? 232 : INK); } else p.set(cx, cy, soft);
}
/** Its shadow on whatever is behind. */
const cast = (p, by) => { const from = Uint8Array.from(p.pixels), { width: w, height: h } = p; for (let y = h - 1; y >= 0; y -= 1) for (let x = w - 1; x >= 0; x -= 1) if (from[y * w + x] === CLEAR && x >= by && y >= by && from[(y - by) * w + x - by] > SHADOW) p.pixels[y * w + x] = SHADOW; };

/** The clock on the wall: a round dial in a wooden ring, over a case with its pendulum behind glass. `swing` is from -1 to 1. */
export function drawWallClock(w, h, { minutes, second = null, dark = false, swing = 0, part }) {
  const r = Math.floor(Math.min((w - 10) / 2, (h - 6) / 2.66)), cx = Math.floor((w - 3) / 2), top = Math.max(0, Math.floor((h - r * 2.66 - 4) / 2)), cy = top + r;
  const drop = { x: cx - Math.round(r * 0.5), w: Math.round(r * 0.5) * 2 + 1, y: cy + Math.round(r * 0.8), to: top + Math.round(r * 2.66) }, glass = { x: drop.x + 7, w: drop.w - 14, y: cy + r, to: drop.to - 9 };
  const p = still(`wall ${w} ${h} ${dark} ${part}`, w, h, (q) => {
    const wood = HOUR[part].wood - 52;
    q.rect(drop.x - 1, drop.y, drop.w + 2, drop.to - drop.y, INK); lay(q, drop.x, drop.y, drop.w, drop.to - drop.y - 1, wood, 611, { upright: true });
    tint(q, drop.x, drop.y, 1, drop.to - drop.y - 1, 40); tint(q, drop.x + drop.w - 2, drop.y, 2, drop.to - drop.y - 1, -40);
    // Its foot is stepped, as they were.
    q.rect(drop.x - 4, drop.to - 7, drop.w + 8, 5, INK); lay(q, drop.x - 3, drop.to - 6, drop.w + 6, 3, wood + 22, 617);
    q.rect(glass.x - 1, glass.y, glass.w + 2, glass.to - glass.y, INK); q.rect(glass.x, glass.y + 1, glass.w, glass.to - glass.y - 2, 40); tint(q, glass.x - 1, glass.to, glass.w + 3, 1, 44);
    const board = new PixelBuffer(r * 2 + 1, r * 2 + 1); lay(board, 0, 0, r * 2 + 1, r * 2 + 1, wood + 6, 601, { knots: 1 });
    const ring = Math.max(7, Math.round(r * 0.14));
    round(q, cx, cy, r, (away, x, y) => {
      if (away > r - 0.8 || Math.abs(away - (r - ring)) < 0.6) return INK;
      const lit = Math.cos(Math.atan2(x, -y) + 0.75), out = (away - (r - ring)) / ring; // a rounded moulding
      return away > r - ring ? Math.max(20, Math.min(247, board.pixels[(y + r) * board.width + x + r] + Math.round(lit * (out > 0.5 ? 34 : -30)))) : INK;
    });
    dial(q, cx, cy, r - ring - 1, dark);
    cast(q, 4);
  });
  // The pendulum hangs from behind the dial, so it only ever shows through the glass.
  const long = glass.to - 9 - cy, lean = swing * 0.115, bx = cx + Math.sin(lean) * long, by = cy + Math.cos(lean) * long, bob = Math.max(4, Math.round(r * 0.1));
  const inGlass = (x, y, gray) => { if (x >= glass.x && x < glass.x + glass.w && y > glass.y + 1 && y < glass.to - 1) p.set(x, y, gray); };
  for (let d = r; d < long; d += 0.5) { const x = Math.round(cx + Math.sin(lean) * d), y = Math.round(cy + Math.cos(lean) * d); inGlass(x, y, 178); }
  for (let y = -bob; y <= bob; y += 1) for (let x = -bob; x <= bob; x += 1) { const away = Math.hypot(x, y); if (away <= bob + 0.3) inGlass(Math.round(bx) + x, Math.round(by) + y, away > bob - 0.8 ? INK : metal(x, y, 170)); }
  for (let i = 0; i < 9; i += 1) for (const a of [0, 1]) if (p.pixels[(glass.y + 5 + i) * w + glass.x + 12 - i + a] === 40) inGlass(glass.x + 12 - i + a, glass.y + 5 + i, 76);
  hands(p, cx, cy, r - Math.max(7, Math.round(r * 0.14)) - 1, minutes, second, dark);
  return p;
}

/** A clock to stand on a shelf. Its face is dark where it's night. */
export function drawShelfClock(w, h, { minutes, dark = false, part }) {
  const r = Math.floor(Math.min((w - 6) / 2, (h - 7) / 2)), cx = Math.floor(w / 2) - 1, cy = h - 6 - r;
  const p = still(`shelf ${w} ${h} ${dark} ${part}`, w, h, (q) => {
    const wide = Math.round(r * 0.86);
    q.rect(cx - wide - 1, h - 9, wide * 2 + 3, 8, INK); lay(q, cx - wide, h - 8, wide * 2 + 1, 6, HOUR[part].wood - 56, 631); tint(q, cx - wide, h - 8, wide * 2 + 1, 1, 46);
    round(q, cx, cy, r, (away, x, y) => (away > r - 0.8 || away < r - 2.8 ? INK : metal(x, y, 122, 56)));
    dial(q, cx, cy, r - 3, dark);
    cast(q, 2);
  });
  hands(p, cx, cy, r - 3, minutes, null, dark);
  return p;
}

/** An alarm clock: two bells, and a third hand for when it's set. One that's off has its face in the dark. `ring` shakes it. */
export function drawAlarmClock(w, h, { minutes, second = null, set = null, dark = false, ring = 0 }) {
  const r = Math.floor(Math.min((w - 8) / 2.44, (h - 4) / 2.62)), cx = Math.floor((w - 2) / 2), cy = Math.round(h - 2 - r * 0.18 - r), big = r > 30, edge = big ? Math.round(r * 0.13) : 3, shake = ring ? (ring % 2 ? 1 : -1) : 0;
  const p = still(`alarm ${w} ${h} ${dark} ${shake}`, w, h, (q) => {
    const bell = Math.max(5, Math.round(r * 0.42)), from = Math.round(r * 0.74);
    for (const s of [-1, 1]) {
      const foot = (d, a) => q.disc(Math.round(cx + s * d), Math.round(a), big ? 5 : 1, INK);
      for (let i = 0; i <= 10; i += 1) foot(r * (0.62 + i * 0.022), cy + r * (0.72 + i * 0.042));
      // The post, then the bell: half a bowl, tipped outwards.
      const bx = cx + s * from, by = cy - Math.round(r * 0.94), tip = s * 0.6;
      for (let d = 0; d < r * 0.34; d += 0.5) for (let a = big ? -2 : 0; a <= (big ? 2 : 0); a += 1) q.set(Math.round(bx - Math.sin(tip) * d + a), Math.round(by + Math.cos(tip) * d), INK);
      for (let y = -bell - 1; y <= bell; y += 1) for (let x = -bell - 1; x <= bell + 1; x += 1) {
        const up = x * Math.sin(tip) - y * Math.cos(tip), away = Math.hypot(x, y);
        if (up < -1 || away > bell + 0.4) continue;
        q.set(bx + x + shake, by + y, away > bell - 0.9 || up < 0.4 ? INK : up < (big ? 4 : 1.4) ? 84 : metal(x, y, 158, 70));
      }
      q.disc(Math.round(bx + Math.sin(tip) * (bell + 1)) + shake, Math.round(by - Math.cos(tip) * (bell + 1)), big ? 3 : 1, INK);
    }
    // The hammer between them.
    const top = cy - r, tall = Math.round(r * 0.3); q.rect(cx - (big ? 1 : 0), top - tall, big ? 3 : 1, tall + 2, INK); q.rect(cx - Math.round(r * 0.13) + shake * (big ? 3 : 1), top - tall - 1, Math.round(r * 0.13) * 2 + 1, big ? 7 : 2, INK); if (big) q.rect(cx - Math.round(r * 0.13) + 1 + shake * 3, top - tall, Math.round(r * 0.13) * 2 - 1, 2, 178);
    round(q, cx, cy, r, (away, x, y) => (away > r - 0.8 || away < r - edge + 0.8 ? INK : metal(x, y, away > r - edge / 2 ? 140 : 108, away > r - edge / 2 ? 78 : -58)));
    dial(q, cx, cy, r - edge, dark);
    cast(q, big ? 4 : 2);
  });
  hands(p, cx, cy, r - edge, minutes, second, dark, set);
  return p;
}

/** A sandglass. `left` is how much is still to run, from 1 to 0, and the sand in each half is really that much. */
export function drawSandglass(w, h, { left, running = false, n = 0, part }) {
  const wide = Math.min(w - 4, Math.round((h - 2) * 0.62)), half = Math.floor(wide / 2), cx = Math.floor((w - 2) / 2), big = h > 80, cap = big ? 11 : 4, top = 1, foot = h - 3, a = top + cap, b = foot - cap, mid = (a + b) / 2, bulb = half - (big ? 13 : 4), neck = big ? 1.6 : 0.6;
  const reach = (y) => { const t = Math.min(1, Math.abs(y - mid) / (mid - a)); return neck + (bulb - neck) * Math.sin(Math.min(1, t * 1.25) * (Math.PI / 2)) ** 1.5 * (t > 0.86 ? 1 - ((t - 0.86) / 0.14) ** 2 * 0.16 : 1); };
  const p = still(`sand ${w} ${h} ${part}`, w, h, (q) => {
    const wood = HOUR[part].wood - 50;
    for (const s of [-1, 1]) { const x = cx + s * (half - (big ? 5 : 1)), t = big ? 2 : 0; q.rect(x - t - (big ? 1 : 0), a, t * 2 + (big ? 3 : 1), b - a, INK); if (big) { q.rect(x - 1, a, 3, b - a, 122); q.rect(x - 1, a, 1, b - a, 204); for (const y of [a + 9, Math.round(mid) - 3, b - 14]) { q.rect(x - 4, y, 9, 6, INK); q.rect(x - 3, y + 1, 7, 4, 140); q.rect(x - 3, y + 1, 7, 1, 214); } } }
    for (const [y, seed] of [[top, 641], [b, 643]]) { q.rect(cx - half - 1, y - 1, half * 2 + 3, cap + 2, INK); lay(q, cx - half, y, half * 2 + 1, cap, wood, seed); tint(q, cx - half, y, half * 2 + 1, 1, 50); tint(q, cx - half, y + cap - 1, half * 2 + 1, 1, -44); }
    for (let y = a + 1; y < b; y += 1) { const r = reach(y); for (let x = -Math.ceil(r); x <= Math.ceil(r); x += 1) if (Math.abs(x) <= r + 0.5) q.set(cx + x, y, Math.abs(x) > r - (big ? 1.2 : 0.5) ? INK : 64); }
    cast(q, big ? 4 : 2);
  });
  const rows = (from, to) => Array.from({ length: Math.max(0, Math.round(to - from)) }, (_, i) => { const y = Math.round(from) + i, r = Math.floor(reach(y) - (big ? 1.2 : 0.6)); return [y, Math.max(0, r)]; });
  const upper = rows(a + 2, mid), lower = rows(mid + 1, b), all = upper.reduce((sum, [, r]) => sum + r * 2 + 1, 0), under = lower.reduce((sum, [, r]) => sum + r * 2 + 1, 0);
  const grain = (x, y) => (Math.abs(x * 7 + y * 13 + x * y) % 11 < 2 ? 178 : 232);
  let rest = all * 0.8 * left; // what's above settles into the neck
  for (const [y, r] of [...upper].reverse()) { if (rest <= 0) break; for (let x = -r; x <= r; x += 1) if (rest > r || Math.abs(x) < rest) p.set(cx + x, y, grain(x, y)); rest -= r * 2 + 1; }
  // And what's below lies in a heap.
  rest = under * 0.8 * (1 - left);
  const heap = [...lower].reverse(); let level = 0; for (; level < heap.length && rest > 0; level += 1) rest -= heap[level][1] * 2 + 1;
  if (left < 1) for (let i = 0; i < Math.min(heap.length, level + (big ? 9 : 3)); i += 1) { const [y, r] = heap[i], tall = level + (big ? 7 : 2) * (1 - left * 0.4); for (let x = -r; x <= r; x += 1) if (i < tall - Math.abs(x) * (big ? 0.42 : 0.5)) p.set(cx + x, y, grain(x, y)); }
  if (running && left > 0) for (let y = Math.round(mid) - 1; y < b - level; y += 1) if (!big || (y + n) % 5) p.set(cx + (big && (y * 3 + n) % 7 === 0 ? 1 : 0), y, 232);
  if (big) for (const [from, s] of [[a + 9, 1], [Math.round(mid) + 26, 1]]) for (let i = 0; i < 16; i += 1) { const r = reach(from + i); p.set(Math.round(cx - r + 5 * s), from + i, 247); }
  return p;
}

/** A stopwatch. The long hand goes round in a minute, and the small one below in thirty. `down` presses its crown. */
export function drawStopwatch(w, h, { ms, down = false }) {
  const r = Math.floor(Math.min((w - 8) / 2, (h - 5) / 2.4)), big = r > 30, cx = Math.floor((w - 3) / 2), cy = h - 4 - r, edge = big ? Math.round(r * 0.13) : 3;
  const p = still(`stop ${w} ${h} ${down}`, w, h, (q) => {
    const neck = Math.max(1, Math.round(r * 0.1)), tall = Math.round(r * 0.36), head = Math.max(2, Math.round(r * 0.2)), drop = down ? Math.max(1, Math.round(r * 0.07)) : 0, top = cy - r - tall + drop;
    q.rect(cx - neck - 1, top + 2, neck * 2 + 3, tall, INK); if (big) { q.rect(cx - neck, top + 2, neck * 2 + 1, tall, 122); q.rect(cx - neck, top + 2, 2, tall, 204); }
    q.rect(cx - head - 1, top, head * 2 + 3, Math.round(tall * 0.6), INK); if (big) for (let x = -head; x <= head; x += 1) q.rect(cx + x, top + 1, 1, Math.round(tall * 0.6) - 2, x % 3 ? step(200 - Math.abs(x + head * 0.4) * 5) : 60); else q.rect(cx - head, top + 1, head * 2 + 1, 1, 178);
    // The key at the shoulder.
    for (let d = r - 1; d < r + r * 0.17; d += 0.5) for (let s = -neck; s <= neck; s += 0.5) q.set(Math.round(cx + Math.sin(0.72) * d + Math.cos(0.72) * s), Math.round(cy - Math.cos(0.72) * d + Math.sin(0.72) * s), Math.abs(s) > neck - 0.6 || d > r + r * 0.17 - 1.2 ? INK : 178);
    round(q, cx, cy, r, (away, x, y) => (away > r - 0.8 || away < r - edge + 0.8 ? INK : metal(x, y, away > r - edge / 2 ? 164 : 122, away > r - edge / 2 ? 72 : -58)));
    if (!big) dial(q, cx, cy, r - edge);
    else {
      const f = r - edge; round(q, cx, cy, f, (away, x, y) => (away > f - 0.8 ? INK : y < -f * 0.2 && away > f - 2.4 ? 178 : 240));
      const mark = (x, y, turn, from, to, half, gray) => { for (let d = to; d <= from; d += 0.5) for (let s = -half; s <= half; s += 0.5) q.set(Math.round(x + Math.sin(turn) * d + Math.cos(turn) * s), Math.round(y - Math.cos(turn) * d + Math.sin(turn) * s), gray); };
      for (let i = 0; i < 300; i += r > 60 ? 1 : 5) { const whole = i % 5 === 0, five = i % 25 === 0; if (!whole && i % (r > 75 ? 1 : 5)) continue; mark(cx, cy, (i / 300) * TURN, f - 3, f - (five ? 9 : whole ? 5 : 3), five ? 0.5 : 0, five ? INK : whole ? 84 : 178); }
      if (f > 44) for (const n of [5, 10, 15, 20, 25, 35, 40, 45, 50, 55, 60]) { const t = (n / 60) * TURN; if (f > 56 || n % 15 === 0) figures(q, Math.round(cx + Math.sin(t) * (f - 21)), Math.round(cy - Math.cos(t) * (f - 21)) - 7, n, INK); }
      const s = Math.round(f * 0.24), sy = cy + Math.round(f * 0.4); round(q, cx, sy, s, (away) => (away > s - 0.8 ? INK : 218)); for (let i = 0; i < 30; i += 1) if (i % 5 === 0 || s > 17) mark(cx, sy, (i / 30) * TURN, s - 2, s - (i % 5 ? 2 : 5), 0, i % 5 ? 122 : INK);
    }
    cast(q, big ? 4 : 2);
  });
  const f = r - edge, turn = ((ms % 60_000) / 60_000) * TURN;
  if (big) { const sy = cy + Math.round(f * 0.4), s = Math.round(f * 0.24); hand(p, cx, sy, ((ms % 1_800_000) / 1_800_000) * TURN, s - 4, 3, 1.1, INK); p.disc(cx, sy, 1, INK); }
  hand(p, cx, cy, turn, f - (big ? 5 : 2), big ? f * 0.2 : 1, big ? 1.5 : 0.6, INK);
  if (big) { p.disc(cx, cy, 4, INK); p.disc(cx, cy, 2, 204); }
  return p;
}
