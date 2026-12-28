// Six short turns with nobody rushing you, one for each thing you can do.
import { createMatch, pass, POSTS, step } from "./sports-ground-football.js";
const [ELI, JOAN, INES, FINLAY, TAM, BEA, BIRDIE] = [0, 2, 3, 4, 5, 8, 9];
export const LESSONS = [
  { keys: ["arrows", "fast"], says: "Run to the ring. Hold Space to go faster.", phone: "Drag on the left to run to the ring. Hold Sprint to go faster." },
  { keys: ["pass"], says: "Point at Ines and press A to throw. The arrow shows who gets it.", phone: "Point at Ines and press Throw. The arrow shows who gets it." },
  { keys: ["arrows", "shoot"], says: "Run right, at Bea. Just before Bea grabs you, press S to sidestep.", phone: "Run right, at Bea. Just before Bea grabs you, press Sidestep." },
  { keys: ["pass", "shoot"], says: "Press A to become Joan. Then get close to Birdie and press S to tackle.", phone: "Press Switch to become Joan. Then get close to Birdie and press Tackle." },
  { keys: ["shoot"], says: "Tam’s about to throw to Birdie. Stay close, and press S to jump as it comes down.", phone: "Tam’s about to throw to Birdie. Stay close, and press Jump as it comes down." },
  { keys: ["arrows", "shoot"], says: "Aim against the wind arrows with ↑ or ↓. Then hold S, and let go just past the white mark.", phone: "Drag up or down to aim against the wind arrows. Then hold Kick, and let go just past the white mark." },
];
export const PRAISE = ["That’s it. Your breath comes back when you slow down.", "Caught. Now you’re Ines.", "Lovely. Straight past.", "Down goes Birdie. The empty arrow shows who’s next.", "You got a hand to it!", "Over the bar! That’s everything you need."];
const put = (p, x, z, idle = true) => Object.assign(p, { x, z, vx: 0, vz: 0, gone: false, idle, breath: 1, rest: 0, face: p.team ? Math.PI : 0 });
const give = (g, p) => { Object.assign(g.ball, { owner: p, last: p, flight: null, x: p.x, z: p.z }); };
export function lesson(n) {
  const g = createMatch({ level: "gentle" });
  const P = g.players;
  Object.assign(g, { drill: true, state: "play", play: "short", lesson: n, ring: null, events: [], lost: 0, soon: 90, since: 0, open: false, side: 0, line: 0, from: 0, mark: 12, wind: 0.5 });
  for (const p of P) p.gone = true;
  if (n < 2) { put(P[ELI], -5, 0); give(g, P[ELI]); g.me = P[ELI]; }
  if (n === 0) { g.open = true; g.ring = { x: 4, z: -4 }; }
  if (n === 1) { put(P[INES], 6, -5); put(P[FINLAY], 5, 7); }
  if (n === 2) { g.open = true; put(P[INES], -6, 0); put(P[BEA], 4, 0, false); give(g, P[INES]); g.me = P[INES]; }
  if (n === 3) { Object.assign(g, { side: 1, open: true }); put(P[BIRDIE], 2, 1); put(P[JOAN], -3, 3); put(P[ELI], -10, -6); give(g, P[BIRDIE]); g.me = P[ELI]; }
  if (n === 4) { g.side = 1; put(P[TAM], 11, -3); put(P[BIRDIE], -2, 2); put(P[FINLAY], -4.6, 2.6); give(g, P[TAM]); g.me = P[FINLAY]; }
  if (n === 5) { put(P[FINLAY], 6, 0.6); Object.assign(g, { state: "aim", play: "kick", line: 12, long: POSTS - 6, extra: false, aim: 0, charge: null }); Object.assign(g.ball, { owner: null, flight: null, x: 6, z: 0, y: 0.3 }); g.long = POSTS - 6; g.me = P[FINLAY]; }
  return g;
}
/** Moves on by a sixtieth, and says "done" when it has been done, "again" if it needs setting out again, or "short" or "wide" after a kick. */
export function practise(g, input) {
  const { lesson: n, players: P } = g;
  if (g.state === "dead") g.wait = 9; // nothing follows it here
  if (n === 4 && !g.over && g.ball.owner === P[TAM] && (g.soon -= 1) === 0) pass(g, P[TAM], P[BIRDIE], 0);
  step(g, input);
  const events = g.events;
  g.heard = events;
  g.events = [];
  if (g.over) return null;
  const by = (what, who) => events.some((e) => e.what === what && (!who || e.who === who || e.who?.team === who));
  const done = [() => Math.hypot(g.me.x - g.ring.x, g.me.z - g.ring.z) < 0.9, () => by("catch", P[INES]), () => by("dodge"), () => by("tackle"), () => events.some((e) => (e.what === "knock" || e.what === "stolen") && e.who === P[FINLAY]), () => by("good")][n]();
  if (done) { g.over = true; return "done"; }
  if (n === 5 && by("wide")) { g.lost = 1; return g.short ? "short" : "wide"; }
  if (g.lost || g.state === "dead" || (n === 1 && g.open) || (n === 2 && g.me.x > P[BEA].x + 5) || (n === 4 && g.ball.owner === P[BIRDIE])) { g.lost += 1; if (g.lost > 90) return "again"; }
  return null;
}
