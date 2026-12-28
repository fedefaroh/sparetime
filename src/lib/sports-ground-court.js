// Draws basketball: the court beside the track, from the side and a little above, with Town behind it. No React.
import { Light } from "./night-drive-light.js";
import { athlete, head, lookOf, LOOKS, viewOf } from "./sports-ground-athletes.js";
import { KITS, limb, speck } from "./sports-ground-people.js";
import { ARC, HOOP, LONG, RIM, WIDE } from "./sports-ground-basketball.js";
const [S, K, TOP, SIDE] = [44, 0.5, 144, 2.4];
export const HIGH = 416;
const [TALL, FULL] = [82, Math.round((LONG + SIDE * 2) * S)];
const LAMPS = [150, FULL - 150];
const [CLOCK, PRAM, BUNS] = [[0, 70], 330, 742]; // the Town clock, whose place is found as Town is drawn; Joan's baby; and what Otto brought
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const row = (z) => TOP + (z + WIDE / 2) * S * K;
const col = (x) => (x + LONG / 2 + SIDE) * S;
const FAR = TOP - 12;

/** Town at the start of the evening, or `late`: the sky has gone dark, the shops have shut and people have gone upstairs. */
function town(evening, late) {
  const p = new Light(FULL, FAR);
  const [wet, mist] = [evening === "rain", evening === "mist"];
  p.rect(0, 0, FULL, FAR, (x, y) => (late ? 0.05 : 0.09) + (y / 130) ** 1.7 * (late ? 0.09 : wet || mist ? 0.24 : 0.36) + speck(x, y) * 0.012);
  if (!mist) for (let i = 0; i < (wet ? 14 : late ? 120 : 34); i += 1) p.set(speck(i, 1) * FULL, speck(i, 2) * 74, 0.3 + speck(i, 3) * 0.6);
  if (evening === "clear") { p.glow(872, 32, 34, 0.24); p.disc(872, 32, 9, 0.93); p.disc(876.5, 29.5, 7.6, late ? 0.1 : 0.16); }
  if (!late) for (let i = 0; i < 6; i += 1) { const [x, y, long] = [speck(i, 21) * FULL, 48 + speck(i, 22) * 26, 80 + speck(i, 23) * 120]; for (let k = 0; k < long; k += 1) for (let r = 0; r < Math.sin((k / long) * Math.PI) * 3; r += 1) p.add(x + k, y - r, 0.05); }
  // A row of roofs behind the row of roofs, up the hill.
  for (let x = -10, i = 40; x < FULL; i += 1) { const wide = 30 + speck(i, 15) * 30; const top = 66 + speck(i, 16) * 18; const tone = late ? 0.055 : 0.1; p.rect(x, top, wide, FAR - top, tone); p.shape([[x - 2, top], [x + wide + 2, top], [x + wide / 2, top - 9]], tone * 0.8); if (speck(i, 17) > 0.35) { p.rect(x + wide * 0.4, top + 5, 3, 4, late ? 0.8 : 0.5); p.glow(x + wide * 0.4 + 1, top + 7, 8, 0.1); } x += wide + 2; }
  for (let x = -20, i = 0; x < FULL; i += 1) {
    const shop = { 2: "HAIR", 6: "CLOCKS", 9: "BREAD", 12: "TEA" }[i];
    const tower = i === 7;
    const [wide, tall] = [tower ? 38 : shop ? 76 : 56 + Math.floor(speck(i, 11) * 40), tower ? 84 : shop ? 88 : 46 + Math.floor(speck(i, 12) * 34)];
    const [top, tone] = [FAR - tall, (0.1 + speck(i, 13) * 0.08) * (late ? 0.8 : 1.15)];
    if (tower) {
      p.shape([[x - 4, top], [x + wide + 4, top], [x + wide / 2, top - 26]], tone * 0.6); p.rect(x + wide / 2, top - 34, 1, 9, 0.4);
      p.rect(x, top, wide, tall, (c, r) => tone * 1.3 * (r % 6 === 0 || (c + ((r / 6) | 0) % 2 * 5) % 10 === 0 ? 0.8 : 1)); p.rect(x - 2, top, wide + 4, 2, tone * 2.2); p.rect(x - 2, top + 34, wide + 4, 2, tone * 2);
      CLOCK[0] = x + wide / 2; CLOCK[1] = top + 18;
      p.glow(CLOCK[0], CLOCK[1], 30, 0.16); p.disc(...CLOCK, 14, 0.05); p.disc(...CLOCK, 12, 0.93); for (let h = 0; h < 12; h += 1) p.set(CLOCK[0] + Math.sin((h * Math.PI) / 6) * 10.5, CLOCK[1] - Math.cos((h * Math.PI) / 6) * 10.5, 0.1);
    } else {
      if (i % 3 || shop) p.shape([[x - 3, top], [x + wide + 3, top], [x + wide * 0.8, top - 15], [x + wide * 0.2, top - 15]], (c, r) => tone * (r % 3 === 0 ? 0.75 : 0.55));
      p.rect(x, top, wide, tall, (c, r) => tone * (r % 5 === 0 ? 0.88 : 1)); p.rect(x, top, wide, 2, tone * 1.7);
      p.rect(x + wide * 0.7, top - 22, 8, shop ? 12 : 20, tone * 0.9); p.rect(x + wide * 0.7 - 1, top - 23, 10, 2, tone * 1.6);
    }
    for (let y = tower ? top + 42 : top + 7; y < FAR - 14; y += shop ? 99 : 20) for (let k = x + 8; k < x + wide - 11; k += 18) {
      const lit = speck(k, y) > (late ? 0.62 : 0.34) !== (late && speck(k, y + 7) > 0.7);
      p.rect(k - 1, y - 1, 11, 14, tone * 0.5); p.rect(k, y, 9, 12, lit ? 0.6 + speck(k, y + 1) * 0.32 : 0.05); p.rect(k + 4, y, 1, 12, tone); p.rect(k, y + 5, 9, 1, tone); p.rect(k - 2, y + 13, 13, 1, tone * 1.8);
      if (lit) { p.glow(k + 4, y + 6, 15, 0.09); const what = speck(k, y + 2); if (what > 0.78) { p.disc(k + 6, y + 6, 2, 0.2); p.rect(k + 4, y + 8, 5, 4, 0.2); } else if (what < 0.2) p.rect(k, y, 2, 12, 0.35); else if (what < 0.3) { p.rect(k + 6, y + 9, 2, 3, 0.25); p.disc(k + 6.5, y + 7.5, 1.4, 0.15); } }
    }
    if (shop) {
      const [sy, open] = [top + 24, !late || shop === "TEA"];
      p.rect(x + 3, sy, wide - 6, 15, 0.05); p.rect(x + 3, sy, wide - 6, 1, 0.4); p.text(Math.round(x + wide / 2 - (shop.length * 4 - 1)), sy + 3, shop, open ? 0.95 : 0.5, 2);
      p.rect(x + 6, sy + 17, wide - 12, 26, open ? (c, r) => 0.92 - (r - sy) * 0.006 : 0.08); if (open) p.glow(x + wide / 2, sy + 28, 54, 0.12);
      for (let k = x + 6; k < x + wide - 6; k += 16) p.rect(k, sy + 17, 2, 26, 0.1);
      if (shop === "HAIR") for (let r = 0; r < 22; r += 1) p.rect(x + wide - 1, sy + 16 + r, 5, 1, (k) => ((k + r) % 6 < 3 ? 0.95 : 0.12));
      if (shop === "CLOCKS") for (let k = 0; k < 3; k += 1) { p.disc(x + 17 + k * 20, sy + 23, 5, 0.12); p.disc(x + 17 + k * 20, sy + 23, 3.6, open ? 0.99 : 0.2); }
      if (shop === "BREAD") for (let k = 0; k < 4; k += 1) p.rect(x + 11 + k * 15, sy + 22, 9, 5, open ? 0.4 : 0.12);
    }
    x += wide + (tower || shop ? 3 : speck(i, 14) > 0.7 ? 14 : 1);
  }
  return p;
}
function place(evening) {
  const p = new Light(FULL, HIGH);
  const wet = evening === "rain";
  const sky = [town(evening, false), town(evening, true)];
  p.level.set(sky[0].level);
  // The ground: old tarmac, patched, with the lines painted by hand.
  const pools = [[-6.4, 3.9, 1.5], [3.1, -4.2, 1.7], [6.8, 2.6, 1.1], [-1.5, 4.5, 1.2], [-8.3, -3.4, 1.2]];
  p.rect(0, FAR, FULL, HIGH - FAR, (x, y) => {
    const [mx, mz] = [x / S - LONG / 2 - SIDE, (y - TOP) / (S * K) - WIDE / 2];
    const [ax, az] = [Math.abs(mx), Math.abs(mz)];
    let light = 0.62;
    for (const lx of [-7, 7]) light += 0.5 * Math.exp(-((mx - lx) ** 2 + (mz + 2) ** 2) / 42);
    const on = ax < LONG / 2 && az < WIDE / 2;
    let tone = (on ? 0.4 : 0.22) + (speck(x, y) - 0.5) * 0.06 + (speck(x >> 2, y >> 1) - 0.5) * 0.02;
    if (Math.abs(mx - 2.6) < 1.3 && Math.abs(mz - 1.9) < 1) tone -= 0.04;
    if (Math.abs(mx + 1.8 + Math.sin(mz * 2.1) * 0.35 + Math.sin(mz * 7) * 0.06) < 0.025 && mz < 1.5) tone *= 0.4;
    if (ax > HOOP - 4.4 && ax < LONG / 2 && az < 1.8) tone += 0.06;
    const near = Math.hypot(ax - HOOP, mz);
    const [a, b] = [0.045, 0.085]; // lines running up the picture and across it
    const line = Math.abs(ax - LONG / 2) < a || Math.abs(az - WIDE / 2) < b ? az < WIDE / 2 + b && ax < LONG / 2 + a
      : on && (ax < a || Math.abs(Math.hypot(mx, mz) - 1.6) < 0.055 || (Math.abs(near - ARC) < 0.055 && ax < HOOP + 0.2) || (ax > HOOP + 0.2 && Math.abs(az - ARC) < b)
        || (ax > HOOP - 4.4 && Math.abs(az - 1.8) < b) || (Math.abs(ax - HOOP + 4.4) < a && az < 1.8) || (Math.abs(Math.hypot(ax - HOOP + 4.4, mz) - 1.6) < 0.055 && ax < HOOP - 4.4));
    if (line && speck(x >> 1, y >> 1) > 0.1) tone = 0.95 - speck(x, y) * 0.16;
    if (wet) {
      tone *= 0.78;
      for (const lamp of LAMPS) tone += 0.24 * Math.exp(-(((x - lamp) / 22) ** 2)) * Math.exp(-(((y - TOP) / 170) ** 2)) * (0.35 + speck(x >> 2, y));
      for (const [px, pz, size] of pools) if (Math.hypot(mx - px, (mz - pz) * 1.5) + (speck(x >> 3, y >> 1) - 0.5) * 0.12 < size) {
        const above = clamp(Math.round(FAR - (y - FAR) * 0.36), 0, FAR - 1); // Town, upside down in the water
        tone = 0.16 + p.level[above * FULL + clamp(x + Math.round(Math.sin(y * 0.9) * 1.5), 0, FULL - 1)] * 0.5;
      }
    }
    return tone * light;
  });
  // The low wall everybody sits along.
  p.rect(0, FAR - 14, FULL, 19, (x, y) => ((y - FAR + 14) % 6 === 0 || (x + ((((y - FAR + 14) / 6) | 0) % 2) * 9) % 18 === 0 ? 0.13 : 0.26 + speck((x / 18) | 0, (y / 6) | 0) * 0.07));
  p.rect(0, FAR - 17, FULL, 4, 0.46); p.rect(0, FAR + 5, FULL, 3, 0.07);
  // Somebody's coats and a flask, on this side.
  p.shape([[FULL / 2 - 40, 412], [FULL / 2 - 34, 402], [FULL / 2 - 14, 400], [FULL / 2 - 4, 412]], 0.45); p.shape([[FULL / 2 - 16, 412], [FULL / 2 - 8, 403], [FULL / 2 + 12, 412]], 0.12); p.rect(FULL / 2 + 20, 398, 6, 14, 0.7); p.rect(FULL / 2 + 20, 395, 6, 3, 0.3);
  // Finlay's sea bag, not unpacked yet.
  p.rect(FULL / 2 - 104, 398, 42, 14, (x, y) => ((x >> 2) % 5 === 0 ? 0.34 : 0.52) - (y - 398) * 0.012); p.disc(FULL / 2 - 104, 405, 7, 0.4); p.disc(FULL / 2 - 104, 405, 4, 0.2); p.rect(FULL / 2 - 92, 395, 20, 2, 0.75);
  return { base: p, sky };
}
const built = new Map();
export function createScene(evening = "clear") {
  if (!built.has(evening)) built.set(evening, place(evening));
  return { evening, ...built.get(evening), cheer: 0 };
}
/** Follows the ball, a little ahead of it and a little towards you. */
export function look(g, width, before = null) {
  const b = g.ball;
  const you = g.me ? clamp((g.me.x - b.x) * 0.35, -2.2, 2.2) : 0;
  const goal = clamp(col(b.x + (b.owner ? b.owner.vx * 0.3 : 0) + you) - width / 2, 0, FULL - width);
  return before === null ? goal : before + (goal - before) * 0.08;
}
/** Along the wall: the people who play the other sports here, and whoever else was passing. They go quiet while a shot's in the air. */
const KNOWN = { 3: "Ines", 6: "Hal", 11: "Peg", 14: "Wen", 21: "Nell", 24: "Jack", 29: "Amos" };
const HAIR = ["short", "bun", "cap", "curls", "scarf", "tail"];
function sitting(p, from, g, scene, time) {
  const scored = g.state === "scored";
  scene.cheer += ((scored ? 1 : 0) - scene.cheer) * 0.07;
  const [bx, by] = [col(g.ball.x) - from, row(g.ball.z) - g.ball.y * S];
  const quiet = Boolean(g.ball.shot);
  for (let i = 0; i < FULL / 27; i += 1) {
    const x = Math.round(i * 27 + 8 + speck(i, 62) * 7 - from);
    if ((speck(i, 61) > 0.7 && !KNOWN[i]) || x < -20 || x > p.width + 20 || Math.abs(x + from - PRAM) < 24 || Math.abs(x + from - BUNS) < 15) continue;
    const jump = Math.max(0, Math.sin(time / (5 + speck(i, 63) * 3) + i)) * scene.cheer * (speck(i, 64) > 0.3 ? 4 : 0);
    const lean = quiet ? 1 : 0; // everybody sits forward
    const y = FAR - 17 - jump;
    const coat = 0.05 + speck(i, 66) * 0.42;
    const swing = quiet || !time ? 0 : Math.round(Math.sin(time / 34 + i * 2) * 1.6);
    for (const k of [-4, 2]) { p.rect(x + k, y, 3, 11, coat * 0.6 + 0.03); p.rect(x + k + (k > 0 ? swing : 0), y + 10, 4, 3, 0.03); }
    p.shape([[x - 7, y + 2], [x - 6, y - 12], [x - 4, y - 14], [x + 4, y - 14], [x + 6, y - 12], [x + 7, y + 2]], (c, r) => coat * (c > x + 3 ? 0.75 : 1) * (r < y - 12 ? 1.4 : 1));
    if (speck(i, 69) > 0.5) { p.rect(x - 4, y - 15, 9, 3, speck(i, 70) > 0.5 ? 0.8 : 0.3); p.rect(x + 2, y - 13, 3, 7, speck(i, 70) > 0.5 ? 0.7 : 0.25); }
    const look = KNOWN[i] ? LOOKS[KNOWN[i]] : { skin: 0.32 + speck(i, 67) * 0.44, hair: speck(i, 68) * 0.8, style: HAIR[Math.floor(speck(i, 73) * 6)], hat: speck(i, 74) > 0.5 ? 0.7 : 0.1 };
    const turn = clamp((bx - x) / 90, -1, 1);
    head(p, x + Math.round(turn * 1.4), y - 19 + lean - (by < y - 30 && quiet ? 1 : 0), 1.62, look, Math.abs(turn) > 0.55 ? "side" : "front", Math.sign(turn) || 1);
    if (scene.cheer > 0.4 && speck(i, 71) > 0.35) for (const k of [-1, 1]) { limb(p, x + k * 6, y - 11, x + k * 10, y - 19, 3, coat * 1.2 + 0.03); limb(p, x + k * 10, y - 19, x + k * 9, y - 27, 2, look.skin); }
    else if (speck(i, 72) > 0.66) { p.rect(x + 2, y - 8, 5, 5, 0.92); p.rect(x + 7, y - 7, 1, 3, 0.92); if (time) { const t = (time / 90 + i) % 1; p.glow(x + 5, y - 11 - t * 9, 3 + t * 3, 0.24 * (1 - t)); } }
  }
  // Joan's baby, out late, being rocked by whoever's nearest. Nobody rocks it while a shot's in the air.
  const x = PRAM - from;
  const tip = quiet || !time ? 0 : Math.sin(time / 22) * 1.6;
  for (const k of [-10, 10]) { p.disc(x + k, FAR + 10, 5, 0.03); p.disc(x + k, FAR + 10, 3.4, 0.5); p.disc(x + k, FAR + 10, 1.5, 0.05); }
  p.shape([[x - 16, FAR - 9 + tip], [x + 14, FAR - 9 - tip], [x + 9, FAR + 5], [x - 11, FAR + 5]], 0.2); p.rect(x - 16, FAR - 10, 31, 2, 0.7);
  p.shape([[x - 17, FAR - 9 + tip], [x - 14, FAR - 21 + tip], [x - 5, FAR - 24 + tip], [x + 1, FAR - 9]], (c) => ((c - x + 40) % 5 === 0 ? 0.12 : 0.3)); limb(p, x + 14, FAR - 9 - tip, x + 21, FAR - 17 - tip, 2, 0.6);
  p.disc(x + 3, FAR - 12, 2.6, 0.76); p.rect(x + 5, FAR - 12, 8, 3, 0.94);
  // Otto's tray. There are fewer after half time.
  const tray = BUNS - from;
  p.rect(tray - 13, FAR - 19, 27, 3, 0.7); for (let k = 0; k < (g.half === 2 ? 2 : 5); k += 1) { p.disc(tray - 9 + k * 4.6, FAR - 21, 2.6, 0.62); p.rect(tray - 10 + k * 4.6, FAR - 23, 3, 1, 0.95); }
}
function shade(p, x, y, long, much) {
  p.shape([[x - long * 0.2, y - 1], [x - long * 0.1, y - 4], [x + long * 0.1, y - 4], [x + long * 0.2, y - 1], [x + long * 0.1, y + 3], [x - long * 0.1, y + 3]], (c, r) => p.level[r * p.width + c] * (1 - much));
  for (const [dx, dark] of [[-0.6, 0.8], [0.6, 0.8]]) for (let i = 4; i < long * 0.8; i += 1) { const w = 1 + long * 0.045; const [cx, cy] = [Math.round(x + dx * i), Math.round(y + i * 0.22)]; for (let k = -w; k <= w; k += 1) if (cx >= 0 && cx < p.width && cy + k >= 0 && cy + k < p.height) p.level[Math.round(cy + k) * p.width + cx] *= 1 - much * 0.55 * dark * (1 - i / long); }
}
/** `side` 1 is the hoop Harbour shoot at, with a chain for a net. The other's string, and coming loose. */
function hoop(p, side, from, g, front, time) {
  const x = Math.round(col(side * HOOP) - from);
  if (x < -80 || x > p.width + 80) return;
  const floor = row(0);
  const y = floor - RIM * S;
  const shake = g.nets[side > 0 ? 0 : 1];
  if (!front) {
    const [px, bx] = [x + side * 78, x + side * 24];
    shade(p, px, floor, 40, 0.4);
    limb(p, px, floor, px, y - 4, 5, 0.3); p.rect(px - 2, y - 4, 1, floor - y + 4, 0.5); p.rect(px - 6, floor - 4, 13, 5, 0.12);
    limb(p, px, y - 2, bx, y - 14, 4, 0.34); limb(p, px, y + 22, bx, y - 6, 2, 0.24);
    const board = (d, a, b, tone) => p.shape([[bx - 7 + d, y - 47 - a], [bx + 7 + d, y - 25 - a], [bx + 7 + d, y + 11 - b], [bx - 7 + d, y - 11 - b]], tone);
    board(side * 2, 0, 0, 0.2); board(0, 0, 0, (c, r) => 0.86 - (speck(c, r >> 2) > 0.9 ? 0.12 : 0));
    p.shape([[bx - 3, y - 26], [bx + 3, y - 17], [bx + 3, y - 1], [bx - 3, y - 10]], 0.15); p.shape([[bx - 1, y - 21], [bx + 1, y - 18], [bx + 1, y - 5], [bx - 1, y - 8]], 0.86);
    limb(p, bx, y - 1, x + side * 12, y, 3, 0.5);
  }
  for (let a = 0; a < 60; a += 1) { const t = (a / 60) * Math.PI * 2; if (Math.sin(t) >= 0 === front) p.rect(Math.round(x + Math.cos(t) * 14) - 1, Math.round(y + Math.sin(t) * 5), 3, 2, front ? 0.98 : 0.6); }
  if (!front) return;
  const drift = time ? Math.sin(time / 45 + side) * 0.8 : 0;
  const swing = shake * Math.sin(shake * 26) * 5 + drift;
  for (let i = 0; i <= 6; i += 1) for (const way of [1, -1]) {
    const loose = side < 0 && (i === 5 || (i === 1 && way < 0));
    for (let k = 0; k < (loose ? 11 : 24); k += 1) {
      const t = k / 24;
      const wide = 13 - t * 6 + Math.sin(t * Math.PI) * shake * 4;
      const across = -1 + ((i + way * t * 2.4 + 12) % 6) / 3;
      const at = x + across * wide + swing * t + (loose ? t * 7 : 0);
      if (side < 0 ? true : k % 3 < 2) { const [nx, ny, tone] = [at, y + 4 + k - shake * 5 * t, side < 0 ? 0.85 : k % 3 ? 1 : 0.55]; p.set(nx, ny, tone); p.set(nx + 1, ny, tone * 0.6); }
    }
  }
}
const ballAt = (p, x, y, spin) => { p.disc(x, y, 6.4, 0.04); p.disc(x, y, 5.4, 0.8); p.disc(x - 1.5, y - 1.7, 2.4, 0.97); const c = Math.cos(spin); for (let k = -5; k <= 5; k += 1) { p.set(x + k, y + (c * k * k) / 9, 0.12); p.set(x + Math.sin(spin) * 1.5 + (k * k) / 14 - 1, y + k, 0.12); } };
export const kitOf = (team) => (team ? KITS.town : { ...KITS.harbour, vest: true, trim: 0.56, shorts: 0.9 });
export function drawCourt(p, g, shift, scene, { still = false, plain = false } = {}) {
  const w = p.width;
  const from = Math.round(clamp(shift, 0, FULL - w));
  const time = still ? 0 : g.tick;
  const at = (o) => [Math.round(col(o.x) - from), Math.round(row(o.z))];
  // It gets dark during the first half, one window at a time.
  const late = clamp(g.half === 2 ? 1 : 1 - g.clock / g.seconds, 0, 1);
  const [early, night] = scene.sky;
  for (let y = 0; y < HIGH; y += 1) {
    const [a, c] = [y * FULL + from, y * w];
    if (y >= FAR - 17) p.level.set(scene.base.level.subarray(a, a + w), c);
    else for (let x = 0; x < w; x += 1) { const v = early.level[a + x]; const n = night.level[a + x]; const when = Math.abs(n - v) > 0.3 ? clamp((late - speck((a + x) % FULL >> 4, y >> 4) * 0.85) * 12, 0, 1) : late; p.level[c + x] = v + (n - v) * when; }
  }
  above(p, from, g, time);
  for (const lamp of LAMPS) {
    const x = lamp - from;
    limb(p, x, 20, x, FAR - 15, 3, 0.2); p.rect(x, 20, 1, FAR - 36, 0.4); p.rect(x - 15, 14, 30, 8, 0.15); p.rect(x - 13, 20, 26, 3, 1);
    p.glow(x, 22, 90, scene.evening === "clear" ? 0.3 : 0.42);
    if (time && scene.evening !== "rain") for (let i = 0; i < 5; i += 1) { const t = time / (22 + i * 5) + i * 2.1 + lamp; p.set(x + Math.cos(t) * (12 + i * 4) + Math.sin(t * 2.7) * 5, 26 + Math.sin(t * 1.6) * (7 + i * 2), 1); }
  }
  sitting(p, from, g, scene, time);
  const b = g.ball;
  const [bx, by] = at(b);
  if (g.ring) { const [x, y] = at(g.ring); for (const size of [38, 30]) for (let a = 0; a < 150; a += 1) { const t = (a / 150) * Math.PI * 2; p.rect(x + Math.cos(t) * size, y + Math.sin(t) * size * 0.45, 2, 1, 0.97); } }
  const things = [];
  for (const side of [-1, 1]) things.push({ z: -0.02, draw: () => hoop(p, side, from, g, false, time) }, { z: 0.02, draw: () => hoop(p, side, from, g, true, time) });
  if (!plain) {
    if (g.me && g.state !== "over") {
      const [x, y] = at(g.me);
      // The ring round your feet is your breath, just as in the soccer.
      for (let a = 0; a < 160; a += 1) { const t = (a / 160) * Math.PI * 2 - Math.PI / 2; const full = a / 160 <= g.me.breath; for (let k = 0; k < (full ? 3 : 1); k += 1) p.set(x + Math.cos(t) * (25 - k), y + Math.sin(t) * (10 - k * 0.6), full ? 1 : 0.45); }
    }
    const seen = g.players.filter((o) => !o.gone).map((o) => ({ o, x: at(o)[0], y: at(o)[1], own: player(g, o) }));
    for (const { o, x, y } of seen) shade(p, x, y, TALL * (1 - o.up * 0.25), 0.5);
    // After rain, everybody's in the ground as well.
    if (scene.evening === "rain") for (const { o, x, y, own } of seen) mirror(p, own, x, y + Math.round(o.up * S));
    for (const { o, x, y, own } of seen) things.push({ z: o.z, draw: () => { stand(p, own, x, y - Math.round(o.up * S)); breathe(p, g, o, x, y, still); } });
    shade(p, bx, by, 26 - Math.min(12, b.y * 3), 0.55);
    // Where a shot has been.
    if (!still && b.shot) { b.path = [...(b.path ?? []), [bx + from, by - b.y * S]].slice(-26); b.path.forEach(([x, y], i) => { if (i % 3 === 0) p.disc(x - from, y, 0.6 + i / 22, 0.3 + i / 60); }); } else b.path = null;
    things.push({ z: b.owner ? b.owner.z + (Math.sin(b.owner.face) < -0.86 ? -0.03 : 0.03) : b.z, draw: () => ballAt(p, bx, by - b.y * S, b.owner ? b.beat * 2 : b.spin * 2.4) });
  }
  // Mist lies over the ground and the houses, and people come out of it.
  if (scene.evening === "mist") mist(p, from, time);
  things.sort((q, r) => q.z - r.z).forEach((o) => o.draw());
  if (!plain) words(p, g, at);
}
// Everybody's drawn on their own first, then put in the picture with a dark edge round them, so six people in a crowd stay six people.
const [BOX, DEEP] = [150, 136];
const FEET = [BOX / 2, DEEP - 8];
const own = Array.from({ length: 6 }, () => new Light(BOX, DEEP));
function player(g, o) {
  const p = own[o.i];
  p.level.fill(-1);
  const b = g.ball;
  const has = b.owner === o;
  const speed = Math.min(1, Math.hypot(o.vx, o.vz) / 5.2);
  const air = o.up > 0.02;
  const foe = b.owner && b.owner.team !== o.team && Math.hypot(b.owner.x - o.x, b.owner.z - o.z) < 2.6;
  const scored = g.state === "scored" && g.by?.team === o.team;
  const proud = scored && (g.by === o || speed < 0.2);
  const face = o.shooting || air ? (Math.cos(o.face) >= 0 ? 0 : Math.PI) : o.face;
  const threw = o.let > 0 && !o.shooting && b.last === o && !b.shot && !air;
  let arms = "down";
  if (o.shooting) arms = o.near && o.air > 0.16 ? "lay" : "up";
  else if (o.let > 0 && !threw) arms = o.near ? "lay" : "follow";
  else if (threw) arms = "push";
  else if (air) arms = "up";
  else if (o.gather > 0 || o.reach > 0) arms = "hold";
  else if (has) arms = "dribble";
  else if (foe) arms = "guard";
  else if (proud) arms = "up";
  else if (b.to === o) arms = "push";
  athlete(p, ...FEET, TALL, kitOf(o.team), lookOf(o.who.name), {
    view: proud && speed < 0.3 && !air ? "front" : viewOf(face), side: Math.cos(o.face) >= 0 ? 1 : -1, run: o.run * 0.62, speed: air || speed < 0.1 ? 0 : speed,
    tuck: air ? (o.near && o.shooting ? 1 : 0.45) : 0, low: air ? 0 : o.gather > 0 ? 0.75 : o.reach > 0 ? 0.5 : foe ? 0.32 : has ? 0.12 : 0, number: o.n + 1, bounce: has && !o.shooting ? Math.sin((b.beat % 1) * Math.PI) : 0, arms,
  });
  return p;
}
function stand(p, { level }, x, y) {
  const [left, top] = [x - FEET[0], y - FEET[1]];
  for (let r = 1; r < DEEP - 1; r += 1) {
    const to = top + r;
    if (to < 0 || to >= p.height) continue;
    for (let c = 1; c < BOX - 1; c += 1) {
      const at = left + c;
      if (at < 0 || at >= p.width) continue;
      const i = r * BOX + c;
      const v = level[i];
      if (v >= 0) p.level[to * p.width + at] = v;
      else if (level[i - 1] >= 0 || level[i + 1] >= 0 || level[i - BOX] >= 0 || level[i + BOX] >= 0) p.level[to * p.width + at] = 0.035;
    }
  }
}
function mirror(p, { level }, x, y) {
  for (let r = DEEP - 6; r > 30; r -= 1) {
    const to = y + 2 + Math.round((FEET[1] - r) * 0.72);
    if (to < 0 || to >= p.height) continue;
    const much = 0.34 * (1 - (FEET[1] - r) / 110);
    const wave = Math.round(Math.sin(to * 0.8) * 0.9);
    if (much > 0) for (let c = 0; c < BOX; c += 1) { const v = level[r * BOX + c]; const at = x - FEET[0] + c + wave; if (v >= 0 && at >= 0 && at < p.width) { const i = to * p.width + at; p.level[i] += (v * 0.8 - p.level[i]) * much; } }
  }
}
function breathe(p, g, o, x, y, still) {
  if (o.breath < 0.35 && !still) { const t = (g.tick / 38 + o.i * 0.3) % 1; p.glow(x + (Math.cos(o.face) >= 0 ? 1 : -1) * (14 + t * 14), y - TALL + 12 - t * 8, 5 + t * 7, 0.3 * (1 - t)); }
}
/** What moves over the roofs: smoke, the mast's lamp, a cat, and the hands of the Town clock, which keeps the time of the match. */
function above(p, from, g, time) {
  const [cx, cy] = [CLOCK[0] - from, CLOCK[1]];
  const gone = (1 - g.clock / g.seconds) * Math.PI * 2;
  limb(p, cx, cy, cx + Math.sin(gone) * 9, cy - Math.cos(gone) * 9, 2, 0.05);
  const hour = ((g.half === 2 ? 9 : 8) + gone / 7) * (Math.PI / 6);
  limb(p, cx, cy, cx + Math.sin(hour) * 5, cy - Math.cos(hour) * 5, 2, 0.05);
  if (time) for (const [x, y] of [[218, 40], [560, 48], [905, 44]]) for (let i = 0; i < 5; i += 1) { const t = (time / 220 + i / 5 + x) % 1; p.glow(x - from + Math.sin(t * 5 + i) * 5 * t + t * 14, y - t * 26, 3 + t * 7, 0.13 * (1 - t), FAR - 17); }
}
/** Low over the ground, and thickest at the far side. */
function mist(p, from, time) {
  // In blocks of four by two, which is as fine as mist needs.
  for (let y = 58; y < 340; y += 2) {
    const deep = y < TOP ? 0.5 : 0.46 * (1 - (y - TOP) / 200);
    if (deep > 0) for (let x = -(from & 3); x < p.width; x += 4) {
      const m = deep * (0.62 + 0.38 * Math.sin((x + from) / 74 + time / 170 + y / 21) * Math.sin((x + from) / 41 - time / 230 + y / 47));
      for (let r = y; r < y + 2; r += 1) for (let c = Math.max(0, x); c < Math.min(p.width, x + 4); c += 1) { const i = r * p.width + c; p.level[i] += (0.42 - p.level[i]) * m; }
    }
  }
}
function words(p, g, at) {
  const w = p.width;
  const size = w < 600 ? 3 : 2;
  const { me } = g;
  const tag = (o, text, tone = 1) => { const [x, y] = at(o); const long = (text.length * 4 - 1) * size; const left = Math.round(clamp(x - long / 2, 5, w - long - 5)); const top = Math.max(56, Math.round(y - TALL - 16 - size * 5 - o.up * 44)); p.rect(left - 4, top - 3, long + 8, size * 5 + 6, 0.04); p.text(left, top, text, tone, size); };
  const point = (o, hollow) => { const [x, y0] = at(o); const y = y0 - TALL - 17 - o.up * 44; for (let k = -10; k <= 10; k += 1) p.set(x + k, y - 1, 0.04); for (let i = 0; i < 10; i += 1) for (let k = -9 + i; k <= 9 - i; k += 1) { if (!hollow || i < 2 || Math.abs(k) >= 7 - i) p.set(x + k, y + i, 1); } };
  if (g.state === "scored" && g.by) tag(g.by, `${g.by.who.name.toUpperCase()} ${g.points}`);
  if (!me || (g.state !== "play" && g.state !== "ready" && g.state !== "scored")) return;
  const [x] = at(me);
  // How that shot was let go, once it's gone. There's nothing to watch while you're in the air except yourself.
  const t = g.timing;
  if (t && g.state !== "scored") tag(t.who, t.how === "early" ? "TOO SOON" : t.how === "late" ? "TOO LATE" : t.near ? "WELL COVERED" : t.how === "right" ? "JUST RIGHT" : "GOOD");
  if (x < 5 || x > w - 5) { const s = x < 5 ? 1 : -1; const [ex, y] = [s > 0 ? 5 : w - 6, clamp(at(me)[1] - 40, 80, HIGH - 26)]; for (let i = 0; i < 12; i += 1) p.rect(ex + s * i, y - i, 1, i * 2 + 1, 1); }
  else if (!me.shooting && t?.who !== me && !(g.state === "scored" && g.by === me)) tag(me, me.who.name.toUpperCase());
  if (g.target && !me.shooting) point(g.target, false);
  else if (g.next && g.state === "play" && Math.abs(at(g.next)[0] - x) > 40) point(g.next, true);
}
/** All six in front of the wall. `kind` is "before", "tea" or "after", and `won` the side that did. */
export function drawPhoto(p, scene, kind, won, time = 0) {
  const w = p.width;
  const narrow = w < 600;
  const middle = narrow ? w / 2 : 222;
  const g = { tick: time, state: "photo", ball: { x: 0, z: 0, y: 0 }, players: [], nets: [0, 0], me: null, half: kind === "before" ? 1 : 2, clock: kind === "before" ? 1 : 0, seconds: 1 };
  drawCourt(p, g, narrow ? 312 : 180, scene, { plain: true, still: !time });
  const squad = (team, y, gap, tall) => ["Eli Joan Finlay", "Vera Otto Sid"][team].split(" ").forEach((name, n) => {
    const x = middle + (n - 1) * gap + (y < 330 ? gap / 2 : 0) - gap / 4;
    const happy = kind === "after" && won === team;
    shade(p, x, y, tall * 0.7, 0.45);
    athlete(p, x, y, tall, kitOf(team), lookOf(name), { view: "front", sway: time ? Math.sin(time / 50 + n * 1.7 + team) * 0.25 : 0, arms: kind === "tea" ? "cup" : happy ? (n % 2 ? "up" : "hips") : kind === "before" && n === 1 && y > 330 ? "hold" : n % 2 ? "hips" : "down", up: happy && time ? Math.max(0, Math.sin(time / 9 + n)) * 7 : 0 });
    if (kind === "before" && n === 1 && y > 330) ballAt(p, x, y - tall * 0.45, 0.6);
  });
  const front = won === 1 ? 1 : 0;
  squad(1 - front, 284, narrow ? 112 : 124, 142);
  squad(front, 398, narrow ? 112 : 124, 158);
}
/** Hung over the court: both sides, the score, the time left and which half it is. */
export function drawBoard(p, g) {
  const narrow = p.width < 600;
  const [name, plate, clock, high] = [narrow ? 92 : 124, 46, 92, 42];
  const left = Math.round(p.width / 2 - name - plate - clock / 2);
  const top = 5;
  const long = (name + plate) * 2 + clock;
  p.rect(left - 3, top - 3, long + 6, high + 6, 0.03); p.rect(left - 3, top - 3, long + 6, 1, 0.5);
  const write = (text, x, wide, y, tone, size) => p.text(Math.round(x + (wide - (text.length * 4 - 1) * size) / 2), y, text, tone, size);
  p.rect(left, top, name, high, 0.93); for (let i = 0; i * 12 < name; i += 1) p.rect(left + i * 12, top + high - 7, Math.min(6, name - i * 12), 7, 0.5);
  write("HARBOUR", left, name, top + 11, 0.05, 3);
  const right = left + name + plate * 2 + clock;
  p.rect(right, top, name, high, 0.12); p.rect(right, top + high - 7, name, 3, 0.8); write("TOWN", right, name, top + 11, 0.97, 3);
  for (const team of [0, 1]) {
    const x = left + name + team * (plate + clock);
    const fresh = g.state === "scored" && g.by?.team === team;
    p.rect(x, top, plate, high, 0.03); p.rect(x + 2, top + 2, plate - 4, high - 4, fresh ? 1 : 0.24); p.rect(x + 2, top + high / 2, plate - 4, 1, fresh ? 0.8 : 0.12);
    write(String(g.score[team]), x, plate, top + 9, fresh ? 0.03 : 1, 5);
  }
  const x = left + name + plate;
  p.rect(x, top, clock, high, 0.05);
  if (g.golden) { write("NEXT", x, clock, top + 6, 1, 3); write("BASKET WINS", x, clock, top + 28, 0.85, 2); return; }
  const seconds = Math.ceil(g.clock);
  const from = x + Math.round((clock - 60) / 2);
  p.text(from, top + 4, String(Math.floor(seconds / 60)), 1, 5); p.rect(from + 18, top + 10, 4, 4, 1); p.rect(from + 18, top + 20, 4, 4, 1); p.text(from + 25, top + 4, String(seconds % 60).padStart(2, "0"), 1, 5);
  write(g.half === 1 ? "1ST HALF" : "2ND HALF", x, clock, top + 31, 0.75, 2);
}
