// What stands in the town's streets: lamps on the walls, railings round the square, stalls put away for the night, the
// fountain, the clock tower, the mill's chimney, and lights strung over the narrows. All in metres. No React.
import { EDGE, speck } from "./night-drive-land.js";
import { SEG } from "./night-drive-roads.js";
import { frontAt, lineAt, pavedAt } from "./night-drive-streets.js";
import { planTown } from "./night-drive-town.js";

const [PLAIN, STONEWORK, TILES, PLANKS, LAMP] = [0, 1, 2, 3, 9];
const AFLOAT = 0.25;
const IRON = 0.16;

/** The lantern itself: four panes in an iron frame, hung or stood `up` metres high. */
function glass(p, x, up, z, s = 1) {
  p.box([x - 0.15 * s, x + 0.15 * s], [up, up + 0.44 * s], [z - 0.15 * s, z + 0.15 * s], LAMP, 1.08);
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.box([x + a * 0.16 * s - 0.022, x + a * 0.16 * s + 0.022], [up - 0.03, up + 0.47 * s], [z + b * 0.16 * s - 0.022, z + b * 0.16 * s + 0.022], PLAIN, IRON);
  p.box([x - 0.2 * s, x + 0.2 * s], [up - 0.06, up], [z - 0.2 * s, z + 0.2 * s], PLAIN, IRON);
  const [low, tip] = [up + 0.46 * s, [x, up + 0.74 * s, z]];
  const r = 0.27 * s;
  const foot = [[x - r, low, z - r], [x + r, low, z - r], [x + r, low, z + r], [x - r, low, z + r]];
  foot.forEach((corner, n) => p.flat([corner, foot[(n + 1) % 4], tip, tip], PLAIN, IRON * 1.5));
  p.box([x - 0.03, x + 0.03], [up + 0.7 * s, up + 0.9 * s], [z - 0.03, z + 0.03], PLAIN, IRON);
  p.glow([x, up + 0.22 * s, z], 2.3 * s, 0.6, 90);
}
/** An iron lamp-post, with one lantern or a pair of them. */
export function lampPost(p, x, z, { pair = false, s = 1 } = {}) {
  p.rod([x, 0, z], [x, 0.5, z], 0.17, PLAIN, IRON * 1.2, { sides: 8, tip: 0.13 });
  p.rod([x, 0.5, z], [x, 3.5 * s, z], 0.07, PLAIN, IRON, { sides: 7, tip: 0.05 });
  p.rod([x, 1.1, z], [x, 1.2, z], 0.1, PLAIN, IRON * 1.6, { sides: 7 });
  if (!pair) { p.box([x - 0.34, x + 0.34], [3.1 * s, 3.16 * s], [z - 0.025, z + 0.025], PLAIN, IRON * 1.4); glass(p, x, 3.5 * s, z); return; }
  p.box([x - 0.78, x + 0.78], [3.4, 3.47], [z - 0.03, z + 0.03], PLAIN, IRON * 1.4);
  for (const a of [-0.75, 0.75]) glass(p, x + a, 3.5, z, 0.95);
}

