// What somebody's put beside a road of their own, solid and to its real size, wherever they put it: an airliner by a wood, or a clock
// tower on a moor. And what stops you at the edge of an airfield: old tyres and drums, with a rope between them. No React.
import { MADE as FIELD, Stand, drumOn, tyres } from "./night-drive-field-things.js";
import { LANDMARKS } from "./night-drive-furniture.js";
import { landOf, speck, spreadOut } from "./night-drive-land.js";
import { MADE as PEAK, mast } from "./night-drive-peak-things.js";
import { SEG } from "./night-drive-roads.js";

const [PLAIN, LAMP] = [0, 9];
const mix = (from, to, share) => from + (to - from) * share;
export const PLACED = Object.freeze([...new Set([...Object.keys(FIELD), ...Object.keys(LANDMARKS), ...Object.keys(PEAK), "mast"])]);

/** All of it: { pile, lights, runners, movers, eyes, wires }. `road` is the one going the usual way. */
export function madeStands(road) {
  const land = landOf(road);
  const p = new Stand();
  const wires = [];
  const seen = {};
  for (const [at, all] of Object.entries(road.landmarks)) for (const { kind, out } of all) {
    const make = kind === "mast" ? () => mast(p, land, wires) : FIELD[kind] ?? LANDMARKS[kind] ?? PEAK[kind];
    if (!make) continue;
    seen[kind] = (seen[kind] ?? -1) + 1;
    const i = Number(at);
    const across = spreadOut(out);
    const { x, y, z, h } = land.placeAt(i * SEG, across);
    const ground = Math.abs(across) > land.edgeOf(across > 0 ? 1 : 0, i) ? land.groundAt(x, z).y : y;
    p.pose().stand(x, kind === "owl" ? y - 0.1 : ground, z, h + (Math.sign(across) * Math.PI) / 2);
    make(p, FIELD[kind] ? seen[kind] : i);
    if (kind === "fountain") p.lights.push([...p.at([0, 2.6, 0]), 0.6]);
    p.pose();
  }

  // Round the edge of an airfield.
  const hit = (x, z) => p.solids.some((one) => Math.hypot(one.x - x, one.z - z) < (one.r ?? Math.hypot(one.long, one.wide)) + 0.4);
  for (const side of [-1, 1]) {
    const which = side > 0 ? 1 : 0;
    let before = null;
    for (let i = 0; i <= road.count; i += 1) {
      const on = land.round(i);
      if (road.beside[on] !== "field") { before = null; continue; }
      const { x, z, h } = land.placeAt(i * SEG, side * (land.edgeOf(which, on) + 0.35));
      const blocked = hit(x, z);
      p.pose().stand(x, land.groundAt(x, z).y, z, h);
      if (blocked || i === road.count) { /* something's there already */ } else if (i % 3 === 0) tyres(p, i * 2 + which); else if (i % 3 === 1) drumOn(p, i * 2 + which); else {
        p.rod([0, 0, 0], [0, 0.95, 0], 0.05, PLAIN, 0.85, { sides: 6 });
        p.rod([0, 0.6, 0], [0, 0.78, 0], 0.056, PLAIN, 0.1, { sides: 6 });
      }
      const top = p.at([0, 0.8, 0]);
      if (before) for (const aside of [0, 0.03]) for (let k = 0; k < 5; k += 1) wires.push(...[k, k + 1].flatMap((n) => [0, 1, 2].map((axis) => mix(before[axis], top[axis], n / 5) - (axis === 1 ? Math.sin((n / 5) * Math.PI) * 0.16 - aside : 0))));
      before = top;
    }
  }
  // Lamps along a runway that goes across the road, some of them out.
  land.made?.strips.forEach(({ x, z, sin, cos, h, reach }, k) => {
    for (let out = -reach[0] + 4; out < reach[1]; out += 24) for (const s of [-1, 1]) {
      const [px, pz] = [x + cos * out + sin * s * (land.made.runway + 0.8), z - sin * out + cos * s * (land.made.runway + 0.8)];
      const ground = land.groundAt(px, pz);
      if (ground.out < 1.5 || hit(px, pz)) continue;
      const on = speck(Math.round(out) + k * 400, s + 5) > 0.2;
      p.pose().stand(px, ground.y, pz, h);
      p.rod([0, 0, 0], [0, 0.26, 0], 0.09, PLAIN, 0.5, { sides: 7, tip: 0.07 });
      p.rod([0, 0.26, 0], [0, 0.42, 0], 0.08, on ? LAMP : PLAIN, on ? 1 : 0.1, { sides: 7, tip: 0.03 });
      if (on) p.glow([0, 0.36, 0], 1.3, 0.5, 26);
    }
  });
  return { pile: p, lights: p.lights, runners: p.runners, movers: p.movers, eyes: p.eyes, wires };
}
