// Roundhouse: the fighters and the rules of a fight. No React and no drawing.
// One step is 1/60 of a second. Strikes beat throws, throws beat blocks, and
// blocks beat strikes; every special bends one of those rules.
export const RING = { width: 640, left: 34, right: 606 };
export const TICKS = 60;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
const MAX_ROUNDS = 5; // only reached when rounds are drawn
const INTRO = 80;
const OUTRO = 120;
const BODY = 34; // closest two standing fighters get
const GRAVITY = 0.55;
const JUMP = 9.6;
const BUFFER = 8; // a press this many steps early still counts

const strike = (startup, active, recovery, range, damage) => ({ kind: "strike", startup, active, recovery, range, damage });
const THROW = { kind: "throw", startup: 10, active: 3, recovery: 22, range: 46, damage: 12, floors: true };

// wait: steps before a special can be used again.
export const FIGHTERS = [
  {
    id: "ash", name: "Ash", type: "All-rounder", health: 97, speed: 2.6,
    strike: strike(7, 3, 13, 56.5, 8), throw: THROW,
    special: { name: "Roundhouse", text: "A long kick that knocks you down.", kind: "strike", startup: 14, active: 4, recovery: 20, range: 104, damage: 16, floors: true, wait: 300 },
  },
  {
    id: "bram", name: "Bram", type: "Heavy", health: 107, speed: 2,
    strike: strike(9, 4, 17, 57.5, 9), throw: THROW,
    special: { name: "Iron Guard", text: "Keeps swinging through one hit.", kind: "strike", armor: true, startup: 18, active: 4, recovery: 20, range: 78, damage: 19, floors: true, wait: 320 },
  },
  {
    id: "wren", name: "Wren", type: "Fast", health: 95, speed: 3.5,
    strike: strike(5, 3, 10, 58.5, 7), throw: THROW,
    special: { name: "Dash", text: "Slips past and strikes from behind.", kind: "strike", dash: 14, startup: 20, active: 4, recovery: 14, range: 70, damage: 13, floors: true, wait: 300 },
  },
  {
    id: "sable", name: "Sable", type: "Counter", health: 96, speed: 2.6,
    strike: strike(7, 3, 12, 59.5, 9), throw: THROW,
    special: { name: "Turnabout", text: "Catches an attack and returns it.", kind: "counter", startup: 3, active: 28, recovery: 14, range: 0, damage: 10, wait: 330 },
  },
  {
    id: "odile", name: "Odile", type: "Grappler", health: 103, speed: 2.35,
    strike: strike(7, 3, 13, 58, 8), throw: { ...THROW, damage: 14, range: 50 },
    special: { name: "Slam", text: "A heavy throw from close range.", kind: "throw", startup: 12, active: 4, recovery: 24, range: 64, damage: 20, floors: true, wait: 320 },
  },
  {
    id: "juno", name: "Juno", type: "Long-range", health: 96, speed: 2.6,
    strike: strike(7, 3, 13, 61, 8), throw: THROW,
    special: { name: "Spark", text: "A shot across the ring.", kind: "spark", startup: 16, active: 1, recovery: 20, range: 640, damage: 11, wait: 210 },
  },
];
const BY_ID = Object.fromEntries(FIGHTERS.map((fighter) => [fighter.id, fighter]));
export const findFighter = (id) => (Object.hasOwn(BY_ID, id) ? BY_ID[id] : null);

export const NO_INPUT = Object.freeze({ left: false, right: false, up: false, down: false, strike: false, throw: false, special: false });
const ACTIONS = ["special", "throw", "strike"];

function placeFighter(id, side) {
  const { health, special } = BY_ID[id];
  return {
    id, side, x: side ? 420 : 220, y: 0, vx: 0, vy: 0, face: side ? -1 : 1,
    health, charge: special.wait / 2, state: "idle", t: 0, stun: 0, safe: 0,
    done: false, armor: false, air: false, buffer: null, bufferAge: 0, held: NO_INPUT,
  };
}