export const LANDMARKS = {
  fountain(p) {
    const ring = (r, low, high, tone, k = 12) => p.rod([0, low, 0], [0, high, 0], r, STONEWORK, tone, { sides: k, ends: PLAIN, endTone: tone * 1.2 });
    for (let k = 0; k < 12; k += 1) {
      const [a, b] = [k, k + 1].map((n) => (n / 12) * Math.PI * 2);
      const at = (turn, r, up) => [Math.cos(turn) * r, up, Math.sin(turn) * r];
      p.flat([at(a, 3.3, 0), at(b, 3.3, 0), at(b, 3.3, 0.78), at(a, 3.3, 0.78)], STONEWORK, 0.5);
      p.flat([at(a, 2.9, 0.4), at(b, 2.9, 0.4), at(b, 2.9, 0.78), at(a, 2.9, 0.78)], STONEWORK, 0.36);
      p.flat([at(a, 2.84, 0.82), at(b, 2.84, 0.82), at(b, 3.44, 0.82), at(a, 3.44, 0.82)], PLAIN, 0.72);
      p.flat([at(a, 3.44, 0.68), at(b, 3.44, 0.68), at(b, 3.44, 0.82), at(a, 3.44, 0.82)], PLAIN, 0.6);
      p.flat([at(a, 0, 0.56), at(a, 2.9, 0.56), at(b, 2.9, 0.56), at(b, 0, 0.56)], PLAIN + AFLOAT, 0.2);
      // The bowl, and the water coming over the edge of it.
      p.flat([at(a, 0.35, 1.8), at(b, 0.35, 1.8), at(b, 1.5, 2.35), at(a, 1.5, 2.35)], PLAIN, 0.5);
      p.flat([at(a, 0, 2.32), at(a, 1.5, 2.36), at(b, 1.5, 2.36), at(b, 0, 2.32)], PLAIN, 0.34);
      for (const n of [0.2, 0.5, 0.8]) { const turn = a + (b - a) * n; const wide = 0.035; p.flat([at(turn - wide, 1.85, 0.56), at(turn + wide, 1.85, 0.56), at(turn + wide, 1.5, 2.36), at(turn - wide, 1.5, 2.36)], PLAIN, 1.5); }
    }
    ring(0.32, 0.4, 1.85, 0.5, 8);
    p.rod([0, 2.3, 0], [0, 3.1, 0], 0.16, PLAIN, 0.6, { sides: 8, tip: 0.1 });
    for (let k = 0; k < 6; k += 1) { const t = (k / 6) * Math.PI * 2; p.flat([[0, 3.35, 0], [Math.cos(t) * 0.5, 3.15, Math.sin(t) * 0.5], [Math.cos(t) * 0.8, 2.36, Math.sin(t) * 0.8], [Math.cos(t) * 0.72, 2.36, Math.sin(t) * 0.72]], PLAIN, 1.5); }
    p.glow([0, 1.6, 0], 4.2, 0.2, 120);
  },
  clocktower(p) {
    p.box([-2.1, 2.1], [0, 17.2], [0, 4.2], STONEWORK, 0.46, 12);
    for (const up of [9, 13, 17.1]) p.box([-2.35, 2.35], [up, up + 0.34], [-0.25, 4.45], PLAIN, 0.66);
    for (const [turn, on] of [[0, 0], [2, 4.2], [-1, -2.1], [1, 2.1]]) {
      const mid = turn === 0 || turn === 2 ? 0 : 2.1;
      for (const a of [-0.75, 0.75]) p.pane(mid + a, 13.8, 0.8, 2.7, on, false, { turn, kind: PLAIN, tone: 0.03 });
      // The clock, lit from behind.
      const out = (d) => (turn === 0 ? [0, 11.1, on - d] : turn === 2 ? [0, 11.1, on + d] : [on + turn * d, 11.1, 2.1]);
      p.rod(out(0), out(0.14), 1.6, PLAIN, 0.6, { sides: 24, ends: PLAIN, endTone: 0.5 });
      p.rod(out(0.1), out(0.16), 1.38, LAMP, 0.86, { sides: 24, ends: LAMP, endTone: 0.86 });
      const spot = ([along, up], d) => (turn === 0 ? [along, 11.1 + up, on - d] : turn === 2 ? [-along, 11.1 + up, on + d] : [on + turn * d, 11.1 + up, 2.1 + turn * along]);
      const hand = (angle, long, wide) => { const [s, c] = [Math.sin(angle), Math.cos(angle)]; const at = (a, b) => spot([a * s + b * c, a * c - b * s], 0.19); p.flat([at(-0.2, -wide), at(-0.2, wide), at(long, wide * 0.5), at(long, -wide * 0.5)], PLAIN, 0.02); };
      hand(0.5, 1.16, 0.06);
      hand(5.3, 0.78, 0.09);
      for (let k = 0; k < 12; k += 1) { const [s, c] = [Math.sin((k / 12) * Math.PI * 2), Math.cos((k / 12) * Math.PI * 2)]; const at = (a, b) => spot([a * s + b * c, a * c - b * s], 0.18); p.flat([at(1.1, -0.04), at(1.1, 0.04), at(1.3, 0.04), at(1.3, -0.04)], PLAIN, 0.02); }
      p.glow(out(0.4), 3.4, 0.24, 110);
    }
    const tip = [0, 23.2, 2.1];
    const foot = [[-2.5, 17.4, -0.4], [2.5, 17.4, -0.4], [2.5, 17.4, 4.6], [-2.5, 17.4, 4.6]];
    foot.forEach((corner, n) => p.flat([corner, foot[(n + 1) % 4], tip, tip], TILES, 0.24, [[0, 0], [5, 0], [2.5, 6], [2.5, 6]]));
    p.box([-0.05, 0.05], [23, 24.6], [2.05, 2.15], PLAIN, 0.3);
    p.box([-0.5, 0.5], [24.1, 24.2], [2.07, 2.13], PLAIN, 0.3);
  },
  chimney(p) {
    for (let k = 0; k < 5; k += 1) { const r = (n) => 1.5 - n * 0.11; p.rod([0, k * 5, 0], [0, (k + 1) * 5, 0], r(k), STONEWORK, 0.26, { sides: 14, tip: r(k + 1) }); }
    for (const up of [25, 23.4]) p.rod([0, up, 0], [0, up + 0.42, 0], 1.14, PLAIN, 0.42, { sides: 14, ends: PLAIN, endTone: 0.2 });
  },
};
function stall(p, n) {
  p.box([-1.5, 1.5], [0, 0.92], [0, 1.1], PLANKS, 0.32);
  p.box([-1.58, 1.58], [0.92, 1], [-0.08, 1.18], PLAIN, 0.44);
  for (const x of [-1.5, 1.42]) for (const z of [0, 1.02]) p.box([x, x + 0.08], [0.9, 2.3], [z, z + 0.08], PLAIN, 0.3);
  for (let k = 0; k < 8; k += 1) {
    const [a, b] = [-1.7 + k * 0.425, -1.7 + (k + 1) * 0.425];
    const cloth = k % 2 ? 0.8 : 0.22;
    p.flat([[a, 2.1, -0.5], [b, 2.1, -0.5], [b, 2.75, 0.55], [a, 2.75, 0.55]], PLAIN, cloth);
    p.flat([[a, 2.1, 1.6], [b, 2.1, 1.6], [b, 2.75, 0.55], [a, 2.75, 0.55]], PLAIN, cloth);
    for (const z of [-0.5, 1.6]) p.flat([[a, 1.88, z], [b, 1.88, z], [b, 2.1, z], [a, 2.1, z]], PLAIN, cloth * 0.8);
  }
  for (let k = 0; k < 6; k += 1) p.box([-1.35 + k * 0.45, -1.02 + k * 0.45], [1, 1.16 + speck(n, k) * 0.2], [0.15, 0.75], k % 2 ? PLANKS : PLAIN, 0.25 + speck(k, n) * 0.4);
  if (n % 2) { p.box([-0.09, 0.09], [1.86, 2.1], [0.4, 0.58], LAMP, 1); p.glow([0, 1.95, 0.45], 1.9, 0.42, 60); }
}
const bench = (p) => {
  for (const x of [-0.8, 0.72]) { p.box([x, x + 0.08], [0, 0.45], [0, 0.5], PLAIN, IRON); p.box([x, x + 0.08], [0.45, 0.95], [0.44, 0.52], PLAIN, IRON); }
  for (const z of [0, 0.17, 0.34]) p.box([-0.95, 0.95], [0.43, 0.48], [z, z + 0.13], PLANKS, 0.5);
  for (const up of [0.62, 0.8]) p.box([-0.95, 0.95], [up, up + 0.12], [0.42, 0.46], PLANKS, 0.5);
};

