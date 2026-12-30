// The old engine shed Roundhouse is fought in: a round building with a bay for each fighter, and the turntable in the middle for a ring.
// `createHall` is where you choose, `paintArena` is behind a fight, and `drawGirder` is the iron everything you can press is cast in. No React.
import { wideOf, write } from "./high-street-letters.js";
import { Light } from "./night-drive-light.js";
import { FIGHTERS } from "./roundhouse-engine.js";
import { POSES, breathing, paintFigure, stamp } from "./roundhouse-figure.js";

const { abs, floor, max, min, round, hypot, sqrt, sin } = Math;
const speck = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
export const DOT = 2; // CSS pixels to one of its own
const IDS = FIGHTERS.map(({ id }) => id);

/** One brick wall, for a pixel: its own tone and the mortar round it. */
const brick = (x, y) => {
  const row = floor(y / 5), across = x + (row % 2) * 5, col = floor(across / 10);
  return y % 5 === 0 || across % 10 === 0 ? 0.62 : 0.86 + speck(col, row) * 0.3 + (speck(x, y) - 0.5) * 0.06;
};
/** A round-topped opening: whether a pixel's inside it, grown by `by`. */
const inArch = ({ x, y, w, h }, by = 0) => { const r = w / 2, cx = x + r, cy = y + r; return (px, py) => (py < cy ? hypot(px + 0.5 - cx, py + 0.5 - cy) <= r + by : px + 0.5 >= x - by && px + 0.5 <= x + w + by && py < y + h); };

/** Stones round an arch, each a little different, with a wider one at the top. */
function surround(p, arch, thick, light) {
  const inside = inArch(arch), out = inArch(arch, thick), r = arch.w / 2, cx = arch.x + r, cy = arch.y + r;
  for (let y = floor(arch.y - thick - 1); y < arch.y + arch.h; y += 1) for (let x = floor(arch.x - thick - 1); x <= arch.x + arch.w + thick; x += 1) {
    if (inside(x, y) || !out(x, y)) continue;
    const along = y < cy ? Math.atan2(cx - x, cy - y) * r : 1000 + (y - cy) * Math.sign(x - cx), n = floor((along + 4) / 9), seam = abs((along + 4) / 9 - n) < 0.11;
    const lip = !inArch(arch, 1.2)(x, y) ? 1 : 0.55;
    p.set(x, y, (seam ? 0.1 : 0.34 + speck(n, 7) * 0.09 + (speck(x, y) - 0.5) * 0.03) * light(x, y) * lip);
  }
}

/** Where everything is in the hall, in its own pixels, for a picture `w` by `h`. On a phone held upright three bays are up on a gallery. */
export function hallPlan(w, h, tall) {
  const rows = tall ? 2 : 1, each = 6 / rows, head = tall ? (h < 200 ? 22 : 27) : max(20, min(40, round(h * 0.12))), floorHigh = round(tall ? h * (h < 200 ? 0.1 : 0.13) : h * 0.25);
  const side = tall ? 4 : max(8, round((w - 900) / 2)), step = (w - side * 2) / each, storey = (h - head - floorHigh) / rows;
  const bays = IDS.map((id, i) => {
    const row = floor(i / each), foot = round(head + storey * (row + 1)) - (tall && !row ? 11 : 0), wide = round(min(step - (tall ? 8 : 16), storey * 0.66, 128)), room = min(storey - (tall ? 22 + (row ? 0 : 11) : storey < 170 ? 24 : 34), wide * 1.75);
    const cx = round(side + step * ((i % each) + 0.5));
    return { id, row, cx, foot, hit: { x: round(cx - step / 2), y: round(head + storey * row), w: round(step), h: round(storey + (tall ? 0 : floorHigh * 0.4)) }, arch: { x: round(cx - wide / 2), y: round(foot - room), w: wide, h: round(room) } };
  });
  return { w, h, tall, head, bays, plaque: round(min(step - 4, max(bays[0].arch.w, wideOf("ODILE", !tall && min(bays[0].arch.h / 122, (step * 0.96) / 66) >= 1 ? 2 : 1) + 16))), scale: min(bays[0].arch.h / 122, (step * 0.96) / 66), table: { x: w / 2, y: h + (tall ? 4 : round(floorHigh * 0.1)), rx: min(w * 0.42, 270), ry: floorHigh * (tall ? 0.5 : 0.62) }, floorAt: h - floorHigh };
}

