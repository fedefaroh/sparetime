// Five a side, inside boards, so the ball never goes out. Metres and seconds; sixty steps to a second.
// x runs from goal to goal, z towards you, y up. Team 0 is yours and attacks to the right.
export const [LONG, WIDE, GOAL, BAR] = [44, 28, 5, 2.2];
const [EX, EZ, DT] = [LONG / 2, WIDE / 2, 1 / 60];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
const HOMES = [[-20.6, 0], [-10, 0], [-2, -7.5], [-2, 7.5], [8, 0]]; // keeper, back, two sides, front
/** How good the other side is: how fast they run, how long they take to win it off you, how straight they shoot. */
export const LEVELS = { gentle: { pace: 0.86, win: 0.62, aim: 1.7, think: 0.42 }, fair: { pace: 0.89, win: 0.5, aim: 1.45, think: 0.36 }, hard: { pace: 0.95, win: 0.32, aim: 1, think: 0.24 } };
/** Who's playing. They live in the valley already, and what they're like there is what they're like here. */
export const SQUADS = [
  [{ name: "Ines", about: "Keeps the north light. Keeps this too." }, { name: "Wen", about: "Mends boats. Wins the ball cleanly.", steal: 1.18 }, { name: "Eli", about: "Saves seeds in old tins. Never wastes a pass.", pass: 1 }, { name: "Joan", about: "Has a new baby, and is used to not stopping.", breath: 1.5 }, { name: "Finlay", about: "Home from sea. Hits it hard.", shot: 1.1 }],
  [{ name: "Hal", about: "Keeps bees. Never hears the whistle." }, { name: "Jack", about: "Works iron. Hard to get past.", steal: 1.25 }, { name: "Peg", about: "Holds the Friday dance. Quick feet.", quick: 1.3 }, { name: "Amos", about: "Grinds flour. Runs all evening.", breath: 1.5 }, { name: "Nell", about: "Milks forty cows. Cool in front of goal.", shot: 1.06 }],
];

