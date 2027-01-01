// How somebody stands, walks, holds a gun and falls over, as a set of joints. No drawing. Theirs is a space with x to their right, y up and z behind them.
const { PI, abs, cos, exp, hypot, max, min, sin, sqrt } = Math;
export const THIGH = 0.43, SHIN = 0.42, ANKLE = 0.07, UPPER = 0.275, FORE = 0.27, HIP = 0.86, NECK = 0.6;
const TAU = PI * 2, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const add = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const unit = (a) => { const n = hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Where the joint between two bones goes, and where the end of them gets to: as near `to` as they'll stretch, bending towards `pole`. */
export function reach(from, to, long, short, pole) {
  const way = sub(to, from), far = clamp(hypot(...way), abs(long - short) + 0.02, long + short - 0.004), d = unit(way), along = (long * long - short * short + far * far) / (2 * far), out = sqrt(max(0, long * long - along * along));
  const p = sub(pole, from), on = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], side = unit([p[0] - d[0] * on, p[1] - d[1] * on, p[2] - d[2] * on]);
  return { mid: add(add(from, d, along), side, out), end: add(from, d, far) };
}

/** What each of them remembers between one picture and the next. */
export const createBody = (seed = 0) => ({ seed, x: null, z: 0, yaw: 0, vx: 0, vz: 0, go: 0, run: 0, phase: seed % 1, shuffle: 0, ready: 0, aim: 0, pitch: 0, knock: [0, 0], swing: [0, 0], was: 0, mag: 99, load: 0, kick: 0, fall: null });

/**
 * Their joints now, in their own space. `one` is them in the rules, `w` the night, `hold` how they hold what they've got: "long", "short" or "lamp".
 * It moves `m` on by `dt`, and nothing in the rules.
 */
