// Track: Harbour v the Mast. Hurdles, two laps, and a relay, and all of it is about when to spend your breath. No React.
// Everybody runs by themselves. `d` is how far round they are in metres, along the inside lane, and `o` is how far out from it.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const HALF = 42; // the straights run from -42 to 42
export const R = 36 / Math.PI; // and each bend is 36 metres on the inside
export const LINE = 20; // where the line crosses the home straight
export const LAP = 240;
export const LANE = 1.5;
export const WIDE = LANE * 3; // from the middle of the inside lane to the middle of the outside one
export const HURDLES = [-76, -66, -56, -46, -36, -26, -16];
export const MARKS = [120, 240, 360]; // where the baton changes hands
export const ZONE = 8; // and how far each side of it
const [EASY, HARD, HEAVY] = [6.3, 8.4, 5.4]; // metres a second: jogging along, running hard, and with no breath left
const [SPEND, SAVE, TUCKED] = [0.115, 0.045, 0.064]; // breath, a second
export const HOP = 0.46;
const STEP = Math.PI / 2.1; // metres from one foot to the other, as athlete() draws it
export const [RUNG, SWING] = [150, 25]; // sixtieths Hal rings the bell for, and from one ring to the next
export const SQUADS = [[
  { name: "Ines", about: "Steady, and never goes too early. Forty-one steps to the light, every night, and forty-one back.", save: 1.12, hard: 0.985 },
  { name: "Eli", about: "Counts his steps between the hurdles, the way he counts seeds.", neat: 1.3 },
  { name: "Joan", about: "Away before anybody. She’s had practice at getting up quickly.", off: 1.4 },
  { name: "Finlay", about: "The fastest here, and goes too soon every time.", hard: 1.025, spend: 1.14 },
], [
  { name: "Clement", about: "The announcer. Long legs, and he’s sorry to overtake you.", hard: 1.03, off: 0.93 },
  { name: "Maud", about: "The engineer. Climbs the mast every day, and never seems to tire.", save: 1.18, hard: 0.985 },
  { name: "Ivo", about: "Keeps the station’s clock. Runs every lap in the same time, to the second.", spend: 0.97 },
  { name: "Dot", about: "The pianist. Hurdles in four-four.", neat: 1.25, off: 1.2, hard: 1.012 },
]];
const [INES, ELI, JOAN, FINLAY] = SQUADS[0];
const [CLEMENT, MAUD, IVO, DOT] = SQUADS[1];
export const RACES = [
  { id: "hurdles", name: "Hurdles", says: "One straight, seven hurdles.", from: -90, to: 0, teams: [[JOAN, ELI], [DOT, CLEMENT]] },
  { id: "long", name: "The Long One", says: "Two laps. A bell for the last.", from: 0, to: 480, teams: [[INES, FINLAY], [MAUD, IVO]] },
  { id: "relay", name: "The Relay", says: "Half a lap each.", from: 0, to: 480, teams: [[JOAN, ELI, INES, FINLAY], [DOT, CLEMENT, IVO, MAUD]] },
];
export const POINTS = [3, 2, 1, 0];
export const RELAY = 5;
const LEVELS = { gentle: [0.948, 1.5], fair: [0.983, 1.15], hard: [0.997, 1] }; // how fast the Mast are, and how kind the hurdles are to you

/** Where somebody is on the grass, and which way is out from the middle: { x, z, face, ox, oz }. The near straight goes to the right. */
export function place(d, o, straight = false) {
  if (straight) return { x: LINE + d, z: R + o, face: 0, ox: 0, oz: 1 };
  const s = ((d % LAP) + LAP) % LAP;
  const r = R + o;
  if (s < 22 || s >= 178) return { x: s < 22 ? LINE + s : s - 178 - HALF, z: r, face: 0, ox: 0, oz: 1 };
  if (s < 58) { const a = (s - 22) / R; return { x: HALF + r * Math.sin(a), z: r * Math.cos(a), face: -a, ox: Math.sin(a), oz: Math.cos(a) }; }
  if (s < 142) return { x: HALF - (s - 58), z: -r, face: Math.PI, ox: 0, oz: -1 };
  const a = (s - 142) / R;
  return { x: -HALF - r * Math.sin(a), z: -r * Math.cos(a), face: Math.PI - a, ox: -Math.sin(a), oz: -Math.cos(a) };
}
export const bending = (d) => { const s = ((d % LAP) + LAP) % LAP; return (s >= 22 && s < 58) || (s >= 142 && s < 178); };

