// Football, five a side: the whole game, with no picture and no React. x runs the length of the field and z across it, in yards.
// Harbour always go to the right. Each play is chosen, snapped and run live, until the ball is down.
const DT = 1 / 60;
export const [LONG, WIDE, END] = [60, 26, 6]; // goal line to goal line, side to side, and how deep each end is
export const [GOAL, EDGE, POSTS] = [LONG / 2, WIDE / 2, LONG / 2 + END]; // the posts stand at the back of each end
export const [TRIES, NEED, REACH] = [4, 12, 40]; // tries, yards to the chalk line, and the longest kick worth trying
const POST = 3; // from the middle to each post
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const way = (team) => (team ? -1 : 1);
/** `pace` is how fast the other side run, `hold` how long your blockers keep them off you, `lag` how soon they see what's happening, `hand` how good they are at getting to a throw, `grip` their tackling, `aim` how far their own throws and kicks stray, and `help` how good your side is when you're somebody else. */
export const LEVELS = {
  gentle: { pace: 0.91, hold: 4.3, lag: 0.36, hand: 0.65, grip: 0.8, aim: 1.6, help: 0.88 },
  fair: { pace: 0.94, hold: 3.7, lag: 0.3, hand: 0.85, grip: 0.83, aim: 1.15, help: 0.85 },
  hard: { pace: 0.99, hold: 3, lag: 0.22, hand: 1.05, grip: 0.89, aim: 0.75, help: 0.8 },
};
// Who throws, who blocks, who blocks, who stays near, who goes long.
export const SQUADS = [
  [{ name: "Eli", about: "Saves seeds in old tins. Never wastes a throw.", aim: 0.5 }, { name: "Wen", about: "Mends boats. Doesn’t get moved.", pace: 0.9, block: 1.25 }, { name: "Joan", about: "Has a new baby, and is used to not stopping.", pace: 0.95, block: 1.05, breath: 1.3 }, { name: "Ines", about: "Keeps the north light. Catches whatever comes near.", catch: 0.12 }, { name: "Finlay", about: "Home from sea. Goes long.", pace: 1.06 }],
  [{ name: "Tam", about: "Watches from the tower. Sees your throw before you make it.", sees: 0.45 }, { name: "Otis", about: "Mends engines. Very hard to move.", pace: 0.88, block: 1.25, push: 1.2 }, { name: "Lou", about: "Drives the fuel lorry. Slow to start, then impossible to stop.", pace: 0.9, slow: true, strong: 0.35 }, { name: "Bea", about: "Lights the runway every evening, just in case. Always in the right place.", sees: 0.75, catch: 0.05 }, { name: "Birdie", about: "Flies the mail. The fastest one out there.", pace: 1.07 }],
];
/** Where everybody lines up and where the two who catch go: [yards past the ball, across]. */
export const PLAYS = {
  run: { name: "Run", says: "Hand it off, and follow your blockers.", home: [[-4.5, 0], [-0.8, -2.1], [-0.8, 2.1], [-5, 3], [-0.6, -7]], routes: [[], [[4, -6]]] },
  short: { name: "Short", says: "A quick throw. Safe, but small.", home: [[-4.5, 0], [-0.8, -2.1], [-0.8, 2.1], [-0.6, 7], [-0.6, -8]], routes: [[[3, 7], [6.5, 1.5], [8, -3]], [[8.5, -8], [7, -5.5], [8.5, -2]]] },
  long: { name: "Long", says: "Wait for somebody to get free.", home: [[-5, 0], [-0.8, -2.1], [-0.8, 2.1], [-0.6, 7.5], [-0.6, -9]], routes: [[[9, 7.5], [12.5, 2], [13, -5]], [[8, -8.5], [30, -6]]] },
};
export const CALLS = ["run", "short", "long"];
const tell = (g, what, who = null, to = null) => g.events.push({ what, who, to });
const mates = (g, p) => g.players.filter((o) => o.team === p.team && o !== p && !o.gone);
const others = (g, team) => g.players.filter((o) => o.team !== team && !o.gone);
const nearest = (list, at) => list.reduce((best, o) => (!best || far(o, at) < far(best, at) ? o : best), null);

