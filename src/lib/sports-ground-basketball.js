// Three a side on the outdoor court: Harbour against Town. No drawing, so it can be played in a test.
// Metres and seconds. Harbour score at the right-hand hoop. There are walls instead of lines, so the ball never goes out.
export const [LONG, WIDE, RIM, ARC] = [20, 11, 3.05, 5.4];
export const HOOP = LONG / 2 - 1.2;
const [DT, FALL] = [1 / 60, 9.8];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hoopOf = (team) => ({ x: team ? -HOOP : HOOP, z: 0 });

/** `pace` how fast Town run, `win` how often your steal works, `take` how often theirs does, `hand` how steady they shoot, `jump` how soon they get up to block, and `lag` how many sixtieths behind you they are when you change direction. */
export const LEVELS = {
  gentle: { pace: 0.89, win: 0.48, take: 0.05, hand: 0.72, jump: 0.34, gap: 1.5, lag: 26 },
  fair: { pace: 0.96, win: 0.4, take: 0.09, hand: 0.94, jump: 0.24, gap: 1.3, lag: 19 },
  hard: { pace: 1, win: 0.34, take: 0.15, hand: 1.02, jump: 0.15, gap: 1.1, lag: 13 },
};
/** What they're like in the valley is what they're like here. */
export const SQUADS = [
  [{ name: "Eli", about: "Saves seeds in old tins. Never wastes a pass.", pass: 1 }, { name: "Joan", about: "Has a new baby, and is used to not stopping.", breath: 1.7 }, { name: "Finlay", about: "Home from sea. Jumps higher than anybody.", jump: 1.13 }],
  [{ name: "Vera", about: "Mends clocks. Has never once been late for a block.", block: 1.5 }, { name: "Otto", about: "Bakes. Up at three, and tired by the second half.", breath: 0.8, steal: 1.3 }, { name: "Sid", about: "Cuts hair. The steadiest hands from a long way out.", far: 1.35 }],
];

export function createMatch({ level = "fair", seconds = 90, random = Math.random, auto = false } = {}) {
  const g = {
    players: [], ball: { x: 0, z: 0, y: 1, vx: 0, vz: 0, vy: 0, owner: null, last: null, free: 0, shot: null, to: null, spin: 0, beat: 0 }, score: [0, 0], half: 1, seconds, clock: seconds, golden: false,
    level: LEVELS[level], random, auto, state: "ready", wait: 1, me: null, target: null, next: null, lock: 0, held: { pass: false, shoot: false }, aim: null, by: null, points: 0, nets: [0, 0], hold: 0, tick: 0, events: [], drill: false,
    shots: [0, 0], in: [0, 0], steals: [0, 0], blocks: [0, 0], boards: [0, 0], timing: null,
  };
  SQUADS.forEach((squad, team) => squad.forEach((who, n) => g.players.push({ i: g.players.length, n, team, who, x: 0, z: 0, vx: 0, vz: 0, face: 0, up: 0, vy: 0, air: 0, top: 0, gather: 0, run: 0, breath: 1, shooting: false, from: 0, let: 0, reach: 0, rest: 0, slow: 0, wants: 0, think: 0, spot: null, move: 0, side: n % 2 ? 1 : -1, late: 0 })));
  tipOff(g, 0);
  return g;
}
const tell = (g, what, who = null, to = null) => { if (g.events.length < 40) g.events.push({ what, who, to }); };

/** Everybody back to the middle, and one side has it. */
function tipOff(g, team) {
  for (const p of g.players) {
    const s = p.team === team ? 1 : -1;
    const way = p.team ? 1 : -1; // their own end
    Object.assign(p, { x: way * [1.2, 4, 4][p.n] + (s < 0 && !p.n ? way * 1.4 : 0), z: [0, -3, 3][p.n], vx: 0, vz: 0, face: p.team ? Math.PI : 0, up: 0, vy: 0, shooting: false, gather: 0, wants: 0, slow: 0, rest: 0, reach: 0, spot: null });
  }
  const first = g.players.find((p) => p.team === team && !p.n);
  take(g, first, null);
  Object.assign(g, { state: "ready", wait: 1, me: g.auto ? null : team ? g.players[0] : first });
}
export function secondHalf(g) {
  Object.assign(g, { half: 2, clock: g.seconds });
  for (const p of g.players) p.breath = 1;
  tipOff(g, 1);
}