/**
 * The hall, ready to draw: `paint(state, time)` with state { chosen: [id, id or null], glow: { id: 0 to 1 }, marks: { id: "YOU" } }.
 * What never changes is kept, so only the bays and the rails are drawn again.
 */
export function createHall(w, h, tall) {
  const plan = hallPlan(w, h, tall), p = new Light(w, h), { bays, head, table, floorAt, scale } = plan;
  // The wall, darker the further from the middle, and the floor of old setts.
  p.rect(0, 0, w, h, (x, y) => brick(x, y) * (0.115 + 0.05 * max(0, 1 - abs(x - w / 2) / (w * 0.6))));
  p.rect(0, 0, w, head, (x, y) => (y < 3 ? 0.03 : y < 5 ? 0.3 : y > head - 4 ? 0.05 : 0.105 + (speck(x >> 2, y) - 0.5) * 0.03));
  for (let x = 6; x < w; x += 13) { p.set(x, head - 6, 0.34); p.set(x, head - 5, 0.02); } // rivets along the beam the name's on
  if (tall) { const y = bays[0].foot; p.rect(0, y, w, 11, (_, row) => [0.42, 0.24, 0.15, 0.13, 0.13, 0.12, 0.12, 0.11, 0.1, 0.04, 0.02][row - y]); for (let x = 4; x < w; x += 9) p.set(x, y + 5, 0.32); }
  p.rect(0, floorAt, w, h - floorAt, (x, y) => {
    const deep = (y - floorAt + 6) / (h - floorAt + 6), across = (x - w / 2) / deep, row = floor(26 * sqrt(deep)), sett = floor(across / 11 + (row % 2) * 0.5);
    return (0.1 + speck(sett, row) * 0.07) * (0.7 + deep * 0.5) * (abs(across / 11 + (row % 2) * 0.5 - sett) < 0.12 ? 0.5 : 1);
  });
  p.rect(0, floorAt, w, 1, 0.03);
  // The turntable: a round pit with a kerb, boards across it, and its own pair of rails.
  const onTable = (x, y, by = 0) => ((x - table.x) / (table.rx + by)) ** 2 + ((y - table.y) / (table.ry + by * 0.45)) ** 2 <= 1;
  p.rect(table.x - table.rx - 8, floorAt, table.rx * 2 + 16, h - floorAt, (x, y) => {
    if (!onTable(x, y, 6)) return p.level[y * w + x];
    if (!onTable(x, y, 2)) return 0.36 + speck(x >> 3, 3) * 0.08;
    if (!onTable(x, y)) return 0.015;
    const board = floor((x - table.x) / 9);
    return (abs((x - table.x) / 9 - board) < 0.12 ? 0.06 : 0.2 + speck(board, 5) * 0.06) + (speck(x, y >> 1) - 0.5) * 0.03;
  });
  const title = "ROUNDHOUSE", big = w > 420 && head > 30 ? 3 : 2, tx = round((w - wideOf(title, big)) / 2), ty = round((head - 7 * big) / 2) - 1;
  write(p, tx + 1, ty + 1, title, 0.01, big); write(p, tx, ty, title, 0.9, big);
  for (const { arch, id } of bays) {
    surround(p, arch, tall ? 4 : 7, () => 0.8);
    const s = tall || scale < 1 ? 1 : 2, ny = arch.y - (tall ? 4 : 7) - 7 * s - 3, wide = plan.plaque, px = round(arch.x + arch.w / 2 - wide / 2);
    p.rect(px - 1, ny - 4, wide + 2, 7 * s + 8, 0.02); p.rect(px, ny - 3, wide, 7 * s + 6, (x, y) => 0.3 + (speck(x, y) - 0.5) * 0.04); p.rect(px, ny - 3, wide, 1, 0.5); p.rect(px, ny + 7 * s + 2, wide, 1, 0.08);
    for (const x of [px + 2, px + wide - 4]) { p.rect(x, ny + 3 * s, 2, 2, 0.06); p.set(x, ny + 3 * s, 0.6); }
  }
  const base = Float32Array.from(p.level), figures = {};
  // Rails run from each bay to the turntable; a lit bay's shine.
  const rail = ({ cx, foot, row }, lit) => {
    if (tall && !row) return;
    const goX = table.x + (cx - table.x) * 0.42, goY = table.y - table.ry * sqrt(max(0, 1 - ((goX - table.x) / table.rx) ** 2)) - 2;
    const t = min(0.95, 5 / max(1, goY - foot));
    for (const side of [-1, 1]) { const from = cx + side * 5, to = goX + side * 8; for (const [d, v] of [[-1, 0.03], [1, 0.03], [0, 0.26 + lit * 0.7]]) p.line(from + (to - from) * t + d, foot + (goY - foot) * t, to + d, goY, v); }
  };
  /** Which way to face to be looking at the other one. */
  const towards = (id, other, mine) => { const at = (one) => bays[IDS.indexOf(one)].cx, gap = other ? at(other) - at(id) : w / 2 - at(id); return gap ? Math.sign(gap) : mine ? 1 : -1; };
  function paint({ chosen, glow, marks }, time) {
    p.level.set(base);
    for (const bay of bays) rail(bay, glow[bay.id]);
    for (const bay of bays) {
      const { arch, id, cx, foot } = bay, on = glow[id], inside = inArch(arch), s = tall || scale < 1 ? 1 : 2, name = id.toUpperCase();
      // Behind them: the back of the bay, boards, with their own lamp over it.
      const lampY = arch.y + arch.h * 0.13;
      for (let y = arch.y; y < arch.y + arch.h; y += 1) for (let x = arch.x; x < arch.x + arch.w; x += 1) {
        if (!inside(x, y)) continue;
        const fall = max(0, 1 - hypot((x - cx) / (arch.w * 0.75), (y - lampY) / (arch.h * 1.15))), board = floor((x - cx) / 7);
        const wood = (abs((x - cx) / 7 - board) < 0.15 ? 0.6 : 0.9 + speck(board, 9) * 0.2) * (y > foot - 5 ? 0.6 : 1);
        p.level[y * w + x] = wood * (0.07 + fall * 0.05 + on * (0.08 + fall * 0.48));
      }
      p.rect(cx - 1, arch.y + 1, 2, lampY - arch.y, 0.02);
      const lw = tall ? 5 : 8; for (let k = 0; k < 5; k += 1) p.rect(cx - lw * (0.35 + k * 0.16), lampY - 1 + k, lw * (0.7 + k * 0.32), 1, 0.05 + on * 0.1 + (k === 4 ? on * 0.8 + 0.1 : 0));
      if (on > 0.02) { p.glow(cx, lampY + 5, lw * 3.2, on * 0.6); for (let y = foot; y < min(h, foot + (tall ? 8 : 26)); y += 1) for (let x = arch.x - 6; x < arch.x + arch.w + 6; x += 1) p.add(x, y, on * 0.2 * max(0, 1 - hypot((x - cx) / (arch.w * 0.62), (y - foot) / 26))); }
      const long = wideOf(name, s), ny = arch.y - (tall ? 4 : 7) - 7 * s - 3, nx = round(cx - long / 2);
      write(p, nx + 1, ny + 1, name, 0.5 + on * 0.1, s); write(p, nx, ny, name, on > 0.3 ? 1 : 0.03, s); // cut in, and lit from behind once it's them
      if (on > 0.3) { write(p, nx + 1, ny + 1, name, 0.02, s); write(p, nx, ny, name, 1, s); }
      const mine = chosen[0] === id, theirs = chosen[1] === id, both = mine && theirs;
      const stand = (side, dx, face, shape, dim) => { const key = `${id}${side}${dx}`; figures[key] = paintFigure(id, shape, { side, face, scale, dim, into: figures[key]?.light }); for (let k = -1; k < 3; k += 1) for (let x = -20 * scale; x < 20 * scale; x += 1) if ((x / (20 * scale)) ** 2 + (k / 3) ** 2 < 1) p.set(cx + dx + x, foot + k - (mine || theirs ? -2 : 1), 0.02); stamp(p, figures[key], cx + dx, foot + (mine || theirs ? 3 : 0)); };
      if (both) { stand(0, -round(arch.w * 0.27), 1, breathing(POSES.idle, time), 1); stand(1, round(arch.w * 0.27), -1, breathing(POSES.idle, time + 30), 1); }
      else if (mine || theirs) stand(mine ? 0 : 1, 0, towards(id, chosen[mine ? 1 : 0], mine), breathing(POSES.idle, time), 0.55 + on * 0.45);
      else stand(marks[id] ? 1 : 0, 0, cx > w / 2 ? -1 : 1, POSES[IDS.indexOf(id) % 2 ? "folded" : "stand"], 0.44 + on * 0.5);
      const mark = marks[id];
      if (mark) { const ms = tall || h < 230 ? 1 : 2, ml = wideOf(mark, ms), my = tall ? foot + (bay.row ? 6 : 2) : foot + 9; if (tall && !bay.row) p.rect(cx - ml / 2 - 3, my - 1, ml + 6, 9, 0.02); const at = round(cx - ml / 2 + (both || (tall && !bay.row) ? 0 : (cx < w / 2 ? -1 : 1) * (ml / 2 + (tall ? 8 : 13)))); // clear of the rails
        for (const ox of [-2, 0, 2]) for (const oy of [-2, 0, 2]) write(p, at + ox, my + oy, mark, 0.03, ms);
        write(p, at, my, mark, 0.95, ms); }
    }
    return p;
  }
  return { plan, paint };
}