export function stand(m, one, w, dt, { wide = 1, hold = "long", calm = false } = {}) {
  const S = sin(one.yaw), C = cos(one.yaw), quick = (k) => 1 - exp(-dt * k);
  // How they're really moving, so their feet stay where they're put.
  if (m.x === null || hypot(one.x - m.x, one.z - m.z) > 1.2) Object.assign(m, { x: one.x, z: one.z, yaw: one.yaw });
  const gone = [one.x - m.x, one.z - m.z], far = hypot(...gone), turned = Math.atan2(sin(one.yaw - m.yaw), cos(one.yaw - m.yaw)); Object.assign(m, { x: one.x, z: one.z, yaw: one.yaw });
  const speed = dt > 0 ? far / dt : 0;
  if (dt > 0) { const [vx, vz] = far > 1e-5 ? [(gone[0] * C - gone[1] * S) / dt, (gone[0] * S + gone[1] * C) / dt] : [0, 0]; m.vx += (vx - m.vx) * quick(11); m.vz += (vz - m.vz) * quick(11); }
  m.go += ((speed > 0.15 ? 1 : 0) - m.go) * quick(9); m.run += (clamp((speed - 2) / 2) - m.run) * quick(6); m.shuffle += (clamp(abs(turned) / max(dt, 1e-3) / 2.2) * (1 - m.go) - m.shuffle) * quick(8);
  const low = 1 - one.tall, stride = mix(1.3, 2.35, m.run) * (1 - low * 0.35), duty = mix(0.62, 0.42, m.run); m.phase = (m.phase + far / stride + abs(turned) * 0.28 * (1 - m.go)) % 1;
  const v = hypot(m.vx, m.vz), way = v > 0.05 ? [m.vx / v, m.vz / v] : [0, -1], go = m.go, t = w.time;
  // Ready for trouble, and then aiming.
  const wants = one.state === "calm" ? 0 : 1, aims = one.state === "fight" || one.hp === undefined ? (m.run > 0.5 && !one.flash ? 0.35 : 1) : 0;
  m.ready += (wants - m.ready) * quick(6); m.aim += (aims * wants - m.aim) * quick(9);
  const you = one.seen && !one.foe ? clamp(Math.atan2((w.eye ?? 1.6) - (one.y ?? 0) - 1.35 + low * 0.5, max(1, hypot(w.x - one.x, w.z - one.z))), -0.7, 0.7) : 0; m.pitch += (you - m.pitch) * quick(7);
  if (one.mag > m.mag && m.mag < 90) m.load = 1.15; m.mag = one.mag ?? 0; m.load = max(0, m.load - dt); m.kick = max(0, m.kick - dt * 8); if (one.flash > 0.95) m.kick = 1;
  // Being hit: knocked the way the shot was going, and back again.
  if (one.hurt > m.was + 0.2) { const a = Math.atan2(one.x - w.x, one.z - w.z) - one.yaw, much = one.hurt * 5.4; m.swing[0] += cos(a) * much; m.swing[1] += -sin(a) * much + sin(m.seed * 7 + t * 9) * 1.6; } m.was = one.hurt;
  for (const k of [0, 1]) { const h = min(dt, 0.03); m.swing[k] += (-m.knock[k] * 92 - m.swing[k] * 11) * h; m.knock[k] = clamp(m.knock[k] + m.swing[k] * h, -0.75, 0.75); }
  const breath = calm ? 0 : sin(t * (1.5 + m.run) + m.seed * 5), idle = calm ? 0 : sin(t * 0.55 + m.seed * 3) * (1 - go) * (1 - m.aim * 0.7);

  const hips = [idle * 0.025 + m.knock[1] * -0.1, HIP - low * 0.49 - go * mix(0.015, 0.07, m.run) - m.aim * 0.03 * (1 - low) + cos(m.phase * TAU * 2) * mix(0.014, 0.038, m.run) * go, low * 0.1 + m.knock[0] * 0.12];
  const foot = (s) => { // s is -1 on the left and 1 on the right
    const p = (m.phase + (s > 0 ? 0.5 : 0)) % 1, still = [s * (0.115 + m.aim * 0.035) * wide, ANKLE, s * (0.05 + m.aim * 0.11) + 0.02], under = [s * 0.085 * wide, ANKLE, 0.02];
    if (low > 0.02) { const k = clamp(low * 1.2); still[2] = mix(still[2], s > 0 ? 0.3 : -0.2, k); still[0] = mix(still[0], s * 0.15, k); still[1] += (s > 0 ? 0.05 : 0) * k; }
    const on = p < duty, q = on ? p / duty : (p - duty) / (1 - duty), along = (on ? 0.5 - q : -0.5 + q * q * (3 - 2 * q)) * duty * stride, up = on ? 0 : sin(q * PI) * mix(0.1, 0.27, m.run);
    const step = [under[0] + way[0] * along, under[1] + up + (on && q > 0.75 ? (q - 0.75) * 0.2 : 0), under[2] + way[1] * along], to = between(still, step, go); to[1] += m.shuffle * (on ? 0 : sin(q * PI) * 0.05);
    return { to, roll: go * (on ? (q > 0.7 ? -(q - 0.7) * 2.2 : q < 0.15 ? (0.15 - q) * 2 : 0) : -0.5 * (1 - q) + 0.25 * q) };
  };
  const feet = [foot(-1), foot(1)], turn = sin(m.phase * TAU) * 0.13 * go * (1 - m.aim * 0.6), fwd = low * 0.5 + m.aim * 0.1 + go * mix(0.05, 0.2, m.run) * -way[1] - m.knock[0] + breath * 0.008, over = -go * 0.06 * way[0] + m.knock[1] + idle * 0.02;
  const up = unit([sin(over), cos(over) * cos(fwd), -sin(fwd)]), side = unit([cos(turn), 0, sin(turn)]), right = unit(sub(side, [up[0] * (side[0] * up[0] + side[1] * up[1] + side[2] * up[2]), up[1] * (side[0] * up[0] + side[2] * up[2]), up[2] * (side[0] * up[0] + side[2] * up[2])])), back = cross(right, up);
  const on = (x, y, z) => add(add(add(hips, right, x), up, y), back, z), hipSide = unit([cos(turn), 0, -sin(turn)]);
  const legs = [-1, 1].map((s, k) => { const h = add(hips, hipSide, s * 0.1 * wide), { to, roll } = feet[k], { mid, end } = reach(h, to, THIGH, SHIN, [h[0] + s * (0.08 + low * 0.3), h[1] - 0.25 + low * 0.5, h[2] - 1]); return { hip: h, knee: mid, foot: end, roll }; });
  // The gun, and the hands that go to it.
  const ready = m.ready * (1 - m.aim), still = 1 - m.ready, sway = go * sin(m.phase * TAU) * 0.02, pick = (a, b, c) => a * still + b * ready + c * m.aim, short = hold !== "long", tip = m.load > 0 ? sin(clamp(m.load / 1.15) * PI) : 0;
  const grip = on(pick(short ? 0.24 : 0.15, 0.15, 0.085) + sway, pick(short ? 0.06 : 0.2, 0.32, 0.47) + breath * 0.004 - tip * 0.07, pick(short ? -0.02 : -0.17, -0.25, -0.27) + m.kick * 0.035);
  const level = unit([pick(short ? 0.02 : -0.8, -0.12, 0) - m.knock[1] * 0.5, pick(short ? -1 : -0.5, -0.34, sin(m.pitch)) - tip * 0.35 + m.kick * 0.05, pick(short ? -0.25 : -0.5, -0.92, -cos(m.pitch))]);
  const shoulders = [-1, 1].map((s) => on(s * 0.2 * wide, 0.53 + breath * 0.003, 0)), holdAt = add(add(grip, level, hold === "long" ? 0.33 : 0.02), [-0.03, -0.01, 0]), belt = on(-0.17, 0.06, -0.12), sore = clamp(hypot(...m.knock) * 2.4 - 0.25);
  const lamp = on(-0.26, 0.5, -0.36); let left = hold === "lamp" ? lamp : hold === "short" && still > 0.5 ? on(-0.24 * wide, 0.02, 0.02 - sin(m.phase * TAU) * 0.2 * go) : between(holdAt, belt, tip); left = between(left, on(0.04, 0.3, -0.17), sore * (hold === "lamp" ? 0 : 1));
  const arms = [[shoulders[0], left, [-0.55, 0.05, 0.2]], [shoulders[1], add(grip, [0, -0.04, 0.03]), [0.5, 0, 0.25]]].map(([at, to, pole]) => { const { mid, end } = reach(at, to, UPPER, FORE, add(at, [pole[0], pole[1] - 0.5, pole[2]])); return { shoulder: at, elbow: mid, hand: end }; });
  const look = one.state === "calm" && !calm ? sin(t * 0.5 + m.seed * 2.1) * 0.55 + sin(t * 0.23 + m.seed) * 0.25 : -turn, nod = m.aim * 0.1 + m.knock[0] * 0.5;
  return { hips, up, right, legs, arms, neck: on(0, NECK, 0), head: { up: unit([-over * 0.2, cos(nod), -sin(nod) + low * -0.05]), side: [cos(look), 0, -sin(look)] }, gun: { at: grip, way: level }, muzzle: m.kick };
}

