// Six short turns with nobody hurrying you, one for each thing you can do.
import { createMatch, launch, SQUADS, step } from "./sports-ground-baseball.js";
export const LESSONS = [
  { keys: ["shoot"], says: "Watch it all the way in. Press S to swing as it gets to you.", phone: "Watch it all the way in. Press Swing as it gets to you." },
  { keys: ["arrows", "shoot"], says: "Hold ↑ as you swing, to hit it up and over them.", phone: "Drag up on the left as you swing, to hit it up and over them." },
  { keys: [], says: "This one’s nowhere near the chalk. Don’t swing at it.", phone: "This one’s nowhere near the chalk. Don’t swing at it." },
  { keys: ["pass"], says: "Joan’s on third. When it’s been hit, press A to send Joan home.", phone: "Joan’s on third. When it’s been hit, press Go on to send Joan home." },
  { keys: ["arrows", "shoot"], says: "Your turn to pitch. Put the mitt inside the chalk with the arrows, and press S.", phone: "Your turn to pitch. Drag on the left to put the mitt inside the chalk, and press Fast." },
  { keys: ["arrows", "shoot"], says: "Run to the ball. When you have it, hold → for first base and press S to throw.", phone: "Run to the ball. When you have it, drag right for first base and press Throw." },
];
export const PRAISE = ["That’s it. Early goes one way, late goes the other.", "Up it goes. ↓ keeps it on the ground instead.", "Good eye. Four of those and you walk to first.", "Joan’s home, and that’s a run.", "Strike. A throws a slow one, and an arrow bends it on the way.", "Out! You can press S to dive for one, too."];
/** Why a lesson is being set out again, said before what to do. */
export const WHY = { early: "A little too early.", late: "A little too late.", waited: "That was a good one to hit.", flat: "That was a hit, but along the ground.", swung: "Leave this one.", wide: "Just outside the chalk.", again: "Once more." };
export function lesson(n) {
  const g = createMatch({ level: "gentle" });
  g.events = [];
  Object.assign(g, { drill: true, lesson: n, top: n > 3, wait: 40, lost: 0, swung: false });
  const team = n > 3 ? 1 : 0;
  g.fielders.forEach((f, i) => Object.assign(f, { team: 1 - team, who: SQUADS[1 - team][i] }));
  g.batter = SQUADS[team][n > 3 ? 1 : 2];
  g.lines = [[0], [0]];
  if (n < 3) g.script = { kind: "slow", x: n === 2 ? 0.95 : 0, y: 0.9, bend: 0 };
  if (n === 3) { g.runners = [{ who: SQUADS[0][3], s: 54, base: 3, goal: 3, run: 0, must: null }]; g.wait4you = true; g.wait = 9999; g.soon = 90; }
  if (n === 4) g.noSwing = true;
  if (n === 5) { g.wait = 9999; g.soon = 90; }
  return g;
}
/** Moves on by a sixtieth, and says "done", "again" if it needs setting out again, or "early" or "late" for a swing at the wrong time. */
export function practise(g, input) {
  const n = g.lesson;
  if (g.finished) { step(g, { x: 0, z: 0 }); g.heard = g.events; g.events = []; return null; }
  if (g.soon && (g.soon -= 1) === 0) launch(g, n === 3 ? 24 : -20, n === 3 ? 1 : -3, n === 3 ? 26 : 19);
  // Only what's being shown, so nothing else gets in the way.
  step(g, n < 4 && n !== 3 && g.state === "live" ? { x: 0, z: 0 } : input);
  const did = (what) => g.events.some((e) => e.what === what);
  const [hit, foul, miss, looked, ball, run, out] = ["hit", "foul", "miss", "looking", "ball", "run", "force"].map(did);
  const { swing } = g;
  g.heard = g.events;
  g.events = [];
  const done = [hit, hit && swing?.aim.z < 0, ball, run, looked, out || did("tag")][n];
  if (done) { g.finished = true; return "done"; }
  if (n < 2 && (miss || foul)) return swing.off < 0 ? "early" : "late";
  if (n === 1 && hit) return "flat";
  if (n < 2 && looked) return "waited";
  if (n === 2 && (hit || foul || miss)) return "swung";
  if (n === 4 && ball) return "wide";
  if ((n === 3 || n === 5) && !g.soon && g.state !== "live") return "again";
  return null;
}