/** What's behind a fight, in the ring's own units times `S`: the wall across the turntable, the big window, and four of the others watching. */
const ROOF = 240; // how much of it is only roof, for a picture taller than it's wide
export const ARENA = { width: 640, height: 560 + ROOF, floor: 410 + ROOF, S: 1.25 };
export function paintArena(watching) {
  const { S, width, height } = ARENA, low = paintShed(watching), p = new Light(low.width, round(height * S)), up = round(ROOF * S), mid = up * 0.5;
  p.rect(0, 0, width * S, up, (x, y) => 0.05 + (y % 9 === 0 ? 0.035 : 0));
  p.rect(0, mid - 34, width * S, 68, (x, y) => (x % 58 < 3 || abs(y - mid) > 31 ? 0.14 : 0.13 + (speck(x, y) > 0.996 ? 0.7 : 0))); // a long skylight
  for (let x = -30; x < p.width; x += 212) for (const d of [0, 1, 2, 3]) p.line(x + d, 0, x + 106 + d, up, 0.17 - d * 0.03);
  p.level.set(low.level, up * p.width);
  return p;
}
function paintShed(watching) {
  const S = ARENA.S, ground = 410, w = round(ARENA.width * S), h = round(560 * S), p = new Light(w, h), base = round((ground - 34) * S), u = (v) => round(v * S);
  const pool = (x, y) => 0.55 + 0.75 * max(0, 1 - hypot((x - w / 2) / (w * 0.52), (y - u(300)) / u(300)));
  p.rect(0, 0, w, base, (x, y) => brick(x, y) * 0.15 * pool(x, y));
  // Iron under the roof, with the night showing through a long skylight.
  p.rect(0, 0, w, u(112), (x, y) => 0.05 + (y % 9 === 0 ? 0.035 : 0));
  for (let x = u(-20); x < w; x += u(85)) { for (const d of [0, 1, 2]) { p.line(x + d, u(112), x + u(42) + d, u(30), 0.2 - d * 0.05); p.line(x + u(85) + d, u(112), x + u(42) + d, u(30), 0.2 - d * 0.05); } }
  p.rect(0, u(26), w, 5, (_, y) => [0.3, 0.2, 0.15, 0.1, 0.03][y - u(26)]); p.rect(0, u(108), w, 9, (_, y) => [0.4, 0.27, 0.2, 0.17, 0.15, 0.13, 0.1, 0.05, 0.02][y - u(108)]);
  for (let x = 6; x < w; x += 14) p.set(x, u(108) + 4, 0.42);
  // The window at the end: the moon, the hill and the mast, and its iron bars.
  const win = { x: u(222), y: u(138), w: u(196), h: base - u(138) }, glass = inArch(win), mx = u(352), my = u(206);
  surround(p, win, u(9), pool);
  for (let y = win.y; y < base; y += 1) for (let x = win.x; x < win.x + win.w; x += 1) {
    if (!glass(x, y)) continue;
    const hill = base - u(44) - sin(x * 0.021) * u(12) - sin(x * 0.047 + 2) * u(5), near = base - u(20) - sin(x * 0.03 + 4) * u(6), m = hypot(x - mx, y - my);
    let v = 0.2 + 0.32 * max(0, 1 - m / u(130)) + (speck(x, y) > 0.9975 ? 0.7 : 0);
    if (m < u(21)) v = 0.97 - (hypot(x - mx + u(6), y - my - u(4)) < u(5) ? 0.12 : 0) - (hypot(x - mx - u(7), y - my + u(6)) < u(4) ? 0.1 : 0);
    if (y > hill) v = 0.13; if (y > near) v = speck(x >> 1, y >> 1) > 0.985 ? 0.8 : 0.07;
    const fan = y < win.y + win.w / 2 ? Math.atan2(y - win.y - win.w / 2, x - win.x - win.w / 2) : null;
    const bar = fan === null ? (x - win.x) % u(33) < 2 || (y - win.y) % u(33) < 2 : abs(((fan + Math.PI) / (Math.PI / 6)) % 1 - 0.5) > 0.5 - 1.6 / max(8, hypot(x - win.x - win.w / 2, y - win.y - win.w / 2)) / 0.52 || abs(hypot(x - win.x - win.w / 2, y - win.y - win.w / 2) - win.w * 0.27) < 1.2;
    p.level[y * w + x] = bar ? 0.03 : v;
  }
  // Four bays, two each side, with whoever isn't fighting stood in them.
  [62, 163, 477, 578].forEach((cx, i) => {
    const arch = { x: u(cx - 41), y: u(214), w: u(82), h: base - u(214) }, inside = inArch(arch); surround(p, arch, u(7), pool);
    for (let y = arch.y; y < base; y += 1) for (let x = arch.x; x < arch.x + arch.w; x += 1) if (inside(x, y)) p.level[y * w + x] = (abs((x % 9) - 4) > 3 ? 0.05 : 0.075) + 0.15 * max(0, 1 - hypot((x - u(cx)) / u(46), (y - u(236)) / u(110)));
    const id = watching[i]; if (!id) return;
    stamp(p, paintFigure(id, POSES[i % 2 ? "folded" : "stand"], { side: 0, face: cx < 320 ? 1 : -1, scale: S * 0.98, dim: 0.36 }), u(cx), base + 1);
    const name = id.toUpperCase(), long = wideOf(name, 1); write(p, u(cx) - long / 2, u(214) - u(7) - 12, name, 0.42, 1);
  });
  // The floor, then the turntable, which is the ring: its kerb is the edge you can't be pushed over.
  const cy = u(ground + 42), rx = u(314), ry = u(78), over = (x, y, by) => ((x - w / 2) / (rx + by)) ** 2 + ((y - cy) / (ry + by * 0.3)) ** 2 <= 1;
  p.rect(0, base, w, h - base, (x, y) => {
    const deep = (y - base + 8) / (h - base), light = 0.55 + 0.7 * max(0, 1 - hypot((x - w / 2) / (w * 0.5), (y - cy) / u(150)));
    if (over(x, y, 0)) { const across = (x - w / 2) / (0.62 + deep * 0.55), board = floor(across / 15), seam = abs(across / 15 - board) < 0.07; return (seam ? 0.17 : 0.4 + speck(board, 2) * 0.09 + (speck(x >> 2, y) - 0.5) * 0.035) * light; }
    if (over(x, y, 4)) return 0.03; if (over(x, y, 14)) return (0.44 + speck(x >> 4, 1) * 0.1) * light; if (over(x, y, 17)) return 0.03;
    const row = floor(24 * sqrt(deep)), across = (x - w / 2) / (deep + 0.5) / 13 + (row % 2) * 0.5; return (0.13 + speck(floor(across), row) * 0.08) * light * (abs(across - floor(across)) < 0.1 ? 0.5 : 1);
  });
  for (const y of [base + u(17)]) p.rect(0, y, w, 3, (x, row) => (over(x, row, 0) ? [0.92, 0.6, 0.1][row - y] : p.level[row * w + x])); // the rails across it
  // Two lamps over it.
  for (const x of [u(150), u(490)]) { p.rect(x - 1, u(112), 2, u(26), 0.03); for (let k = 0; k < u(9); k += 1) p.rect(x - 4 - k * 1.3, u(138) + k, 8 + k * 2.6, 1, k > u(9) - 3 ? 0.98 : 0.1 + (k < 2 ? 0.2 : 0)); p.glow(x, u(148), u(60), 0.5); }
  return p;
}

