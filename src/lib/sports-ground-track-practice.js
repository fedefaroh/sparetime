// Five short turns on the track with nobody rushing you, one for each thing you can do.
import { createMatch, LANE, runner, SQUADS, step } from "./sports-ground-track.js";
const [[INES, ELI, JOAN], [CLEMENT, , IVO]] = SQUADS;
export const LESSONS = [
  { keys: ["fast"], says: "You run by yourself. Hold Space to run harder, and let go when your breath comes quickly. Catch Clement.", phone: "You run by yourself. Hold Run harder, and let go when your breath comes quickly. Catch Clement." },
  { keys: ["arrows"], says: "Get in behind Ivo and stay there. It’s easier on your breath. ↑ and ↓ move you across.", phone: "Get in behind Ivo and stay there. It’s easier on your breath. Drag up or down to move across." },
  { keys: ["shoot"], says: "Three hurdles. Press S as your foot reaches the chalk mark in front of each one.", phone: "Three hurdles. Press Jump as your foot reaches the chalk mark in front of each one." },
  { keys: ["pass"], says: "Joan will set off as you come. Get level, then press A. The further along the chalk, the faster she’s going.", phone: "Joan will set off as you come. Get level, then press Hand over. The further along the chalk, the faster she’s going." },
  { keys: ["shoot"], says: "You and Clement, side by side. Hold Space, then press S to lean just before the line.", phone: "You and Clement, side by side. Hold Run harder, then press Lean just before the line." },
];
export const PRAISE = ["Caught. Breath comes back when you ease off, so spend it and save it.", "That’s it. Let them do the work, then step out and go past.", "Over all three. Nobody falls here, but a clipped one costs you.", "Lovely. The baton never slowed down.", "By a nose. Lean too soon and you slow down, so leave it late."];
/** Everybody else in a lesson only does what the lesson needs. */
const jog = (hard) => () => ({ side: 0, hard, jump: false, hand: false });
export function lesson(n) {
  const g = createMatch({ level: "gentle" });
  const [from, kind] = [[182, 1], [182, 1], [-90, 0], [70, 2], [-56, 0]][n];
  Object.assign(g, { drill: true, lesson: n, state: "run", since: 0, events: [], heard: [], next: [null, null], leg: [0, 0], home: [], kept: 0 });
  g.race = { id: ["hurdles", "long", "relay"][kind], name: "Practice", says: "", from, to: [9999, 9999, 0, 480, 0][n], teams: [[ELI, JOAN, INES, ELI], [CLEMENT]] };
  g.me = runner([INES, INES, ELI, ELI, JOAN][n], 0, from, n === 1 ? LANE * 2 : n > 2 ? 0 : LANE);
  g.runners = [g.me];
  g.me.v = n === 2 ? 0 : 6;
  if (n === 0) { const c = runner(CLEMENT, 1, from + 11, LANE * 2); c.v = 6; g.runners.push(c); g.think = jog(0); }
  if (n === 1) { const c = runner(IVO, 1, from + 3, 0); c.v = 6; g.runners.push(c); g.think = jog(0.12); }
  if (n === 2) g.hurdles = [-72, -58, -44];
  else g.hurdles = [];
  if (n === 3) { const j = runner(JOAN, 0, 112, 0); j.wait = true; j.plan = { hand: 1 }; g.next[0] = j; g.runners.push(j); }
  if (n === 4) { const c = runner(CLEMENT, 1, from + 1.2, LANE); c.v = 6; g.runners.push(c); g.think = jog(0.8); }
  return g;
}
/** A sixtieth of a second of a lesson. "done", "again", or null. */
export function practise(g, input) {
  const events = g.events;
  step(g, input);
  const n = g.lesson;
  const other = g.runners[1];
  const saw = (what) => events.some((e) => e.what === what);
  let how = null;
  if (n === 0 && g.me.d > other.d + 0.5) how = "done";
  if (n === 1) { g.kept = g.me.tucked ? g.kept + 1 / 60 : Math.max(0, g.kept - 1 / 120); if (g.kept > 2.6) how = "done"; else if (g.me.d > other.d + 5 || g.me.d < other.d - 16) how = "again"; }
  if (n === 2) { if (saw("clip")) g.kept = 1; if (g.me.d > -38) how = g.kept ? "again" : "done"; }
  if (n === 3) { if (saw("smooth") || saw("hand")) how = "done"; else if (saw("late")) how = "again"; }
  if (n === 4 && g.me.done !== null && other.done !== null) how = g.me.leant ? "done" : "again";
  g.heard = events.splice(0);
  if (g.over) return null;
  if (how) g.over = true;
  return how;
}
export const AGAIN = ["Once more.", "They got away. Once more.", "You clipped one. Once more.", "Joan had to stop and wait. Once more.", "No lean that time. Once more, and press it just before the line."];
