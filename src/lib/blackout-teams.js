// Teams. You and four others against five, and whoever goes down is back in a moment. They think as they do in Last One Up (blackout-everybody.js), and this is
// what being on a side adds: staying with you, covering you, calling out, and somewhere safe to start again from. No drawing in here.
import { LONG_ON, OTHERS, countOf, every, everyone, forget, gotBy, loose, me, middle, news, somebody, turnOn, up as up0 } from "./blackout-everybody.js";
import { BOTTLES, beside, clear, covers, createNight, fitted, path, stand, visit } from "./blackout-rules.js";
import { CALLED, roomAt } from "./blackout-squad.js";

const { abs, atan2, hypot, max, min } = Math;
/** Who's with you and who isn't, as they are in OTHERS. Your four wear white armbands. */
export const SIDES = [[0, 3, 4, 9], [1, 5, 7, 2, 8]];
/** The two who stay by you; the others go on ahead. */
const BESIDE = [0, 9];
/** How well each side shoots at the other, yours first, so that it's close if you don't do your part. How hard they are on you is as it is anywhere. */
const EDGE = { easy: [0.92, 1], fair: [0.8, 1.15], hard: [0.72, 1.3] };
/** How many it takes, until you say otherwise. */
export const TO = 25;
/** Who's first to be out there on each side as it gets bigger. Yours is one shorter, because you're the other. */
const JOIN = [[0, 9, 3, 4], [8, 1, 5, 7, 2]];
export const sidesOf = (each = 5) => SIDES.map((all, side) => all.filter((n) => JOIN[side].slice(0, side ? each : each - 1).includes(n)));
/** How it's played, in a line. */
export const teamsLine = (each, to) => `${each === 1 ? "You against one of them" : `You and ${countOf(each - 1).toLowerCase()} ${each === 2 ? "other" : "others"}, in white armbands, against ${countOf(each).toLowerCase()}`}. First side to ${to} wins.`;
export const BACK = 4;
const LIES = 14; // seconds until you're up again, and how long anybody stays lying there
const far = (a, b) => hypot(a.x - b.x, a.z - b.z);

/** Somewhere at that side's end (each place says where its `ends` are) to start from, where nobody on the other side can see them. If that end's been overrun, it's wherever's safest. */
export function freshSpot(w, side) {
  const foes = [w.me, ...w.crew].filter((o) => !o.dead && o.side !== side), all = [w.me, ...w.crew].filter((o) => !o.dead);
  const m = w.place.match, spots = covers().filter(([x, z]) => (!m.within || m.within(x, z)) && (!m.fresh || m.fresh(x, z)) && all.every((o) => hypot(o.x - x, o.z - z) > 2)).map(([x, z]) => {
    const near = min(99, ...foes.map((o) => hypot(o.x - x, o.z - z)));
    return { at: [x, z], near, worth: min(near, 30) + max(0, 1 - abs(z - m.ends[side]) / m.deep) * 34 + w.random() * 7 };
  }).sort((a, b) => b.worth - a.worth);
  const hidden = ({ at: [x, z], near }) => near > 12 && foes.every((o) => !clear(x, 1.5, z, o.x, o.you ? w.eye : (o.y ?? 0) + 1.5, o.z));
  return (spots.find(hidden) ?? spots.reduce((a, b) => (b.near > a.near ? b : a))).at;
}
const join = (w, n, side, at) => Object.assign(somebody(w, OTHERS[n], at), { n, side, ours: side === 0, by: BESIDE.includes(n) });

/** One down, and one more to the other side. It all goes on the list, and what's to do with you stands out on it. */
function count(w, e, by) {
  if (w.ended) return;
  const { sides } = w, won = ++sides[by.side];
  if (!e.you) Object.assign(e, { upAt: w.time + BACK + w.random() * 1.5, gone: w.time + LIES });
  news(w, `${by.you ? "You" : by.name} got ${e.you ? "you" : e.name}.`, gotBy(w, e, by));
  if (won === w.firstTo - 5) news(w, by.side ? "They only need five more." : "Five more, and it’s yours.", { big: true });
  if (won >= w.firstTo) { w.ended = w.time; w.won = by.side === 0; }
}
const say = (w, e, every, text) => {
  if (w.time - (w.saidAt ?? -9) < every || w.state !== "play" || far(e, w) > 45) return false;
  w.saidAt = w.time; w.says.push({ at: w.time, text, who: e }); w.says = w.says.slice(-4); return true;
};
/** Where somebody is, as you'd shout it. */
function whereabouts(w, o) {
  if (w.place.match.where) return w.place.match.where(w, o);
  const inside = roomAt(w.place, o.x, o.z); if (inside) return `${(o.y ?? 0) > 1.4 ? "upstairs at" : "in"} ${CALLED[inside.name]}`;
  const near = w.place.rooms?.map((r) => [hypot(r.out[0] - o.x, r.out[1] - o.z), r]).sort((a, b) => a[0] - b[0])[0];
  return near && near[0] < 9 ? `by ${CALLED[near[1].name]}` : o.z < -62 ? "in the yard" : o.z > w.z ? "behind us" : "up the street";
}