/** A best-of-three match between two fighter ids. The step function changes it in place. */
export function createMatch(first, second) {
  return {
    fighters: [placeFighter(first, 0), placeFighter(second, 1)],
    sparks: [], wins: [0, 0], round: 1, phase: "intro", t: 0, clock: ROUND_SECONDS * TICKS, freeze: 0,
    roundWinner: null, winner: null,
  };
}

const enter = (fighter, state) => Object.assign(fighter, { state, t: 0, done: false, armor: false });
export const moveOf = (fighter) => (["strike", "throw", "special"].includes(fighter.state) ? BY_ID[fighter.id][fighter.state] : null);
const isActive = ({ t, done }, move) => !done && t > move.startup && t <= move.startup + move.active;
const isFacing = (fighter, x) => (x - fighter.x) * fighter.face >= 0;
const isFree = ({ state }) => state === "idle" || state === "walk" || state === "block";
const isDashing = ({ state, t }, move) => state === "special" && Boolean(move.dash) && t <= move.dash;
const isCountering = (fighter) => {
  const move = moveOf(fighter);
  return move?.kind === "counter" && isActive(fighter, move);
};
const untouchable = (fighter) => fighter.safe > 0 || ["down", "ko"].includes(fighter.state) || isDashing(fighter, moveOf(fighter) ?? {});

function readPresses(fighter, input) {
  fighter.bufferAge += 1;
  const pressed = ACTIONS.find((action) => input[action] && !fighter.held[action]);
  if (pressed) {
    fighter.buffer = pressed;
    fighter.bufferAge = 0;
  } else if (fighter.bufferAge > BUFFER) fighter.buffer = null;
  fighter.held = input;
}

function act(fighter, foe, input) {
  const data = BY_ID[fighter.id];
  fighter.t += 1;
  fighter.safe = Math.max(0, fighter.safe - 1);
  fighter.charge = Math.min(data.special.wait, fighter.charge + 1);
  const move = moveOf(fighter);

  if (move) {
    if (isDashing(fighter, move)) fighter.vx = fighter.face * 12;
    else if (!fighter.air) fighter.vx *= 0.75;
    if (move.dash && fighter.t === move.dash + 1) {
      fighter.vx = 0;
      fighter.face = foe.x >= fighter.x ? 1 : -1;
    }
    if (fighter.t < move.startup + move.active + move.recovery) return;
    enter(fighter, fighter.air ? "jump" : "idle");
    fighter.spent = fighter.air;
  } else if (["hurt", "guard", "down"].includes(fighter.state)) {
    fighter.vx *= 0.86;
    if (fighter.t < fighter.stun) return;
    if (fighter.state === "down") fighter.safe = 20;
    enter(fighter, "idle");
  }

  if (fighter.state === "jump") {
    if (fighter.buffer === "strike" && !fighter.spent) {
      fighter.buffer = null;
      enter(fighter, "strike");
    }
    return;
  }
  if (!isFree(fighter)) return;

  if (!input.down || fighter.state !== "block") fighter.face = foe.x >= fighter.x ? 1 : -1;
  const wanted = fighter.buffer;
  if (wanted && (wanted !== "special" || fighter.charge >= data.special.wait)) {
    fighter.buffer = null;
    if (wanted === "special") fighter.charge = 0;
    enter(fighter, wanted);
    fighter.vx = 0;
  } else if (input.down) {
    if (fighter.state !== "block") enter(fighter, "block");
    fighter.vx = 0;
  } else if (input.up) {
    enter(fighter, "jump");
    Object.assign(fighter, { air: true, spent: false, vy: JUMP, vx: (input.right - input.left) * data.speed * 1.25 });
  } else {
    const way = input.right - input.left;
    fighter.vx = way * data.speed * (way === fighter.face ? 1 : 0.8);
    const state = way ? "walk" : "idle";
    if (fighter.state !== state) enter(fighter, state);
  }
}

