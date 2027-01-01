// What a shot touches: what that's made of, and whether it breaks. No drawing, and it never changes where a shot goes, who it hits or who hears it.
import { bodywork, through } from "./blackout-autos.js";
import { shaken } from "./blackout-trees.js";
const { abs, max, min } = Math;
const MADE = {
  wood: "wood door sign table bar bed desk drawers piano shelf wardrobe bench bunk cabin chopped logs log fell tree stump crate cart gate fence shed plank sledge rack works trolley turned hold board trunk",
  metal: "car van metal post engine pipe tractor tank boiler range steel rail bowser drums coil light tin tug wheel wreck stove grating plate gable slide plough blade dish leg reel stair big landing step",
  soft: "sofa mattress bags carpet", earth: "hedge grass bank snow coal hive pile", plaster: "ceiling",
};
const KINDS = new Map(Object.entries(MADE).flatMap(([stuff, kinds]) => kinds.split(" ").map((kind) => [kind, stuff])));
/** What the floor's made of, by what it sounds like underfoot. */
const UNDER = { grass: "earth", snow: "earth", carpet: "soft", metal: "metal" };

/** What's there: { stuff, out }, where `out` is how far whatever you can see stands out from the wall that stopped it. */
export function touched(place, at, normal, box) {
  if (box?.auto !== undefined) return bodywork(place.autos[box.auto], at, normal, box);
  const own = place.touch?.(at, normal, box); if (own) return own;
  return { stuff: box ? KINDS.get(box.kind) ?? "stone" : UNDER[place.floor?.(at[0], at[2], at[1])] ?? "stone", out: 0 };
}

/** Where along a line, as metres from its start, it goes into a box, or null. */
function into(b, from, way, far) {
  let a = 0, z = far;
  for (const [k, lo, hi] of [[0, b.x0, b.x1], [1, b.y0, b.y1], [2, b.z0, b.z1]]) {
    if (abs(way[k]) < 1e-9) { if (from[k] < lo || from[k] > hi) return null; continue; }
    const p = (lo - from[k]) / way[k], q = (hi - from[k]) / way[k]; a = max(a, min(p, q)); z = min(z, max(p, q)); if (a > z) return null;
  }
  return a;
}
/** How many it takes. Something that's never counted out just keeps the marks. */
const SHOTS = { window: 2, sheet: 2, sack: 3, crate: 3, clock: Infinity, hanging: Infinity, tank: Infinity, case: 2, dish: 3, drum: Infinity, panel: 3, looking: 2, picture: 2, chandelier: 3, piano: Infinity };
/** What takes the whole of a shot's mark, because it's in front of the wall behind it. */
const COVERS = new Set(["window", "pane", "sheet", "tire", "light", "goods", "crate", "case", "looking", "picture"]);
/**
 * Follows a shot from `from` to where it stopped, `at`, breaking whatever glass is on the way. What's broken is kept on the night, in `w.broken`, by its
 * place in the list: { down, at: [every hole in it] }, and the ways through a car whose glass is out in `w.gaps`. A shop window cracks first, and comes down with the next one.
 */
export function breaking(w, from, at, side, box) {
  const glass = w.place.glass ?? []; if (!glass.length) return false;
  const d = [at[0] - from[0], at[1] - from[1], at[2] - from[2]], long = Math.hypot(...d) || 1e-6, way = d.map((v) => v / long), car = box?.auto; let pane = false;
  glass.forEach((g, i) => {
    let t; if (g.leaf !== undefined && w.doors?.[g.leaf]?.open) return; // it's round against the wall by now
    if (g.poly) { const hit = through(g, from, way); if (!hit || hit.t > long + (g.auto === undefined ? 0.06 : g.auto === car && !hit.out ? 1.4 : 0.1)) return; t = hit.t; } // a car's glass leans back from the box that stopped it
    else { t = into(g, from, way, long + (g.kind === "goods" ? 0.02 : g.kind === "tire" ? 0.14 : 0.06)); if (t === null) return; if (g.kind === "tire") { const mid = from.map((v, k) => v + way[k] * t - g.hub[k]), flat = w.place.autos[g.auto].along ? mid[2] : mid[0]; if (Math.hypot(flat, mid[1]) > g.r + 0.03) return; } }
    const was = (w.broken ??= {})[i], on = from.map((v, k) => v + way[k] * t); if (COVERS.has(g.kind) && !g.clear && !(was?.down && g.kind === "light")) pane = true;
    if (was?.down) return; if (g.kind === "piano" && box?.kind !== "piano") return; if ((g.kind === "tank" || g.kind === "drum") && (box?.kind !== (g.kind === "drum" ? "drums" : g.of ?? "tank") || (was?.at.length ?? 0) > (g.kind === "drum" ? 2 : 9))) return; // it only leaks so fast
    const one = (w.broken[i] ??= { down: false, at: [] }); one.at.push(on); one.down = one.at.length >= (SHOTS[g.kind] ?? 1);
    if (one.down && g.kind === "sheet") (w.gaps ??= {})[g.auto] = [...(w.gaps[g.auto] ?? []), g]; // and now there's a way through
    w.events.push({ type: "break", kind: g.kind, i, at: on, way, down: one.down, normal: side ?? null });
  });
  return pane;
}
/** Everything about where a shot ended that isn't already known: { stuff, out, glass }. */
export function landed(w, from, at, normal, box) {
  shaken(w, from, at, box); const glass = breaking(w, from, at, normal, box), car = box?.auto;
  const hurt = w.place.autos?.find((one) => one.alarm && !w.rung?.[one.n] && (one.n === car || one.glass.some((g) => w.broken?.[g.i])));
  if (hurt) { (w.rung ??= {})[hurt.n] = true; w.alarm = { n: hurt.n, x: hurt.x, z: hurt.z, left: 9, next: 0, call: 0 }; }
  return normal ? { ...touched(w.place, at, normal, box), glass, car } : { stuff: null, out: 0, glass };
}