/** Where to go when there's nobody to fight: beside you for two of them, and on towards the other side for everybody else. */
function roam(w, e) {
  const go = (x, z, y, stay) => { const to = beside(x, z, y), way = path(e.x, e.z, to[0], to[1], e.by ? null : w.place.match.dear ?? null, e.y, to[2]); if (!way.length) return false; Object.assign(e, { goal: to, way, stay }); return true; };
  if (e.by && w.state === "play") {
    const room = roomAt(w.place, w.x, w.z), other = w.crew.find((o) => o.by && o !== e && !o.dead), first = !other || e.n < other.n;
    if (room) { // one comes in with you, and one keeps the door
      if (!first) { if (say(w, e, 14, "I’ve got the door.")) e.said = w.time; return go(room.out[0], room.out[1] + 1, 0, 2); }
      const [x, z] = room.corners.map((c) => [c, hypot(c[0] - w.x, c[1] - w.z)]).filter(([, d]) => d > 1.4).sort((a, b) => a[1] - b[1])[0]?.[0] ?? room.corners[0];
      return go(x, z, 0, 1.4);
    }
    if (w.place.ramp && w.y > 1.4) { // up the stairs after you, and one to see nobody else comes
      const { foot } = w.place.ramp; if (!first) { if (say(w, e, 14, "I’ve got the stairs.")) e.said = w.time; return go(foot[0][0] + 1.4, foot[0][1] + 1.2, 0, 2); }
      const to = w.place.match.perch.map((p) => [p, hypot(p[0] - w.x, (p[2] - w.y) * 1.5, p[1] - w.z)]).filter(([, d]) => d > 1.6).sort((a, b) => a[1] - b[1])[0][0]; return go(...to, 2);
    }
    const on = atan2(-Math.sin(w.yaw), -Math.cos(w.yaw)); let best = null, top = -1e9; // a little ahead and out to one side, behind something
    for (const [x, z] of covers()) {
      const d = hypot(x - w.x, z - w.z); if (d < 2.5 || d > 10) continue;
      const off = Math.cos(atan2(x - w.x, z - w.z) - on), score = -abs(d - 5) + off * 2.5 - (other ? max(0, 4 - hypot((other.goal?.[0] ?? other.x) - x, (other.goal?.[1] ?? other.z) - z)) * 1.5 : 0) - hypot(x - e.x, z - e.z) * 0.15 + w.random() * 2;
      if (score > top) { top = score; best = [x, z]; }
    }
    if (best && go(...best, 0, 1.5)) { e.after = hypot(w.x - e.x, w.z - e.z) > 9; return true; }
  }
  const m = w.place.match, way = e.side ? 1 : -1, end = m.ends[1 - e.side], there = abs(e.z - end) < 14, aim = there ? end - way * w.random() * m.back : e.z + way * (9 + w.random() * 14), all = covers(); let best = null, top = -1e9;
  for (let t = 0; t < 18; t++) {
    const [x, z] = all[Math.floor(w.random() * all.length)], d = hypot(x - e.x, z - e.z); if (d < 5 || (m.within && !m.within(x, z))) continue;
    const near = w.crew.some((o) => o !== e && !o.dead && o.goal && hypot(o.goal[0] - x, o.goal[1] - z) < 4) ? 5 : 0, inside = m.inside(x, z), off = abs(x - m.line(z));
    const score = w.random() * 5 - abs(z - aim) * 0.4 - d * 0.05 - near - off * m.pull + (e.way0 === "far" ? (inside ? -5 : 1) : e.way0 === "dark" ? (inside ? 3 : 0) + (off > 5 ? 2 : 0) : 0);
    if (score > top) { top = score; best = [x, z]; }
  }
  return Boolean(best) && go(...best, 0, { far: 5, dark: 1.5, bold: 0.5 }[e.way0] ?? 1);
}