function travel(fighter, events) {
  if (fighter.air) {
    fighter.vy -= GRAVITY;
    fighter.y += fighter.vy;
    if (fighter.y <= 0) {
      Object.assign(fighter, { y: 0, vy: 0, air: false });
      if (fighter.state === "down" || fighter.state === "ko") events.push({ type: "floor", side: fighter.side });
      if (fighter.state === "jump" || fighter.state === "strike") enter(fighter, "idle");
    }
  }
  fighter.x = Math.min(RING.right, Math.max(RING.left, fighter.x + fighter.vx));
}

/** Keeps two standing fighters from sharing a spot; a jump or a dash passes over or through. */
function separate([a, b]) {
  const passing = [a, b].some((fighter) => untouchable(fighter) && fighter.state !== "idle");
  const gap = BODY - Math.abs(a.x - b.x);
  if (passing || gap <= 0 || Math.abs(a.y - b.y) > 50) return;
  const way = a.x === b.x ? (a.side ? 1 : -1) : Math.sign(a.x - b.x);
  a.x += (way * gap) / 2;
  b.x -= (way * gap) / 2;
  for (const [one, two] of [[a, b], [b, a]]) {
    const inside = Math.min(RING.right, Math.max(RING.left, one.x));
    if (inside !== one.x) {
      two.x += inside - one.x;
      one.x = inside;
    }
  }
}

function hurt(fighter, damage, away, floors, events) {
  fighter.health = Math.max(0, fighter.health - damage);
  const down = floors || fighter.air;
  enter(fighter, fighter.health === 0 ? "ko" : down ? "down" : "hurt");
  fighter.stun = down ? 44 : 15;
  fighter.vx = away * (down ? 5 : 4.2);
  if (down || fighter.health === 0) Object.assign(fighter, { air: true, vy: Math.max(fighter.vy, 4) });
  events.push({ type: "hit", side: fighter.side, damage, x: fighter.x, y: fighter.y + 62 });
}

/** What one attack does to its target. `away` is the direction the target is pushed. */
function land(match, target, move, away, attacker, events) {
  const fromFront = isFacing(target, target.x - away);
  match.freeze = Math.max(match.freeze, 5);
  if (move.kind !== "throw" && fromFront && isCountering(target)) {
    target.done = true;
    target.safe = 20;
    events.push({ type: "counter", side: target.side, x: target.x, y: 62 });
    if (attacker) hurt(attacker, Math.max(moveOf(target).damage, move.damage), -away, true, events);
    return attacker ? "countered" : "returned";
  }
  if (move.kind !== "throw" && fromFront && (target.state === "block" || target.state === "guard")) {
    enter(target, "guard");
    target.stun = 12;
    target.vx = away * 3;
    if (attacker && !attacker.air) attacker.vx = -away * 3.5;
    events.push({ type: "block", side: target.side, x: target.x - away * 16, y: 66 });
    return "blocked";
  }
  const own = moveOf(target);
  if (move.kind !== "throw" && own?.armor && !target.armor && target.t <= own.startup + own.active && target.health > move.damage / 2) {
    target.armor = true;
    target.health -= Math.ceil(move.damage / 2);
    events.push({ type: "armor", side: target.side, x: target.x, y: 66 });
    return "absorbed";
  }
  hurt(target, move.damage, away, move.floors, events);
  return "hit";
}

function connects(attacker, target) {
  const move = moveOf(attacker);
  if (!move || !["strike", "throw"].includes(move.kind) || !isActive(attacker, move) || untouchable(target)) return false;
  const ahead = (target.x - attacker.x) * attacker.face;
  if (ahead < -10 || ahead > move.range || Math.abs(target.y - attacker.y) > 58) return false;
  if (move.kind === "strike") return true;
  // Throws need a standing target that is not reeling, and lose to a strike already on its way.
  const theirs = moveOf(target);
  const striking = target.state === "strike" && target.t <= theirs.startup + theirs.active;
  return !target.air && !striking && target.state !== "hurt" && target.state !== "guard";
}

