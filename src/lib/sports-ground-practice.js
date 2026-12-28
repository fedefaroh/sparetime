// Six short turns with nobody rushing you, one for each thing you can do.
import { createMatch, step } from "./sports-ground-soccer.js";
const [FINLAY, ELI, HAL, JACK] = [4, 2, 5, 6];
export const LESSONS = [
  { keys: ["arrows"], says: "Run to the ring.", phone: "Drag on the left to run to the ring." },
  { keys: ["fast"], says: "Now a longer one. Hold Space to run flat out.", phone: "Now a longer one. Hold Sprint as you run." },
  { keys: ["pass"], says: "Point at Eli and press A to pass. The arrow shows who gets it.", phone: "Point at Eli and press Pass. The arrow shows who gets it." },
  { keys: ["shoot"], says: "Hold S, let go to shoot. Point up or down for a corner.", phone: "Hold Shoot, then let go. Point up or down for a corner." },
  { keys: ["pass"], says: "Jack has the ball, and you’re a long way off. Press A to become Wen.", phone: "Jack has the ball, and you’re a long way off. Press Switch to become Wen." },
  { keys: ["shoot"], says: "Get close to Jack and press S to steal.", phone: "Get close to Jack and press Steal." },
];
const put = (p, x, z) => Object.assign(p, { x, z, vx: 0, vz: 0, gone: false, idle: true, spot: null, wants: 0, down: 0, slide: 0, breath: 1, face: p.team ? Math.PI : 0 });
export function lesson(n) {
  const g = createMatch({ level: "gentle" });
  Object.assign(g, { drill: true, state: "play", lesson: n, ring: null, events: [] });
  for (const p of g.players) p.gone = true;
  const P = g.players;
  const mine = n < 4;
  if (mine) {
    put(P[FINLAY], n === 3 ? 9 : -6, n === 3 ? 2 : 3);
    Object.assign(g.ball, { owner: P[FINLAY], last: P[FINLAY], x: P[FINLAY].x + 0.6, z: P[FINLAY].z });
    g.me = P[FINLAY];
  }
  if (n === 0) g.ring = { x: 1, z: -4 };
  if (n === 1) g.ring = { x: 14, z: 5 };
  if (n === 2) put(P[ELI], 3, -5);
  if (n === 3) put(P[HAL], 21, 1.4);
  if (n > 3) {
    put(P[JACK], -5, 1);
    put(P[1], n === 4 ? -10 : -9.5, n === 4 ? 0 : -1);
    if (n === 4) put(P[FINLAY], 9, -5);
    Object.assign(g.ball, { owner: P[JACK], last: P[JACK], x: -5.6, z: 1 });
    g.me = n === 4 ? P[FINLAY] : P[1];
  }
  return g;
}
/** Moves on by a sixtieth, and says "done" when it has been done, or "again" if it needs setting out again. */
export function practise(g, input) {
  const { me, lesson: n, ball } = g;
  const news = step(g, input);
  g.heard = g.events; // for the sounds; nobody describes a practice
  g.events = [];
  if (n < 2 && !g.ring) return null; // already there
  if (n < 2 && Math.hypot(me.x - g.ring.x, me.z - g.ring.z) < 1.3) return "done";
  if (n === 2 && ball.owner?.i === ELI) return "done";
  if (n === 3 && news === "goal") return "done";
  if (n === 4 && news === "switch") return "done";
  if (n === 5 && news === "won") return "done";
  // The ball got away, or somebody saved it.
  if ((n === 2 || n === 3) && ball.owner !== me) { g.lost = (g.lost ?? 0) + 1; if (g.lost > 130 || ball.owner?.keeper) return "again"; } else g.lost = 0;
  if (n < 2 && ball.owner !== me && !me.slide) { g.lost = (g.lost ?? 0) + 1; if (g.lost > 130) return "again"; }
  return null;
}