// Falling. A few weights held together by rods, and the floor.
const SIZES = [0.1, 0.1, 0.11, 0.11, 0.115, 0.05, 0.05, 0.045, 0.045, 0.06, 0.06, 0.055, 0.055, 0.03, 0.02];
export const [HL, HR, SL, SR, HEAD, EL, ER, AL, AR, KL, KR, FL, FR, GRIP, MUZZLE] = SIZES.map((_, i) => i);
const RODS = [[HL, HR], [SL, SR], [HL, SL], [HR, SR], [HL, SR], [HR, SL], [HEAD, SL], [HEAD, SR], [SL, EL], [SR, ER], [EL, AL], [ER, AR], [HL, KL], [HR, KR], [KL, FL], [KR, FR], [GRIP, MUZZLE]];
/** Things that can't fold any closer than this, as a share of what they were made for. */
const APART = [[HEAD, HL, 0.52], [HEAD, HR, 0.52], [KL, KR, 0.15], [FL, FR, 0.12], [FL, HL, 0.3], [FR, HR, 0.3], [AL, SL, 0.17], [AR, SR, 0.17], [KL, SL, 0.3], [KR, SR, 0.3], [HEAD, KL, 0.24], [HEAD, KR, 0.24], [EL, HEAD, 0.2], [ER, HEAD, 0.2]];
/**
 * Somebody going down. `at` is where their joints are in the world, in the order above, `way` which way the shot was going along the ground, `moving` how fast
 * they were already going, and `boxes` what there is near them to land on.
 */
