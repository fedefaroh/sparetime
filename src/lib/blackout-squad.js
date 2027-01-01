// How the crew work together where there are rooms to search: saying where you went, going in two at a time while the rest watch the door, looking in more than one place,
// and what becomes of the last one. No drawing in here.
import { gets, look, path, say, walk, way } from "./blackout-rules.js";
const { abs, hypot, min, sin } = Math;
/** How much of this they do: how many go in, how many places each of them looks, how long before they make a move, and how often somebody keeps your head down while they do. */
const NOUS = { easy: { pair: 1, looks: 1, slow: 4, pin: 0 }, fair: { pair: 2, looks: 3, slow: 2.4, pin: 0.3 }, hard: { pair: 3, looks: 5, slow: 1.5, pin: 0.55 } };
/** What each place is called by somebody shouting. */
export const CALLED = { HATS: "the hat shop", BAKERY: "the bakery", CHEESE: "the cheese shop", CHEMIST: "the chemist’s", POST: "the post office", RADIOS: "the radio shop", IRON: "the ironmonger’s", BARBER: "the barber’s", HONEY: "the honey shop", BOOKS: "the bookshop", TEA: "the tea shop", CLOCKS: "the clock shop", FINCH: "Finch’s", REGAL: "the Regal" };
/** The room somewhere's in, or null out in the road. */
export const roomAt = (place, x, z) => (place.rooms ?? place.match?.rooms)?.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) ?? null;
const far = (e, [x, z]) => hypot(e.x - x, e.z - z);
const fresh = { way: [], spot: null, aim: 0, shots: 0, there: false };