export function createMatch({ level = "gentle", seconds = 120, random = Math.random, auto = false } = {}) {
  const g = {
    level: LEVELS[level], random, auto, tick: 0, players: [], events: [], score: [0, 0], half: 1, seconds, clock: seconds, golden: false, state: "choose",
    ball: { x: 0, z: 0, y: 1, owner: null, last: null, flight: null, spin: 0 }, me: null, side: 0, line: 0, mark: 0, down: 1, pick: "short", play: null, flip: 1, since: 0, wait: 0, wind: 0, aim: 0, charge: null, how: "", mail: null, chose: {},
    yards: [0, 0], caught: [0, 0], thrown: [0, 0], tackles: [0, 0], taken: [0, 0], was: {}, turned: [], // the last two are what was held a moment ago, and who you've lately been
  };
  for (const team of [0, 1]) SQUADS[team].forEach((who, i) => g.players.push({ i, team, who, x: way(team) * -8, z: (i - 2) * 3, vx: 0, vz: 0, face: team ? Math.PI : 0, run: 0, breath: 1, down: 0, up: 0, air: 0, dodge: 0, rest: 0, lunge: 0, held: null, hold: 0, free: 0, go: 0, leg: 0, over: 0 }));
  g.wind = blow(g);
  start(g, 0);
  for (const p of g.players) Object.assign(p, homeOf(g, p));
  return g;
}
const blow = (g) => Math.round((g.random() * 2 - 1) * 10) / 10;
export function secondHalf(g) {
  Object.assign(g, { half: 2, clock: g.seconds, wind: blow(g) });
  start(g, 1);
}
/** A side begins again from its own part of the field. */
function start(g, team, x = -15 * way(team)) {
  g.side = team;
  first(g, x);
  huddle(g);
  tell(g, "start", g.players[team * 5]);
}
function first(g, x) {
  g.line = clamp(x, -GOAL + 2, GOAL - 1.5);
  if (g.side) g.line = clamp(x, -GOAL + 1.5, GOAL - 2);
  g.down = 1;
  g.mark = clamp(g.line + NEED * way(g.side), -GOAL, GOAL);
}
/** How far it would be to kick it over the bar from here. */
export const kickFrom = (g) => Math.round((POSTS - g.line * way(g.side)) + 6);
export const canKick = (g) => kickFrom(g) <= REACH;
/** Whether you choose what happens next. */
export const choosing = (g) => g.state === "choose" && g.side === 0 && !g.auto;
function huddle(g) {
  const p = g.players[g.side * 5];
  Object.assign(g.ball, { flight: null, owner: p, last: p, y: 1 });
  Object.assign(g, { state: "choose", wait: 1.9, play: null, flip: g.random() < 0.5 ? -1 : 1, charge: null, since: 0, called: false });
  for (const o of g.players) Object.assign(o, { held: null, hold: 0, free: 0, dodge: 0, lunge: 0, go: 0, over: 0, spot: null, seen: 0 });
  g.me = g.side ? g.players[0] : p;
  g.turned = [];
  if (g.side || g.auto) g.pick = decide(g);
  else if (g.pick === "kick") g.pick = "short";
}
function decide(g) {
  const need = Math.abs(g.mark - g.line);
  const r = g.random();
  if (g.down === TRIES && canKick(g) && (need > 2 || r < 0.5) && !(g.golden && r < 0.1)) return "kick";
  if (need < 3.5) return r < 0.6 ? "run" : "short";
  if (need > 9 && g.down > 2) return r < 0.6 ? "long" : "short";
  return r < 0.36 ? "run" : r < 0.72 ? "short" : "long";
}
/** Where somebody lines up for the play that's been picked. */
function homeOf(g, p) {
  const w = way(g.side);
  const { home } = PLAYS[g.pick] ?? PLAYS.short;
  const at = (x, z) => ({ x: g.line + x * w, z: clamp(z * g.flip, -EDGE + 1, EDGE - 1) });
  if (g.pick === "kick") return p.team === g.side ? at(...[[-6.4, -0.7], [-0.8, -2.1], [-0.8, 2.1], [-1, 5], [-9, 0.6]][p.i]) : at(...[[7, 0], [1.2, -2.1], [1.2, 2.1], [1.4, 5], [1.4, -5]][p.i]);
  if (p.team === g.side) return at(...home[p.i]);
  return at(...[[10, 0], [1.1, -2.1], [1.1, 2.1], [g.pick === "run" ? 4.5 : 4, home[3][1] * (g.pick === "run" ? 0.6 : 0.96)], [5, home[4][1] * 0.96]][p.i]);
}
/** The plays you can choose from now. */
export const callsFor = (g) => [...CALLS, ...(canKick(g) ? ["kick"] : [])];
/** Left and right look at another play, and S or Space snaps it. Nothing still held from the last play counts. */
export function choose(g, { x, shoot, fast }) {
  const now = { side: Math.abs(x) > 0.6 ? Math.sign(x) : 0, go: shoot || fast };
  if (choosing(g) && !g.called && g.since > 0.35) {
    const ids = callsFor(g);
    if (now.side && now.side !== g.chose.side) g.pick = ids[(ids.indexOf(g.pick) + now.side + ids.length) % ids.length];
    if (now.go && !g.chose.go) call(g);
  }
  g.chose = now;
}
/** Calls a play. The ball's snapped as soon as everybody is where they should be. */
export function call(g, id = g.pick) {
  if (g.state !== "choose" || g.called) return;
  Object.assign(g, { pick: id, called: true, wait: 1 });
}
function snap(g) {
  for (const p of g.players) { const home = homeOf(g, p); Object.assign(p, { x: home.x, z: home.z, vx: 0, vz: 0, face: p.team ? Math.PI : 0, down: 0, breath: Math.max(p.breath, 0.75), step: 0 }); }
  Object.assign(g, { state: "play", play: g.pick, since: 0, open: false, from: g.line });
  const p = g.players[g.side * 5];
  Object.assign(g.ball, { owner: p, last: p, flight: null });
  tell(g, "snap", p, g.pick);
  if (g.pick === "kick") toKick(g);
}
function toKick(g) {
  const w = way(g.side);
  const kicker = g.players[g.side * 5 + 4];
  Object.assign(g, { state: "aim", play: "kick", aim: 0, charge: null, wait: 1.3, long: Math.abs(POSTS * w - (g.line - 6 * w)) });
  Object.assign(g.ball, { owner: null, flight: null, x: g.line - 6 * w, z: 0, y: 0.3 });
  if (g.side === 0) g.me = kicker;
}
/** Kicks it: `power` from 0 to 1, and `aim` across the posts, where 1 is a post. The wind has its say. */
export function kick(g, power, aim, stray) {
  const w = way(g.side);
  const p = g.players[g.side * 5 + 4];
  const goes = 8 + power * 44;
  const z = aim * POST + g.wind * (g.long / 30) * 2.2 + (g.random() - 0.5) * stray * (g.long / 20) + (power > 0.9 ? (g.random() - 0.5) * 9 : 0);
  const good = Math.abs(z) < POST - 0.15 && goes > g.long;
  const long = Math.max(goes, 8);
  p.leg = 0.3;
  g.ball.flight = { kind: "kick", x: g.ball.x, z: 0, tx: g.ball.x + w * long, tz: (z * long) / g.long, t: 0, time: 0.7 + long / 26, high: 4 + long * 0.1, good, short: goes <= g.long };
  Object.assign(g.ball, { owner: null, last: p });
  Object.assign(g, { state: "kicked", charge: null });
  tell(g, "kick", p);
}
/** Who a throw would go to: whoever is nearest to where you're pointing, or the one with the most room. */
export function aimed(g, p, x = 0, z = 0) {
  const list = mates(g, p).filter((o) => o.i > 2 && !(o.i === 3 && g.play === "run"));
  const pointing = Math.hypot(x, z) > 0.3;
  let [best, most] = [null, -Infinity];
  for (const o of list) {
    const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(o.z - p.z, o.x - p.x) - Math.atan2(z, x)), Math.cos(Math.atan2(o.z - p.z, o.x - p.x) - Math.atan2(z, x))));
    const worth = Math.min(4, room(g, o)) * 0.7 + (o === g.target ? 0.5 : 0) - (pointing ? turn * 3 : 0);
    if (worth > most) [best, most] = [o, worth];
  }
  return best;
}
/** How far the nearest of the other side is from somebody. */
export const room = (g, p) => { const o = nearest(others(g, p.team), p); return o ? far(o, p) : 9; };
export function pass(g, p, to, stray = 0) {
  let time = 0.3 + far(p, to) / 19;
  const lead = () => ({ x: clamp(to.x + to.vx * time, -POSTS + 0.6, POSTS - 0.6), z: clamp(to.z + to.vz * time, -EDGE + 0.7, EDGE - 0.7) });
  for (let i = 0; i < 3; i += 1) time = 0.3 + far(p, lead()) / 19;
  const at = lead();
  const long = far(p, at);
  const off = stray * (0.35 + long * 0.05 + Math.max(0, long - 13) * 0.22);
  at.x += (g.random() - 0.5) * off;
  at.z += (g.random() - 0.5) * off;
  g.ball.flight = { kind: "pass", x: p.x, z: p.z, tx: at.x, tz: at.z, t: 0, time, high: 0.4 + time * time * 2.4, to, from: p };
  Object.assign(g.ball, { owner: null, last: p });
  p.face = Math.atan2(at.z - p.z, at.x - p.x);
  p.threw = 0.4;
  g.thrown[p.team] += 1;
  for (const o of others(g, p.team)) o.seen = g.level.lag * (o.team ? 1 : 1.1) * (o.who.sees ?? 1) * (0.7 + g.random() * 0.6);
  if (p.team === 0 && !g.auto) g.me = to;
  tell(g, "throw", p, to);
}
function carryOn(g, p) {
  Object.assign(g.ball, { owner: p, last: p, flight: null });
  Object.assign(p, { held: null, up: 0, air: 0 });
  g.open = true;
  g.got = p.x;
  if (p.team === 0 && !g.auto) g.me = p;
  if (p.team && g.me?.team !== 0) g.me = nearest(g.players.filter((o) => o.team === 0 && !o.down), p);
  for (const o of others(g, p.team)) o.seen = Math.max(o.seen, g.level.lag * 0.7);
}
/** The ball is down. `how`: tackle, out, miss (nobody caught it), touchdown, good or wide. */
function dead(g, how, who, x) {
  Object.assign(g, { state: "dead", how, by: who, wait: how === "touchdown" ? 2.6 : how === "good" || how === "wide" ? 1.9 : 1.5, spot: x, charge: null });
}
function touchdown(g, p) {
  g.score[p.team] += 6;
  g.points = 6;
  if (p.team === g.side) g.yards[p.team] += Math.abs(GOAL * way(p.team) - g.line);
  g.side = p.team;
  dead(g, "touchdown", p, p.x);
  tell(g, "touchdown", p);
  return p.team ? "against" : "score";
}
function down(g, p, how, by = null) {
  if (p.team === g.side) g.yards[p.team] += (p.x - g.line) * way(p.team);
  g.tackler = by; // only for the picture
  if (by) { g.tackles[by.team] += 1; p.down = 1.3; }
  g.gain = Math.round((p.x - g.line) * way(p.team));
  g.changed = p.team !== g.side;
  dead(g, how, p, p.x);
  tell(g, how, by ?? p, p);
}
/** After the ball is down: another try, the other side's turn, a kick for one more, or the end of the half. */
function next(g) {
  const w = way(g.side);
  const level = g.score[0] === g.score[1];
  if (g.golden && !level) return end(g);
  if (g.how === "touchdown") {
    Object.assign(g, { line: (GOAL - 8) * w, extra: true, pick: "kick" });
    for (const p of g.players) Object.assign(p, homeOf(g, p), { down: 0, vx: 0, vz: 0, held: null, face: p.team ? Math.PI : 0 });
    toKick(g);
    return null;
  }
  const kicked = g.how === "good" || g.how === "wide";
  const extra = g.extra;
  g.extra = false;
  if (g.clock <= 0 && !g.golden) return end(g);
  if (kicked) {
    if (extra || g.how === "good") start(g, 1 - g.side);
    else start(g, 1 - g.side, clamp(g.line, -GOAL + 8, GOAL - 8));
    return null;
  }
  if (g.changed) { g.changed = false; const team = g.by.team; g.side = team; first(g, Math.abs(g.spot) > GOAL - 6 && g.spot * way(team) < 0 ? -way(team) * (GOAL - 10) : g.spot); huddle(g); return null; }
  if (g.how !== "miss") g.line = clamp(g.spot, -GOAL + 1.5, GOAL - 1.5);
  if ((g.line - g.mark) * w >= -0.05) { first(g, g.line); tell(g, "line", g.by); }
  else if (g.down === TRIES) { g.side = 1 - g.side; first(g, g.line); tell(g, "over", g.players[g.side * 5]); }
  else g.down += 1;
  huddle(g);
  return null;
}
function end(g) {
  if (g.half === 1) { g.state = "half"; tell(g, "half"); return "half"; }
  if (g.score[0] === g.score[1]) { g.golden = true; tell(g, "golden"); start(g, 0); return "golden"; }
  g.state = "over";
  tell(g, "end");
  return "over";
}
// Getting about.
const RUN = 5.5;
const FAST = 7.3;
function towards(p, x, z, pace, stop = 0.15) {
  const [dx, dz] = [x - p.x, z - p.z];
  const long = Math.hypot(dx, dz);
  const speed = long < stop ? 0 : Math.min(pace, long * 6);
  return [(dx / (long || 1)) * speed, (dz / (long || 1)) * speed];
}
/** Up the field, round whoever is in the way. */
function carry(g, p, pace) {
  const w = way(p.team);
  let [ax, az] = [w * 1.15, -p.z * 0.02];
  for (const o of others(g, p.team)) {
    if (o.down > 0 || o.held) continue;
    const away = far(o, p);
    if (away < 6 && (o.x - p.x) * w > -1) { const push = (6 - away) / 6; az += (p.z >= o.z ? 1 : -1) * push * 1.5; ax -= w * push * 0.3; }
  }
  if (Math.abs(p.z) > EDGE - 2.5) az -= Math.sign(p.z) * 1.8;
  const size = Math.hypot(ax, az) || 1;
  const near = nearest(others(g, p.team).filter((o) => !o.down && !o.held), p);
  if (near && far(near, p) < 1.7 && p.rest <= 0 && g.random() < 0.035 * (p.team ? (g.level.pace - 0.7) * 3 : 1)) sidestep(p, 0, p.z > near.z ? 1 : -1);
  return [(ax / size) * pace, (az / size) * pace];
}
function sidestep(p, x, z) {
  if (p.rest > 0 || p.breath < 0.2) return;
  const across = Math.abs(z) > 0.3 ? Math.sign(z) : p.z > 0 ? -1 : 1;
  Object.assign(p, { dodge: 0.34, rest: 0.95, jink: across, breath: p.breath - 0.2 });
  p.vx *= 0.8 + x * 0.1;
}
/** Where the ball is going, for anybody chasing whoever has it. */
function ahead(p, o) {
  const time = Math.min(1.1, far(p, o) / 8);
  return { x: o.x + o.vx * time, z: clamp(o.z + o.vz * time, -EDGE, EDGE) };
}
function attack(g, p, pace) {
  const { ball: b } = g;
  const w = way(g.side);
  if (b.owner === p) {
    if (p.i === 0 && !g.open) return think(g, p, pace);
    return carry(g, p, p.breath > 0.25 ? pace * 1.28 : pace);
  }
  if (b.flight?.to === p) return towards(p, b.flight.tx, b.flight.tz, pace * 1.32, 0.05);
  const target = b.owner?.team === p.team ? b.owner : null;
  const behind = p.i > 0 && p.i < 3;
  if (behind || (g.open && target) || (g.play === "run" && p.i === 4)) {
    // Between whoever's coming and whoever has the ball.
    const who = target ?? b;
    const list = others(g, p.team).filter((o) => !o.down && o.free <= 0 && (!o.held || o.held === p) && far(o, who) < 11 && ((o.x - who.x) * w > -2.5 || !g.open));
    const taken = mates(g, p).map((o) => o.on);
    const foe = p.on && list.includes(p.on) ? p.on : nearest(list.filter((o) => !taken.includes(o)), behind && !g.open ? p : who);
    p.on = foe;
    if (!foe) return target ? towards(p, target.x + w * 3, target.z, pace) : [0, 0];
    const long = far(foe, who) || 1;
    const close = Math.min(0.8, long * 0.5);
    return towards(p, foe.x + ((who.x - foe.x) / long) * close, foe.z + ((who.z - foe.z) / long) * close, pace * 1.12, 0.05);
  }
  if (g.play === "run") return towards(p, g.line - 3.8 * w, p.z * 0.5, pace);
  const route = PLAYS[g.play].routes[p.i - 3];
  if (!route || p.i < 3) return [0, 0];
  const [dx, dz] = route[p.step] ?? [];
  if (dx === undefined) {
    // Nothing left to run, so wherever there's room.
    const foe = nearest(others(g, p.team), p);
    const deep = g.play === "long" && p.i === 4;
    return towards(p, clamp(p.x + (deep ? w * 5 : w * 1.2), -POSTS + 1, POSTS - 1), clamp(p.z + (p.z > foe.z ? 3 : -3), -EDGE + 1.5, EDGE - 1.5), pace * (deep ? 1.2 : 0.72));
  }
  const to = { x: clamp(g.from + dx * w, -POSTS + 1, POSTS - 1), z: dz * g.flip };
  if (far(p, to) < 0.7) p.step += 1;
  return towards(p, to.x, to.z, pace * (g.play === "long" ? 1.25 : 1.12), 0.05);
}
/** The Airfield's thrower, deciding. */
function think(g, p, pace) {
  const w = way(p.team);
  if (g.play === "run") return towards(p, p.x, p.z, 0);
  const coming = nearest(others(g, p.team).filter((o) => !o.held && !o.down), p);
  const press = coming ? far(coming, p) : 9;
  p.mind = (p.mind ?? 0) - DT;
  if (g.since > (g.play === "long" ? 1.9 : 0.85) && p.mind <= 0) {
    p.mind = 0.22;
    let [best, most] = [null, press < 2.3 || g.since > 3.4 ? 0.7 : g.play === "long" ? 2.4 : 1.9];
    for (const o of mates(g, p)) if (o.i > 2) { const free = room(g, o) + (g.random() - 0.5) * g.level.aim + (o.i === 4 && g.play === "long" ? 0.4 : 0); if (free > most) [best, most] = [o, free]; }
    if (best) { pass(g, p, best, g.auto && !p.team ? 1 : g.level.aim * (press < 2 ? 0.8 : 0.5)); return [0, 0]; }
  }
  if (press < 1.9 || g.since > 4.4) return carry(g, p, pace * 1.15);
  return towards(p, g.from - 7 * w, p.z - Math.sign((coming?.z ?? 0) - p.z) * 0.6, pace * 0.6);
}
function defend(g, p, pace) {
  const { ball: b } = g;
  const w = way(g.side);
  if (b.flight?.kind === "pass") {
    if (p.seen > 0) return [p.vx, p.vz];
    const to = { x: b.flight.tx, z: b.flight.tz };
    const order = others(g, g.side).sort((a, c) => far(a, to) - far(c, to));
    if (order.indexOf(p) < 3) return towards(p, to.x + w * 0.3, to.z, pace * 1.28, 0.05);
    return towards(p, to.x + w * 3, to.z, pace);
  }
  const { owner } = b;
  if (!owner) return [0, 0];
  const loose = g.open || (owner.x - g.from) * w > 0.5;
  if (loose || p.i === 1 || p.i === 2) {
    if (loose && p.seen > 0) return [p.vx, p.vz];
    const to = ahead(p, owner);
    // One at the back never lets it past.
    if (p.i === 0 && far(p, owner) > 4.5) return towards(p, Math.max(to.x * w, 0) * w + (to.x * w < 0 ? to.x : 0) + w * 1.6, to.z, pace * 1.15);
    return towards(p, to.x, to.z, pace * (loose ? 1.26 : 1.05), 0.05);
  }
  if (p.i === 0) return towards(p, clamp(Math.max(...g.players.filter((o) => o.team === g.side && o.i > 2).map((o) => o.x * w)) + 4, -99, POSTS - 1) * w, clamp(b.z * 0.2 + g.players[g.side * 5 + 4].z * 0.35, -9, 9), pace * 1.15);
  const man = g.players[g.side * 5 + p.i];
  p.seen -= DT;
  if (!p.spot || p.seen <= 0) { p.spot = { x: man.x + man.vx * 0.25 + w * (g.play === "long" ? 2.6 : 0.9), z: man.z + man.vz * 0.2 }; p.seen = (p.team ? g.level.lag : 0.3) * (p.who.sees ?? 1); }
  return towards(p, p.spot.x, p.spot.z, pace * 1.2);
}
/** Whether pressing S now is a jump, to get a hand to a throw. */
export const jumping = (g) => { const f = g.ball.flight; return f?.kind === "pass" && f.from.team === 1 && g.me?.team === 0; };
export const targeting = (g) => g.state === "play" && g.side === 0 && !g.open && g.ball.owner?.team === 0 && g.play !== "run";
function lunge(g, p) {
  if (p.lunge > 0 || p.rest > 0 || p.down > 0) return;
  const { owner } = g.ball;
  if (p.held) { p.hold -= 0.55; p.rest = 0.3; tell(g, "shove", p, p.held); return; }
  const a = owner ? Math.atan2(owner.z + owner.vz * 0.12 - p.z, owner.x + owner.vx * 0.12 - p.x) : p.face;
  Object.assign(p, { lunge: 0.3, rest: 0.75, face: owner && far(owner, p) < 4 ? a : p.face });
}
function hit(g, p, carrier) {
  p.lunge = 0;
  if (carrier.dodge > 0) { p.down = 0.8; tell(g, "dodge", carrier, p); return false; }
  const mine = p === g.me && !g.auto;
  const grip = mine ? 1 : p.team ? g.level.grip : g.level.help;
  if (g.random() > grip || (carrier.who.strong && !carrier.over && g.random() < carrier.who.strong)) { p.down = 0.7; carrier.over = 1; carrier.vx *= 0.6; tell(g, "through", carrier, p); return false; }
  down(g, carrier, "tackle", p);
  return true;
}
/** A throw comes down. */
function arrive(g) {
  const { ball: b } = g;
  const { to, from } = b.flight;
  const at = { x: b.x, z: b.z };
  const foes = others(g, from.team).filter((o) => !o.down);
  const foe = nearest(foes, at);
  const [mine, theirs] = [far(to, at), foe ? far(foe, at) : 9];
  const hand = foe?.team ? g.level.hand : foe === g.me && !g.auto ? 1.1 : 0.9;
  if (mine < 1.5) {
    const chance = (theirs > 2 ? 0.98 : theirs > 1.2 ? 0.9 : 0.72 - (theirs < mine ? 0.2 : 0) * hand) + (to.who.catch ?? 0) - Math.max(0, Math.hypot(at.x - b.flight.x, at.z - b.flight.z) - 11) * 0.017; // the further it's come, the harder it is to hold
    if (g.random() < chance) {
      g.caught[from.team] += 1;
      carryOn(g, to);
      tell(g, "catch", to, from);
      return null;
    }
  }
  if (foe && theirs < 1.1 && g.random() < 0.2 * hand) return steal(g, foe);
  return miss(g, theirs < 1.3 ? foe : null, to);
}
function steal(g, p) {
  g.taken[p.team] += 1;
  carryOn(g, p);
  tell(g, "stolen", p, g.ball.last);
  return "stolen";
}
function miss(g, foe, to) {
  const f = g.ball.flight;
  g.ball.flight = { kind: "loose", x: g.ball.x, z: g.ball.z, tx: g.ball.x + (g.random() - 0.5) * 3, tz: g.ball.z + (g.random() - 0.5) * 3, t: 0, time: 0.5, high: 0.8, y: g.ball.y };
  dead(g, "miss", to ?? f.to, g.line);
  tell(g, foe ? "knock" : "miss", foe ?? to, to);
  return null;
}
/** Whoever you'd get if you pressed to change. */
function another(g) {
  const at = g.ball.flight ? { x: g.ball.flight.tx, z: g.ball.flight.tz } : g.ball;
  const list = g.players.filter((p) => p.team === 0 && p !== g.me && !p.gone).sort((a, c) => far(a, at) + (a.held ? 4 : 0) - far(c, at) - (c.held ? 4 : 0));
  return list.find((p) => !g.turned.includes(p)) ?? list[0] ?? null;
}

