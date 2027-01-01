// What's inside the shops on Bell Row that are shut: where the walls, doors, stairs and furniture are, in plain numbers. No drawing in here.
// Everything's measured from a shop's own front corner: `d` metres in from the street, and `u` metres along from the end you come to first.
const speck = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** How high the floors upstairs are. */
export const UP = 2.95;
/** The stairs, where there are any: along the back wall, going up as you go along. */
export const FLIGHT = { d0: 6.7, d1: 7.7, u0: 1.2, run: 0.28, steps: 12 };
/** Where one shop goes through into the next. */
const THROUGH = { d: 5.35, half: 0.6 };
/** Each shop's ways in. `locked` ones want a boot or a bullet, and each of those has a neighbour you can get in by. `up` is stairs, and `on` and `back` are doors through to the next shop up and the last one. */
export const SHOPS = {
  HATS: { on: true }, CHEMIST: { up: true, on: true }, POST: { back: true, locked: true }, IRON: { back: true },
  BARBER: {}, HONEY: { up: true, on: true }, BOOKS: { back: true, locked: true }, FINCH: { up: true, on: true }, REGAL: { back: true, locked: true },
};
/** What's in each: [what it is, d0, d1, u0, u1, how high, what's on it]. */
const upstairs = [["bed", 3.4, 5.4, 0.18, 1.1, 0.55], ["wardrobe", 5.9, 6.5, 0.18, 1.2, 2], ["table", 3.1, 4, 6.85, 7.82, 0.78], ["drawers", 1.2, 2.6, 7.3, 7.82, 1]];
const withStairs = (what) => [["counter", 3.5, 4.1, 1.5, 3.9, 1.05, "till"], ["shelf", 1.5, 5.6, 0.16, 0.56, 2, what], ["shelf", 7.28, 7.68, 5.2, 7.6, 2, what], ["rack", 2.2, 4.2, 6.2, 6.7, 1.56, what]];
const FITTED = {
  HATS: [["counter", 5.5, 6.1, 2.4, 5.2, 1.05, "till"], ["shelf", 1.6, 6.9, 0.16, 0.6, 2, "hat"], ["shelf", 7.24, 7.68, 1.2, 6.8, 2, "hat"], ["table", 3, 4, 1.9, 3.1, 0.8, "hat"], ["glass", 1.5, 3.9, 7.68, 7.84, 2]],
  CHEMIST: withStairs("flask"), HONEY: withStairs("jar"), FINCH: [...withStairs("tin"), ["barrel", 1.7, 2.4, 4.9, 5.6, 0.85]],
  POST: [["counter", 4.2, 4.8, 2.3, 7.84, 1.1, "scales"], ["holes", 7.3, 7.68, 1.6, 7.4, 2, "parcel"], ["bench", 1.6, 3.6, 0.16, 0.6, 0.46], ["table", 5.9, 6.6, 3.4, 5.6, 0.8, "parcel"]],
  IRON: [["counter", 6, 6.6, 2.8, 5.2, 1.05, "till"], ["rack", 2.6, 5.4, 1.7, 2.2, 1.56, "pot"], ["rack", 2.6, 5.4, 6.1, 6.6, 1.56, "pot"], ["shelf", 7.28, 7.68, 1.2, 6.8, 2, "pot"]],
  BARBER: [["chair", 2.2, 2.85, 6.1, 6.75, 1.15], ["chair", 3.8, 4.45, 6.1, 6.75, 1.15], ["chair", 5.4, 6.05, 6.1, 6.75, 1.15], ["basins", 1.7, 6.6, 7.44, 7.84, 0.9, "flask"], ["bench", 2, 5.2, 0.16, 0.6, 0.46], ["counter", 6.5, 7.1, 1.4, 3.6, 1.05, "till"]],
  BOOKS: [["rack", 3, 6.6, 1.55, 2.05, 2.06, "book"], ["rack", 3, 6.6, 3.95, 4.45, 2.06, "book"], ["rack", 3.4, 6.6, 5.9, 6.4, 2.06, "book"], ["counter", 1.7, 2.3, 4.9, 6.7, 1.05, "till"], ["shelf", 1.6, 6.9, 7.44, 7.84, 2, "book"]],
  REGAL: [3, 3.95, 4.9].flatMap((d) => [["seats", d, d + 0.5, 1.5, 3.3, 0.95], ["seats", d, d + 0.5, 4.5, 7.2, 0.95]]).concat([["stage", 7.1, 7.69, 0.8, 7.2, 0.3], ["organ", 6.4, 7, 6.4, 7.5, 1.2]]),
};
const STOPS = { counter: "counter", shelf: "shelf", rack: "rack", holes: "shelf", table: "table", bench: "bench", bed: "bed", wardrobe: "wardrobe", drawers: "drawers", chair: "fittings", basins: "fittings", seats: "fittings", stage: "stage", organ: "piano", barrel: "trunk", glass: "wardrobe" };