function resolveAttacks(match, events) {
  const [a, b] = match.fighters;
  let hits = [[a, b], [b, a]].filter(([attacker, target]) => connects(attacker, target)).map(([attacker, target]) => ({ attacker, target, move: moveOf(attacker) }));
  if (hits.length === 2 && hits[0].move.kind !== hits[1].move.kind) hits = hits.filter(({ move }) => move.kind === "strike");
  for (const { attacker, target, move } of hits) {
    attacker.done = true;
    land(match, target, move, attacker.x === target.x ? attacker.face : Math.sign(target.x - attacker.x), attacker, events);
  }
}

function moveSparks(match, events) {
  for (const fighter of match.fighters) {
    const move = moveOf(fighter);
    if (move?.kind !== "spark" || !isActive(fighter, move)) continue;
    fighter.done = true;
    match.sparks.push({ x: fighter.x + fighter.face * 34, y: 40, vx: fighter.face * 5.2, side: fighter.side, damage: move.damage });
    events.push({ type: "spark", side: fighter.side });
  }
  match.sparks = match.sparks.filter((spark) => {
    spark.x += spark.vx;
    if (spark.x < 0 || spark.x > RING.width) return false;
    const target = match.fighters[1 - spark.side];
    if (Math.abs(target.x - spark.x) > 18 || target.y > 42 || untouchable(target)) return true;
    const result = land(match, target, { kind: "strike", damage: spark.damage }, Math.sign(spark.vx), null, events);
    if (result !== "returned") return false;
    Object.assign(spark, { side: target.side, vx: -spark.vx });
    return true;
  });
  const [one, two] = match.sparks;
  if (one && two && one.side !== two.side && Math.abs(one.x - two.x) < 14) match.sparks = [];
}

function endRound(match, events) {
  const [a, b] = match.fighters;
  const left = [a, b].map((fighter) => fighter.health / BY_ID[fighter.id].health);
  const knockout = left.includes(0);
  if (!knockout && match.clock > 0) return;
  match.roundWinner = left[0] === left[1] ? null : left[0] > left[1] ? 0 : 1;
  if (match.roundWinner !== null) match.wins[match.roundWinner] += 1;
  Object.assign(match, { phase: "outro", t: 0, sparks: [] });
  events.push({ type: "round", winner: match.roundWinner, knockout });
}

function nextRound(match, events) {
  const [a, b] = match.wins;
  if (Math.max(a, b) >= ROUNDS_TO_WIN || match.round >= MAX_ROUNDS) {
    match.phase = "over";
    match.winner = a === b ? null : a > b ? 0 : 1;
    events.push({ type: "match", winner: match.winner });
    return;
  }
  match.fighters = match.fighters.map(({ id }, side) => placeFighter(id, side));
  Object.assign(match, { round: match.round + 1, phase: "intro", t: 0, clock: ROUND_SECONDS * TICKS, roundWinner: null });
}

/** Moves the match on by one step. `inputs` holds what each side is pressing. Returns what happened. */
export function step(match, inputs) {
  const events = [];
  if (match.phase === "over") return events;
  const fighting = match.phase === "fight";
  match.fighters.forEach((fighter, side) => readPresses(fighter, fighting ? inputs[side] : NO_INPUT));
  if (match.freeze > 0) {
    match.freeze -= 1;
    return events;
  }
  match.t += 1;
  if (match.phase === "intro") {
    if (match.t >= INTRO) {
      Object.assign(match, { phase: "fight", t: 0 });
      events.push({ type: "fight" });
    }
    return events;
  }
  const [a, b] = match.fighters;
  act(a, b, a.held);
  act(b, a, b.held);
  match.fighters.forEach((fighter) => travel(fighter, events));
  separate(match.fighters);
  if (fighting) {
    resolveAttacks(match, events);
    moveSparks(match, events);
    match.clock -= 1;
    endRound(match, events);
  } else if (match.t >= OUTRO) nextRound(match, events);
  return events;
}