export function createMatch({ level = "fair", seconds = 90, random = Math.random, auto = false } = {}) {
  const g = { players: [], ball: { x: 0, z: 0, y: 0.11, vx: 0, vz: 0, vy: 0, owner: null, last: null, kept: 0, spin: 0 }, score: [0, 0], half: 1, seconds, clock: seconds, events: [], steals: [0, 0], stolen: 0, target: null, next: null, queue: null, lock: 0, turned: [], wait: 1, state: "ready", me: null, charge: null, held: {}, level: LEVELS[level], random, auto, news: null, shots: [0, 0], passes: [0, 0], made: [0, 0], sent: null, tick: 0 };
  for (const team of [0, 1]) HOMES.forEach((_, i) => g.players.push({ team, i, who: SQUADS[team][i], keeper: i === 0, breath: 1, fast: false, safe: 0, wind: 0, close: false, gone: false, idle: false, go: 0, x: 0, z: 0, vx: 0, vz: 0, face: team ? Math.PI : 0, run: 0, slide: 0, down: 0, kick: 0, near: 0, think: 0, spot: null, dive: 0, react: 0 }));
  kickOff(g, 0);
  return g;
}
/** Something worth saying about, for whoever is describing the match. */
const tell = (g, what, who = null, to = null) => { if (g.events.length < 40) g.events.push({ what, who, to }); };
/** After the break the other side kicks off. */
export function secondHalf(g) {
  Object.assign(g, { half: 2, clock: g.seconds });
  for (const p of g.players) p.breath = 1;
  kickOff(g, 1);
}
const way = (team) => (team ? -1 : 1);
function kickOff(g, team) {
  for (const p of g.players) {
    const [hx, hz] = HOMES[p.i];
    Object.assign(p, { x: way(p.team) * Math.min(hx, -1.5), z: hz, vx: 0, vz: 0, face: p.team ? Math.PI : 0, slide: 0, down: 0, near: 0, spot: null, dive: 0, react: 0, wind: 0, safe: 0, go: 0, wants: 0, breath: Math.max(p.breath, 0.7) });
  }
  const first = g.players[team * 5 + 4];
  Object.assign(first, { x: -0.6 * way(team), z: 0 });
  Object.assign(g.ball, { x: 0, z: 0, y: 0.11, vx: 0, vz: 0, vy: 0, owner: first, last: first, kept: 0 });
  Object.assign(g, { state: "ready", wait: 0.9, charge: null, queue: null, lock: 0 });
  tell(g, "kickoff", first);
  g.me = team ? g.players[4] : first;
}
const mates = (g, p) => g.players.filter((o) => o.team === p.team && o !== p && !o.gone);
const others = (g, p) => g.players.filter((o) => o.team !== p.team && !o.gone);
/** How clear the way is from one place to another: metres from the line to the nearest of `them`. */
function clear(from, to, them) {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const long = dx * dx + dz * dz || 1;
  let least = 9;
  for (const o of them) {
    const t = clamp(((o.x - from.x) * dx + (o.z - from.z) * dz) / long, 0, 1);
    if (t > 0.04) least = Math.min(least, Math.hypot(o.x - from.x - dx * t, o.z - from.z - dz * t) + t * 0.4);
  }
  return least;
}
function release(g, p, vx, vz, vy) {
  Object.assign(g.ball, { owner: null, last: p, kept: 0.28, vx, vz, vy });
  p.kick = 0.25;
}
/** Who a pass that way would go to: whoever is nearest to where you're pointing and easiest to reach. */
export function aimed(g, p, angle) {
  let [least, best] = [Infinity, null];
  for (const o of mates(g, p)) {
    if (o.keeper) continue;
    const cost = turn(Math.atan2(o.z - p.z, o.x - p.x), angle) * 5 + Math.abs(far(o, p) - 9) * 0.12 - Math.min(2.2, clear(p, o, others(g, p))) * 0.7;
    if (cost < least) [least, best] = [cost, o];
  }
  return best;
}
/** Passes a little ahead of where they're running. */
export function pass(g, p, angle, choose = null) {
  const best = choose ?? aimed(g, p, angle);
  if (!best) return null;
  const time = far(best, p) / 14;
  const to = { x: clamp(best.x + best.vx * time * 0.8, -EX + 1, EX - 1), z: clamp(best.z + best.vz * time * 0.8, -EZ + 1, EZ - 1) };
  const long = far(to, p);
  const speed = Math.sqrt(64 + 2 * 4.2 * long) + 1; // firm enough to beat somebody stepping across
  // Nobody but you passes perfectly. Eli nearly does.
  const off = p.team === 0 && !g.auto ? 0 : (g.random() - 0.5) * 0.26 * g.level.aim;
  const a = Math.atan2(to.z - p.z, to.x - p.x) + off;
  p.face = a;
  release(g, p, Math.cos(a) * speed, Math.sin(a) * speed, 0.4);
  g.passes[p.team] += 1;
  g.sent = { team: p.team, to: best };
  best.wants = 1.6;
  p.go = 1.1; // and off you go again
  p.think = 0;
  if (p.team === 0 && !g.auto) g.me = best;
  return best;
}
/** `power` from 0 to 1 and `aim` from -1, the far post, to 1, the near one. */
export function shoot(g, p, power, aim, wild = 1) {
  const goal = { x: EX * way(p.team), z: clamp(aim, -1, 1) * (GOAL / 2 - 0.45) };
  const long = far(goal, p);
  const speed = (16 + power * 12) * (p.who.shot ?? 1);
  const off = (g.random() - 0.5) * (0.06 + long * 0.006 + power * 0.06) * wild;
  const a = Math.atan2(goal.z - p.z, goal.x - p.x) + off;
  const time = long / speed;
  const high = 0.5 + power * 1.45 + (g.random() - 0.3) * power * power * 0.9 * wild; // too much and it goes over
  p.face = a;
  release(g, p, Math.cos(a) * speed, Math.sin(a) * speed, high / time + 4.9 * time);
  g.shots[p.team] += 1;
  tell(g, "shot", p);
}
/** Goes in for the ball: a quick reach from close by, a slide from further off. Which way is settled at the start, so it can be dodged. */
function goFor(g, p) {
  const { ball: b } = g;
  const away = far(p, b);
  const lead = b.owner ? 0.1 : 0.05;
  const at = Math.atan2(b.z + (b.owner?.vz ?? b.vz) * lead - p.z, b.x + (b.owner?.vx ?? b.vx) * lead - p.x);
  Object.assign(p, { close: away < 2.2, slide: away < 2.2 ? 0.22 : 0.36, face: away < 7 ? at : p.face, near: -0.5, wind: 0 });
}
function take(g, p) {
  Object.assign(g.ball, { owner: p, last: p, vx: 0, vz: 0, vy: 0, y: 0.11 });
  Object.assign(p, { slide: 0, wants: 0, near: 0, think: 0.3, safe: 0.7 });
}
/** Whoever you'd get if you pressed to change: the nearest to the ball that you haven't just been. */
function another(g) {
  const { ball: b, me } = g;
  const list = g.players.filter((p) => p.team === 0 && !p.keeper && !p.gone && p !== me).sort((p, q) => far(p, b) - far(q, b));
  return list.find((p) => !g.turned.includes(p)) ?? list[0] ?? null;
}
function run(g, p, tx, tz, pace, stop = 0.25) {
  const [dx, dz] = [tx - p.x, tz - p.z];
  const long = Math.hypot(dx, dz);
  const speed = long < stop ? 0 : Math.min(pace, long * 4);
  return [(dx / (long || 1)) * speed, (dz / (long || 1)) * speed];
}
/** Where to go to meet a loose ball. */
function meet(g, p, pace) {
  const b = g.ball;
  let [x, z, vx, vz] = [b.x, b.z, b.vx, b.vz];
  for (let t = 0; t < 2.4; t += 0.1) {
    if (Math.hypot(x - p.x, z - p.z) < pace * t + 0.4) break;
    x += vx * 0.1; z += vz * 0.1; vx *= 0.955; vz *= 0.955;
    if (Math.abs(x) > EX) vx *= -0.6;
    if (Math.abs(z) > EZ) vz *= -0.6;
  }
  return [clamp(x, -EX + 0.4, EX - 0.4), clamp(z, -EZ + 0.4, EZ - 0.4)];
}
function carry(g, p, pace) {
  const them = others(g, p);
  const w = way(p.team);
  const goal = { x: EX * w, z: 0 };
  const near = Math.min(...them.filter((o) => !o.keeper).map((o) => far(o, p)));
  p.think -= DT;
  if (p.think <= 0) {
    p.think = g.level.think * (0.8 + g.random() * 0.5);
    const long = far(goal, p);
    const open = clear(p, goal, them.filter((o) => !o.keeper));
    if (long < 12.5 && Math.abs(p.z) < 8 && (open > 1.2 || long < 6) && g.random() < (long < 8.5 ? 0.7 : 0.16)) {
      const keeper = them.find((o) => o.keeper);
      shoot(g, p, 0.35 + g.random() * 0.45, keeper.z > 0 ? -0.9 : 0.9, g.level.aim);
      return [p.vx, p.vz];
    }
    if (near < 1.9 || g.random() < 0.04) {
      let [most, best] = [near < 1.5 ? 1 : 3, null];
      for (const o of mates(g, p)) {
        if (o.keeper) continue;
        const lane = clear(p, o, them);
        const worth = Math.min(lane, 3) * 1.5 + (o.x - p.x) * w * 0.12 + Math.min(...them.map((e) => far(e, o))) * 0.35 - Math.abs(far(o, p) - 9) * 0.1;
        if (lane > 1 && worth > most) [most, best] = [worth, o];
      }
      if (best) {
        pass(g, p, 0, best);
        return [p.vx, p.vz];
      }
    }
  }
  // Towards the goal, round whoever is in the way.
  let [ax, az] = [w * 1.1, clamp(-p.z * 0.03, -0.3, 0.3)];
  for (const o of them) {
    const away = far(o, p);
    if (away < 4.5 && (o.x - p.x) * w > -1) {
      const push = (4.5 - away) / 4.5;
      az += (p.z >= o.z ? 1 : -1) * push * 1.7;
      ax -= w * push * 0.35;
    }
  }
  if (Math.abs(p.z) > EZ - 2) az -= Math.sign(p.z) * 1.4;
  const size = Math.hypot(ax, az) || 1;
  return [(ax / size) * pace * 0.88, (az / size) * pace * 0.88];
}
/** Where somebody without the ball ought to be. */
function place(g, p, pace) {
  const { ball } = g;
  const w = way(p.team);
  const side = ball.owner?.team ?? ball.last?.team;
  const [hx, hz] = HOMES[p.i];
  const ours = side === p.team;
  p.go = Math.max(0, p.go - DT);
  if (ours && p.go > 0 && ball.owner !== p) {
    p.fast = p.breath > 0.3;
    return run(g, p, clamp(p.x + w * 6, -EX + 4, EX - 4), clamp(p.z * 0.96, -EZ + 1.5, EZ - 1.5), pace, 0.3);
  }
  if (!ours && ball.owner && g.cover?.[p.team] === p) {
    // One goes to the ball, and one stands behind them in case it gets past.
    const own = -EX * w;
    const long = Math.hypot(own - ball.x, ball.z) || 1;
    const off = Math.min(3.4, long * 0.5);
    return run(g, p, ball.x + ((own - ball.x) / long) * off, ball.z - (ball.z / long) * off, pace, 0.3);
  }
  p.think -= DT;
  if (p.think <= 0 || !p.spot) {
    p.think = 0.35 + g.random() * 0.3;
    const x = clamp(w * hx + ball.x * 0.62 + (ours ? w * 5 : -w * 2.5), -EX + 3, EX - 3);
    const z = clamp(hz + ball.z * 0.28, -EZ + 1.5, EZ - 1.5);
    if (ours) {
      // A few places near there, and the one that's easiest to pass to.
      let most = -Infinity;
      const them = others(g, p);
      for (let i = 0; i < 7; i += 1) {
        const at = i ? { x: clamp(x + (g.random() - 0.5) * 9, -EX + 2.5, EX - 2.5), z: clamp(z + (g.random() - 0.5) * 8, -EZ + 1.2, EZ - 1.2) } : p.spot ?? { x, z };
        const worth = Math.min(3, clear(ball, at, them)) * 1.2 + Math.min(5, Math.min(...them.map((o) => far(o, at)))) * 0.7 + at.x * w * 0.07 - Math.hypot(at.x - x, at.z - z) * 0.16 - far(at, p) * 0.06 - (far(at, ball) < 5 ? 2 : 0) - mates(g, p).filter((o) => o.spot && far(o.spot, at) < 5).length;
        if (worth > most) [most, p.spot] = [worth, at];
      }
    } else {
      // Between the nearest of them and our goal.
      const mark = others(g, p).filter((o) => !o.keeper && o !== ball.owner).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      const own = { x: -EX * w, z: 0 };
      const long = far(mark, own) || 1;
      const at = { x: mark.x + ((own.x - mark.x) / long) * 1.5, z: mark.z + ((own.z - mark.z) / long) * 1.5 };
      p.spot = { x: x * 0.3 + at.x * 0.7, z: z * 0.25 + at.z * 0.75 };
    }
  }
  // Getting back matters more than getting forward.
  if (!ours && p.breath > 0.25 && far(p.spot, p) > 4) p.fast = true;
  return run(g, p, p.spot.x, p.spot.z, pace * (ours ? 0.86 : 0.98), 0.5);
}
function keep(g, p) {
  if (p.idle) return [0, 0];
  const b = g.ball;
  const w = way(p.team);
  const line = -EX * w;
  const coming = !b.owner && b.vx * w < -7;
  if (coming) {
    const time = (line - b.x) / b.vx;
    const at = b.z + b.vz * time;
    if (time < 1.1 && Math.abs(at) < GOAL / 2 + 1) {
      p.react += DT;
      if (p.react > 0.1) {
        p.dive = Math.abs(at - p.z) > 0.9 ? Math.sign(at - p.z) : p.dive;
        return [(line + w * 0.5 - p.x) * 3, clamp((at - p.z) * 9, -6.6, 6.6)];
      }
      return [0, 0];
    }
  }
  p.react = 0;
  p.dive = 0;
  const loose = !b.owner && Math.abs(b.x - line) < 6 && Math.abs(b.z) < 6 && Math.hypot(b.vx, b.vz) < 9;
  if (loose) return run(g, p, ...meet(g, p, 5), 5.4, 0.1);
  const out = b.owner && b.owner.team !== p.team && Math.abs(b.x - line) < 11 ? 2.6 : 1;
  const angle = Math.atan2(b.z, b.x - line);
  return run(g, p, line + w * out, clamp(Math.sin(angle) * (out + 1.2), -GOAL / 2, GOAL / 2), 4.4, 0.08);
}

