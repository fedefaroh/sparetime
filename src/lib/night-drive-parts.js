// One part of a car from the Garage, up close, for choosing from. No React.
import { drawBody } from "./night-drive-body.js";
import { Z } from "./night-drive-workshop.js";

const PI = Math.PI;
const endsOf = ({ body }) => {
  const all = body.lower.map(([forward]) => forward);
  return { tail: Math.min(...all), nose: Math.max(...all) };
};
const whole = (turn) => () => [turn, [0, 0.72, 0], 0.98];
const long = ({ tall }, { tail, nose }) => [PI / 2, [0, Math.max(0.72, tall / 2), (nose + tail) / 2], Math.min(0.98, 4.5 / (nose - tail), 1.75 / tall)]; // all of it, however long or tall
// How far round it stands, the point looked at in metres (right, up, forward), and how close.
const SIGHTS = {
  shape: long, height: long, driven: long, shade: whole(2.2), roof: whole(2.1), panel: whole(1.9), mark: whole(1.75),
  top: () => [1.9, [0, 1.25, -0.2], 1.05],
  aerial: () => [1.1, [0, 1.35, -0.6], 1.2],
  tyres: ({ body }) => [PI / 2 + 0.25, [-body.half, body.tyre, body.axles[1]], 3.6],
  bumper: (_, { nose }) => [2.55, [0, 0.55, nose], 1.75],
  engine: (_, { nose }) => [2.5, [0, 0.95, nose - 0.6], 1.7],
  lights: (_, { nose }) => [2.75, [0, 0.85, nose], 1.6],
  fogs: (_, { nose }) => [2.75, [0, 0.45, nose], 1.9],
  pipes: (_, { tail }) => [0.55, [0, 0.4, tail], 2.1],
  tails: (_, { tail }) => [0.4, [0, 0.7, tail], 1.7],
  behind: (_, { tail }) => [0.8, [0, 0.9, tail], 1.35],
};
// How many times round each spring goes, how tall it stands with the car on it, and how thick it is.
const COILS = { soft: [4, 44, 3], usual: [5, 38, 4], firm: [4, 26, 5] };
function drawSpring(p, kind) {
  const [turns, tall, thick] = COILS[kind];
  const [middle, foot, gap] = [Math.floor(p.width / 2), p.height - 9, tall / turns];
  p.rect(middle - 2, foot - tall - 5, 4, tall + 6, 0.5);
  for (const [from, light] of [[0.5, 0.42], [0, 0.88]]) for (let i = 0; i < turns; i += 1) {
    const [low, high] = [foot - (i + from) * gap, foot - (i + from + 0.5) * gap];
    const [one, other] = from ? [14, -14] : [-14, 14]; // round the back, then across the front
    p.shape([[middle + one, low], [middle + other, high], [middle + other, high - thick], [middle + one, low - thick]], light);
  }
  for (const y of [foot - tall - 4, foot]) p.rect(middle - 17, y, 34, 4, 0.1);
}
/** Draws a part of a car into `p`, seen from where it's best seen. */
export function drawPart(p, car, part) {
  const { width: w, height: h } = p;
  p.level.fill(0.3);
  if (part === "springs") {
    drawSpring(p, car.plan.springs);
    return;
  }
  if (part === "charm") {
    const kind = car.body.fitted.charm;
    p.rect(w / 2 - 22, 8, 44, 11, 0.06); p.rect(w / 2 - 20, 10, 40, 7, 0.62);
    if (kind !== "nothing") p.rect(w / 2, 19, 1, 12, 0.8);
    if (kind === "dice") for (const x of [-9, 2]) { p.rect(w / 2 + x, 31, 9, 9, 0.95); p.rect(w / 2 + x + 2, 33, 2, 2, 0.02); p.rect(w / 2 + x + 5, 36, 2, 2, 0.02); }
    if (kind === "pine") for (const k of [0, 1, 2]) p.shape([[w / 2 + 0.5, 28 + k * 6], [w / 2 + 6 + k * 2, 38 + k * 6], [w / 2 - 5 - k * 2, 38 + k * 6]], 0.95);
    if (kind === "moon") { p.disc(w / 2, 40, 9, 0.95); p.disc(w / 2 + 4, 38, 8, 0.3); }
    return;
  }
  const [turn, [right, up, forward], near] = SIGHTS[part](car, endsOf(car));
  const reach = 176 * near * Math.min(w / 118, h / 66);
  const [x, z] = [right * Math.cos(turn) + forward * Math.sin(turn), Z + forward * Math.cos(turn) - right * Math.sin(turn)];
  const eye = { middle: w / 2 - (x * reach) / z, horizon: h / 2 + ((up - 1.2) * reach) / z, reach, up: 1.2 };
  const ground = eye.horizon + (1.2 * reach) / Z;
  p.rect(0, ground - 6, w, h, 0.2);
  drawBody(p, car, eye, { x: 0, z: Z, ground: 0, yaw: turn, roll: 0, pitch: 0, steer: 0, light: 0.72, braking: false, reversing: false, lamps: [part === "lights" || part === "fogs", part === "lights" || part === "fogs"], fine: true, empty: true, tick: null });
}

