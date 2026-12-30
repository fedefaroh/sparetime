// The six fighters, drawn a pixel at a time from where their joints are, and lit from above. No React.
// The first is always in pale clothes and the second in dark ones, even when they're the same person.
import { Light } from "./night-drive-light.js";
import { moveOf } from "./roundhouse-engine.js";

const { max, min, sqrt, hypot, floor, ceil, sin, cos, PI } = Math;

// Joints from the floor under them: x is forward, y is up. Elbows and knees are worked out, so a pose is only where things end up.
const pose = (hip, lean, front, back, step, trail) => ({ hip, lean, front, back, step, trail });
export const POSES = {
  idle: pose(46, 6, [25, 78], [13, 70], [15, 0], [-15, 0]),
  jump: pose(52, 6, [24, 82], [-6, 78], [16, 20], [-8, 12]),
  block: pose(43, -3, [17, 93], [14, 76], [14, 0], [-17, 0]),
  hurt: pose(44, -14, [8, 66], [-20, 62], [12, 0], [-16, 0]),
  windup: pose(44, -4, [-4, 76], [18, 76], [15, 0], [-17, 0]),
  punch: pose(44, 15, [55, 84], [4, 72], [25, 0], [-21, 0]),
  airkick: pose(50, -8, [12, 78], [-14, 78], [50, 34], [-4, 16]),
  reach: pose(43, 12, [42, 78], [40, 62], [20, 0], [-18, 0]),
  kick: pose(51, -20, [6, 74], [-24, 72], [70, 80], [-4, 0]),
  overhead: pose(47, -8, [-4, 118], [2, 110], [16, 0], [-18, 0]),
  hammer: pose(42, 20, [54, 60], [50, 66], [26, 0], [-20, 0]),
  dash: pose(37, 26, [-8, 60], [-14, 68], [26, 2], [-34, 8]),
  counter: pose(43, -5, [22, 92], [26, 76], [12, 0], [-20, 0]),
  grab: pose(41, 14, [44, 90], [46, 60], [24, 0], [-20, 0]),
  cast: pose(45, 8, [46, 76], [-14, 78], [20, 0], [-18, 0]),
  win: pose(49, 0, [16, 122], [-16, 122], [11, 0], [-11, 0]),
  stand: pose(53, 1, [9, 52], [-7, 52], [6, 0], [-6, 0]),
  folded: pose(53, -1, [13, 74], [11, 70], [7, 0], [-7, 0]),
};
const SPECIALS = { ash: ["windup", "kick"], bram: ["overhead", "hammer"], wren: ["dash", "punch"], sable: ["counter", "counter"], odile: ["reach", "grab"], juno: ["windup", "cast"] };

// How broad they are, how tall, and what they wear. Tones are [pale side, dark side].
const LOOKS = {
  ash: { bulk: 10, size: 1, top: [0.93, 0.15], legs: [0.86, 0.12], sleeve: 0.5, loose: 1.25, belt: [0.08, 0.8], hair: 0.07 },
  bram: { bulk: 13.5, size: 1.09, top: [0.8, 0.2], legs: [0.6, 0.1], sleeve: 0, boots: 1, belt: [0.12, 0.62], hair: 0 },
  wren: { bulk: 8.2, size: 0.94, top: [0.95, 0.13], legs: [0.7, 0.17], sleeve: 0, wraps: 1, hair: 0.09 },
  sable: { bulk: 9.4, size: 1.01, top: [0.84, 0.1], legs: [0.5, 0.2], sleeve: 1, boots: 1, belt: [0.2, 0.55], hair: 0.06 },
  odile: { bulk: 12, size: 1.02, top: [0.9, 0.12], legs: [0.9, 0.12], sleeve: 0, boots: 1, belt: [0.16, 0.72], hair: 0.12 },
  juno: { bulk: 9.2, size: 0.98, top: [0.72, 0.18], legs: [0.88, 0.1], sleeve: 0.55, boots: 1, hair: 0.28 },
};
export const sizeOf = (id) => LOOKS[id].size;
const SKIN = [0.68, 0.52];

const mix = (a, b, by) => (Array.isArray(a) ? a.map((value, i) => value + (b[i] - value) * by) : a + (b - a) * by);
export const blend = (from, to, by) => Object.fromEntries(Object.keys(to).map((key) => [key, mix(from[key], to[key], by)]));