/** One shop, built. `kit` is where it all goes: { box, glass, doors, fittings, rooms, wells, bottle }. */
export function shutShop({ box, glass, doors, fittings, rooms, wells, bottle }, { s, i, z, tone, h, name }) {
  const { up, on, back, locked } = SHOPS[name], door = 3.1 + (s < 0 ? 1.4 : 0), X = (d) => s * (8 + d), top = up ? UP : h, lid = up ? UP - 0.2 : 3;
  const q = (d0, d1, u0, u1, y0, y1, t, kind, more) => { box(X(d0), X(d1), y0, y1, z - u1, z - u0, t, kind); return Object.assign(box.last(), more); };
  const pair = (a, b) => ({ x0: Math.min(X(a), X(b)), x1: Math.max(X(a), X(b)) });
  // The front, as it always was: two windows, and a doorway deep enough to stand in.
  for (const [u0, u1] of [[0.42, door - 1.08], [door + 1.08, 7.58]]) if (u1 - u0 > 0.5) glass.push({ kind: "window", x0: Math.min(s * 7.95, s * 8.02), x1: Math.max(s * 7.95, s * 8.02), y0: 0.62, y1: 2.56, z0: z - u1, z1: z - u0, s });
  for (const off of [0.62, 0.74]) bottle(s * 8.9, 0, z - door + off); // the milk
  q(0, 1.35, 0, door - 0.95, 0, top, tone); q(0, 1.35, door + 0.95, 8, 0, top, tone); q(0, 1.35, door - 0.95, door + 0.95, 2.5, top, tone);
  for (const e of [-1, 1]) q(1.2, 1.35, door + e * 0.6, door + e * 0.95, 0, 2.5, tone, "wood"); q(1.2, 1.35, door - 0.6, door + 0.6, 2.2, 2.5, tone, "wood");
  const hangs = (d, u, along, own) => { const leaf = along === "z" ? q(d - 0.03, d + 0.03, u - 0.6, u + 0.6, 0, 2.2, tone * 0.45, "door", { thin: true }) : q(d - 0.6, d + 0.6, u - 0.03, u + 0.03, 0, 2.2, 0.4, "door", { thin: true }); doors.push({ x: X(d), z: z - u, wide: 1.2, along, box: leaf, s, ...own }); return doors.length - 1; };
  const front = hangs(1.3, door, "z", { shop: true, lock: Boolean(locked), name });
  glass.push({ kind: "pane", door: true, leaf: front, ...pair(1.22, 1.32), y0: 1.15, y1: 2.02, z0: z - door - 0.38, z1: z - door + 0.38, s, face: 9.232 });
  // The back, the sides, and what's overhead.
  q(7.7, 8, 0, 8, 0, h, tone);
  for (const [u, way] of [[0, back], [7.85, on]]) {
    if (!way) { q(1.35, 7.7, u, u + 0.15, 0, lid, tone); continue; }
    const { d, half } = THROUGH; q(1.35, d - half, u, u + 0.15, 0, lid, tone); q(d + half, 7.7, u, u + 0.15, 0, lid, tone); q(d - half, d + half, u, u + 0.15, 2.2, lid, tone);
    if (way === true && u && name !== "HATS") hangs(d, 8, "x", {}); // one between the two of them
    if (name === "HATS" || name === "IRON") hangs(d, u ? 8 : 0, "x", {});
  }
  if (!up) q(1.35, 8, 0, 8, 3, h, tone * 0.8, "ceiling");
  else {
    const { d0, d1, u0, run, steps } = FLIGHT, end = u0 + run * steps, rail = (...a) => q(...a, UP, UP + 0.95, 0.4, "rail", { wire: true });
    q(1.35, d0, 0, 8, lid, UP, 0.4, "floor"); q(d0, d1, 0, u0 + 0.6, lid, UP, 0.4, "floor"); q(d0, d1, end, 8, lid, UP, 0.4, "floor");
    for (let k = 0; k < steps; k++) q(d0, d1, u0 + k * run, k === steps - 1 ? end : u0 + (k + 1) * run, 0, ((k + 1) * UP) / steps, 0.4, "step");
    rail(d0 - 0.06, d0, u0 + 0.55, end - 0.1); rail(d0, d1, u0 + 0.5, u0 + 0.56);
    wells.push({ x: X((d0 + d1) / 2), from: z - u0 + 0.5, to: z - end - 0.5, last: z - end, s });
    // The walls up there, with two windows you can really look out of.
    q(0.2, 7.7, 0, 0.15, UP, h, tone); q(0.2, 7.7, 7.85, 8, UP, h, tone); q(0.2, 7.7, 0.15, 7.85, 5.35, h, tone * 0.8, "ceiling");
    q(0, 0.2, 0, 8, UP, 3.55, tone); q(0, 0.2, 0, 8, 4.85, h, tone); for (const [u0w, u1w] of [[0, 1.45], [2.55, 5.45], [6.55, 8]]) q(0, 0.2, u0w, u1w, 3.55, 4.85, tone);
  }
  q(-0.12, 0, 0.3, 7.7, 2.75, 3.3, tone * 1.5, "sign");
  // Furniture, and what's on it.
  const put = ([look, d0, d1, u0, u1, high, holds], k, floor) => {
    const b = q(d0, d1, u0, u1, floor, floor + high, 0.45, STOPS[look], { fitted: true }); fittings.push({ look, holds, s, name, floor, high, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, d0, d1, u0, u1, z });
    if (!holds || ["till", "scales"].includes(holds)) return;
    const along = u1 - u0 > d1 - d0, long = along ? u1 - u0 : d1 - d0, deep = along ? [d0, d1] : [u0, u1], flat = look === "table" || look === "basins", rows = flat ? [high] : [0.6, 1.1, 1.6].filter((y) => y < high - 0.2), gap = holds === "book" ? 0.42 : holds === "hat" ? 0.5 : 0.44, n = Math.floor((long - 0.2) / gap);
    rows.forEach((y, r) => { for (let m = 0; m < n; m++) {
      const luck = speck(m + r * 11 + k * 31, z * s); if (luck < 0.24) continue;
      const a = (along ? u0 : d0) + 0.1 + (m + 0.5) * gap + (speck(m, r + z) - 0.5) * 0.08, c = (deep[0] + deep[1]) / 2, [d, u] = along ? [c, a] : [a, c], x = X(d), at = z - u, half = holds === "book" ? 0.19 : 0.13, out = flat ? 0.14 : (deep[1] - deep[0]) / 2 + 0.05, [hx, hz] = along ? [out, half] : [half, out];
      glass.push({ kind: "goods", what: holds, loose: true, set: `${name}${floor ? "up" : ""}${k}`, along, s, x, z: at, y: floor + y, x0: x - hx, x1: x + hx, y0: floor + y, y1: floor + y + (holds === "book" ? 0.34 : 0.27), z0: at - hz, z1: at + hz, tone: 0.2 + speck(m, r + z + k) * 0.65, luck });
    } });
  };
  FITTED[name].forEach((f, k) => put(f, k, 0)); if (up) upstairs.forEach((f, k) => put(f, k, UP));
  rooms.push({ id: rooms.length, name, s, i, x0: Math.min(X(0), X(8)), x1: Math.max(X(0), X(8)), z0: z - 8, z1: z, door: [X(0.65), z - door], out: [X(-0.9), z - door], up: Boolean(up), corners: [[2.2, 1.1], [2.2, 7.1], [6.6, 1.1], [6.4, 6.9]].map(([d, u]) => [X(d), z - u]), loft: up ? [[1, 4], [5.6, 4.4], [5.4, 6.4]].map(([d, u]) => [X(d), z - u]) : null });
}