export function runner(who, team, d, o) {
  return { who, team, d, o, v: 0, b: 1, spent: false, hard: false, hop: null, trip: 0, lean: null, miss: 0, done: null, form: 1, stride: 0, puff: 0.5, puffs: [], tucked: false, on: true, wait: false, plan: {} };
}
export function createMatch({ level = "gentle", random = Math.random, auto = false } = {}) {
  const g = { level, random, auto, score: [0, 0], at: 0, card: [], tick: 0, events: [], was: {}, first: [0, 0], tally: { hurdles: 0, clean: 0, tuck: 0, hand: [] } };
  return line(g, 0);
}
/** Everybody walks to the line for a race. */
export function line(g, at) {
  const race = RACES[at];
  Object.assign(g, { at, race, state: "ready", since: 0, time: 0, home: [], bell: false, leg: [0, 0], next: [null, null], runners: [], me: null });
  g.swap = 0;
  if (race.id === "relay") {
    const inside = g.random() < 0.5 ? 0 : 1;
    race.teams.forEach((t, i) => g.runners.push(runner(t[0], i, 0, i === inside ? 0 : LANE)));
    [0, 1].forEach((i) => waiting(g, i));
  } else {
    // Lanes are drawn out of Peg's hat.
    const lanes = [0, 1, 2, 3].map((n) => [g.random(), n]).sort((a, b) => a[0] - b[0]).map(([, n]) => n * LANE);
    race.teams.forEach((t, i) => t.forEach((who, k) => g.runners.push(runner(who, i, race.from, lanes[i * 2 + k]))));
  }
  g.me = g.runners[0];
  for (const r of g.runners) plan(g, r);
  return g;
}
/** The next one in the relay, standing at the start of the chalk with a hand out. */
function waiting(g, team) {
  const leg = g.leg[team];
  if (leg > 2) { g.next[team] = null; return; }
  const r = runner(g.race.teams[team][leg + 1], team, MARKS[leg] - ZONE, team ? LANE * 1.7 : 0);
  r.wait = true;
  plan(g, r);
  g.next[team] = r;
  g.runners.push(r);
}
/** What somebody has it in mind to do, which depends on who they are. */
function plan(g, r) {
  const n = () => g.random() + g.random() - 1;
  const { name } = r.who;
  r.form = 1 + n() * 0.036; // nobody has the same evening twice
  r.plan = { kick: { Ines: 78, Finlay: 175, Maud: 112, Ivo: 40, Clement: 90 }[name] ?? 70, even: name === "Ivo" ? 0.42 : 0, slip: () => n() * (r.team ? { gentle: 0.17, fair: 0.13, hard: 0.095 }[g.level] : 0.12), hand: clamp(0.78 + n() * (r.team ? { gentle: 0.6, fair: 0.4, hard: 0.2 }[g.level] : 0.35), 0.25, 1.05), aim: 0 };
}
const say = (g, what, who, more = {}) => g.events.push({ what, who, ...more });
export const toGo = (g, r = g.me) => g.race.to - r.d;
/** The nearest person in front of somebody, in their way or near enough: [them, how far]. */
export function ahead(g, r, across = 0.85) {
  let best = [null, Infinity];
  for (const o of g.runners) if (o !== r && o.on && !o.wait && o.done === null) { const gap = o.d - r.d; if (gap > 0 && gap < best[1] && Math.abs(o.o - r.o) < across) best = [o, gap]; }
  return best;
}
const beside = (g, r, o) => g.runners.some((p) => p !== r && p.on && !p.wait && p.done === null && Math.abs(p.d - r.d) < 1.2 && Math.abs(p.o - o) < 0.95 && Math.abs(p.o - o) < Math.abs(p.o - r.o));
export const nextHurdle = (g, r) => (g.hurdles ?? (g.race.id === "hurdles" ? HURDLES : [])).find((h) => h > r.d) ?? null;
/** Can this one hand over now? "yes", "soon" when it's nearly time, or null. */
export function handing(g, r) {
  const to = g.next[r.team];
  if (!to || !r.on || r.wait) return null;
  const gap = Math.abs(to.d - r.d);
  return gap <= 2.5 && to.v > 0.5 ? "yes" : to.d - r.d < 26 ? "soon" : null;
}
const leaning = (g, r) => g.race.to - r.d < 7 && nextHurdle(g, r) === null && !(g.race.id === "relay" && g.leg[r.team] < 3);
/** What the three buttons mean at this moment. */
export function doing(g) {
  const { me } = g;
  if (g.state === "ready") return ["–", g.race.id === "relay" || g.drill ? "–" : g.runners.find((r) => r.team === 0 && r !== me).who.name, "Ready"];
  if (g.state === "over" || g.state === "after") return ["–", "–", "–"];
  return [me.spent ? "Out of breath" : "Run harder", handing(g, me) ? "Hand over" : "–", leaning(g, me) || (g.hurdles === undefined && toGo(g) < 30 && nextHurdle(g, me) === null && !handing(g, me)) ? "Lean" : nextHurdle(g, me) !== null ? "Jump" : "–"];
}
/** What somebody who isn't you decides to do. */
export function think(g, r) {
  const go = { side: 0, hard: false, jump: false, hand: false };
  const left = g.race.id === "relay" ? (g.leg[r.team] < 3 ? MARKS[g.leg[r.team]] + 4 : g.race.to) - r.d : g.race.to - r.d;
  const { plan: p } = r;
  const kick = g.race.id === "long" ? p.kick : g.race.id === "relay" ? 82 : 68;
  // How much breath they mean to have left by here.
  if (p.even && g.race.id === "long") go.hard = left < p.kick ? 1 : p.even;
  else if (left < kick) go.hard = r.b > 0.04 || left < 6;
  else { p.on = r.b > (p.on ? 0.72 : 0.97); go.hard = p.on; }
  if (g.race.id === "hurdles") {
    const h = nextHurdle(g, r);
    if (h !== null && p.for !== h) { p.for = h; p.at = HOP * 0.5 + p.slip() / (r.who.neat ?? 1); }
    if (h !== null && r.hop === null && (h - r.d) / Math.max(1, r.v) <= p.at) go.jump = true;
    return go;
  }
  const [front, gap] = ahead(g, r);
  let want = 0;
  if (front && gap < 4.5) {
    const slow = front.v < (go.hard ? 7.6 : 5.6);
    want = slow || left < 60 ? (front.o < WIDE - 1 ? front.o + 1.15 : front.o - 1.15) : front.o;
  } else {
    // Come in again once there's nobody to come in on.
    const by = g.runners.find((o) => o !== r && o.on && !o.wait && o.done === null && o.o < r.o - 0.3 && Math.abs(o.d - r.d) < 2.2);
    want = by ? by.o + 1.1 : 0;
  }
  go.side = Math.abs(want - r.o) > 0.12 ? Math.sign(want - r.o) : 0;
  const to = g.next[r.team];
  if (to && handing(g, r) === "yes") go.hand = (to.d - (MARKS[g.leg[r.team]] - ZONE)) / (ZONE * 2) >= p.hand;
  return go;
}
function handOver(g, r, late) {
  const to = g.next[r.team];
  const quality = clamp(to.v / HARD, 0, 1);
  r.on = false;
  r.out = 0;
  to.wait = false;
  to.took = g.time;
  g.leg[r.team] += 1;
  if (g.me === r) { g.me = to; g.tally.hand.push(quality); }
  say(g, late ? "late" : quality > 0.8 ? "smooth" : "hand", r, { to });
  waiting(g, r.team);
}
function move(g, r, go, dt, level) {
  const { who } = r;
  const quick = (r.team ? level[0] : 1) * (r === g.me ? 1 : r.form);
  const over = r.done !== null;
  const hard = over ? 0 : r.spent ? 0 : Number(go.hard);
  r.hard = hard > 0.5;
  const [front, gap] = ahead(g, r);
  r.tucked = !over && Boolean(front) && gap < 3.6 && g.race.id !== "hurdles";
  // Breath.
  if (!over && g.state === "run") {
    r.b = clamp(r.b - (hard * SPEND * (who.spend ?? 1) * (r.tucked ? 0.85 : 1) - (1 - hard) * (r.tucked ? TUCKED : SAVE) * (who.save ?? 1)) * dt, 0, 1);
    if (r.b <= 0 && !r.spent) { r.spent = true; if (g.race.to - r.d > 40) say(g, "spent", r); }
    if (r.spent && r.b > 0.26) r.spent = false;
  }
  let to = over ? 1.6 : r.spent ? HEAVY : EASY + (HARD * (who.hard ?? 1) - EASY) * hard;
  to *= quick;
  if (r.trip > 0) { r.trip -= dt; to *= 0.62; }
  if (r.miss > 0) { r.miss -= dt; to *= 0.9; }
  if (r.lean !== null) { r.lean += dt; if (r.lean > 0.42) to *= 0.72; }
  if (front && gap < 1.25 && r.hop === null) to = Math.min(to, front.v);
  const mate = g.next[r.team];
  if (mate && !r.wait && mate.d - r.d < 0.9 && !over) to = Math.min(to, mate.v);
  const speed = (r.v < 5.5 ? 4.6 * (who.off ?? 1) : 2.6);
  r.v += clamp(to - r.v, -6 * dt, speed * dt);
  // Sideways. The hurdles keep you in your own lane.
  if (go.side && !over && g.race.id !== "hurdles" && !g.lane) { const o = clamp(r.o + go.side * 2.1 * dt, 0, WIDE); if (!beside(g, r, o)) r.o = o; }
  const before = r.d;
  r.d += r.v * dt * (g.race.id !== "hurdles" && !g.straight && bending(r.d) ? R / (R + r.o) : 1);
  const foot = Math.floor(r.stride / STEP - 0.5);
  r.stride += r.v * dt;
  if (r === g.me && r.hop === null && foot !== Math.floor(r.stride / STEP - 0.5)) say(g, "foot", r, { hard: r.hard });
  if (r.hop !== null) { r.hop += dt; if (r.hop >= HOP) { r.hop = null; say(g, "land", r); } }
  if (go.jump && r.hop === null && r.trip <= 0) r.hop = 0;
  for (const h of g.hurdles ?? (g.race.id === "hurdles" ? HURDLES : [])) if (before < h && r.d >= h) {
    const kind = (who.neat ?? 1) * (r.team ? 1 : level[1]);
    const miss = r.hop === null ? 1 : Math.abs(r.hop / HOP - 0.5);
    const mine = r === g.me;
    if (mine) g.tally.hurdles += 1;
    if (miss < 0.2 * kind) { r.v += 0.12; if (mine) g.tally.clean += 1; say(g, "clean", r, { h }); }
    else if (r.hop !== null && miss < 0.42 * Math.max(1, kind * 0.9)) say(g, "over", r, { h });
    else { r.v *= 0.55; r.trip = 0.35; r.hop = null; (g.down ??= []).push({ h, o: r.o, t: g.tick }); say(g, "clip", r, { h }); }
  }
  // Breath in the cold. It comes quicker as it runs out.
  r.puff -= dt;
  if (r.puff <= 0) { r.puff = 0.34 + r.b * 0.85; r.puffs.push({ d: r.d, o: r.o, t: g.tick, big: 1.35 - r.b * 0.6 }); if (r === g.me) say(g, "breath", r, { left: r.b }); }
  if (r.puffs.length && g.tick - r.puffs[0].t > 66) r.puffs.shift();
  if (over || r.wait || g.state !== "run") return;
  const reach = r.lean !== null && r.lean < 0.42 ? 0.55 : 0;
  const end = g.race.id === "relay" && g.leg[r.team] < 3 ? Infinity : g.race.to;
  if (r.d + reach >= end) { r.done = g.time - Math.max(0, r.d + reach - end) / Math.max(1, r.v); g.home.push(r); g.home.sort((a, b) => a.done - b.done); r.leant = reach > 0; say(g, "home", r, { first: g.home.length === 1 }); }
}
/** How the race would finish if it stopped here. */
export const order = (g) => [...g.runners].filter((r) => r.on && !r.wait).sort((a, b) => (a.done ?? 1e9) - (b.done ?? 1e9) || b.d - a.d);