/** Once every so often: who does what. */
export function squad(w, dt) {
  if (!w.place.rooms || w.game) return;
  const wit = NOUS[w.nous ?? "fair"], s = (w.squad ??= { at: 0, plan: null, been: [], called: -99, lone: false });
  s.been = s.been.filter((b) => w.time - b.at < 20);
  const all = w.crew.filter((e) => !e.dead && !e.post && e.state !== "gone" && e.state !== "come" && !(e.pull > 0));
  if (s.plan) advance(w, s, dt);
  if ((s.at -= dt) > 0) return; s.at = 0.25;
  const fight = all.filter((e) => e.state === "fight" && e.last), sure = fight.filter((e) => e.lost < 0.4)[0], knows = fight.reduce((a, b) => (!a || b.lost < a.lost ? b : a), null);
  nerve(w, s, all);
  if (!knows || s.plan || w.state !== "play") return;
  const room = roomAt(w.place, knows.last[0], knows.last[1]);
  if (!room) return;
  // Somebody saw you go in.
  if (w.time - s.called > 9 && hypot(knows.last[0] - w.x, knows.last[1] - w.z) < 9) { s.called = w.time; say(w, knows, null, 0.6, knows.last[2] > 1 ? [`They’re upstairs at ${CALLED[room.name]}!`, `Up there! Over ${CALLED[room.name]}!`] : [`They’re in ${CALLED[room.name]}!`, `In ${CALLED[room.name]}!`]); }
  if (sure && !(knows.last[2] > 1)) return; // no call to go in while you can be seen from out here
  if (knows.lost < wit.slow && !(knows.last[2] > 1 && w.time - (s.up ?? -99) > 12)) return;
  const near = fight.filter((e) => far(e, room.door) < 26 && !e.fled).sort((a, b) => far(a, room.door) - (a.kind === "rush" ? 5 : 0) - far(b, room.door) + (b.kind === "rush" ? 5 : 0)), go = near.slice(0, wit.pair); if (!go.length) return;
  s.up = w.time; s.plan = { room, go, phase: "stack", since: w.time, high: knows.last[2] > 1 }; for (const e of fight) e.lost = min(e.lost, 2);
  go.forEach((e, n) => { const side = n % 2 ? -1 : 1, x = room.out[0], z = room.out[1] + side * (1.25 + Math.floor(n / 2) * 0.8); Object.assign(e, fresh, { plan: { side, n, todo: null, at: 0 }, wait: 0, way: roomAt(w.place, e.x, e.z) === room ? [] : path(e.x, e.z, x, z, null, e.y) }); });
  // And the others find something to get behind, with the door in front of them.
  for (const e of near.slice(wit.pair)) Object.assign(e, { last: [...room.door, 0] }, far(e, room.door) > 20 ? { spot: null, aim: 0, way: [] } : {});
}
/** The ones going in, until they've been all round it. */
function advance(w, s, dt) {
  const { plan } = s, wit = NOUS[w.nous ?? "fair"]; plan.go = plan.go.filter((e) => !e.dead && e.plan);
  if (!plan.go.length || w.state !== "play") { s.plan = null; for (const e of w.crew) e.plan = null; return; }
  if (plan.phase === "stack") {
    const set = plan.go.filter((e) => !e.way.length).length;
    if (set === plan.go.length || w.time - plan.since > 6) {
      plan.phase = "in"; plan.since = w.time; if (plan.go.length > 1) say(w, plan.go[0], null, 0.3, ["Ready? Now!", "On me. Now!", "You take the left!"]); else say(w, plan.go[0], null, 0.3, ["Going in!"]);
      const { corners, loft, door } = plan.room, low = corners.map(([x, z]) => [x, z, 0]), high = (loft ?? []).map(([x, z]) => [x, z, w.place.upper]);
      plan.go.forEach((e, n) => { const mine = low.filter((_, k) => k % plan.go.length === n); e.plan.todo = n === 0 && plan.high ? [...high] : n ? [...mine, ...high] : [...mine, ...(plan.go.length === 1 ? high : [])]; e.plan.at = n * 0.55; void door; });
      w.events.push({ type: "stack", x: door[0], z: door[1] });
    }
  }
  // The rest stay where they are and keep watch, and now and then put one through the door.
  for (const e of w.crew) if (!e.dead && !e.post && !e.plan && e.state === "fight" && far(e, plan.room.door) < 26) { e.lost = min(e.lost, 3); if (wit.pin && !e.shots && !e.way.length && !e.fled && e.mag > 6 && (e.pin = (e.pin ?? 1.5 + w.random() * 2) - dt) <= 0) { e.pin = 2.5 + w.random() * 3; const [x, z] = plan.room.door; if (plan.phase === "stack" && w.random() < wit.pin && gets(e.x, 1.4, e.z, x, 1.3, z)) { e.last = [x, z, 0]; e.shots = 2; e.gap = 0; e.first = true; } } }
}
/** One of them, while they're going in. Gives back whether that's what they're doing. */
export function going(w, e, k, could, dt) {
  const s = w.squad, p = e.plan; if (!p) return false;
  if (!s?.plan || !s.plan.go.includes(e)) { e.plan = null; return false; }
  const climbing = e.y > 0.1 && w.place.wells?.some((o) => abs(e.x - o.x) < 0.65 && e.z < o.from + 0.3 && e.z > o.to - 0.5);
  if (could && e.know >= 1 && !climbing) { e.plan = null; Object.assign(e, { spot: { x: e.x, z: e.z, out: [e.x, e.z], low: false, open: true }, way: [], wait: 0, aim: 0 }); return false; } // there you are
  e.tall += (1 - e.tall) * dt * 8; e.lost = min(e.lost, 3);
  const { room, phase } = s.plan;
  if (phase === "stack") { if (!walk(w, e, k.pace, dt)) look(e, room.door[0] - e.x, room.door[1] - e.z, dt, 6); return true; }
  if ((p.at -= dt) > 0) { look(e, room.door[0] - e.x, room.door[1] - e.z, dt, 6); return true; }
  if (walk(w, e, climbing ? 2.5 : 3.1, dt)) { // and another way round if they've been knocked off the one they had
    if ((p.stuck = (p.stuck ?? 0) + dt) > 0.7) { if (p.was && hypot(e.x - p.was[0], e.z - p.was[1]) < 0.4 && p.to) e.way = way(e, p.to); p.was = [e.x, e.z]; p.stuck = 0; }
    return true;
  }
  if (p.look > 0) { p.look -= dt; e.yaw += sin(w.time * 3 + p.n * 2) * dt * 2.6; return true; } // a good look round from each
  const to = p.todo.shift();
  if (!to) { if (w.squad.been.every((b) => b.room !== room.id)) w.squad.been.push({ room: room.id, at: w.time }); if (p.n === 0) say(w, e, null, 2, ["Nobody in here.", "It’s clear.", "They’ve gone out the other way!"]); e.plan = null; Object.assign(e, fresh, { state: "look", last: nextDoor(w, room), wait: 0.3, asks: 0, met: true }); return true; }
  p.to = to; e.way = way(e, to); p.look = 0.55 + w.random() * 0.5; return true;
}
/** Whichever shop you could have gone through to. */
function nextDoor(w, room) {
  const by = w.place.rooms.filter((r) => r.s === room.s && abs(r.i - room.i) === 1 && !w.squad.been.some((b) => b.room === r.id) && path(...room.corners[1], ...r.corners[0]).length), one = by[Math.floor(w.random() * by.length)];
  return one ? [...one.corners[Math.floor(w.random() * one.corners.length)], 0] : [...room.out, 0];
}
/** Somebody who's got to where the noise was, and found nobody: where to look next, or null if that'll do. */
export function lookOn(w, e) {
  if (!w.place.rooms || w.game) return null;
  const wit = NOUS[w.nous ?? "fair"], s = (w.squad ??= { at: 0, plan: null, been: [], called: -99 }); e.asks = (e.asks ?? 0) + 1; if (e.asks > wit.looks || !(e.met || e.asks === 1)) return null;
  const [x, z] = e.last, here = roomAt(w.place, x, z), taken = (r) => s.been.some((b) => b.room === r.id); if (here && !taken(here)) s.been.push({ room: here.id, at: w.time });
  const rooms = w.place.rooms.filter((r) => !taken(r) && hypot(r.door[0] - e.x, r.door[1] - e.z) < 17).sort((a, b) => far(e, a.door) - far(e, b.door)), r = rooms[Math.floor(w.random() * min(2, rooms.length))];
  if (!r) return null; s.been.push({ room: r.id, at: w.time });
  return e.met ? [...r.corners[Math.floor(w.random() * r.corners.length)], 0] : [...r.out, 0]; // if they've never seen you, a look in at the door will do
}
/** When there's nobody left beside them, the last one goes for help, and if there isn't any, keeps well back. */
function nerve(w, s, all) {
  if (w.morning || w.power || w.downs < 3) return;
  for (const e of all) {
    if (e.state !== "fight" || e.fled || e.plan || e.hurt > 0.6) continue;
    const pals = w.crew.filter((o) => o !== e && !o.dead && !o.post), by = pals.some((o) => hypot(o.x - e.x, o.z - e.z) < 24 && o.state === "fight"); if (by) { e.alone = 0; continue; }
    e.alone = (e.alone ?? 0) + 0.25; if (e.alone < 1.5) continue;
    const help = pals.filter((o) => o.state !== "fight").sort((a, b) => far(e, [a.x, a.z]) - far(e, [b.x, b.z]))[0], d = help ? far(e, [help.x, help.z]) : 99;
    e.fled = help && d < 45 && d > 4 ? help : true; say(w, e, null, 0.2, help && d < 45 ? ["I’m on my own here! Help!", "There’s only me left! I’m getting help!"] : ["There’s nobody left!", "I want to go home!"]);
    Object.assign(e, fresh, { wait: 0 }); if (e.fled !== true) e.way = path(e.x, e.z, help.x, help.z, null, e.y);
  }
}
/** Somebody running for help. Gives back whether they still are. */
export function running(w, e, k, dt) {
  const to = e.fled; if (!to || to === true) return false;
  if (to.dead) { e.fled = true; return false; }
  e.tall += (1 - e.tall) * dt * 8;
  if (far(e, [to.x, to.z]) < 3.5 && abs((to.y ?? 0) - (e.y ?? 0)) < 1) { e.fled = null; e.alone = -8; for (const o of w.crew) if (!o.dead && !o.post && o !== e && hypot(o.x - e.x, o.z - e.z) < 14 && o.state !== "fight") Object.assign(o, fresh, { state: "look", last: [...e.last], wait: 0.5 + w.random() * 0.6, met: true, asks: 0, lost: 0 }); say(w, to, null, 0.2, ["Where?", "Show me where!"]); Object.assign(e, fresh, { state: "look", wait: 1, met: true, asks: 0 }); return true; }
  if (!e.way.length) e.way = path(e.x, e.z, to.x, to.z, null, e.y);
  if (!walk(w, e, k.pace * 1.15, dt)) { e.fled = true; return false; }
  return true;
}
/** Somebody at an upstairs window steps back beside it when they're not looking out. `out` is 1 at the window and 0 behind the wall. */
export function atWindow(w, e, out, dt) {
  const to = e.home[1] + (1 - out) * 1.02 * (roomAt(w.place, e.x, e.home[1]) ? Math.sign((roomAt(w.place, e.x, e.home[1]).z0 + roomAt(w.place, e.x, e.home[1]).z1) / 2 - e.home[1]) : 1), d = to - e.z, s = min(abs(d), 2.4 * dt); e.z += Math.sign(d) * s; e.moving = s > 1e-4 ? 1.6 : 0; e.stride += s / 1.5; return abs(d) < 0.15;
}