/** Whether somebody's put something on this side of a made road, within so many readings. */
export const placedBy = (road, which, i, by) => Boolean(road.made) && Array.from({ length: by * 2 + 1 }, (_, n) => road.landmarks[(i + n - by + road.count) % road.count]).some((all) => all?.some(({ out }) => Math.sign(out) === (which ? 1 : -1) && Math.abs(out) > 9));

/** Everything that stands in the streets, told to the pile. `lights` and `wires` are added to. */
export function furnish(p, road, land, lights, wires) {
  const sides = planTown(road);
  const by = (metres, across) => { const { x, y, z, h } = land.placeAt(metres, across); return p.stand(x, y, z, h + (Math.sign(across) * Math.PI) / 2); };
  const light = (x, up, z, much) => lights.push([...p.at([x, up, z]), much]);
  if (!road.made) for (const [i, all] of Object.entries(road.landmarks)) for (const { kind, out } of all) if (LANDMARKS[kind]) { by(i * SEG, out); LANDMARKS[kind](p); if (kind === "fountain") light(0, 2.6, 0, 0.6); }
  for (let i = 0; i < road.count; i += 1) for (const which of [0, 1]) {
    if (!pavedAt(road, i) && !(road.beside[i] === "bridge" && land.canal && i >= land.canal.first && i < land.canal.last)) continue;
    const side = which ? 1 : -1;
    const [b, line] = [sides[which][i], lineAt(road, which, i)];
    const open = !b || line > EDGE + 1;
    if (road.lamps[i] === which + 1) {
      // On the wall where there is one, with the pavement clear under it, and on a post behind the railings where there isn't.
      if (open) {
        by(i * SEG, side * (EDGE + (b ? 0.45 : 0.75)));
        lampPost(p, 0, 0, { pair: Boolean(b) });
        light(0, 3.8, 0, 1.1);
      } else {
        by(i * SEG + 2, side * frontAt(b.line));
        const [from, to, up] = [-(b.out ?? 0), -(b.out ?? 0) - 0.95, Math.min(3.75, b.low + 0.35)];
        p.box([-0.12, 0.12], [up + 0.3, up + 0.95], [from - 0.04, from], PLAIN, IRON);
        p.rod([0, up + 0.84, from], [0, up + 0.84, to - 0.02], 0.028, PLAIN, IRON, { sides: 5 });
        p.rod([0, up + 0.36, from], [0, up + 0.84, to * 0.72 + from * 0.28], 0.022, PLAIN, IRON, { sides: 5 });
        glass(p, 0, up, to, 0.92);
        light(0, up + 0.3, to, 1);
      }
    }
    if (open && (b || road.beside[i] === "bridge")) {
      // Railings, so you can see what stops you, and the water through them.
      const ends = [i, i + 1].map((n) => { const spot = land.placeAt(n * SEG, side * (EDGE + (b ? 0.12 : 0.22))); return b ? spot : { ...spot, y: spot.y + 0.28 }; });
      const [dx, dz] = [ends[1].x - ends[0].x, ends[1].z - ends[0].z];
      const long = Math.hypot(dx, dz);
      if (!b) {
        // The bridge is a stone wall down to the water, with a coping along the top of it.
        p.stand(0, 0, 0, 0);
        const across = (out, up) => [i, i + 1].map((n, k) => { const { x, z } = land.placeAt(n * SEG, side * (EDGE + out)); return [x, ends[k].y + up, z]; });
        const level = land.canal.level - 0.02;
        const [foot, lip, back, drop] = [across(0, -0.45), across(0, 0), across(0.45, 0), across(0.45, 0).map(([x, , z]) => [x, level, z])];
        p.flat([foot[0], foot[1], lip[1], lip[0]], STONEWORK, 0.5, [[i * SEG, 0], [(i + 1) * SEG, 0], [(i + 1) * SEG, 0.45], [i * SEG, 0.45]]);
        p.flat([lip[0], lip[1], back[1], back[0]], PLAIN, 0.5);
        p.flat([drop[0], drop[1], back[1], back[0]], STONEWORK, 0.46, [[i * SEG, 0], [(i + 1) * SEG, 0], [(i + 1) * SEG, 3], [i * SEG, 3]]);
      }
      p.stand(ends[0].x, ends[0].y, ends[0].z, Math.atan2(dx, dz));
      p.rod([0, 0, 0], [0, 1, 0], 0.055, PLAIN, IRON * 1.3, { sides: 6 });
      p.rod([0, 1, 0], [0, 1.12, 0], 0.085, PLAIN, 0.34, { sides: 6, tip: 0.02 });
      for (const up of [0.34, 0.9]) p.box([-0.02, 0.02], [up, up + 0.045], [0, long], PLAIN, IRON * 1.5);
      for (let n = 1; n < 12; n += 1) p.box([-0.011, 0.011], [0.34, 0.9], [(n * long) / 12 - 0.011, (n * long) / 12 + 0.011], PLAIN, IRON * 1.2);
      if (!b) continue;
      const clear = [-2, -1, 0, 1, 2].some((near) => road.landmarks[i + near]?.some(({ kind }) => kind === "fountain")) || placedBy(road, which, i, 4);
      if (line > 20 && !clear && (i % 5 === 4 || i % 5 === 0)) { by(i * SEG, side * (14.5 + (i % 3))); stall(p, i); if (i % 2) light(0, 2, 0, 0.45); }
      if (i % 5 === 2 && !clear) { by(i * SEG, side * (line > 20 ? 21 : 15)); bench(p); }
    }
  }
  // Lights on a wire from one side of the narrows to the other.
  for (let i = 2; i < road.count; i += 5) if (sides[0][i]?.kind === "old" && sides[1][i]?.kind === "old") {
    const ends = [0, 1].map((which) => land.placeAt(i * SEG, (which ? 1 : -1) * (frontAt(sides[which][i].line) - 0.6)));
    const at = (share) => [0, 1, 2].map((axis) => { const [a, b] = ends.map(({ x, y, z }) => [x, y + 5, z][axis]); return a + (b - a) * share - (axis === 1 ? Math.sin(share * Math.PI) * 0.75 : 0); });
    for (let k = 0; k < 16; k += 1) wires.push(...at(k / 16), ...at((k + 1) / 16));
    for (let k = 1; k < 12; k += 1) {
      const [x, y, z] = at(k / 12);
      p.stand(x, y - 0.16, z, ends[0].h);
      p.box([-0.055, 0.055], [0, 0.13], [-0.055, 0.055], LAMP, 1.05);
      p.glow([0, 0.06, 0], 0.75, 0.4, 26);
    }
    lights.push([...at(0.5), 0.4]);
  }
}