function take(g, p, how) {
  const b = g.ball;
  const from = b.last;
  Object.assign(b, { owner: p, last: p, shot: null, to: null, free: 0, loose: false });
  for (const o of g.players) o.wants = 0;
  if (!from || from.team !== p.team) g.hold = 0;
  p.think = 0.15;
  if (how) tell(g, how, p, from);
  if (!g.auto && p.team === 0) { g.me = p; g.lock = 0; }
}
/** Lets go of the ball. */
const free = (b, by, v) => Object.assign(b, { owner: null, last: by, free: 0, shot: null, to: null, loose: false, seen: [] }, v);

export function jump(p) {
  if (p.up > 0 || p.vy > 0) return false;
  p.top = 3.75 * (p.who.jump ?? 1) * (p.breath < 0.15 ? 0.9 : 1);
  Object.assign(p, { vy: p.top, air: 0 });
  return true;
}
/** How well somebody's covered, from 0 for nobody near to 1 for a hand in the way. */
function cover(g, p, at = p) {
  const hoop = hoopOf(p.team);
  let most = 0;
  for (const o of g.players) {
    if (o.team === p.team || o.gone) continue;
    const d = far(o, at);
    if (d > 2.4) continue;
    const front = ((o.x - at.x) * (hoop.x - at.x) + (o.z - at.z) * (hoop.z - at.z)) / (d * (far(at, hoop) || 1) || 1);
    most = Math.max(most, clamp((2.4 - d) / 1.7, 0, 1) * (front > 0.1 ? 1 : 0.45) * (o.up > 0.2 ? 1 : 0.6));
  }
  return most;
}
/** The chance of it going in from a place, let go at the right moment. */
export function chance(g, p, at = p) {
  const d = far(at, hoopOf(p.team));
  let c = d < 1.9 ? 0.86 : d < 4 ? 0.8 - (d - 1.9) * 0.09 : d < ARC + 0.5 ? 0.61 - (d - 4) * 0.09 : 0.43 - (d - ARC - 0.5) * 0.075;
  if (d > 4) c *= p.who.far ?? 1;
  return clamp(c * (1 - cover(g, p, at) * 0.55), 0.02, 0.95) * (p.team && !g.auto ? g.level.hand : 1);
}
function letGo(g, p) {
  const { ball: b, random } = g;
  const hoop = hoopOf(p.team);
  const d = far(p, hoop);
  const off = p.air - p.top / FALL; // before the top of the jump, or after it
  const easy = p.near ? 0.07 : 0;
  const how = Math.abs(off) < 0.075 + easy ? "right" : Math.abs(off) < 0.15 + easy ? "good" : off < 0 ? "early" : "late";
  p.shooting = false;
  p.let = 0.35;
  g.shots[p.team] += 1;
  // Somebody up in the way gets a hand to it.
  for (const o of g.players) {
    if (o.team === p.team || o.gone || o.up < 0.22 || far(o, p) > 1.45) continue;
    const front = (o.x - p.x) * (hoop.x - p.x) + (o.z - p.z) * (hoop.z - p.z) > 0;
    if (front && random() < (g.drill ? 9 : 1) * (o === g.me ? 0.6 : 0.24) * (o.who.block ?? 1) * (p.near ? 1 : 0.7)) {
      const a = Math.atan2(p.z - o.z, p.x - o.x) + (random() - 0.5) * 1.6;
      free(b, o, { x: o.x, z: o.z, y: 2.3 + o.up, vx: Math.cos(a) * 3.4, vz: Math.sin(a) * 3.4, vy: 1.5, loose: true });
      g.blocks[o.team] += 1;
      tell(g, "block", o, p);
      return "block";
    }
  }
  const right = { right: 1.3, good: 1, early: 0.45, late: 0.45 }[how];
  const made = g.drill && !p.team ? right >= 1 : random() < Math.min(0.96, chance(g, p) * right);
  const three = p.from > ARC;
  // Too soon and it's short. Too late and it's long. Either way you can see which.
  let [along, across] = [(random() - 0.5) * 0.14, (random() - 0.5) * 0.14];
  if (!made) { along = how === "early" ? -0.3 - random() * 0.14 : how === "late" ? 0.3 + random() * 0.12 : (random() < 0.5 ? -1 : 1) * (0.2 + random() * 0.14); across = (random() - 0.5) * 0.4; }
  const [ux, uz] = d > 0.05 ? [(hoop.x - p.x) / d, (hoop.z - p.z) / d] : [1, 0];
  const [tx, tz] = [hoop.x + ux * along - uz * across, uz * along + ux * across];
  const y = 2.02 + p.up;
  const time = 0.6 + d * 0.085;
  const start = { x: p.x + ux * 0.25, z: p.z + uz * 0.25 };
  free(b, p, { ...start, y, vx: (tx - start.x) / time, vz: (tz - start.z) / time, vy: (RIM - y) / time + (FALL * time) / 2 });
  b.shot = { by: p, made, three, how, along };
  g.timing = p === g.me ? { how, age: 0, who: p, near: cover(g, p) > 0.5 } : g.timing;
  tell(g, three ? "three" : p.near ? "layup" : "shot", p);
  return "shot";
}
function startShot(g, p) {
  const hoop = hoopOf(p.team);
  p.from = far(p, hoop);
  p.near = p.from < 2.7;
  if (!jump(p)) return;
  p.shooting = true;
  p.face = Math.atan2(hoop.z - p.z, hoop.x - p.x);
  // A run at the hoop carries on through the air. From anywhere else you go straight up.
  if (p.near) { const s = Math.min(3, Math.hypot(p.vx, p.vz)); Object.assign(p, { vx: Math.cos(p.face) * s * Math.min(1, p.from / 1.6), vz: Math.sin(p.face) * s * Math.min(1, p.from / 1.6) }); } else { p.vx *= 0.25; p.vz *= 0.25; }
  p.late = clamp((g.random() + g.random() - 1) * (p.team && !g.auto ? 0.2 / g.level.hand : 0.16), -0.2, 0.2);
}
/** Who a pass that way would go to. */
export function aimed(g, p, angle) {
  let [best, most] = [null, -9];
  for (const o of g.players) {
    if (o.team !== p.team || o === p || o.gone) continue;
    const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(o.z - p.z, o.x - p.x) - angle), Math.cos(Math.atan2(o.z - p.z, o.x - p.x) - angle)));
    const worth = -turn * 2 - far(o, p) * 0.03;
    if (worth > most) [best, most] = [o, worth];
  }
  return best;
}
export function pass(g, p, to) {
  if (!to) return;
  const b = g.ball;
  const d = far(p, to);
  const time = clamp(d / 11.5, 0.2, 1.1);
  const [tx, tz] = [clamp(to.x + to.vx * time * 0.7, -LONG / 2 + 0.4, LONG / 2 - 0.4), clamp(to.z + to.vz * time * 0.7, -WIDE / 2 + 0.4, WIDE / 2 - 0.4)];
  const y = 1.35 + p.up;
  free(b, p, { x: p.x, z: p.z, y, vx: (tx - p.x) / time, vz: (tz - p.z) / time, vy: (1.35 - y) / time + (FALL * time) / 2 });
  Object.assign(b, { to, safe: p.who.pass ?? 0, for: time + 0.35 });
  p.shooting = false;
  p.let = 0.2;
  to.wants = time + 0.5;
  tell(g, "throw", p, to);
  if (!g.auto && p.team === 0) { g.me = to; g.lock = 0.2; }
}
function reachFor(g, p) {
  if (p.rest > 0 || p.up > 0) return null;
  Object.assign(p, { rest: 0.7, reach: 0.26 });
  const { ball: b } = g;
  const o = b.owner;
  if (o && !g.noSteal && o.team !== p.team && !o.up && Math.min(far(p, b), far(p, o)) < 1.3) {
    const win = p === g.me ? g.level.win : p.team === 0 ? 0.07 : g.level.take;
    if (g.drill || g.random() < win * (p.who.steal ?? 1)) {
      o.slow = 0.5;
      g.steals[p.team] += 1;
      take(g, p, "steal");
      return "won";
    }
  }
  p.slow = 0.3;
  return null;
}
/** Something's in the air that a jump would help with: a shot, or a ball coming off the rim. */
export const jumping = (g) => {
  const { ball: b, me } = g;
  if (!me) return false;
  if (b.owner) return b.owner.team !== me.team && (b.owner.shooting || b.owner.gather > 0) && far(b.owner, me) < 3.5;
  return b.y > 1.9 && !b.to && far(b, me) < 5;
};

