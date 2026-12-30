// Outside the shed Roundhouse is fought in, at night: three engine doors, one for each way to fight, under its name in iron letters.
// `createFront` draws it, with its lamps, its letters and its doors each as far on or as far open as they're told. No React.
import { wideOf, write } from "./high-street-letters.js";
import { Light } from "./night-drive-light.js";
import { POSES, breathing, paintFigure, stamp } from "./roundhouse-figure.js";

const { abs, floor, max, min, round, hypot, sin, sqrt } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
export const NAME = "ROUNDHOUSE";
/** The doors: which way to fight, what's painted over it, and the same again in two lines for a narrow one. */
export const DOORS = [["computer", ["COMPUTER"], ["COMPUTER"]], ["ladder", ["FIVE IN A ROW"], ["FIVE IN", "A ROW"]], ["friend", ["A FRIEND"], ["A FRIEND"]]];
/** When things happen as you arrive, in seconds: each lamp, the first letter, and when it's all on. */
export const ARRIVE = { lamps: [0.7, 1.05, 1.4], letters: 1.75, each: 0.09, done: 2.9 };

/** How far on everything is, `t` seconds after you arrive. */
export function arriving(t) {
  const lamp = (at) => (t < at ? 0 : t < at + 0.12 ? 0.75 : t < at + 0.22 ? 0.2 : 1);
  return { lamps: ARRIVE.lamps.map(lamp), letters: max(0, min(NAME.length, floor((t - ARRIVE.letters) / ARRIVE.each) + 1)) };
}

/** Where everything is, in its own pixels, for a picture `w` by `h`. */
export function frontPlan(w, h, tall) {
  const ground = round(h * (tall ? 0.78 : 0.77)), step = min(w / 3, h * 0.68), s = !tall && step > 172 ? 2 : 1, signW = round(step - (tall ? 4 : 18));
  const split = DOORS.some(([, [one]]) => wideOf(one, s) > signW - 6), lines = split ? 2 : 1, signH = lines * 9 * s + 4 * s; // the words go on two lines when they won't fit on one
  const high = round(h * (split ? 0.31 : 0.4)), wide = round(min(step - (tall ? 12 : 34), high * 0.88) / 2) * 2, stone = tall ? 4 : 7, lamp = tall ? 11 : h < 220 ? 9 : 16;
  const top = ground - high, signY = top - stone - signH - 2, wall = signY - lamp - 5;
  const big = max(1, min(6, floor((w - 12) / wideOf(NAME, 1)), floor((wall - 4) / (h < 220 ? 8 : 11)))), nameY = wall - 7 * big - 3;
  return { w, h, tall, ground, wall, stone, big, name: { x: round((w - wideOf(NAME, big)) / 2), y: nameY }, s, drop: h * 0.035,
    doors: DOORS.map(([id, one, two], i) => { const cx = round(w / 2 + (i - 1) * step); return { id, cx, step, words: split ? two : one, arch: { x: cx - wide / 2, y: top, w: wide, h: high }, sign: { x: round(cx - signW / 2), y: signY, w: signW, h: signH }, lampY: signY - round(lamp * 0.45), hit: { x: round(cx - step / 2), y: wall, w: round(step), h: h - wall } }; }) };
}

const inArch = ({ x, y, w }, by = 0) => { const r = w / 2; return (px, py) => (py < y + r ? hypot(px + 0.5 - x - r, py + 0.5 - y - r) <= r + by : px + 0.5 >= x - by && px + 0.5 <= x + w + by); };

/** Who's waiting behind each door: one of them, all five, or the two of you. */
const INSIDE = { computer: [["bram", 1, 0, -1, "idle"]], ladder: [["juno", 1, 0.36, -1, "folded"], ["wren", 1, -0.36, 1, "stand"], ["odile", 1, 0.19, -1, "stand"], ["sable", 1, -0.19, 1, "folded"], ["bram", 1, 0, -1, "idle"]], friend: [["ash", 0, -0.23, 1, "idle"], ["ash", 1, 0.23, -1, "idle"]] };