/** Moves on by a sixtieth. Returns "score", "against", "stolen", "switch", "half", "golden" or "over" as they happen, or null. */
export function step(g, { x = 0, z = 0, pass: a = false, shoot: s = false, fast = false } = {}) {
  g.tick += 1;
  const { ball: b } = g;
  if (g.state === "half" || g.state === "over") return null;
  if (g.half === 2 && g.clock < 78 && g.mail === null && !g.drill) { g.mail = g.tick; tell(g, "mail"); } // Once a match, the plane comes in. Nobody's game changes.
  const [pressA, pressS] = [a && !g.was.a, s && !g.was.s];
  const letGo = !s && g.was.s;
  g.was = { a, s };
  let news = null;
  const live = g.state === "play";
  if ((live || (g.state === "dead" && !["touchdown", "good", "wide"].includes(g.how))) && !g.golden && !g.drill) g.clock = Math.max(0, g.clock - DT);
  g.since += DT;
  g.target = targeting(g) && !g.auto ? aimed(g, b.owner, x, z) : null;
  g.next = g.me?.team === 0 && b.owner?.team !== 0 && live && !g.auto ? another(g) : null;
  if (g.state === "choose") {
    g.wait -= DT;
    if ((g.side || g.auto) && g.wait < 0 && !g.called) call(g, g.pick);
    if (g.called && (g.wait < 0 || g.players.every((p) => p.gone || far(p, homeOf(g, p)) < 0.35))) snap(g);
  }
  if (g.state === "aim") {
    if (g.side || g.auto) {
      g.wait -= DT;
      if (g.wait < 0) { const lost = g.side && !g.auto ? g.level.aim : 1; kick(g, clamp((g.long - 8) / 44 + 0.09 + (g.random() - 0.5) * 0.08 * lost, 0, 0.9), -g.wind * (g.long / 30) * 0.73 + (g.random() - 0.5) * 0.5 * lost * (g.long / 22), 2.6 * lost); }
    } else {
      g.aim = clamp(g.aim + (z || 0) * DT * 1.7, -1.8, 1.8);
      if (pressS) g.charge = 0;
      if (g.charge !== null && s) g.charge = Math.min(1, g.charge + DT / 1.25);
      if (g.charge !== null && (letGo || g.charge >= 1)) kick(g, g.charge, g.aim, 0.7);
    }
  }
  // You.
  const { me } = g;
  const wanted = new Map();
  if (me && live && !g.auto) {
    const long = Math.hypot(x, z);
    const mine = b.owner === me;
    if (b.flight?.to === me) { /* Running to where it'll come down. */ }
    else if (long > 0.1) {
      const quick = fast && me.breath > 0.02 && !(mine && me.i === 0 && !g.open);
      const speed = (quick ? FAST : RUN) * (me.who.pace ?? 1);
      wanted.set(me, [(x / Math.max(1, long)) * speed, (z / Math.max(1, long)) * speed]);
      me.quick = quick;
    } else { wanted.set(me, [0, 0]); me.quick = false; }
    if (pressA) {
      if (g.target) pass(g, me, g.target, me.who.aim ?? 1);
      else if (g.next) { g.turned = [me, ...g.turned].slice(0, 3); if (g.turned.length > 2) g.turned = [me]; g.me = g.next; news = "switch"; }
    }
    if (pressS && me.down <= 0) {
      if (mine) sidestep(me, x, z);
      else if (jumping(g)) { if (me.up <= 0 && me.air <= 0) { me.air = 0.62; tell(g, "jump", me); } }
      else if (b.owner?.team === 1) lunge(g, me);
    }
  }
  // Handing it off.
  if (live && g.play === "run" && !g.open && b.owner?.i === 0 && g.since > 0.42) { const to = g.players[g.side * 5 + 3]; tell(g, "hand", to, b.owner); carryOn(g, to); }
  for (const p of g.players) {
    if (p.gone) continue;
    for (const key of ["dodge", "rest", "lunge", "free", "leg", "threw"]) p[key] = Math.max(0, (p[key] ?? 0) - DT);
    p.down = Math.max(0, p.down - DT);
    if (live && b.flight || g.open) p.seen = Math.max(0, p.seen - DT);
    if (p.air > 0) { p.air -= DT; const t = 1 - p.air / 0.62; p.up = Math.max(0, 4 * 0.95 * t * (1 - t)); if (p.air <= 0) { p.up = 0; p.rest = 0.3; } }
    let pace = RUN * (p.who.pace ?? 1) * (p.team && !g.auto ? g.level.pace : 1);
    // Lou takes a while, and then doesn't stop.
    if (p.who.slow) { p.go = Math.hypot(p.vx, p.vz) > 3 ? Math.min(1, p.go + DT / 2.2) : 0; pace *= 0.86 + p.go * 0.32; }
    let [vx, vz] = [0, 0];
    if (g.state === "choose") { const home = homeOf(g, p); [vx, vz] = towards(p, home.x, home.z, g.called ? 9 : 4.6); }
    else if (live && (wanted.has(p) || !p.idle)) [vx, vz] = wanted.get(p) ?? (p.team === (b.owner?.team ?? b.flight?.from?.team ?? g.side) ? (p.team === g.side ? attack(g, p, pace) : b.owner === p ? carry(g, p, pace * 1.2) : towards(p, b.x, b.z, pace * 0.7)) : (p.team !== g.side ? defend(g, p, pace) : towards(p, ...Object.values(ahead(p, b.owner ?? b)), pace * 1.2)));
    if (p.dodge > 0) { vz = p.jink * 8.5; vx *= 0.75; }
    if (p.lunge > 0) { vx = Math.cos(p.face) * 9.4; vz = Math.sin(p.face) * 9.4; }
    if (p.down > 0) [vx, vz] = [0, 0];
    if (p.held && live) { vx *= 0.16; vz *= 0.16; }
    const quick = p === me && !g.auto ? me.quick : Math.hypot(vx, vz) > RUN * 1.1;
    p.breath = clamp(p.breath + (quick ? -DT / (4.6 * (p.who.breath ?? 1)) : DT / 5), 0, 1);
    const ease = p.lunge > 0 || p.dodge > 0 ? 0.5 : 0.17;
    p.vx += (vx - p.vx) * ease;
    p.vz += (vz - p.vz) * ease;
    p.x = clamp(p.x + p.vx * DT, -POSTS - 1.5, POSTS + 1.5);
    p.z += p.vz * DT;
    if (b.owner !== p) p.z = clamp(p.z, -EDGE - 0.8, EDGE + 0.8);
    p.run += Math.hypot(p.vx, p.vz) * DT;
    if (Math.hypot(p.vx, p.vz) > 0.7 && p.lunge <= 0) p.face = Math.atan2(p.vz, p.vx);
    else if (live && b.owner !== p && Math.hypot(p.vx, p.vz) < 0.3) p.face = Math.atan2(b.z - p.z, b.x - p.x);
  }
  if (live) {
    // Blocking.
    for (const p of g.players) {
      if (p.held) {
        p.hold -= DT;
        const by = p.held;
        if (p.hold <= 0 || far(p, by) > 1.7 || by.down > 0 || b.flight || b.owner?.team === p.team) { if (p.hold <= 0) { p.free = 1.6; by.down = Math.max(by.down, 0.35); } p.held = null; }
      } else if (p.free <= 0 && !p.down && !p.gone && b.owner && p.team !== b.owner.team && p.lunge <= 0) {
        const by = g.players.find((o) => o.team === b.owner.team && o !== b.owner && !o.gone && !o.down && !(o === g.me && !g.auto) && far(o, p) < 1 && !g.players.some((q) => q.held === o));
        if (by && (g.open || by.i === 1 || by.i === 2 || g.play === "run")) { p.held = by; p.hold = (p.team ? g.level.hold : 3.1) * (0.55 + g.random() * 0.8) * (by.who.block ?? 0.6) / (p.who.push ?? 1) * (g.play === "run" ? 0.85 : g.play === "long" ? 0.72 : g.open ? 0.45 : 1); }
      }
    }
    // Nobody stands inside anybody else.
    for (const p of g.players) for (const o of g.players) if (p !== o && p.i + p.team * 5 < o.i + o.team * 5 && !p.gone && !o.gone && !p.down && !o.down) { const away = far(p, o); if (away < 0.7 && away > 0.01 && p !== b.owner && o !== b.owner) { const push = ((0.7 - away) / away) * 0.3; const [dx, dz] = [(o.x - p.x) * push, (o.z - p.z) * push]; p.x -= dx; p.z -= dz; o.x += dx; o.z += dz; } }
  }
  // The ball.
  b.spin += DT;
  if (b.flight) {
    const f = b.flight;
    f.t = Math.min(1, f.t + DT / f.time);
    b.x = f.x + (f.tx - f.x) * f.t;
    b.z = f.z + (f.tz - f.z) * f.t;
    b.y = (f.kind === "pass" ? 1.7 - f.t * 0.4 : f.kind === "kick" ? 0.3 * (1 - f.t) : (f.y ?? 1) * (1 - f.t)) + 4 * f.high * f.t * (1 - f.t);
    if (f.kind === "pass" && live) {
      for (const p of others(g, f.from.team)) if (p.up > 0.15 && f.t > 0.12 && Math.hypot(p.x - b.x, p.z - b.z) < 1.1 && b.y < 2.3 + p.up) { news = g.random() < 0.22 ? steal(g, p) : miss(g, p, f.to); break; }
      if (b.flight === f && f.t >= 1) news = arrive(g) ?? news;
    } else if (f.kind === "kick" && f.t > 0 && g.state === "kicked") {
      const past = Math.abs(b.x) >= POSTS;
      if (past || f.t >= 1) {
        const points = g.extra ? 1 : 3;
        if (f.good) { g.score[g.side] += points; g.points = points; }
        const p = g.players[g.side * 5 + 4];
        dead(g, f.good ? "good" : "wide", p, g.line);
        g.short = f.short;
        tell(g, f.good ? "good" : "wide", p);
        news = f.good ? (g.side ? "against" : "score") : null;
      }
    }
  } else if (b.owner) Object.assign(b, { x: b.owner.x + Math.cos(b.owner.face) * 0.3, z: b.owner.z, y: 1.05 + b.owner.up });
  // Whoever has it: over the line, off the side, or brought down.
  const { owner } = b;
  if (g.state === "play" && owner) {
    const w = way(owner.team);
    if (owner.x * w >= GOAL && Math.abs(owner.z) <= EDGE) news = touchdown(g, owner);
    else if (Math.abs(owner.z) > EDGE) down(g, owner, "out");
    else for (const p of others(g, owner.team)) {
      if (p.down > 0) continue;
      const away = far(p, owner);
      if (p.lunge > 0 && away < 1.05) { if (hit(g, p, owner)) break; continue; }
      if (p.held) continue;
      if (p === g.me && !g.auto) {
        // Running into somebody is enough, if you stay with them.
        p.near = away < 0.85 ? (p.near ?? 0) + DT : 0;
        if (p.near > 0.3) { p.near = 0; if (hit(g, p, owner)) break; }
      } else if (away < 1.5 && p.rest <= 0 && p.lunge <= 0) {
        p.near = (p.near ?? 0) + DT;
        if (p.near > (p.team ? g.level.lag * 0.45 : 0.12)) { p.near = 0; lunge(g, p); }
      } else p.near = 0;
    }
  }
  if (g.state === "dead") { g.wait -= DT; if (g.wait < 0) news = next(g) ?? news; }
  return news;
}