/** What somebody's doing, as a pose. */
export function poseFor(fighter, match, time) {
  const move = moveOf(fighter);
  if (move) {
    const going = fighter.t > move.startup - 3 && fighter.t <= move.startup + move.active + 6;
    if (fighter.state === "special") return POSES[SPECIALS[fighter.id][going ? 1 : 0]];
    if (fighter.state === "throw") return going ? POSES.grab : POSES.reach;
    if (fighter.air) return POSES.airkick;
    return going ? POSES.punch : fighter.t < move.startup ? POSES.windup : POSES.idle;
  }
  if (["ko", "down", "hurt"].includes(fighter.state)) return POSES.hurt;
  if (fighter.state === "block" || fighter.state === "guard") return POSES.block;
  if (fighter.air) return POSES.jump;
  if (match && match.phase !== "intro" && match.phase !== "fight" && match.roundWinner === fighter.side) return POSES.win;
  if (fighter.state === "walk") {
    const [swing, lift] = [sin(fighter.t * 0.28), cos(fighter.t * 0.28)];
    return { ...POSES.idle, step: [15 * swing, max(0, lift) * 7], trail: [-15 * swing, max(0, -lift) * 7] };
  }
  return breathing(POSES.idle, time);
}
export function breathing(shape, time) {
  const breath = sin(time * 0.07) * 1.3;
  return { ...shape, hip: shape.hip + breath * 0.5, front: [shape.front[0], shape.front[1] + breath], back: [shape.back[0], shape.back[1] + breath] };
}

/** The joint between two limb ends: bent the given way, straight when it has to reach. */
function joint([ax, ay], [bx, by], length, bend) {
  const [dx, dy] = [bx - ax, by - ay];
  const reach = hypot(dx, dy) || 1;
  const out = sqrt(max(0, length * length - (reach * reach) / 4)) * bend;
  return [ax + dx / 2 - (dy / reach) * out, ay + dy / 2 + (dx / reach) * out];
}

const ROOM = 150; // units kept clear all round, enough for a kick or lying flat
const CLEAR = -9;

/**
 * One fighter in a picture of their own: { light, x, y } where (x, y) is the pixel their feet are over, and anything below 0 is see-through.
 * `scale` is pixels to a unit, `face` 1 or -1, `tilt` 0 standing to 1 on their back, and `dim` darkens the lot.
 */