/** Riveted iron: a flange along the top, plates let into it for what you can press, and dark windows for words. Same order as the fuse board's. */
export function drawGirder(w, h, { wells, fuses, edge = true }) {
  const p = new Light(w, h), top = edge ? 9 : 0, foot = edge ? 0 : 9; // laid across the top of a picture, its flange is underneath
  p.rect(0, 0, w, h, (x, y) => { const worn = speck(x >> 2, y >> 2) * 0.6 + speck(x, y) * 0.4; return 0.15 + (worn - 0.5) * 0.045 - (worn > 0.9 ? 0.04 : 0); });
  const flange = edge ? 0 : h - 9;
  [0.02, 0.62, 0.42, 0.33, 0.28, 0.25, 0.2, 0.07, 0.02].forEach((v, y) => p.rect(0, flange + y, w, 1, v));
  for (let x = (w >> 1) % 15; x < w; x += 15) { p.rect(x, flange + 3, 3, 3, 0.12); p.rect(x, flange + 3, 2, 2, 0.74); }
  if (edge) p.rect(0, h - 4, w, 4, (_, y) => [0.3, 0.2, 0.12, 0.04][y - h + 4]);
  const clear = (x, y) => ![...wells, ...fuses].some((o) => x > o.x - 5 && x < o.x + o.w + 5 && y > o.y - 4 && y < o.y + o.h + 4);
  for (let x = (w >> 1) % 90; x < w; x += 90) for (let y = top + 6; y < h - 6 - foot; y += 11) if (clear(x, y)) { p.rect(x, y, 3, 3, 0.05); p.rect(x, y, 2, 2, 0.4); }
  for (const { x, y, w: a, h: b, card, on, near } of wells) if (card) { // a window you can press: its frame's bright round whoever you're choosing for
    p.rect(x - 1, y - 1, a + 2, b + 2, 0.01); p.rect(x, y, a, b, on ? 1 : near ? 0.62 : 0.34); p.rect(x, y + b - 1, a, 1, on ? 0.6 : 0.2);
    p.rect(x + (on ? 2 : 1), y + (on ? 2 : 1), a - (on ? 4 : 2), b - (on ? 4 : 2), 0.01); p.rect(x + 3, y + 3, a - 6, b - 6, (_, d) => (near || on ? 0.085 : 0.05) + (d % 4 === 0 ? 0.012 : 0));
  }
  for (const { x, y, w: a, h: b, card } of wells) { if (card) continue; p.rect(x - 2, y - 2, a + 4, b + 4, 0.02); p.rect(x - 2, y + b + 1, a + 4, 1, 0.38); p.rect(x, y, a, b, (_, d) => 0.04 + (d % 4 === 0 ? 0.012 : 0)); }
  for (const { x, y, w: a, h: b, on, chosen, main, off, down } of fuses) {
    // A cast plate: a raised rim round a face, which is polished on whatever's chosen.
    const face = main || chosen ? 0.84 : on ? 0.3 : 0.2, rim = main || chosen ? 1 : on ? 0.62 : 0.42, t = down ? 1 : 0;
    p.rect(x - 1, y - 1, a + 2, b + 2, 0.01);
    p.rect(x, y + t, a, b - t, rim); p.rect(x, y + b - 1, a, 1, rim * 0.5); p.rect(x + a - 1, y + t, 1, b - t, rim * 0.6);
    p.rect(x + 2, y + 2 + t, a - 4, b - 4 - t, (c, d) => face + (speck(c, d) - 0.5) * 0.035 + (speck(c >> 2, d >> 2) - 0.5) * 0.03); p.rect(x + 2, y + 2 + t, a - 4, 1, face * 0.6);
    for (const [cx, cy] of [[x + 4, y + 4], [x + a - 6, y + 4], [x + 4, y + b - 6], [x + a - 6, y + b - 6]]) if (b > 20) { p.rect(cx, cy + t, 2, 2, main || chosen ? 0.35 : 0.5); }
    if (off) for (let d = 0; d < b; d += 1) for (let c = 0; c < a; c += 1) if ((c + d) % 2) p.set(x + c, y + d, 0.12);
  }
  return p;
}