/**
 * A sixtieth of a second. `input` is { x, z, pass, shoot, fast }: which way you're pushing and what's held down.
 * Without the ball, pass changes who you are and shoot steals. Returns what happened, or null.
 */
export function step(g, input) {
  g.tick += 1;
  const { ball: b, players, level } = g;
  let news = null;
  if (g.state === "over" || g.state === "half") return null;
  if (g.state === "ready" || g.state === "goal") {
    g.wait -= DT;
    if (g.state === "goal") {
      moveBall(g, true);
      for (const p of players) { p.vx *= 0.94; p.vz *= 0.94; p.x += p.vx * DT; p.z += p.vz * DT; }
    }
    if (g.wait <= 0) {
      if (g.state === "goal") kickOff(g, g.next);
      else g.state = "play";
    }
    g.held = { pass: input.pass, shoot: input.shoot };
    return null;
  }
  if (!g.drill) g.clock = Math.max(0, g.clock - DT);
  const flying = !b.owner && Math.abs(b.vx) > 9;
  if (!g.clock && !flying) {
    g.state = g.half === 1 ? "half" : "over";
    tell(g, g.state);
    return g.state;
  }

  // Who you are. Whoever has it, or whoever it was passed to, or the nearest.
  const pushing = Math.hypot(input.x, input.z) > 0.2;
  if (!g.auto) {
    g.lock = Math.max(0, g.lock - DT);
    if (!g.lock) g.turned = [];
    const mineNow = b.owner?.team === 0;
    if (mineNow) g.me = b.owner;
    else if (!(g.me.wants > 0) && !g.lock && !g.drill && !g.me.slide) {
      // It changes for you when the ball gets away from everybody, or goes right across the pitch. Otherwise it's up to you.
      const best = players.filter((p) => p.team === 0 && !p.keeper).sort((p, q) => far(p, b) - far(q, b))[0];
      const [here, there] = [far(g.me, b), far(best, b)];
      if (best !== g.me && (b.owner ? here > 11 && there < here - 5 : there < here - 2.2)) Object.assign(g, { me: best, lock: 0.5 });
    }
    const { me } = g;
    const mine = b.owner === me;
    const coming = !b.owner && me.wants > 0;
    const now = { pass: input.pass && !g.held.pass, shoot: input.shoot && !g.held.shoot };
    g.held = { pass: input.pass, shoot: input.shoot };
    const angle = pushing ? Math.atan2(input.z, input.x) : me.face;
    if (pushing) g.aim = { x: input.x, z: input.z };
    g.target = mine || coming ? aimed(g, me, angle) : null;
    if (mine || coming) {
      // Pressing early counts: it's done as soon as the ball gets to you.
      if (now.pass) g.queue = { pass: true, x: pushing ? angle : null };
      if (now.shoot) Object.assign(g, { charge: 0, let: false, aim: pushing ? { x: input.x, z: input.z } : null });
      if (g.charge !== null) {
        if (!g.let && input.shoot) g.charge = Math.min(1, g.charge + DT);
        else g.let = true;
      }
      if (mine && me.keeper && (g.queue || g.charge !== null)) {
        const long = mates(g, me).sort((p, q) => q.x - p.x)[0];
        pass(g, me, angle, g.queue ? null : long);
        Object.assign(g, { queue: null, charge: null });
      } else if (mine && g.queue) {
        pass(g, me, g.queue.x ?? angle);
        Object.assign(g, { queue: null, charge: null });
      } else if (mine && g.charge !== null && (g.let || g.charge >= 1)) {
        const up = g.aim?.z ?? 0;
        shoot(g, me, clamp(g.charge / 0.8, 0, 1), Math.abs(up) > 0.35 ? Math.sign(up) * 0.95 : players[5].z > 0 ? -0.35 : 0.35, 0.85);
        g.charge = null;
      }
    } else {
      Object.assign(g, { charge: null, queue: null });
      if (now.pass) {
        const to = another(g);
        if (to) {
          g.turned.push(me);
          if (g.turned.length > 2) g.turned.shift();
          Object.assign(g, { me: to, lock: 1.6 });
          news = "switch";
        }
      } else if (now.shoot && !(me.slide > 0) && !(me.down > 0)) {
        goFor(g, me);
        if (!pushing || me.close) g.lock = Math.max(g.lock, 0.8);
      }
    }
    g.next = mineNow || coming ? null : another(g);
  }

  const order = [0, 1].map((team) => players.filter((p) => p.team === team && !p.keeper && !p.gone).sort((p, q) => far(p, b) - far(q, b)));
  const press = order.map((list) => list[0]);
  g.cover = order.map((list, team) => (team === 0 && !g.auto ? list.filter((p) => p !== g.me)[list[0] === g.me ? 0 : 1] : list[1]) ?? null);
  for (const p of players) {
    if (p.gone) continue;
    let pace = p.team === 1 || g.auto ? 6 * (p.team === 1 ? level.pace : 0.94) : 6;
    p.wants = Math.max(0, (p.wants ?? 0) - DT);
    p.kick = Math.max(0, p.kick - DT);
    p.safe = Math.max(0, p.safe - DT);
    // Running flat out, for as long as your breath lasts.
    const moving = Math.hypot(p.vx, p.vz) > 3;
    if (p === g.me && !g.auto) p.fast = input.fast && pushing;
    if (p.fast && p.breath <= 0) p.tired = true;
    if (p.breath > 0.3) p.tired = false;
    const quick0 = p.fast && !p.tired;
    if (quick0) pace *= 1.24;
    p.breath = clamp(p.breath + (quick0 && moving ? -DT / (4 * (p.who.breath ?? 1)) : DT / 6), 0, 1);
    p.flat = quick0 && moving;
    if (p !== g.me || g.auto) p.fast = false;
    let [vx, vz] = [0, 0];
    let quick = 26 * (p.who.quick ?? 1);
    if (p.down > 0) p.down -= DT;
    else if (p.wind > 0) {
      // Everybody leans in before they go for it. That's when to turn away.
      p.wind -= DT;
      [vx, vz] = [p.vx * 0.6, p.vz * 0.6];
      if (p.wind <= 0) goFor(g, p);
    } else if (p.slide > 0) {
      p.slide -= DT;
      [vx, vz, quick] = [Math.cos(p.face) * 9, Math.sin(p.face) * 9, 120];
      const lost = b.owner;
      if (lost && lost.team !== p.team && far(p, b) < 0.86 * (p.who.steal ?? 1) && !lost.keeper && !lost.safe) {
        const behind = turn(Math.atan2(p.z - lost.z, p.x - lost.x), lost.face) > 2.3;
        lost.down = 0.45;
        if (p.close && !behind) take(g, p);
        else {
          release(g, p, Math.cos(p.face) * 3.2, Math.sin(p.face) * 3.2, 0);
          b.kept = 0.12;
          Object.assign(p, { slide: 0, down: 0.2 });
        }
        g.steals[p.team] += 1;
        tell(g, "steal", p, lost);
        news = p.team ? "lost" : "won";
      } else if (p.slide <= 0) Object.assign(p, { slide: 0, down: p === g.me ? 0.28 : 0.5 });
    } else if (p.keeper) {
      if (b.owner === p) {
        p.think -= DT;
        if (p.think <= (p.team || g.auto ? 0 : -2.6)) {
          const best = mates(g, p).sort((x, y) => Math.min(3, clear(p, y, others(g, p))) - Math.min(3, clear(p, x, others(g, p))) + (far(x, p) - far(y, p)) * 0.05)[0];
          pass(g, p, 0, best);
        }
      } else [vx, vz] = keep(g, p);
    } else if (p === g.me && !g.auto) {
      // A pass on its way to you is met, even if you're still holding the way you sent it.
      if (!b.owner && p.wants > 0) [vx, vz] = run(g, p, ...meet(g, p, pace), pace, 0.1);
      else if (pushing) {
        const size = Math.max(1, Math.hypot(input.x, input.z));
        const slow = b.owner === p ? (g.charge > 0 ? 0.7 : 0.9) : 1;
        [vx, vz] = [(input.x / size) * pace * slow, (input.z / size) * pace * slow];
      }
    } else if (p.idle && b.owner === p) [vx, vz] = [0, 0]; // waiting for you, in practice
    else if (b.owner === p) [vx, vz] = carry(g, p, pace);
    else if (!b.owner && (p === press[p.team] || p.wants > 0)) {
      p.fast = p.breath > 0.25 && far(p, b) > 3;
      [vx, vz] = run(g, p, ...meet(g, p, pace), pace, 0.1);
    } else if (p.idle) [vx, vz] = [0, 0];
    else if (b.owner && b.owner.team !== p.team && p === press[p.team]) {
      const own = -EX * way(p.team);
      const long = Math.hypot(own - b.x, b.z) || 1;
      const off = far(p, b) < 2.2 ? 0.1 : 0.9;
      p.fast = p.breath > 0.4 && far(p, b) > 5;
      p.near = far(p, b) < 2.4 ? p.near + DT : Math.min(p.near + DT, 0);
      // Your own side leave the stealing to you, unless nobody does it.
      if (p.near > (p.team === 1 ? level.win : g.auto ? 0.4 : 1.4) && !b.owner.keeper && !b.owner.safe) Object.assign(p, { wind: 0.15, near: -0.5 });
      [vx, vz] = run(g, p, b.x + ((own - b.x) / long) * off, b.z - (b.z / long) * off, pace, 0.1);
    } else [vx, vz] = place(g, p, pace);
    const [dx, dz] = [vx - p.vx, vz - p.vz];
    const change = Math.min(1, (quick * DT) / (Math.hypot(dx, dz) || 1));
    p.vx += dx * change;
    p.vz += dz * change;
    p.x = clamp(p.x + p.vx * DT, -EX + 0.3, EX - 0.3);
    p.z = clamp(p.z + p.vz * DT, -EZ + 0.3, EZ - 0.3);
    const speed = Math.hypot(p.vx, p.vz);
    p.run += speed * DT;
    if (speed > 0.6 && !p.slide && !p.dive) p.face = Math.atan2(p.vz, p.vx);
    else if (b.owner !== p && !p.slide) p.face = Math.atan2(b.z - p.z, b.x - p.x);
  }
  // Nobody stands inside anybody.
  for (let i = 0; i < 10; i += 1) for (let j = i + 1; j < 10; j += 1) {
    const [p, q] = [players[i], players[j]];
    if (p.gone || q.gone) continue;
    const away = far(p, q);
    if (away < 0.75 && away > 0.001) {
      const push = (0.75 - away) / 2 / away;
      p.x += (p.x - q.x) * push; q.x -= (p.x - q.x) * push; p.z += (p.z - q.z) * push; q.z -= (p.z - q.z) * push;
    }
  }
  return moveBall(g, false) ?? news;
}
function moveBall(g, dead) {
  const b = g.ball;
  const { players } = g;
  if (b.owner) {
    const p = b.owner;
    // It's nudged along with each stride, and further ahead when you're flat out.
    const reach = p.flat ? 0.95 + Math.sin(p.run * 1.7) * 0.2 : 0.6 + Math.sin(p.run * 2) * 0.07;
    const [tx, tz] = [p.x + Math.cos(p.face) * reach, p.z + Math.sin(p.face) * reach];
    const [ox, oz] = [b.x, b.z];
    b.x += (tx - b.x) * 0.35;
    b.z += (tz - b.z) * 0.35;
    b.x = clamp(b.x, -EX + 0.15, EX - 0.15);
    b.z = clamp(b.z, -EZ + 0.15, EZ - 0.15);
    b.y = p.keeper ? 0.9 : 0.11;
    b.spin += Math.hypot(b.x - ox, b.z - oz);
    return null;
  }
  b.kept -= DT;
  const before = b.x;
  b.x += b.vx * DT;
  b.z += b.vz * DT;
  b.y += b.vy * DT;
  b.vy -= 9.8 * DT;
  const speed = Math.hypot(b.vx, b.vz);
  b.spin += speed * DT;
  if (b.y <= 0.11) {
    b.y = 0.11;
    b.vy = b.vy < -1.4 ? -b.vy * 0.5 : 0;
    const slow = Math.max(0, 1 - (4.2 * DT) / (speed || 1));
    b.vx *= slow;
    b.vz *= slow;
  }
  let news = null;
  const inside = Math.abs(b.z) < GOAL / 2 && b.y < BAR;
  if (dead) {
    if (Math.abs(b.x) > EX + 1.3) { b.x = Math.sign(b.x) * (EX + 1.3); b.vx *= -0.1; b.vz *= 0.4; }
    return null;
  }
  // The keepers.
  for (const p of players) {
    if (!p.keeper || p.gone || (b.last === p && b.kept > 0)) continue;
    const near = Math.abs(b.x - p.x) < 0.75 + Math.abs(b.vx) * DT;
    if (!near || Math.abs(b.z - p.z) > (speed > 9 ? 1.16 : 0.8) || b.y > 2.2 || b.last?.team === p.team && speed > 9) continue;
    if (speed > 25 || (speed > 14 && Math.abs(b.z - p.z) > 0.8)) {
      const a = Math.atan2(b.z - p.z || 1, way(p.team) * 0.8);
      Object.assign(b, { vx: Math.cos(a) * 6, vz: Math.sin(a) * 6, vy: 2, last: p, kept: 0.35 });
      tell(g, "save", p);
      return "save";
    }
    Object.assign(b, { owner: p, last: p, vx: 0, vz: 0, vy: 0 });
    p.think = 0.8;
    p.dive = 0;
    tell(g, speed > 11 ? "save" : "gather", p);
    return speed > 11 ? "save" : null;
  }
  if (Math.abs(b.x) > EX && Math.abs(before) <= EX + 0.01) {
    if (inside) {
      const team = b.x > 0 ? 0 : 1;
      g.score[team] += 1;
      Object.assign(g, { state: "goal", wait: 2.2, next: 1 - team, by: b.last, charge: null });
      tell(g, "goal", b.last, team);
      return team ? "against" : "goal";
    }
    const post = Math.abs(b.z) < GOAL / 2 + 0.25 && b.y < BAR + 0.2;
    if (post) { news = "post"; tell(g, "post", b.last); }
    else if (Math.abs(b.z) < GOAL / 2 + 1 && b.y >= BAR && Math.abs(b.vx) > 8) { news = "over"; tell(g, "over", b.last); }
    b.x = Math.sign(b.x) * EX;
    b.vx *= post ? -0.55 : -0.45;
    b.vz *= 0.8;
    b.vy = Math.min(b.vy, 0);
  }
  if (Math.abs(b.z) > EZ) { b.z = Math.sign(b.z) * EZ; b.vz *= -0.6; b.vx *= 0.88; }
  // Whoever gets to it first.
  let [least, taker] = [0.85, null];
  for (const p of players) {
    if (p.keeper || p.gone || p.down > 0 || (b.last === p && b.kept > 0) || b.y > 1.5) continue;
    const away = far(p, b);
    const reach = speed > 15 ? 0.55 : speed > 11 && p.team !== b.last?.team ? 0.6 : 0.85;
    if (away < reach && away < least) [least, taker] = [away, p];
  }
  if (taker) {
    const from = b.last;
    Object.assign(b, { owner: taker, last: taker, vx: 0, vz: 0, vy: 0, y: 0.11 });
    Object.assign(taker, { wants: 0, near: 0, think: 0.3, slide: 0 });
    for (const p of players) p.near = Math.min(p.near, 0);
    if (from !== taker) tell(g, from && from.team === taker.team ? "pass" : "take", taker, from);
    if (g.sent) { g.made[g.sent.team] += taker.team === g.sent.team ? 1 : 0; g.sent = null; }
  }
  return news;
}
