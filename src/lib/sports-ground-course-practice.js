// Six short turns with nobody rushing you, one for each thing you can do.
import { createMatch, GIVEN, nextHole, step, turn } from "./sports-ground-golf.js";
const [INES, FINLAY] = [0, 1];
export const LESSONS = [
  { keys: ["shoot"], says: "Hold S. The light runs out along the grass. Let go when it’s in the ring.", phone: "Hold Swing. The light runs out along the grass. Let go when it’s in the ring." },
  { keys: ["pass", "shoot"], says: "Trees in the way. Press A so it’s Finlay, who hits it high, and go over them.", phone: "Trees in the way. Press the button that says Finlay, who hits it high, and go over them." },
  { keys: ["arrows", "shoot"], says: "The wind’s blowing down the picture. Aim a little above the ring with ← or ↑, then swing.", phone: "The wind’s blowing down the picture. Drag up to aim a little above the ring, then swing." },
  { keys: ["fast", "shoot"], says: "Hold Space to look ahead at the flag. Then get the ball onto the green.", phone: "Hold Look ahead to see the flag. Then get the ball onto the green." },
  { keys: ["shoot"], says: "On the green it’s the same, only gentle. Let go when the light’s on the hole, or just past it.", phone: "On the green it’s the same, only gentle. Let go when the light’s on the hole, or just past it." },
  { keys: ["arrows", "shoot"], says: "The chalk marks show which way the ground leans. Aim above the hole, and let it come down.", phone: "The chalk marks show which way the ground leans. Aim above the hole, and let it come down." },
];
export const PRAISE = ["Right where you looked. It always rolls on a little after it lands.", "Over the top! Ines is low and careful, and Finlay’s high and hopeful.", "You let the wind do some of it. A low one from Ines hardly notices the wind.", "On the green. The number on the light is how far it’ll go.", "In it goes.", "Lovely. That’s everything you need."];
const plain = { name: "Practice", says: "", pin: [140, 0], path: [[0, 0], [140, 0]], wide: 14, green: 10, slope: [0, 0], sand: [], water: [], trees: [] };
const SETS = [
  { ring: { x: 56, z: 0, r: 7 }, who: INES },
  { hole: { trees: [[40, -7], [43, 0], [41, 7], [50, -12], [50, 11], [52, -4], [53, 4]].map(([x, z]) => ({ x, z, r: 4.2, h: 16 })) }, who: INES },
  { ring: { x: 98, z: 0, r: 7 }, who: FINLAY, wind: { x: 0, z: 2.5 } },
  { who: FINLAY },
  { who: INES, at: [134, 0] },
  { who: INES, at: [133, -1], hole: { slope: [0, 1.1] } },
];
export function lesson(n) {
  const g = createMatch({ level: "gentle" });
  const { hole, ring = null, who, wind = { x: 0, z: 0 }, at } = SETS[n];
  g.drill = true;
  nextHole(g, { ...plain, ...hole });
  Object.assign(g, { lesson: n, ring, wind, fresh: false, events: [], lost: 0 });
  g.balls[1].done = true; g.balls[1].x = g.pin.x; // nobody else is playing
  Object.assign(g.ball, { z: 0 }, at && { x: at[0], z: at[1], shots: 1 });
  g.who = g.people[0][who];
  g.turn = Math.atan2(g.pin.z - g.ball.z, g.pin.x - g.ball.x);
  return g;
}
/** Moves on by a sixtieth, and says "done" when it has been done, or "again" if it needs setting out again. */
export function practise(g, input) {
  step(g, input);
  g.heard = g.events;
  g.events = [];
  const land = g.heard.find((e) => e.what === "land");
  if (land) g.land = land;
  if (g.over || g.state !== "rest") return null;
  const { ball, ring, pin, lesson: n } = g;
  const left = Math.hypot(ball.x - pin.x, ball.z - pin.z);
  const inside = () => g.land && Math.hypot(g.land.x - ring.x, g.land.z - ring.z) < ring.r + 1.5; // where it came down, before it rolled on
  const done = [inside, () => ball.x > 62, inside, () => left < g.hole.green, () => left < GIVEN, () => left < GIVEN][n]() && !g.lost;
  if (done) { g.over = true; return "done"; }
  if (!g.ready) return null;
  if (n !== 3 || g.lost || ball.shots > 5) return "again";
  g.ready = false; // onto the green in as many as you like
  turn(g);
  return null;
}