/** What the sides do besides fight: keep up, cover you, and tell each other what they've seen. */
function together(w) {
  if (w.time < (w.nextWord ?? 0)) return; w.nextWord = w.time + 0.25;
  const up = w.crew.filter((e) => !e.dead);
  for (const e of up) {
    if (e.side === 0 && w.time - w.hurtAt < 0.3 && w.by && !w.by.dead && e.foe !== w.by && far(e, w) < 24) turnOn(w, e, w.by); // whoever's shooting at you is theirs to deal with
    if (e.by && !e.foe && w.state === "play") { const d = far(e, w), to = e.goal ? hypot(e.goal[0] - w.x, e.goal[1] - w.z) : d; if (to > 11 || (d > 11 && !e.way.length)) Object.assign(e, { goal: null, way: [], until: 0, wait: 0 }); }
    if (e.foe && e.sees === e.foe && w.time - (e.told0 ?? -9) > 3) { // seen: the others hear about it, and so do you
      e.told0 = w.time; const { foe } = e;
      for (const o of up) if (o !== e && o.side === e.side && !o.foe && !o.noise?.new && !o.by && far(o, e) < 30) o.noise = { x: foe.x, z: foe.z, y: up0(w, foe), at: w.time, sure: true, new: true }, o.wait = w.random() * 0.8;
      if (e.side === 0 && w.time - (foe.called ?? -99) > 10 && say(w, e, 4, `${foe.name}, ${whereabouts(w, foe)}!`)) foe.called = w.time;
    }
    if (e.side === 0 && !e.foe && e.after && e.goal) { const room = roomAt(w.place, ...e.goal); if (room && !roomAt(w.place, e.x, e.z) && hypot(room.door[0] - e.x, room.door[1] - e.z) < 4) say(w, e, 9, "Going in."); }
  }
}

/** One of them going round while another keeps their heads down. You only hear about it from your own. */
function going(w, e, pal) { if (e.side === 0) say(w, w.random() < 0.5 ? e : pal, 7, [`Keep them busy, ${pal.name}!`, "I’m going round.", `Cover me, ${pal.name}!`][Math.floor(w.random() * 3)]); }

/** You, on your feet again. */
function upAgain(w) {
  const [x, z] = freshSpot(w, 0), to = path(x, z, 0, w.place.match.mid)[3];
  for (const g of w.guns) g.ammo = fitted(g.kind, g.fit).mag;
  stand(w, { x, z, yaw: to ? atan2(x - to[0], z - to[1]) : middle(w, [x, z]) }); Object.assign(w, { bottles: BOTTLES, hurtAt: -9, fallen: false }); me(w);
  for (const e of w.crew) if (e.by && !e.dead && !e.foe) Object.assign(e, { goal: null, way: [], until: 0 });
}
const STILL = {};
function step(w, i, dt) {
  if (w.state === "done" || w.state === "lost") return;
  every(w, i, dt);
  if (w.state === "down" && !w.fallen) { w.fallen = true; me(w); count(w, w.me, w.by); forget(w, w.me); }
  together(w);
  for (const e of [...w.crew]) {
    if (!e.dead || w.ended) continue;
    if (!e.risen && w.time > e.upAt) { e.risen = true; w.crew.push(Object.assign(join(w, e.n, e.side, freshSpot(w, e.side)), { sent: !w.power && w.random() < 0.6 })); } // and `sent` is for the switch, if they're one who'd go
  }
  w.crew = w.crew.filter((e) => !e.dead || !e.risen || w.time < e.gone);
  if (w.state === "down" && w.downFor > BACK && !w.ended) upAgain(w);
  if (w.ended && w.time - w.ended > 1.4) { if (w.won) { w.back = w.time; w.state = "done"; if (!w.power) w.events.push({ type: "power" }); } else w.state = "lost"; }
}

export function createTeams({ random = Math.random, hard = "fair", kit, place = "street", each = 5, to = TO, lights = false } = {}) {
  const w = loose(createNight({ random, hard, kit, place }), hard, { step, roam, count, going, down: (one, dt) => step(one, STILL, dt) });
  visit(w.place); w.sides = [0, 0]; w.firstTo = to; if (lights) w.power = LONG_ON; w.edge = EDGE[hard]; w.me.side = 0;
  stand(w, { ...w.place.START });
  const out = sidesOf(each);
  w.crew = SIDES.flatMap((all, side) => all.map((n, k) => out[side].includes(n) && join(w, n, side, beside(...w.place.match.rows[side][k]))).filter(Boolean));
  me(w);
  return w;
}
/** How many of them are on their feet. */
export const standing = (w) => everyone(w, w.me).length;