const go = (p, x, z, fast = false, near = 0.15) => { const d = Math.hypot(x - p.x, z - p.z); const s = d < near ? 0 : Math.min(1, d / 0.8); p.want = { x: d ? ((x - p.x) / d) * s : 0, z: d ? ((z - p.z) / d) * s : 0, fast }; };
const SPOTS = [[6, 0], [4.3, 4], [4.3, -4], [0.8, 4.3], [0.8, -4.3], [1.7, 1.7], [1.7, -1.7]];

/** Somebody the computer's playing. */
function think(g, p) {
  const { ball: b, players, random, level } = g;
  const hoop = hoopOf(p.team);
  const s = p.team ? -1 : 1;
  const mine = b.owner?.team === p.team || (!b.owner && b.last?.team === p.team && !b.shot && !b.loose);
  p.think -= DT;
  if (p.shooting) { if (p.air >= p.top / FALL + p.late) letGo(g, p); return; }
  // Town bend their knees before they jump, so there's something to see and time to jump with them.
  if (p.gather > 0) { go(p, p.x, p.z); p.gather -= DT; if (b.owner !== p) p.gather = 0; else if (p.gather <= 0) { p.gather = 0; startShot(g, p); } return; }
  if (p.idle) { go(p, p.x, p.z); return; }
  if (g.state === "scored") {
    const fetch = players.filter((o) => o.team === g.turn && !o.gone).sort((q, r) => far(q, b) - far(r, b))[0];
    if (p === fetch && b.y < 2.4) go(p, b.x, b.z, true, 0);
    else if (p.team === g.turn) go(p, hoop.x - s * SPOTS[p.n][0] * 1.6, SPOTS[p.n + 1][1] * 0.8);
    else go(p, -hoop.x * 0.62, [0, -2.6, 2.6][p.n], true);
    return;
  }
  // The ball's anybody's.
  if (!b.owner && (b.shot || b.loose || !b.to)) {
    const rank = players.filter((o) => o.team === p.team && !o.gone).sort((q, r) => far(q, b.shot ? hoopOf(b.shot.by.team) : b) - far(r, b.shot ? hoopOf(b.shot.by.team) : b)).indexOf(p);
    if (b.shot) { const h = hoopOf(b.shot.by.team); const out = Math.sign(h.x); if (rank < 2) go(p, h.x - out * (0.9 + rank * 0.7), [0.8, -0.8, 0][p.n], true); else go(p, h.x - out * 4.6, p.z * 0.7); }
    else if (rank < 2) { go(p, b.x + b.vx * 0.2, b.z + b.vz * 0.2, true, 0); if (b.y > 1.9 && b.vy < 0.5 && far(p, b) < 0.9 && random() < 0.16) jump(p); }
    else go(p, p.x, p.z);
    return;
  }
  if (p.wants > 0) { go(p, b.x + b.vx * 0.25, b.z + b.vz * 0.25, true, 0); return; }
  if (b.owner === p) {
    const d = far(p, hoop);
    const near = players.filter((o) => o.team !== p.team && !o.gone).sort((q, r) => far(q, p) - far(r, p))[0];
    if (p.think <= 0) {
      p.think = 0.16 + random() * 0.2;
      const now = chance(g, p) * (d > ARC ? 1.42 : 1); // three is worth more than two
      const need = 0.6 - Math.max(0, g.hold - 2) * 0.05 - (g.clock < 3 && !g.golden ? 0.4 : 0);
      if (d < 8 && now > need) { if (p.team && !g.auto) p.gather = d < 2.7 ? 0.1 : 0.22; else startShot(g, p); return; }
      let [best, most] = [null, now + 0.08];
      for (const o of players) if (o.team === p.team && o !== p && !o.gone && far(o, p) > 2) { const v = chance(g, o) * (far(o, hoop) > ARC ? 1.42 : 1) * (blocked(g, p, o) ? 0.4 : 1); if (v > most && far(o, hoop) < 7.5) [best, most] = [o, v]; }
      if (best && random() < 0.4) { pass(g, p, best); return; }
      if (random() < 0.12) p.side *= -1;
    }
    // Round whoever's in the way.
    let [tx, tz] = [hoop.x - s * 0.5, 0];
    if (near && far(near, p) < 2 && (near.x - p.x) * s > -0.3 && d > 1.2) { tz = p.z + p.side * 2.4; tx = p.x + s * 1.7; if (Math.abs(tz) > WIDE / 2 - 0.6) { p.side *= -1; tz = p.z + p.side * 2.4; } }
    go(p, tx, tz, p.breath > 0.35 && (near ? far(near, p) > 1.1 : true));
    return;
  }
  if (mine) {
    p.move -= DT;
    if (!p.spot || p.move <= 0) {
      p.move = 1.5 + random() * 2;
      let most = -9;
      for (const [out, z] of SPOTS) {
        const at = { x: hoop.x - s * out, z };
        let v = random() * 1.6 + Math.min(3, ...players.filter((o) => o !== p && !o.gone).map((o) => (o.team === p.team ? far(o.spot ?? o, at) : far(o, at) * 0.7)));
        if (p.who.far && out > 3) v += 0.8;
        if (v > most) { most = v; p.spot = at; }
      }
    }
    go(p, p.spot.x, p.spot.z, far(p, p.spot) > 3);
    return;
  }
  // Without it, everybody has somebody to look after.
  const home = hoopOf(1 - p.team);
  const o = b.owner ?? b.to;
  let man = players.find((q) => q.team !== p.team && q.n === p.n && !q.gone) ?? o;
  if (!man) { go(p, p.x, p.z); return; }
  const keeping = o && players.find((q) => q.team === p.team && q.n === o.n);
  // Help, when somebody's been left behind.
  if (o && man !== o && far(o, home) < 5 && keeping && far(keeping, home) > far(o, home) + 0.3) { const spare = players.filter((q) => q.team === p.team && q !== keeping).sort((q, r) => far(q, o) - far(r, o))[0]; if (spare === p) man = o; }
  const on = man === o;
  // They go where you were a moment ago, so a quick change of direction leaves them behind.
  const was = man.was?.[Math.max(0, man.was.length - (p.team && !g.auto ? level.lag : 18))] ?? man;
  const d = far(was, home) || 1;
  // Nobody's left to stand there with it.
  const gap = Math.min(d * 0.6, on ? (p.team && !g.auto ? level.gap : 1.25) * (g.hold > 6 ? 0.6 : 1) : 1.9);
  go(p, was.x + ((home.x - was.x) / d) * gap, was.z + ((home.z - was.z) / d) * gap, far(p, man) > gap + 0.7);
  p.look = o ?? man;
  if (on && b.owner === man) {
    if (man.shooting) { p.wait = (p.wait ?? 0) - DT; if (p.wait <= 0 && far(p, man) < 1.8 && !p.up) { jump(p); p.wait = 9; } }
    else { p.wait = (p.team && !g.auto ? level.jump : 0.2) * (0.5 + random()) / (p.who.block ?? 1); if (far(p, man) < 1.3 && p.think <= 0) { p.think = 0.9 + random() * 0.9; reachFor(g, p); } }
  }
}
const blocked = (g, a, c) => { const [dx, dz] = [c.x - a.x, c.z - a.z]; const l = Math.hypot(dx, dz) || 1; return g.players.some((o) => { if (o.team === a.team || o.gone) return false; const t = clamp(((o.x - a.x) * dx + (o.z - a.z) * dz) / l / l, 0, 1); return Math.hypot(o.x - a.x - dx * t, o.z - a.z - dz * t) < 0.75; }); };