export function createFront(w, h, tall) {
  const plan = frontPlan(w, h, tall), { ground, wall, stone, big, name, doors, s, drop } = plan, p = new Light(w, h), size = w * h;
  const sky = new Float32Array(size), own = new Float32Array(size); // what's lit by itself, and how much of any light a thing gives back
  const roofline = (x) => wall + ((x - w / 2) / (w / 2)) ** 2 * drop;
  const mx = tall ? w * 0.84 : w * 0.86, my = max(11, h * (tall ? 0.09 : 0.12)), mr = max(6, min(17, h * 0.045));
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const i = y * w + x, edge = roofline(x);
    if (y < edge) {
      const m = hypot(x - mx, y - my), hill = edge - 4 - (sin(x * 0.013 + 1) + 1) * h * (h < 220 ? 0.018 : 0.03);
      let v = 0.06 + 0.07 * (y / wall) + 0.26 * max(0, 1 - m / (h * 0.4)) ** 2 + (speck(x, y) > 0.9978 ? 0.6 : 0);
      if (m < mr) v = 0.96 - (hypot(x - mx + mr * 0.3, y - my - mr * 0.2) < mr * 0.26 ? 0.14 : 0) - (hypot(x - mx - mr * 0.35, y - my + mr * 0.35) < mr * 0.2 ? 0.1 : 0);
      sky[i] = y > hill ? 0.035 : v;
    } else if (y < ground) {
      const down = y - edge, row = floor(y / 5), across = x + (row % 2) * 5;
      own[i] = down < 2 ? 0.95 : down < 5 ? 0.7 : down < 6 ? 0.2 : (y % 5 === 0 || across % 10 === 0 ? 0.42 : 0.62 + speck(floor(across / 10), row) * 0.22) + (speck(x, y) - 0.5) * 0.05;
      if (y > ground - 6) own[i] = y === ground - 6 ? 0.85 : 0.55; // a stone course along the bottom
    } else {
      const deep = (y - ground + 5) / (h - ground + 5), gone = (x - w / 2) / (0.45 + deep), line = floor(20 * sqrt(deep)), sett = gone / 12 + (line % 2) * 0.5;
      own[i] = (abs(sett - floor(sett)) < 0.13 ? 0.3 : 0.5 + speck(floor(sett), line) * 0.24) * (y === ground ? 0.3 : 1);
    }
  }
  const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) { own[y * w + x] = v; sky[y * w + x] = 0; } };
  const box = (x, y, a, b, v) => { for (let j = round(y); j < y + b; j += 1) for (let i = round(x); i < x + a; i += 1) put(i, j, typeof v === "function" ? v(i, j) : v); };
  // Brick piers between the doors, and the vents along the roof its smoke used to leave by.
  for (const x of [-1.5, -0.5, 0.5, 1.5].map((n) => w / 2 + n * doors[0].step)) { const a = tall ? 5 : 10; box(x - a / 2, roofline(x) - 3, a, ground - roofline(x) + 3, (i, j) => (j < roofline(x) + 2 ? 1 : i < x - a / 2 + 1 ? 0.95 : j % 5 === 0 ? 0.5 : i > x + a / 2 - 2 ? 0.35 : 0.78)); }
  const vents = (tall ? [0.13, 0.87] : [0.08, 0.2, 0.8]).map((n) => ({ x: round(w * n), y: round(roofline(w * n)) })), vw = max(4, round(h * 0.022));
  for (const { x, y } of vents) { box(x - vw / 2, y - vw * 1.7, vw, vw * 1.7, (i) => (i < x - vw / 2 + 1 ? 0.7 : 0.36)); box(x - vw, y - vw * 1.7 - 2, vw * 2, 2, 0.8); }
  // Each door: its stones, its two leaves, and an iron plate over it that's the same size on all three.
  const leaves = doors.map(({ arch, cx, sign }) => {
    const inside = inArch(arch), out = inArch(arch, stone), r = arch.w / 2;
    for (let y = arch.y - stone; y < ground; y += 1) for (let x = arch.x - stone; x <= arch.x + arch.w + stone; x += 1) {
      if (inside(x, y) || !out(x, y)) continue;
      const along = y < arch.y + r ? Math.atan2(cx - x, arch.y + r - y) * r : 1000 + y - arch.y, n = floor(along / 9);
      put(x, y, along / 9 - n < 0.12 ? 0.25 : 0.95 + speck(n, 4) * 0.2);
    }
    box(sign.x, sign.y, sign.w, sign.h, (x, y) => (y === sign.y ? 0.95 : y === sign.y + sign.h - 1 ? 0.16 : x === sign.x || x === sign.x + sign.w - 1 ? 0.6 : 0.3 + (speck(x, y) - 0.5) * 0.05));
    const leaf = new Float32Array(arch.w * arch.h);
    for (let y = 0; y < arch.h; y += 1) for (let x = 0; x < arch.w; x += 1) {
      const dx = x + 0.5 - r, from = abs(dx), n = floor(from / 6), rail = [0.3, 0.62, 0.9].some((at) => abs(y - arch.h * at) < (tall ? 1.6 : 2.5)), brace = abs(from / r - ((y / arch.h - 0.3) / 0.32)) < 0.05 && y > arch.h * 0.3 && y < arch.h * 0.62;
      leaf[y * arch.w + x] = from < 1 ? 0.06 : rail || brace ? 0.86 : from / 6 - n < 0.17 ? 0.28 : 0.5 + speck(n, dx > 0 ? 3 : 8) * 0.16;
    }
    return leaf;
  });
  // What each lamp and each open door throws on it all.
  const lampOn = doors.map(({ cx, lampY, step }) => ({ from: cx - step * 0.95, to: cx + step * 0.95, at: (x, y) => { const away = hypot((x - cx) / step, (y - lampY) / (h * 0.5)); return y < lampY ? 0.7 * max(0, 1 - away * 2.1) : 0.86 * max(0, 1 - away) ** 1.5; } }));
  const spill = doors.map(({ cx, arch }) => ({ from: cx - arch.w * 1.5, to: cx + arch.w * 1.5, at: (x, y) => { if (y < ground) return 0; const deep = (y - ground) / (h - ground), lean = cx + (w / 2 - cx) * 0.22 * deep; return max(0, 1 - abs(x - lean) / (arch.w * (0.5 + deep * 0.35))) ** 0.5 * (0.95 - deep * 0.5); } }));
  const kept = [...lampOn, ...spill].map(({ from, to, at }) => {
    const x0 = max(0, floor(from)), x1 = min(w, Math.ceil(to)), light = new Float32Array((x1 - x0) * h);
    for (let y = 0; y < h; y += 1) for (let x = x0; x < x1; x += 1) light[y * (x1 - x0) + x - x0] = at(x, y);
    return { x0, x1, light };
  });
  const dim = (x) => 0.13 - 0.05 * abs((x - w / 2) / (w / 2)); // all there is before the lamps: the moon
  const insides = {}, figures = {};
  /** What's behind a door, as if it weren't there. */
  const inside = ({ id, arch }, time) => {
    const q = insides[id] ??= new Light(arch.w, arch.h), line = arch.h - max(6, round(arch.h * 0.09)), r = arch.w / 2, scale = (arch.h * (id === "ladder" ? 0.68 : 0.76)) / 118;
    q.rect(0, 0, arch.w, arch.h, (x, y) => { const fall = max(0, 1 - hypot((x - r) / (arch.w * 0.8), (y - arch.h * 0.3) / (arch.h * 0.95))); return y >= line ? 0.42 + fall * 0.4 : (y % 5 === 0 || (x + (floor(y / 5) % 2) * 5) % 10 === 0 ? 0.68 : 1) * (0.2 + fall * 0.5); });
    INSIDE[id].forEach(([who, side, across, face, shape], i) => { const key = `${id}${i}`; figures[key] = paintFigure(who, breathing(POSES[shape], time + i * 23), { side, face, scale, dim: shape === "idle" ? 1 : 0.62, into: figures[key]?.light }); stamp(q, figures[key], r + across * arch.w, arch.h - (shape === "idle" ? 2 : 5)); });
    return q;
  };

  /** `lamps` and `doors` are three numbers from 0 to 1, and `letters` how many of the name's are lit. */
  function paint({ lamps, letters, open }, time) {
    const { level } = p, lit = [...lamps, ...open];
    for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) level[i] = sky[i] + own[i] * dim(x);
    const light = (x, y) => kept.reduce((sum, { x0, x1, light: all }, n) => (lit[n] && x >= x0 && x < x1 ? sum + all[y * (x1 - x0) + x - x0] * lit[n] : sum), dim(x));
    kept.forEach(({ x0, x1, light: all }, n) => {
      if (!lit[n]) return;
      for (let y = n > 2 ? ground : 0; y < h; y += 1) for (let x = x0, i = y * w + x0, k = y * (x1 - x0); x < x1; x += 1, i += 1, k += 1) level[i] += own[i] * all[k] * lit[n];
    });
    doors.forEach((door, n) => {
      const { arch, cx, sign, words, lampY } = door, is = inArch(arch), gap = round(open[n] * arch.w * 0.5), room = gap ? inside(door, time) : null;
      // The rails out of it, towards you, and shining when there's light behind them.
      for (const side of [-1, 1]) for (const [d, v] of [[-1, 0.02], [1, 0.02], [0, 0.2 + lamps[n] * 0.2 + open[n] * 0.55]]) p.line(cx + side * arch.w * 0.13 + d, ground + 1, cx + (w / 2 - cx) * 0.3 + side * arch.w * 0.24 + d, h, v);
      for (let y = arch.y; y < ground; y += 1) for (let x = arch.x; x < arch.x + arch.w; x += 1) {
        if (!is(x, y)) continue;
        const dx = x - cx, i = y * w + x;
        if (dx >= -gap && dx < gap) level[i] = room.level[(y - arch.y) * arch.w + x - arch.x];
        else level[i] = leaves[n][(y - arch.y) * arch.w + min(arch.w - 1, max(0, x - arch.x + (dx < 0 ? gap : -gap)))] * light(x, y) * (gap && (dx === -gap - 1 || dx === gap) ? 1.9 : 1);
      }
      // The lamp on its bracket, and the words on the plate.
      const lw = tall ? 5 : s * 5; p.rect(cx - 1, lampY - lw * 0.9, 2, lw * 0.6, 0.03);
      for (let k = 0; k < 4; k += 1) p.rect(cx - lw * (0.4 + k * 0.2), lampY - 3 + k, lw * (0.8 + k * 0.4), 1, k === 3 ? 0.1 + lamps[n] * 0.88 : 0.05 + lamps[n] * 0.1);
      if (lamps[n]) p.glow(cx, lampY + 1, lw * 3, lamps[n] * 0.45);
      words.forEach((one, k) => { const x = round(cx - wideOf(one, s) / 2), y = sign.y + round((sign.h - (words.length * 9 - 2) * s) / 2) + k * 9; write(p, x + 1, y + 1, one, 0.02, s); write(p, x, y, one, 0.16 + lamps[n] * 0.62 + open[n] * 0.2, s); });
    });
    // The name, in iron letters stood along the top of the wall.
    if (letters) for (let y = max(0, name.y - 14); y < wall + 6; y += 1) for (let x = 0; x < w; x += 1) level[y * w + x] += 0.16 * (letters / NAME.length) * max(0, 1 - abs(y - name.y - 3.5 * big) / (7 * big)) * max(0, 1 - max(0, abs(x - w / 2) - w * 0.2) / (w * 0.25));
    p.rect(name.x - 3, name.y + 7 * big + 1, wideOf(NAME, big) + 6, max(1, big >> 1), 0.16);
    for (let k = 0, x = name.x; k < NAME.length; k += 1) { write(p, x + max(1, big >> 1), name.y + max(1, big >> 1), NAME[k], 0.01, big); write(p, x, name.y, NAME[k], k < letters ? 0.99 : 0.2, big); x += wideOf(NAME.slice(0, k + 2), big) - wideOf(NAME.slice(0, k + 1), big); }
    // Steam, still finding its way out of the roof.
    vents.forEach(({ x, y }, v) => { for (let k = 0; k < 6; k += 1) { const age = ((time * 0.0035 + k / 6 + v * 0.37) % 1); p.glow(x + age * h * 0.09 + sin(age * 7 + k) * 2, y - vw * 1.8 - age * h * 0.16, vw * (0.8 + age * 2.6), 0.16 * (1 - age) * min(1, age * 6), wall + drop); } });
    return p;
  }
  return { plan, paint };
}
