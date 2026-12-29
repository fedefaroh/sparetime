// The whole sports ground from the hill above it. A place stays dark until its sport can be played. No React.
import { limb, speck } from "./sports-ground-people.js";
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const [WIDE, HIGH] = [640, 366];
const [HORIZON, F, DROP, LAND] = [-99, 600, 85000, 60];
const spot = (x, d) => [WIDE / 2 + (x * F) / d, HORIZON + DROP / d, F / d]; // column, row, pixels to a metre
const TRACK = { x: -62, d: 268, half: 36, r: 36 };
const FIELD = { x: 88, d: 285, w: 45, h: 23 };
const COURT = { x: 40, d: 213, w: 19, h: 11 };
const DIAMOND = { x: -17, d: 187, r: 37 }; // home, and how far it is to the hay
const BARN = [-64, 212];
const HOLE = [[140, 338], [154, 362], [128, 388], [84, 398], [40, 422]];
const HOUSE = [0, 345];
const oval = (x, d) => Math.hypot(Math.max(0, Math.abs(x - TRACK.x) - TRACK.half), d - TRACK.d);
/** How far from home, or Infinity where it isn't the field: foul ground is as deep as the bales the neighbours sit on. */
const diamond = (x, d) => { const [a, b] = [Math.abs(x - DIAMOND.x), d - DIAMOND.d]; return b > a - 7 ? Math.hypot(a, b) : Infinity; };
function fairway(x, d) {
  let least = Infinity;
  for (let i = 1; i < HOLE.length; i += 1) {
    const [[ax, ad], [bx, bd]] = [HOLE[i - 1], HOLE[i]];
    const t = clamp(((x - ax) * (bx - ax) + (d - ad) * (bd - ad)) / ((bx - ax) ** 2 + (bd - ad) ** 2));
    least = Math.min(least, Math.hypot(x - ax - (bx - ax) * t, d - ad - (bd - ad) * t));
  }
  return least;
}
const place = (px, py) => { const d = DROP / Math.max(1, py + 0.5 - HORIZON); return [((px + 0.5 - WIDE / 2) * d) / F, d]; };
/** What can be played at a pixel: the pitch, the goal at its right-hand end for penalties, the court, the baseball field, the football field, the golf course, the track, the clubhouse for The Cup, or null. */
export function sportAt(px, py) {
  if (py <= LAND) return null;
  const [hx, hy, m] = spot(...HOUSE);
  if (Math.abs(px - hx) < 22 * m && py > hy - 15 * m && py < hy + 2 * m) return "cup";
  const [x, d] = place(px, py);
  if (diamond(x, d) < DIAMOND.r + 2) return "baseball";
  if (Math.abs(x - COURT.x) < COURT.w + 4 && Math.abs(d - COURT.d) < COURT.h + 2) return "basketball";
  if (Math.abs(x - FIELD.x) < FIELD.w + 1 && Math.abs(d - FIELD.d) < FIELD.h + 2) return "football";
  if (fairway(x, d) < 15) return "golf";
  const o = oval(x, d);
  if (o > TRACK.r - 11 && o < TRACK.r + 1) return "track";
  if (Math.abs(x - TRACK.x) >= 35 || Math.abs(d - TRACK.d) >= 22) return null;
  return x - TRACK.x > 18 ? "penalties" : "soccer";
}
const LAMPS = { soccer: [[-97, 246], [-27, 246], [-97, 292], [-27, 292]], football: [[40, 260], [136, 260], [40, 312], [136, 312]], basketball: [[18, 213], [62, 213]], golf: [[52, 424], [96, 380], [144, 372], [122, 338]], track: [[-134, 246], [10, 246], [-134, 292], [10, 292]], baseball: [[-45, 214], [11, 214], [-35, 188], [1, 188]] };
const GOAL_LAMPS = LAMPS.soccer.filter(([x]) => x === -27);
const litBy = (chosen) => (chosen === "penalties" ? GOAL_LAMPS : LAMPS[chosen] ?? []);
const trees = Array.from({ length: 150 }, (_, i) => [(speck(i, 1) - 0.5) * 800, 250 + speck(i, 2) * 265, 7 + speck(i, 3) * 8]).filter(([x, d]) => oval(x, d) > 52 && fairway(x, d) > 19 && !(Math.abs(x - FIELD.x) < 66 && Math.abs(d - FIELD.d) < 40) && !(Math.abs(x - COURT.x) < 40 && d < 250) && !(Math.abs(x) < 34 && Math.abs(d - 345) < 22) && !(d < 330 && Math.abs(x) < 150)).sort((a, b) => b[1] - a[1]);
const drawn = new Map(); // the ground without anybody on it, once for each way it can be lit
function base(p, chosen) {
  p.rect(0, 0, WIDE, LAND + 4, (x, y) => 0.09 + y * 0.0036 + Math.max(0, 0.13 * Math.exp(-((x - 150) ** 2) / 60000) * (y / 70)) + speck(x, y) * 0.012);
  for (let i = 0; i < 120; i += 1) p.set(speck(i, 1) * WIDE, speck(i, 2) * 44, 0.28 + speck(i, 3) * 0.55);
  for (const [low, tall, long, tone, seed] of [[42, 24, 140, 0.13, 2], [54, 13, 74, 0.09, 6]]) for (let x = 0; x < WIDE; x += 1) { const top = low - (Math.sin(x / long + seed) * 0.6 + Math.sin((x / long) * 2.7 + seed) * 0.4) * tall * 0.6; p.rect(x, top - speck(x, seed) * 2, 1, LAND + 4 - top, tone); }
  limb(p, 118, 8, 118, 34, 1, 0.3); p.glow(118, 7, 7, 0.5); p.set(118, 7, 1);
  const lamps = litBy(chosen);
  p.rect(0, LAND, WIDE, HIGH, (px, py) => {
    const [x, d] = place(px, py);
    const metre = F / d;
    const thin = 0.45 / metre;
    const o = oval(x, d);
    let light = 0.92;
    for (const [lx, ld] of lamps) light += 0.72 * Math.exp(-((x - lx) ** 2 + (d - ld) ** 2) / 620);
    let tone = 0.16 + clamp((d - 200) / 330) * -0.04 + (speck(px, py) - 0.5) * 0.05 + (speck(px >> 3, py >> 2) - 0.5) * 0.03;
    const way = fairway(x, d);
    if (way < 11) tone = 0.31 + (Math.floor(d / 9) % 2) * 0.03;
    const [gx, gd] = HOLE.at(-1);
    if (Math.hypot(x - gx, d - gd) < 13) tone = 0.46;
    for (const [bx, bd] of [[60, 418], [106, 412], [22, 408]]) if (Math.hypot(x - bx, (d - bd) * 0.8) < 6) tone = 0.72;
    if (o < TRACK.r) {
      tone = o > TRACK.r - 10 ? 0.4 : 0.27;
      if (o > TRACK.r - 10) for (let lane = 0; lane <= 4; lane += 1) if (Math.abs(o - TRACK.r + lane * 2.5) < Math.max(0.12, thin * (d > TRACK.d ? 0.6 : 0.8))) tone = 0.72;
      if (o > TRACK.r - 10 && d < TRACK.d && Math.abs(x - TRACK.x - 26) < Math.max(0.3, thin)) tone = 0.95;
      const [sx, sd] = [Math.abs(x - TRACK.x), Math.abs(d - TRACK.d)];
      if (sx < 33 && sd < 21) {
        tone = 0.3 + (Math.floor((sx * Math.sign(x - TRACK.x) + 33) / 6) % 2) * 0.05;
        if (sx > 33 - thin * 2 || sd > 21 - thin * 2.6 || sx < thin || Math.abs(Math.hypot(sx, sd) - 6) < thin * 1.4 || (Math.abs(sx - 23) < thin && sd < 12) || (Math.abs(sd - 12) < thin * 1.6 && sx > 23)) tone = 0.8;
      }
    }
    const [fx, fd] = [x - FIELD.x, Math.abs(d - FIELD.d)];
    if (Math.abs(fx) < FIELD.w && fd < FIELD.h) {
      tone = Math.abs(fx) > FIELD.w - 9 ? 0.2 + (Math.floor((fx + fd * Math.sign(fx) + 90) / 2.4) % 2) * 0.17 : 0.3;
      if (fd > FIELD.h - thin * 3 || Math.abs(fx) > FIELD.w - thin * 2 || (Math.abs(fx) < FIELD.w - 8 && Math.abs(((fx + 100) % 8.2) - 4.1) < thin)) tone = 0.82;
    }
    const r = diamond(x, d);
    if (r < DIAMOND.r) {
      const [bx, bd] = [Math.abs(x - DIAMOND.x), d - DIAMOND.d];
      tone = 0.25 + (Math.floor((x + d * 0.4) / 5) % 2) * 0.045; // mown up and down
      const out = Math.abs(bx + Math.abs(bd - 13) - 13); // from the line between one base and the next
      const back = Math.hypot(bx, bd - 13);
      if (out < 2 || r < 4.4 || back < 2.4 || (back > 14.6 && back < 18 && bd > 9 && bd > bx - 1)) tone = 0.47 + (speck(px, py) - 0.5) * 0.05;
      if (bd > 0 && Math.abs(bx - bd) < Math.max(0.3, thin)) tone = 0.92;
      for (const [ex, ed] of [[0, 0], [13, 13], [0, 26]]) if (Math.abs(bx - ex) < 0.8 && Math.abs(bd - ed) < 0.9) tone = 1;
    }
    const [cx, cd] = [x - COURT.x, Math.abs(d - COURT.d)];
    if (Math.abs(cx) < COURT.w && cd < COURT.h) {
      tone = 0.44;
      if (Math.abs(cx) > COURT.w - 0.6 || cd > COURT.h - 0.7 || Math.abs(cx) < 0.35 || Math.abs(Math.hypot(cx, cd) - 3) < 0.4 || Math.abs(Math.hypot(COURT.w - 1.5 - Math.abs(cx), cd) - 8.6) < 0.4) tone = 0.88;
      else if (Math.abs(cx) > COURT.w - 8 && cd < 3.2) tone = 0.58;
    }
    return tone * light;
  });
  // The clubhouse.
  const [hx, hy, m] = spot(...HOUSE);
  p.rect(hx - 20 * m, hy - 9 * m, 40 * m, 9 * m, 0.2); p.shape([[hx - 22 * m, hy - 9 * m], [hx + 22 * m, hy - 9 * m], [hx + 17 * m, hy - 14 * m], [hx - 17 * m, hy - 14 * m]], 0.12);
  for (let i = 0; i < 5; i += 1) p.rect(hx - 16 * m + i * 7 * m, hy - 6.5 * m, 3.6 * m, 3.4 * m, 0.92);
  p.glow(hx, hy, 34, 0.13);
  if (chosen === "cup") { p.glow(hx, hy - 4 * m, 62, 0.42); for (let i = 0; i < 5; i += 1) p.rect(hx - 16 * m + i * 7 * m, hy - 6.5 * m, 3.6 * m, 3.4 * m, 1); } // somebody's put all the lamps on
  for (const [x, d, tall] of trees) { const [c, r, s] = spot(x, d); if (c < -20 || c > WIDE + 20) continue; const h = tall * s; for (let k = 0; k < h; k += 1) { const w = (k / h) * h * 0.24 * (0.75 + speck(k, x) * 0.5); p.rect(c - w, r - h + k, w * 2 + 1, 1, 0.045 + speck(k >> 1, x) * 0.05); } }
  // Hill Farms' barn with its doors open, and the hay bales round the outfield.
  { const [bx, by, bs] = spot(...BARN); p.rect(bx - 7 * bs, by - 6 * bs, 14 * bs, 6 * bs, (x) => 0.17 + speck(x) * 0.05); p.shape([[bx - 8 * bs, by - 6 * bs], [bx - 5 * bs, by - 9.4 * bs], [bx, by - 11 * bs], [bx + 5 * bs, by - 9.4 * bs], [bx + 8 * bs, by - 6 * bs]], 0.11); p.rect(bx - 2 * bs, by - 4 * bs, 4 * bs, 4 * bs, chosen === "baseball" ? 1 : 0.62); p.rect(bx - 0.8 * bs, by - 8 * bs, 1.6 * bs, 1.5 * bs, chosen === "baseball" ? 0.9 : 0.4); if (chosen === "baseball") p.glow(bx, by - 2 * bs, 20, 0.3); }
  for (let i = 0; i <= 24; i += 1) { const a = Math.PI * (0.25 + (i / 24) * 0.5); const [c, r, s] = spot(DIAMOND.x + Math.cos(a) * DIAMOND.r, DIAMOND.d + Math.sin(a) * DIAMOND.r); p.rect(c - 1.05 * s, r - 1.7 * s, 2.1 * s - 1, 1.7 * s, chosen === "baseball" ? 0.52 : 0.34); p.rect(c - 1.05 * s, r - 1.7 * s, 2.1 * s - 1, 1, chosen === "baseball" ? 0.8 : 0.5); }
  // Goals, posts, hoops and the flag.
  for (const side of [-1, 1]) { const at = (z, up) => { const [c, r, s] = spot(TRACK.x + side * 33, TRACK.d + z); return [c, r - up * s]; }; limb(p, ...at(-5, 0), ...at(-5, 4), 1, 0.95); limb(p, ...at(5, 0), ...at(5, 4), 1, 0.95); limb(p, ...at(-5, 4), ...at(5, 4), 1, 0.95); }
  for (const side of [-1, 1]) { const [c, , s] = spot(FIELD.x + side * FIELD.w, FIELD.d); const [, r] = spot(0, FIELD.d); limb(p, c, r, c, r - 4 * s, 1, 0.9); const [a, ar] = spot(FIELD.x + side * FIELD.w, FIELD.d - 4); const [b, br] = spot(FIELD.x + side * FIELD.w, FIELD.d + 4); limb(p, a, ar - 4 * s, b, br - 4 * s, 1, 0.95); limb(p, a, ar - 4 * s, a, ar - 13 * s, 1, 0.95); limb(p, b, br - 4 * s, b, br - 13 * s, 1, 0.95); }
  for (const side of [-1, 1]) { const [c, r, s] = spot(COURT.x + side * (COURT.w + 1), COURT.d); limb(p, c, r, c, r - 5 * s, 1, 0.3); p.rect(c - side * 2 * s - 1, r - 7 * s, 2, 3 * s, 0.95); limb(p, c, r - 5 * s, c - side * 2.5 * s, r - 5 * s, 1, 0.6); }
  const [gx, gy, gs] = spot(...HOLE.at(-1)); limb(p, gx, gy, gx, gy - 14 * gs, 1, 0.9); p.shape([[gx + 1, gy - 14 * gs], [gx + 8, gy - 12 * gs], [gx + 1, gy - 9 * gs]], 0.95);
}
/** The ground in the evening, with whoever's out on it. `chosen` is what has its floodlights on: "soccer", "basketball", "football", "golf", "track", "baseball", "penalties", "cup" or null. */
export function drawGround(p, chosen, tick = 0) {
  if (!drawn.has(chosen)) {
    base(p, chosen);
    drawn.set(chosen, p.level.slice());
  } else p.level.set(drawn.get(chosen));
  const dot = (x, d, tone, stride = 0) => { const [c, r, s] = spot(x, d); const h = Math.max(4, 3 * s); p.rect(c - 1, r - h, 2, h * 0.65, tone); p.rect(c - 1, r - h - 2, 2, 2, 0.75); p.rect(c - 1 + (Math.sin(stride) > 0 ? 1 : 0), r - h * 0.35, 1, h * 0.35, 0.08); };
  // A kickabout on the pitch, people running round it, and a few along the rail.
  for (let i = 0; i < 10; i += 1) dot(TRACK.x + (speck(i, 21) - 0.5) * 54 + Math.sin(tick / 90 + i * 2) * 4, TRACK.d + (speck(i, 22) - 0.5) * 34 + Math.cos(tick / 70 + i) * 3, i % 2 ? 0.95 : 0.06, tick / 5 + i);
  for (let i = 0; i < 5; i += 1) { const lane = TRACK.r - 1.4 - i * 1.9; const long = 4 * TRACK.half + 2 * Math.PI * lane; let s = (tick * (0.13 + i * 0.004) + i * 5 + 60) % long; let [x, d] = [0, 0]; const h = TRACK.half; if (s < 2 * h) [x, d] = [-h + s, -lane]; else if ((s -= 2 * h) < Math.PI * lane) [x, d] = [h + Math.sin(s / lane) * lane, -Math.cos(s / lane) * lane]; else if ((s -= Math.PI * lane) < 2 * h) [x, d] = [h - s, lane]; else { s -= 2 * h; [x, d] = [-h - Math.sin(s / lane) * lane, Math.cos(s / lane) * lane]; } dot(TRACK.x + x, TRACK.d + d, i % 2 ? 0.95 : 0.12, tick / 3 + i); }
  for (let i = 0; i < 26; i += 1) dot(-134 + speck(i, 41) * 40 + (i > 12 ? 100 : 0), 228 - speck(i, 42) * 4, 0.1 + speck(i, 43) * 0.5);
  // Three a side on the court, the ball going up now and then, and a few sitting along the wall.
  for (let i = 0; i < 6; i += 1) dot(COURT.x + Math.sin(tick / 160) * 9 + (speck(i, 31) - 0.5) * 13 + Math.sin(tick / 50 + i * 2) * 2, COURT.d + (speck(i, 32) - 0.5) * 15 + Math.cos(tick / 60 + i) * 1.5, i % 2 ? 0.97 : 0.05, tick / 5 + i);
  const [bx, by, bs] = spot(COURT.x + Math.sin(tick / 160) * 9 + Math.sin(tick / 45) * 4, COURT.d);
  p.rect(bx, by - (2 + Math.abs(Math.sin(tick / 30)) * 6) * bs, 2, 2, 1);
  for (let i = 0; i < 9; i += 1) dot(COURT.x - 16 + i * 4 + speck(i, 33) * 2, COURT.d + COURT.h + 3, 0.12 + speck(i, 34) * 0.5);
  // Five a side on the football field: two lines meeting, a throw going up, and people along the far side.
  const down = FIELD.x + Math.sin(tick / 420) * 22;
  for (let i = 0; i < 10; i += 1) dot(down + (i % 2 ? 1 : -1) * (i < 6 ? 2.2 : 9) + Math.sin(tick / 60 + i * 2) * 2.4, FIELD.d + (Math.floor(i / 2) - 2) * 7 + Math.cos(tick / 75 + i) * 2, i % 2 ? 0.05 : 0.97, tick / 5 + i);
  const up = (tick % 260) / 70;
  if (up < 1) { const [c, r, s] = spot(down - 10 + up * 26, FIELD.d + 6 - up * 10); p.rect(c, r - (2 + up * (1 - up) * 34) * s, 2, 2, 1); }
  for (let i = 0; i < 18; i += 1) dot(FIELD.x - 34 + i * 4 + speck(i, 35) * 2, FIELD.d + FIELD.h + 4, 0.12 + speck(i, 36) * 0.5);
  // Seven a side at Hill Farms: one pitching, one waiting to hit it, the rest out in the field, and people on the bales either side.
  for (const [i, [x, d]] of [[0, 13], [12, 17], [5, 26], [-11, 18], [-14, 33], [13, 33]].entries()) dot(DIAMOND.x + x + Math.sin(tick / 80 + i * 2) * (i ? 1.6 : 0.2), DIAMOND.d + d + Math.cos(tick / 95 + i) * (i ? 1.2 : 0), 0.06, i ? tick / 9 + i : 0);
  dot(DIAMOND.x - 1.6, DIAMOND.d, 0.97);
  const pitch = (tick % 300) / 300; // in it comes, and out it goes
  if (pitch < 0.42) { const [c, r, s] = pitch < 0.12 ? spot(DIAMOND.x, DIAMOND.d + 12 - (pitch / 0.12) * 12) : spot(DIAMOND.x + (pitch - 0.12) * 40, DIAMOND.d + (pitch - 0.12) * 104); p.rect(c, r - (2 + (pitch < 0.12 ? 0 : Math.sin(((pitch - 0.12) / 0.3) * Math.PI) * 16)) * s, 2, 2, 1); }
  for (let i = 0; i < 8; i += 1) { const side = i % 2 ? 1 : -1; const z = 3 + (i >> 1) * 6; dot(DIAMOND.x + side * (z + 5), DIAMOND.d + z, 0.15 + speck(i, 37) * 0.5); }
  // Two and two walking up the golf course behind the clubhouse, stopping now and then for somebody to hit one.
  const walk = (tick / 1500) % 1;
  const along = (t) => { const at = clamp(t, 0, 0.999) * (HOLE.length - 1); const [a, b] = [HOLE[Math.floor(at)], HOLE[Math.floor(at) + 1]]; return [a[0] + (b[0] - a[0]) * (at % 1), a[1] + (b[1] - a[1]) * (at % 1)]; };
  for (let i = 0; i < 4; i += 1) { const [x, d] = along(walk - i * 0.022); dot(x + (i % 2) * 3, d + (i > 1 ? 5 : 0), i > 1 ? 0.05 : 0.97, tick / 7 + i); }
  const lit = litBy(chosen);
  for (const list of Object.values(LAMPS)) {
    for (const lamp of list) {
      const [c, r, s] = spot(...lamp);
      const tall = (list === LAMPS.golf ? 9 : list === LAMPS.basketball ? 13 : 19) * s;
      const on = lit.includes(lamp);
      limb(p, c, r, c, r - tall, 1, 0.3);
      p.rect(c - 3, r - tall - 2, 7, 3, on ? 1 : 0.3);
      if (on) p.glow(c, r - tall, list === LAMPS.golf ? 13 : 24, 0.5);
    }
  }
}