/** What you're doing with the person who's you. */
function play(g, input) {
  const { ball: b, me } = g;
  const pushing = Math.hypot(input.x, input.z) > 0.2;
  const now = { pass: input.pass && !g.held.pass, shoot: input.shoot && !g.held.shoot };
  g.held = { pass: input.pass, shoot: input.shoot };
  me.want = { x: input.x, z: input.z, fast: input.fast };
  const angle = pushing ? Math.atan2(input.z, input.x) : me.face;
  const mine = b.owner === me;
  g.target = mine ? aimed(g, me, angle) : null;
  g.next = null;
  if (mine) {
    if (me.shooting) {
      if (now.pass) pass(g, me, g.target); // changed your mind
      else if (!input.shoot || me.air > me.top / FALL + 0.27) letGo(g, me);
    } else if (now.pass) pass(g, me, g.target);
    else if (now.shoot) startShot(g, me);
    return null;
  }
  // A pass on its way to you is met for you, unless you're steering.
  if (me.wants > 0 && b.to === me) { if (!pushing) go(me, b.x + b.vx * 0.25, b.z + b.vz * 0.25, true, 0); return null; }
  const rest = g.players.filter((p) => p.team === 0 && p !== me && !p.gone).sort((p, q) => far(p, b) - far(q, b));
  g.next = rest.find((p) => !g.turned?.includes(p)) ?? rest[0] ?? null;
  if (now.pass && g.next) { g.turned = [...(g.lock > 0 ? g.turned ?? [] : []), me]; if (g.turned.length > 1) g.turned = [me]; g.me = g.next; g.lock = 1.2; return "switch"; }
  if (now.shoot) { if (jumping(g)) jump(me); else return reachFor(g, me); }
  return null;
}