export function createFall(at, { way = [0, 1], moving = [0, 0], boxes = [], seed = 0, floor = 0 } = {}) {
  const r = (n) => { const v = sin(seed * 91.3 + n * 47.7) * 43758.5453; return v - Math.floor(v); }, hard = 0.7 + r(1) * 1.5, spin = (r(2) - 0.5) * 4.6, aside = [-way[1], way[0]], h = 1 / 120, mid = at[SL].map((v, i) => (v + at[SR][i]) / 2);
  const push = at.map((p, i) => { const high = [HL, HR].includes(i) ? 0.45 : [SL, SR].includes(i) ? 1 : i === HEAD ? 1.1 : i >= GRIP ? 0.8 : i >= KL ? 0.1 : 0.85, round = (p[0] - mid[0]) * way[1] - (p[2] - mid[2]) * way[0]; return [moving[0] * 0.8 + way[0] * hard * high + aside[0] * spin * 0.12 * high + way[0] * round * spin, i >= GRIP ? 0.9 : 0, moving[1] * 0.8 + way[1] * hard * high + aside[1] * spin * 0.12 * high + way[1] * round * spin]; });
  for (const i of [KL, KR]) { const give = 0.5 + r(i) * 1.6; push[i][0] -= way[0] * give * (r(3) > 0.45 ? 1 : -1); push[i][2] -= way[1] * give * (r(3) > 0.45 ? 1 : -1); } // and how their legs go
  const near = boxes.filter((b) => !b.open && b.x0 < at[HL][0] + 2.6 && b.x1 > at[HL][0] - 2.6 && b.z0 < at[HL][2] + 2.6 && b.z1 > at[HL][2] - 2.6 && b.y1 > floor + 0.02 && b.y0 < floor + 2.2);
  return { at: at.map((p) => [...p]), was: at.map((p, i) => p.map((v, k) => v - push[i][k] * h)), rods: RODS.map(([a, b]) => [a, b, hypot(...sub(at[a], at[b]))]), apart: APART.map(([a, b, k]) => [a, b, k * (THIGH + SHIN + NECK)]), near, floor, time: 0, owed: 0, rest: false };
}
/** Moves it on, until it's come to rest. Gives back whether it's still going. */
export function stepFall(f, dt) {
  f.owed = min(0.1, f.owed + dt); const h = 1 / 120;
  while (f.owed >= h && !f.rest) {
    f.owed -= h; f.time += h; const loose = clamp(f.time / 0.4); let most = 0;
    f.at.forEach((p, i) => { const old = f.was[i], held = i < GRIP && i !== AL && i !== AR && i < KL ? 1 - (1 - loose) * 0.35 : 1, drag = f.time > 1.6 ? 0.965 : 0.995; for (let k = 0; k < 3; k++) { const go = (p[k] - old[k]) * drag; old[k] = p[k]; p[k] += go - (k === 1 ? 9.8 * held * h * h : 0); most = max(most, abs(go)); } });
    for (let n = 0; n < 8; n++) {
      for (const [a, b, long] of f.rods) pull(f.at[a], f.at[b], long, 0.5);
      for (const [a, b, least] of f.apart) if (hypot(...sub(f.at[a], f.at[b])) < least) pull(f.at[a], f.at[b], least, 0.25);
      f.at.forEach((p, i) => {
        const s = SIZES[i], old = f.was[i];
        if (p[1] < f.floor + s) { p[1] = f.floor + s; for (const k of [0, 2]) old[k] += (p[k] - old[k]) * 0.16; if (old[1] < p[1] - 0.004) old[1] = p[1] - 0.001; }
        for (const b of f.near) {
          if (p[0] < b.x0 - s || p[0] > b.x1 + s || p[2] < b.z0 - s || p[2] > b.z1 + s || p[1] < b.y0 - s || p[1] > b.y1 + s) continue;
          const out = [[0, b.x0 - s], [0, b.x1 + s], [2, b.z0 - s], [2, b.z1 + s], [1, b.y1 + s]].reduce((one, [k, v]) => (abs(v - p[k]) < abs(one[1] - p[one[0]]) ? [k, v] : one), [0, 1e9]); p[out[0]] = out[1]; for (let k = 0; k < 3; k++) old[k] += (p[k] - old[k]) * 0.14;
        }
      });
    }
    if (f.time > 5 || (f.time > 1.4 && most < 0.0006)) f.rest = true;
  }
  return !f.rest;
}
function pull(a, b, long, much) { const d = sub(b, a), far = hypot(...d) || 1e-6, k = ((far - long) / far) * much; for (let i = 0; i < 3; i++) { a[i] += d[i] * k; b[i] -= d[i] * k; } }
