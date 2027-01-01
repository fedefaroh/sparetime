// What there is to hear from where the car is in Night Drive: the sea, the height, the trees, the houses, whoever's passing, and
// what the wheels have just gone over. It's all read from the road itself, so it's heard where it's seen. No React.
import { onSlabs } from "./night-drive-airfield.js";
import { hasPavement } from "./night-drive-ride.js";
import { HALF_ROAD, SEG, along } from "./night-drive-roads.js";

const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const wrap = (i, count) => ((i % count) + count) % count;

/** How much of what's round about is so, from 0 to 1, with what's nearest counting most. */
function about(road, at, reach, is) {
  const place = at / SEG - 0.5;
  const from = Math.floor(place);
  let [sum, all] = [0, 0];
  for (let n = -reach; n <= reach + 1; n += 1) {
    const counts = Math.max(0, 1 - Math.abs(from + n - place) / (reach + 1));
    all += counts;
    if (is(wrap(from + n, road.count))) sum += counts;
  }
  return sum / all;
}

/** { sea, side, high, leaves, close }, each from 0 to 1, and `side` from -1, the sea's on your left, to 1. */
export function placeOf(road, { at, across, facing }) {
  const off = 1 / (1 + Math.max(0, Math.abs(across) - 8) / 14); // further out in the open, less of what's beside the road
  const [left, right] = [0, 1].map((side) => about(road, at, 14, (i) => road.sea[side][i]));
  const up = along(road, road.height, at) - Math.min(0, road.low);
  const open = about(road, at, 6, (i) => road.beside[i] === "open" || road.beside[i] === "wall" || road.beside[i] === "field" || road.beside[i] === "bridge");
  const homes = about(road, at, 4, (i) => road.beside[i] === "street") + about(road, at, 4, (i) => road.beside[i] === "houses") * 0.45;
  const roof = road.under ? about(road, at, 1, (i) => road.under[i]) : 0;
  return {
    sea: Math.max(left, right) / (1 + up / 30), side: (right - left) * Math.cos(facing),
    high: open * clamp(up / 70), leaves: about(road, at, 7, (i) => road.beside[i] === "wood") * off, close: clamp(homes + roof) * off,
  };
}

/** The nearest other car, as it's heard: how far, which side from -1 to 1, and `comes`, metres a second nearer. Null with nobody near. */
export function nearestOf(others, drive, before) {
  let near = null;
  for (const { at, across, car } of others) {
    const [ahead, aside] = [at - drive.at, across - drive.across];
    const far = Math.hypot(ahead, aside);
    if (far < 90 && (!near || far < near.far)) near = { car, far, ahead, side: (aside * Math.cos(drive.facing) - ahead * Math.sin(drive.facing)) / Math.max(far, 1) };
  }
  // Only the same car can have come nearer.
  return near && { ...near, comes: before && Math.abs(before.far - near.far) < 2 ? clamp((before.far - near.far) * 60, -90, 90) : 0 };
}

const AXLES = [1.25, -1.25]; // metres from the middle of the car
const SLAB = 6; // metres of concrete between joints, as it's drawn
const isBridge = (road, i) => road.beside[wrap(i, road.count)] === "bridge";
/** Where you were, for `passedOver` to look back at. */
export const spotIn = ({ at, across, surface }) => ({ at, across, surface });
/** What the wheels have gone over since `before`, each { what, hard }: a "joint" under either axle, a "kerb" or a "splash". */
export function passedOver(road, before, drive) {
  const pace = Math.abs(drive.ahead);
  if (!before || Math.abs(drive.at - before.at) > 4 || pace < 0.6) return [];
  const heard = [];
  const hard = clamp(pace / 26, 0.15);
  const turned = Math.cos(drive.facing);
  for (const axle of Math.abs(drive.across) < HALF_ROAD + 6 || onSlabs(road, drive.at, drive.across) ? AXLES : []) {
    const [a, b] = [before.at + axle * turned, drive.at + axle * turned].sort((x, y) => x - y);
    const i = Math.floor(b / SEG - 0.88);
    const join = (i + 0.88) * SEG;
    if (join > a && join <= b && isBridge(road, i) !== isBridge(road, i + 1)) heard.push({ what: "joint", hard });
    else if (Math.abs(drive.across) > HALF_ROAD + 0.3 && Math.floor(a / SLAB) !== Math.floor(b / SLAB) && onSlabs(road, drive.at, drive.across)) heard.push({ what: "joint", hard: hard * 0.55 });
  }
  const up = ({ across }) => Math.abs(across) > HALF_ROAD + 0.1;
  if (up(before) !== up(drive) && hasPavement(road, drive.at)) heard.push({ what: "kerb", hard });
  if (drive.surface === "puddle" && before.surface !== "puddle") heard.push({ what: "splash", hard });
  return heard;
}