function moveBall(g) {
  const { ball: b, players, random } = g;
  if (b.owner) {
    const p = b.owner;
    const [cx, cz] = [Math.cos(p.face), Math.sin(p.face)];
    if (p.shooting) Object.assign(b, { x: p.x + cx * 0.12, z: p.z + cz * 0.1, y: Math.min(2.02, 1.3 + p.air * 3.4) + p.up });
    else {
      const speed = Math.hypot(p.vx, p.vz);
      const before = b.beat;
      b.beat += DT * (1.7 + speed * 0.12);
      if (Math.floor(before) !== Math.floor(b.beat)) tell(g, "bounce", p);
      const t = b.beat % 1; // on the ground at 0, in the hand at a half
      Object.assign(b, { x: p.x + cx * (0.42 + speed * 0.03) - cz * 0.12, z: p.z + cz * 0.42 + cx * 0.12 + 0.03, y: 0.12 + Math.sin(t * Math.PI) * 0.88 });
    }
    b.vx = p.vx; b.vz = p.vz; b.vy = 0;
    return null;
  }
  b.free += DT;
  const above = b.y;
  b.vy -= FALL * DT;
  b.x += b.vx * DT; b.z += b.vz * DT; b.y += b.vy * DT;
  b.spin += Math.hypot(b.vx, b.vz) * DT;
  let news = null;
  if (b.shot && above > RIM && b.y <= RIM) {
    const { by, made, three, along } = b.shot;
    const team = by.team;
    b.shot = null;
    if (made) {
      const points = three ? 3 : 2;
      g.score[team] += points;
      g.in[team] += 1;
      g.nets[team] = 1;
      Object.assign(b, { x: hoopOf(team).x, z: 0, vx: 0, vz: 0, vy: -2.2, loose: true });
      Object.assign(g, { state: "scored", wait: 0.55, by, points, turn: 1 - team, timing: g.timing });
      tell(g, "basket", by, points);
      return team ? "against" : "basket";
    }
    // Off the rim, back the way it was missed.
    const h = hoopOf(team);
    const a = along > 0 ? Math.atan2(b.vz, b.vx) + Math.PI + (random() - 0.5) * 1.5 : Math.atan2(b.vz, b.vx) + Math.PI + (random() - 0.5) * 2.2;
    const hard = 1.1 + random() * 1.9 + Math.hypot(b.vx, b.vz) * 0.12;
    Object.assign(b, { y: RIM + 0.02, vx: Math.cos(a) * hard, vz: Math.sin(a) * hard, vy: 2.2 + random() * 1.7, loose: true, free: 0, rim: true });
    g.nets[team] = 0.35;
    void h;
    tell(g, "rim", by);
    news = "rim";
  }
  if (b.y < 0.12) { b.y = 0.12; if (b.vy < -1) tell(g, "bounce"); b.vy = Math.abs(b.vy) * 0.62; b.vx *= 0.86; b.vz *= 0.86; if (b.vy < 0.5) b.vy = 0; if (b.to) { b.to = null; b.loose = true; } }
  for (const [k, v, edge] of [["x", "vx", LONG / 2 + 0.5], ["z", "vz", WIDE / 2 + 0.2]]) if (Math.abs(b[k]) > edge) { b[k] = Math.sign(b[k]) * edge; b[v] *= -0.6; if (b.to) { b.to = null; b.loose = true; } }
  if (b.to && b.free > b.for) { b.to = null; b.loose = true; }
  if (b.shot || g.state === "scored") return news;
  // Whoever gets a hand to it.
  let [best, most] = [null, 0];
  for (const p of players) {
    if (p.gone || (p === b.last && b.free < 0.35) || b.y > 2.3 + p.up || b.y < p.up) continue;
    const d = far(p, b);
    const other = b.to && b.to.team !== p.team;
    if (d > (b.to === p ? 0.85 : other ? 0.6 : 0.72)) continue;
    if (b.to && b.to !== p && p.team === b.to.team) continue;
    if (other) { if (b.seen.includes(p)) continue; b.seen.push(p); if (random() > (b.safe ? 0.1 : p === g.me ? 0.6 : 0.24)) continue; }
    const v = 2 - d + p.up * 2;
    if (v > most) [best, most] = [p, v];
  }
  if (best) {
    const was = b.last;
    const off = b.rim;
    b.rim = false;
    if (off) g.boards[best.team] += 1;
    take(g, best, off ? "rebound" : was?.team === best.team ? "pass" : b.to ? "cut" : "loose");
    return off ? "rebound" : was?.team !== best.team ? "won" : news ?? "caught";
  }
  return news;
}