/** One of the three rules, as a picture: whoever's in white is getting it right. */
export function paintLesson(kind) {
  const p = new Light(150, 92), [good, bad, gap] = { strike: ["punch", "reach", 88], throw: ["grab", "block", 72], block: ["block", "punch", 88] }[kind];
  p.rect(0, 0, 150, 92, (x, y) => (y > 78 ? 0.24 + speck(x >> 3, y >> 2) * 0.05 : brick(x, y) * (0.15 + 0.22 * max(0, 1 - hypot((x - 75) / 80, (y - 40) / 60)))));
  p.rect(0, 78, 150, 1, 0.5);
  const at = 75 - gap * 0.36;
  stamp(p, paintFigure("ash", POSES[bad], { side: 1, face: -1, scale: 0.66 }), at + gap * 0.66, 85);
  stamp(p, paintFigure("ash", POSES[good], { side: 0, face: 1, scale: 0.66 }), at, 85);
  return p;
}

/** The shed's own wall, for behind words: bricks, a lamp high up, and nothing else to look at. */
export function paintWall(w, h) {
  const p = new Light(w, h);
  p.rect(0, 0, w, h, (x, y) => brick(x, y) * (0.05 + 0.055 * max(0, 1 - hypot((x - w / 2) / (w * 0.6), (y - 10) / (h * 0.8)))));
  return p;
}
