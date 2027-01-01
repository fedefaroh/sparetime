// Where you are in Blackout and where a sound comes from: what sort of room it's in, what's underfoot, and what's in the way. No sound is made here. No React.
import { HANGARS, HUT as GATE, SHED as STORE, TOWER } from "./blackout-airfield.js";
import { CABIN, HUT } from "./blackout-forest.js";
import { FRONT, SIDE } from "./blackout-hotel.js";
import { HALL, SHED } from "./blackout-mast.js";
import { HOUSE } from "./blackout-orchard.js";
import { clear } from "./blackout-rules.js";
const { abs, atan2, cos, hypot, max, min, sin } = Math;

const within = (x, z, { x0, x1, z0, z1 }) => x > x0 && x < x1 && z > z0 && z < z1;
const about = (half, back, front) => ({ x0: -half, x1: half, z0: back, z1: front });
// Under a roof, in each place: [where, what it sounds like in there, what the floor is]. The first that fits is the one.
const UNDER = {
  orchard: [[about(HOUSE.x, HOUSE.back, HOUSE.front), "room"], [{ x0: 16.6, x1: 24, z0: -58.2, z1: -51 }, "hut", "grass"]],
  hotel: [[about(10.6, -78, -30), "hall"], [about(13.2, -30, FRONT), "hall"], [about(SIDE, -78, FRONT), "hush"]],
  airfield: [...HANGARS.map((h) => [h, "hangar"]), [STORE, "room"], [GATE, "hut"], [about(TOWER.x, TOWER.back, TOWER.front), "room"]],
  forest: [[about(HUT.x, HUT.back, HUT.front), "hut"], [CABIN, "hut", "wood"]],
  mast: [[about(HALL.x, HALL.back, HALL.front), "room"], [SHED, "hut"]],
  yard: [[{ x0: -30, x1: 30, z0: -4.6, z1: 30 }, "hut"]],
};
const OPEN = { street: "street", orchard: "orchard", hotel: "street", airfield: "field", forest: "wood", mast: "hill", yard: "orchard" };

/** What it sounds like at a spot: { kind, roof, floor }. */
export function spaceAt(place, x, z, y = 0) {
  const own = (at) => place.floor?.(x, z, y) ?? at;
  if (place.id === "street") return place.rooms.some((r) => within(x, z, r)) ? { kind: "room", roof: true, floor: "wood" } : { kind: "street", roof: false, floor: "stone" };
  if (place.id === "mast" && y > 1) return { kind: "hill", roof: false, floor: own("metal") };
  const roof = UNDER[place.id]?.find(([at]) => within(x, z, at));
  return roof ? { kind: roof[1], roof: true, floor: roof[2] ?? own("stone") } : { kind: OPEN[place.id] ?? "field", roof: false, floor: own("stone") };
}

/** How much there is between your ears and a spot, 0 to 1. A tree or a post isn't a wall: sound comes round it, so it's asked three times, a little to each side. */
export function between(w, x, y, z) {
  const d = hypot(x - w.x, z - w.z); if (d < 0.8) return 0;
  const k = min(1.3, d * 0.3) / d, [ox, oz] = [-(z - w.z) * k, (x - w.x) * k]; let shut = 0;
  for (const s of [0, -1, 1]) if (!clear(w.x, w.eye, w.z, x + ox * s, y, z + oz * s)) shut += 1;
  return shut / 3;
}

/** Which way it is from how you're facing, as a step of one metre: [right, up, back]. */
export function wayOf(w, x, y, z) {
  const [dx, dy, dz] = [x - w.x, y - w.eye, z - w.z], d = hypot(dx, dy, dz); if (d < 0.4) return [0, 0, -1];
  const turn = atan2(-dx, -dz) - w.yaw, flat = hypot(dx, dz) / d; return [-sin(turn) * flat, dy / d, -cos(turn) * flat];
}

/**
 * How a sound from a spot gets to you: { way, high, echo, kind }. `high` is the highest of it that's left, for the air, the walls and your own head
 * are all in the way of the top of it, and `echo` is how much of it comes back off whatever's round it.
 */
export function heardFrom(w, x, y, z) {
  const way = wayOf(w, x, y, z), far = hypot(x - w.x, y - w.eye, z - w.z), shut = between(w, x, y, z), space = spaceAt(w.place, x, z, y - 1);
  const high = max(420, 19_000 * Math.exp(-far / 46) * (1 - 0.35 * max(0, way[2])) * (1 - 0.9 * shut));
  return { way, high, shut, level: 1 - 0.38 * shut, echo: min(1.5, 0.35 + far / 36 + shut * 0.3), kind: space.kind };
}

/** How high up you are, for the wind: 0 on the ground, 1 at the top of the mast. */
export const heightOf = (w) => min(1, max(0, abs(w.y)) / 12);