export function paintFigure(id, shape, { side = 0, scale = 1, face = 1, tilt = 0, dim = 1, into = null }) {
  const look = LOOKS[id], S = scale * look.size, { bulk } = look;
  const wide = ceil(ROOM * 2 * S), high = ceil((ROOM + 24) * S);
  const p = into?.width === wide && into.height === high ? into : new Light(wide, high);
  p.level.fill(CLEAR);
  const [ox, oy] = [wide / 2, floor(ROOM * S)];
  const [tc, ts] = [cos((tilt * PI) / 2), sin((tilt * PI) / 2)];
  // Units to pixels: tipped backward about the feet, then turned the way they face.
  const at = ([x, y]) => [ox + (x * tc - y * ts) * face * S, oy - (y * tc + x * ts) * S];
  const line = side ? 0.8 : 0.02, thick = max(1, S * 0.95);
  const tone = (pair) => (Array.isArray(pair) ? pair[side] : pair);
  const lit = (nx, ny, nz) => { const l = -ny * 0.72 + nz * 0.55 + nx * 0.22; return l > 0.74 ? 1.12 : l > 0.3 ? 0.94 : l > -0.05 ? 0.72 : 0.5; };
  /** A run of rounded pieces, outlined together: [from, to, how thick at each end, tone, or a tone for how far along]. */
  const part = (pieces) => {
    for (const grow of [thick, 0]) for (const [a, b, ra, rb, paint] of pieces) {
      const [ax, ay] = at(a), [bx, by] = at(b), r0 = ra * S, r1 = rb * S, big = max(r0, r1) + grow + 1;
      const [dx, dy] = [bx - ax, by - ay], long = dx * dx + dy * dy || 1;
      for (let y = floor(min(ay, by) - big); y <= max(ay, by) + big; y += 1) for (let x = floor(min(ax, bx) - big); x <= max(ax, bx) + big; x += 1) {
        const [px, py] = [x + 0.5, y + 0.5], t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / long));
        const [ex, ey] = [px - ax - dx * t, py - ay - dy * t], r = r0 + (r1 - r0) * t, d = hypot(ex, ey);
        if (d > r + grow) continue;
        if (grow) p.set(x, y, line * dim);
        else { const base = typeof paint === "function" ? paint(t) : paint; p.set(x, y, max(0.015, base * lit(ex / r, ey / r, sqrt(max(0, 1 - (d / r) ** 2)))) * dim); }
      }
    }
  };
  const flat = (points, value) => { const all = points.map(at); const [mx, my] = [all.reduce((s, q) => s + q[0], 0) / all.length, all.reduce((s, q) => s + q[1], 0) / all.length];
    p.shape(all.map(([x, y]) => { const d = hypot(x - mx, y - my) || 1; return [x + ((x - mx) / d) * thick * 1.3, y + ((y - my) / d) * thick * 1.3]; }), line * dim);
    p.shape(all, typeof value === "function" ? (x, y) => value(x, y) * dim : value * dim); };

  const skin = SKIN[side], top = tone(look.top), legs = tone(look.legs), boot = side ? 0.24 : 0.14;
  const hip = [0, shape.hip], neck = [shape.lean, shape.hip + 38], head = [shape.lean * 1.25 + 2, shape.hip + 53];
  const near = [neck[0] - 2, neck[1] - 6], far = [neck[0] + 4, neck[1] - 5];
  const arm = (from, to, dark) => {
    const elbow = joint(from, to, 21, -1), k = dark ? 0.72 : 1, bare = skin * k;
    const sleeve = (t) => (t < look.sleeve * 1.6 ? top * k : bare), cuff = (t) => (look.sleeve === 1 ? top * k : look.wraps && t > 0.35 ? (floor(t * 9) % 2 ? 0.9 : 0.6) * k : bare);
    part([[from, elbow, bulk * 0.52, bulk * 0.4, sleeve], [elbow, to, bulk * 0.42, bulk * 0.32, cuff], [to, to, bulk * 0.47, bulk * 0.47, (look.sleeve === 1 ? boot : side ? 0.62 : 0.8) * k]]);
  };
  const leg = (from, to, dark) => {
    const ankle = [to[0], to[1] + 5], knee = joint(from, ankle, 25, 1), k = dark ? 0.7 : 1, loose = look.loose ?? 1;
    const [sx, sy] = [ankle[0] - knee[0], ankle[1] - knee[1]], long = hypot(sx, sy) || 1, toe = [ankle[0] - (sy / long) * 9, max(to[1] + 2.4, ankle[1] + (sx / long) * 9 - 2)];
    const shin = (t) => (look.boots && t > 0.45 ? boot * k : legs * k);
    part([[from, knee, bulk * 0.68, bulk * 0.52 * loose, legs * k], [ankle, toe, 3.6, 2.8, (look.boots ? boot : skin) * k], [knee, ankle, bulk * 0.5 * loose, bulk * 0.36 * loose, shin]]);
  };
  const tail = (points, thickAt, value) => part(points.slice(1).map((to, i) => [points[i], to, thickAt * (1 - i * 0.2), thickAt * (0.8 - i * 0.2), value]));
  const sway = shape.step[0] * 0.12;

  arm(far, shape.back, true);
  if (id === "juno") tail([[neck[0] - 5, neck[1] + 4], [neck[0] - 19, neck[1] + 1 + sway], [neck[0] - 31, neck[1] - 7 - sway]], 3.4, side ? 0.55 : 0.96);
  if (id === "wren") tail([[head[0] - 7, head[1] + 5], [head[0] - 19, head[1] + 1 + sway], [head[0] - 25, head[1] - 12]], 3.8, look.hair + 0.08);
  leg([2, shape.hip], shape.trail, true);
  if (id === "sable") flat([[neck[0] + 6, hip[1] + 8], [neck[0] - 9, hip[1] + 8], [-23 - sway, 17], [-9, 13], [8, 19], [9, hip[1]]], (x, y) => top * (((x * 3 + y) >> 2) % 5 ? 0.66 : 0.5));
  leg([-1, shape.hip], shape.step, false);
  const chest = [neck[0] - 0.5, neck[1] - 11], waist = [shape.lean * 0.3, shape.hip + 9];
  part([[hip, waist, bulk * 0.74, bulk * 0.8, legs], [waist, chest, bulk * 0.84, bulk * 1.12, id === "wren" ? (t) => (t < 0.22 ? skin : top) : top], [chest, [neck[0], neck[1] + 5], bulk * 0.52, bulk * 0.42, id === "sable" ? top : skin]]);
  if (id === "ash" || id === "sable") { const a = [neck[0] + bulk * 0.3, neck[1] - 3], b = [waist[0] + bulk * 0.35, waist[1] + 5]; part([[a, b, 1.1, 1.1, id === "ash" ? skin * 0.85 : side ? 0.45 : 0.3]]); }
  if (id === "bram") for (const x of [-0.42, 0.5]) part([[[neck[0] + bulk * x, neck[1] - 6], [waist[0] + bulk * x, waist[1]], 1.2, 1.2, side ? 0.6 : 0.14]]);
  if (look.belt) {
    const high = id === "odile" ? 3.6 : 2;
    part([[[waist[0] - bulk * 0.66, waist[1] - 5], [waist[0] + bulk * 0.68, waist[1] - 5], high, high, tone(look.belt)]]);
    if (id === "ash") tail([[bulk * 0.5, waist[1] - 5], [bulk * 0.72, waist[1] - 13], [bulk * 0.58 + sway, waist[1] - 21]], 1.8, tone(look.belt));
    if (id === "odile") part([[[waist[0] + bulk * 0.42, waist[1] - 5], [waist[0] + bulk * 0.42, waist[1] - 5], 3, 3, side ? 0.2 : 0.9]]);
  }
  // The head, side on: hair where it grows, a jaw, and one eye.
  const r = id === "bram" ? 9 : 9.6;
  if (id === "odile") part([[[head[0] - 7, head[1] + 9], [head[0] - 7, head[1] + 9], 5, 5, look.hair + 0.06]]);
  part([[head, head, r, r, skin], [[head[0] + 2, head[1] - 4], [head[0] + 3.5, head[1] - 6], r * 0.6, r * 0.5, skin]]);
  const [hx, hy] = at(head), hair = max(look.hair, 0.04);
  for (let y = floor(hy - r * S - 1); y <= hy + r * S * 1.5; y += 1) for (let x = floor(hx - r * S - 2); x <= hx + r * S + 2; x += 1) {
    if (hypot(x + 0.5 - hx, y + 0.5 - hy) > r * S) continue;
    const [qx, qy] = [((x + 0.5 - hx) / S) * face, -(y + 0.5 - hy) / S], u = qx * tc + qy * ts, v = qy * tc - qx * ts;
    const shine = v > 6.4 && u > -5 && u < 3 ? 0.2 : 0;
    if (id === "bram") { if (v < -1.5 - u * 0.2 && u > -3) p.set(x, y, (side ? 0.12 : 0.2) * dim); }
    else if (id === "juno" ? v > 3 || (u < -1 && v > -8) : v > 3.6 - (u < 0 ? 0.4 * u * u * 0.35 : 0) || (u < -4 && v > -3)) p.set(x, y, (hair + shine) * dim);
    if (id === "ash" && v > 1.8 && v < 5) p.set(x, y, (side ? 0.85 : 0.97) * dim);
    if (id === "juno" && v > 4 && v < 7.4 && u > -2) p.set(x, y, (u > 3 && u < 8 ? 0.95 : 0.1) * dim);
  }
  if (id === "ash") { tail([[head[0] - 9, head[1] + 3], [head[0] - 18, head[1] + 1 + sway], [head[0] - 25, head[1] - 5 + sway]], 1.7, side ? 0.8 : 0.97); }
  if (id === "juno") part([[[neck[0] - 6, neck[1] + 3], [neck[0] + 7, neck[1] + 2], 3.4, 3.4, side ? 0.55 : 0.96]]);
  const [ex, ey] = at([head[0] + 5.6, head[1] + (id === "juno" ? 0.2 : 0.4)]), dot = max(1, Math.round(S * 1.1));
  p.rect(floor(ex), floor(ey), dot, max(1, dot + (dot > 1 ? 0 : 1)), 0.03 * dim);
  arm(near, shape.front, false);
  return { light: p, x: ox, y: oy };
}

/** Puts a fighter into another picture with their feet at (x, y). */
export function stamp(p, { light, x: ox, y: oy }, x, y) {
  const [left, top] = [Math.round(x - ox), Math.round(y - oy)];
  for (let j = 0; j < light.height; j += 1) for (let i = 0; i < light.width; i += 1) { const v = light.level[j * light.width + i]; if (v >= 0) p.set(left + i, top + j, v); }
}

/** Puts a fighter on a canvas of their own, see-through round them. */
export function showFigure(ctx, { light }) {
  light.show(ctx);
  const data = new Uint32Array(light.image.data.buffer);
  for (let i = 0; i < data.length; i += 1) if (light.level[i] < 0) data[i] = 0;
  ctx.putImageData(light.image, 0, 0);
}