/**
 * Moves on by a sixtieth. `input` is { x, z, pass, shoot, fast }. Returns "basket", "against", "half", "over", "won", "switch",
 * "rebound", "caught", "block", "rim" or null.
 */
export function step(g, input) {
  g.tick += 1;
  const { ball: b, players } = g;
  if (g.state === "over" || g.state === "half") return null;
  if (g.timing && (g.timing.age += DT) > 0.9) g.timing = null;
  g.nets = g.nets.map((n) => Math.max(0, n - DT * 1.3));
  if (g.state === "ready") {
    g.wait -= DT;
    g.held = { pass: input.pass, shoot: input.shoot };
    moveBall(g);
    if (g.wait <= 0) { g.state = "play"; tell(g, "start", b.owner); }
    return null;
  }
  if (!g.drill && !g.golden) g.clock = Math.max(0, g.clock - DT);
  g.hold += DT;
  let news = null;
  const scored = g.state === "scored";
  if (!g.drill && ((!g.clock && !b.shot && !g.golden) || (g.golden && scored && g.score[0] !== g.score[1])) && (!scored || g.wait < 0)) {
    if (g.half === 2 && g.score[0] === g.score[1]) { g.golden = true; tell(g, "golden"); news = "golden"; }
    else { g.state = g.half === 1 ? "half" : "over"; tell(g, g.state === "half" ? "half" : "end"); return g.state; }
  }
  g.lock = Math.max(0, g.lock - DT);
  if (!g.auto) {
    // It changes for you when the ball's a long way off and somebody else is much nearer. Otherwise it's up to you.
    if (!g.lock && !g.drill && !scored && b.owner?.team !== 0 && !(g.me.wants > 0) && !g.me.up) {
      const best = players.filter((p) => p.team === 0).sort((p, q) => far(p, b) - far(q, b))[0];
      if (best !== g.me && far(g.me, b) > (b.owner ? 7 : 3.5) && far(best, b) < far(g.me, b) - (b.owner ? 3.5 : 2)) Object.assign(g, { me: best, lock: 0.6 });
    }
    const did = play(g, input);
    news = news ?? did;
  }
  if (scored) {
    g.wait -= DT;
    // Picked up under the hoop, and straight off the other way.
    const near = players.filter((p) => p.team === g.turn && !p.gone).sort((p, q) => far(p, b) - far(q, b))[0];
    const won = g.golden && g.score[0] !== g.score[1]; // that was the last one
    if (g.wait < 0 && near && !won && !g.drill && (far(near, b) < 0.8 || g.wait < -2.5) && b.y < 1.6) { g.state = "play"; b.last = null; take(g, near, "inbound"); g.hold = 0; }
  }
  const you = g.me;
  for (const p of players) {
    if (p.gone) continue;
    if (g.auto || p !== you) think(g, p);
    move(g, p);
  }
  apart(g);
  const ball = moveBall(g);
  if (g.events.some((e) => e.what === "block") && !ball) return "block";
  return ball && ball !== "caught" ? ball : news ?? ball;
}