/** A sixtieth of a second. `input` is { x, z, fast, pass, shoot }. Returns "go", "race" when one's been scored, "over", or null. */
export function step(g, input = {}, dt = 1 / 60) {
  g.tick += 1;
  g.since += dt;
  const [pass, shoot] = [input.pass && !g.was.pass, input.shoot && !g.was.shoot];
  g.was = { pass: input.pass, shoot: input.shoot };
  const level = LEVELS[g.level];
  if (g.state === "over") return null;
  if (g.state === "ready") {
    if (pass && g.race.id !== "relay" && !g.drill) { const [a, b] = g.runners.filter((r) => r.team === 0); g.me = g.me === a ? b : a; say(g, "swap", g.me); }
    if (shoot || (g.auto && g.since > 0.3)) { g.state = "set"; g.since = 0; g.pause = 1.1 + g.random() * 0.9; say(g, "set", g.me); }
    return null;
  }
  if (g.state === "set") {
    if (g.since < g.pause) return null;
    g.state = "run"; g.since = 0;
    say(g, "go", g.me);
    return "go";
  }
  if (g.state === "after") {
    for (const r of g.runners) if (r.on && !r.wait) move(g, r, {}, dt, level);
    if (g.since < 4.4) return null;
    if (g.at === 2) { g.state = "over"; return "over"; }
    line(g, g.at + 1);
    return "line";
  }
  g.time += dt;
  for (const r of [...g.runners]) {
    if (!r.on) { r.out += dt; r.o = Math.max(-3.2, r.o - 1.6 * dt); r.v = Math.max(0, r.v - 5 * dt); r.d += r.v * dt; continue; }
    if (r.wait) { stand(g, r, dt, level); continue; }
    let go;
    if (r === g.me && !g.auto) {
      const at = place(r.d, r.o, g.race.id === "hurdles" || g.straight);
      const out = (input.x ?? 0) * at.ox + (input.z ?? 0) * at.oz;
      go = { side: Math.abs(out) > 0.35 ? clamp(out * 1.2, -1, 1) : 0, hard: Boolean(input.fast), jump: false, hand: false };
      if (r.tucked) g.tally.tuck += dt;
      if (shoot && r.done === null) { if (leaning(g, r) && r.lean === null) r.lean = 0; else if (nextHurdle(g, r) !== null) go.jump = true; }
      if (pass) { const can = handing(g, r); if (can === "yes") go.hand = true; else if (can === "soon" && r.miss <= 0) { r.miss = 0.6; say(g, "early", r); } }
    } else { go = g.think ? g.think(r) : think(g, r); if (r.done === null && leaning(g, r) && r.lean === null && g.race.to - r.d < 1.9 && !g.drill) r.lean = 0; }
    move(g, r, go, dt, level);
    if (go.hand && r.on) handOver(g, r, false);
    else if (g.next[r.team] && r.on && g.next[r.team].v < 1.4 && g.next[r.team].started && g.next[r.team].d - r.d < 1.1) handOver(g, r, true);
  }
  if (g.race.id === "long" && !g.bell && !g.drill && Math.max(...g.runners.map((r) => r.d)) >= LAP) { g.bell = true; g.bellAt = g.tick; say(g, "bell", order(g)[0]); }
  if (g.bell && g.tick - g.bellAt < RUNG && (g.tick - g.bellAt) % SWING === 6) say(g, "ding", g.me); // each time it swings over
  const left = g.runners.filter((r) => r.on && !r.wait && r.done === null);
  if (!g.drill && (left.length === 0 || (g.home.length && g.me.done !== null && g.time - g.me.done > 5) || (g.race.id === "relay" && g.home.length && g.time - g.home[0].done > 9))) {
    for (const r of order(g)) if (r.done === null) { r.done = g.time + 1; g.home.push(r); }
    g.home.sort((a, b) => a.done - b.done);
    const got = [0, 0];
    if (g.race.id === "relay") got[g.home[0].team] = RELAY; else g.home.forEach((r, i) => { got[r.team] += POINTS[i]; });
    g.score = g.score.map((s, i) => s + got[i]);
    g.card.push({ race: g.race, got, home: g.home.map((r) => ({ name: r.who.name, team: r.team, time: r.done })), me: g.me.who.name });
    g.state = "after"; g.since = 0;
    say(g, "race", g.home[0], { got });
    return "race";
  }
  return null;
}
/** Waiting for the baton: off when it's near, not too fast to be caught, and stopping at the end of the chalk. */
function stand(g, r, dt, level) {
  const from = g.runners.find((o) => o.team === r.team && o.on && !o.wait);
  const gap = r.d - from.d;
  const end = MARKS[g.leg[r.team]] + ZONE;
  if (gap < 30 && !r.started) r.o += clamp(from.o - r.o, -1.5 * dt, 1.5 * dt);
  if (!r.started && gap < Math.max(4.5, from.v * 1.1)) { r.started = true; say(g, "away", r); }
  if (r.started) {
    let to = HARD * (r.who.hard ?? 1) * (r.team ? level[0] : 1);
    if (gap > 2) to = Math.min(to, Math.max(from.v * 0.74, 3)); // looking back, and easing off to be caught
    if (r.d > end - 1.6) to = 0;
    r.v += clamp(to - r.v, -11 * dt, 3.5 * (r.who.off ?? 1) * dt);
    r.o += clamp(from.o - r.o, -1.5 * dt, 1.5 * dt);
    r.d = Math.min(end, r.d + r.v * dt * (bending(r.d) ? R / (R + r.o) : 1));
    r.stride += r.v * dt;
  }
}
