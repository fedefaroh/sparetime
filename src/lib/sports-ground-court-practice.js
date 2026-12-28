// Basketball's six lessons: six short turns with nobody rushing you, one for each thing you can do.
import { createMatch, HOOP, step } from "./sports-ground-basketball.js";
const [ELI, JOAN, FINLAY, OTTO, SID] = [0, 1, 2, 4, 5];
export const LESSONS = [
  { keys: ["arrows", "fast"], says: "Run to the ring. Hold Space to go faster.", phone: "Drag on the left to run to the ring. Hold Sprint to go faster." },
  { keys: ["pass"], says: "Point at Eli and press A to pass. The arrow shows who gets it.", phone: "Point at Eli and press Pass. The arrow shows who gets it." },
  { keys: ["shoot"], says: "Hold S to jump. Let go at the very top.", phone: "Hold Shoot to jump. Let go at the very top." },
  { keys: ["arrows", "fast", "shoot"], says: "Run at the hoop, then hold S close to it. Let go at the top again.", phone: "Run at the hoop, then hold Shoot close to it. Let go at the top again." },
  { keys: ["pass", "shoot"], says: "Press A to become Joan. Then get close to Otto and press S to steal.", phone: "Press Switch to become Joan. Then get close to Otto and press Steal." },
  { keys: ["shoot"], says: "Stay close to Sid. When Sid bends to shoot, press S to jump.", phone: "Stay close to Sid. When Sid bends to shoot, press Jump." },
];
export const PRAISE = ["That’s it. Your breath comes back when you slow down.", "Lovely. Now you’re Eli.", "It’s in! That’s all there is to it.", "Straight in. That’s the surest shot there is.", "Yours. The empty arrow shows who’s next.", "Blocked! That’s everything you need."];
const put = (p, x, z) => Object.assign(p, { x, z, vx: 0, vz: 0, gone: false, idle: true, spot: null, wants: 0, breath: 1, face: p.team ? Math.PI : 0 });
const give = (g, p) => { Object.assign(g.ball, { owner: p, last: p, x: p.x + 0.4, z: p.z }); };
export function lesson(n) {
  const g = createMatch({ level: "gentle" });
  Object.assign(g, { drill: true, state: "play", lesson: n, ring: null, events: [], lost: 0, wait: 0 });
  for (const p of g.players) p.gone = true;
  const P = g.players;
  if (n < 4) {
    put(P[FINLAY], [-5, -2, HOOP - 3.6, 1.5][n], [2.5, 2, 0.8, 1][n]);
    give(g, P[FINLAY]);
    g.me = P[FINLAY];
  }
  if (n === 0) g.ring = { x: 4, z: -2.5 };
  if (n === 1) put(P[ELI], 4, -3);
  if (n === 4) { put(P[OTTO], -4.5, 0.5); put(P[JOAN], -7.2, 0); put(P[FINLAY], 3.5, -3); give(g, P[OTTO]); g.me = P[FINLAY]; }
  if (n === 5) { put(P[SID], -5, 0.6); put(P[FINLAY], -6.2, 0.5); give(g, P[SID]); g.me = P[FINLAY]; g.soon = 110; g.noSteal = true; }
  return g;
}
/** Moves on by a sixtieth, and says "done" when it has been done, "again" if it needs setting out again, or "soon" or "late" after a shot let go at the wrong time. */
export function practise(g, input) {
  const { lesson: n, ball, players } = g;
  if (n === 5 && !g.over && (g.soon -= 1) === 0) players[SID].gather = 0.3;
  const news = step(g, input);
  const blocked = g.events.some((e) => e.what === "block" && e.who.team === 0);
  g.heard = g.events; // for the sounds; nobody describes a practice
  g.events = [];
  if (g.over) return null;
  const done = [() => g.ring && Math.hypot(g.me.x - g.ring.x, g.me.z - g.ring.z) < 0.9, () => ball.owner === players[ELI], () => news === "basket", () => news === "basket" && g.by.from < 2.7, () => news === "won", () => blocked][n]();
  if (done) { g.over = true; return "done"; }
  if (n < 4 && ball.owner !== players[FINLAY]) {
    g.lost += 1;
    if (g.lost === 40 && ball.shot && !ball.shot.made) return ball.shot.how === "early" ? "soon" : "late";
    if (g.lost > 150) return "again";
  } else g.lost = 0;
  if (n === 5 && ball.owner !== players[SID]) { g.lost += 1; if (g.lost > 110) return "again"; }
  return null;
}