function move(g, p) {
  const { ball: b, level } = g;
  for (const k of ["reach", "rest", "slow", "wants", "let"]) p[k] = Math.max(0, p[k] - DT);
  const want = p.want ?? { x: 0, z: 0, fast: false };
  const much = Math.min(1, Math.hypot(want.x, want.z));
  const holds = b.owner === p;
  const lung = p.who.breath ?? 1;
  const running = want.fast && much > 0.3 && p.breath > 0 && !p.puffed;
  p.breath = clamp(p.breath + (running ? -DT / (4.2 * lung) : (DT / 4) * Math.sqrt(lung) * (p.who.name === "Otto" && g.half === 2 ? 0.7 : 1)), 0, 1);
  if (!p.breath) p.puffed = true;
  if (p.breath > 0.25) p.puffed = false;
  if (p.up > 0 || p.vy > 0) {
    p.air += DT;
    p.up += p.vy * DT;
    p.vy -= FALL * DT;
    if (p.up <= 0) Object.assign(p, { up: 0, vy: 0 });
  } else {
    let speed = (running ? 5.7 : 3.9) * (holds ? 0.96 : 1) * (p.slow ? 0.45 : 1) * (p.team && !g.auto ? level.pace : 1);
    if (b.owner && b.owner.team !== p.team && p === g.me) speed *= 1.03;
    const grip = 1 - Math.exp(-DT * 10);
    p.vx += (want.x * speed - p.vx) * grip;
    p.vz += (want.z * speed - p.vz) * grip;
  }
  p.x = clamp(p.x + p.vx * DT, -LONG / 2 + 0.1, LONG / 2 - 0.1);
  p.z = clamp(p.z + p.vz * DT, -WIDE / 2 + 0.1, WIDE / 2 - 0.1);
  const s = Math.hypot(p.vx, p.vz);
  p.run += s * DT;
  p.was = [...(p.was ?? []).slice(-29), { x: p.x, z: p.z }];
  if (p.shooting) return;
  const o = b.owner && b.owner.team !== p.team ? b.owner : null;
  // Whoever's defending keeps their eyes on the ball.
  const to = o && far(o, p) < 3.2 && !p.want?.fast ? Math.atan2(o.z - p.z, o.x - p.x) : s > 0.4 ? Math.atan2(p.vz, p.vx) : !holds && !p.idle ? Math.atan2(b.z - p.z, b.x - p.x) : p.face;
  p.face += Math.atan2(Math.sin(to - p.face), Math.cos(to - p.face)) * Math.min(1, DT * 12);
}
/** Nobody can run through anybody. */
function apart(g) {
  const on = g.players.filter((p) => !p.gone);
  for (let i = 0; i < on.length; i += 1) for (let j = i + 1; j < on.length; j += 1) {
    const [a, c] = [on[i], on[j]];
    const d = far(a, c) || 0.01;
    const room = a.team === c.team ? 0.6 : 0.72;
    if (d >= room || Math.abs(a.up - c.up) > 0.9) continue;
    const much = (room - d) / 2;
    const [ux, uz] = [(a.x - c.x) / d, (a.z - c.z) / d];
    a.x += ux * much; a.z += uz * much; c.x -= ux * much; c.z -= uz * much;
  }
}
