// The doors, shops and stairs on Bell Row, and how the crew use them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createDead } from "../src/lib/blackout-dead.js";
import { LOCK, MAPS, cast, createNight, path, step, visit } from "../src/lib/blackout-rules.js";
import { roomAt } from "../src/lib/blackout-squad.js";
import { nearOf } from "../src/lib/blackout-words.js";

const { street } = MAPS, { doors, rooms, fittings, upper } = { ...street, fittings: (await import("../src/lib/blackout-street.js")).fittings };
const seeded = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const STILL = { mx: 0, my: 0, dyaw: 0, dpitch: 0, fire: 0, aim: false, run: 0, use: 0 };
const run = (w, seconds, doing = {}, each) => { const heard = []; for (let i = 0; i < seconds * 60; i++) { step(w, { ...STILL, ...doing }, 1 / 60); heard.push(...w.events.splice(0)); each?.(w); } return heard; };
const night = (crew = false, seed = 3, more = {}) => { const w = createNight({ random: seeded(seed), ...more }); if (!crew) w.crew = []; return w; };
const room = (name) => rooms.find((r) => r.name === name), doorOf = (name) => doors.findIndex((d) => d.name === name);
/** Out on the pavement, facing a shop's door. */
const before = (w, name, back = 2) => { const d = doors[doorOf(name)]; return Object.assign(w, { x: d.x - d.s * back, z: d.z, y: 0, vx: 0, vz: 0, yaw: d.s > 0 ? -Math.PI / 2 : Math.PI / 2, pitch: 0 }); };

test("there's a way into every shop, and up every flight of stairs", () => {
  visit(street); assert.equal(rooms.length, 14); assert.equal(rooms.filter((r) => r.up).length, 3);
  for (const r of rooms) { for (const [x, z] of r.corners) assert.ok(path(0, -10, x, z).length, `${r.name} ${x} ${z}`); for (const [x, z] of r.loft ?? []) assert.equal(path(0, -10, x, z, null, 0, upper).at(-1)[2], upper, r.name); }
  for (const { name, lock } of doors.filter((d) => d.lock)) assert.ok(lock && doors.some((d) => d.along === "x" && Math.abs(d.z - (doors[doorOf(name)].z + 3)) < 9), `${name} has another way in`);
});

test("every shop has somewhere for its lamp, and nothing in one stands in anything else", () => {
  for (const r of rooms.filter((o) => o.door[0] * o.s < 8.7)) assert.ok(fittings.some((f) => f.name === r.name && ["counter", "organ"].includes(f.look)), r.name);
  for (const a of fittings) for (const b of fittings) if (a !== b && a.name === b.name && a.floor === b.floor) assert.ok(a.x1 <= b.x0 + 1e-6 || b.x1 <= a.x0 + 1e-6 || a.z1 <= b.z0 + 1e-6 || b.z1 <= a.z0 + 1e-6, `${a.name}: ${a.look} and ${b.look}`);
});

test("a door opens quietly if you walk into it, and with a bang if you run", () => {
  const soft = before(night(), "HONEY"), quiet = run(soft, 2, { my: 1 }).filter((e) => e.type === "door");
  assert.equal(quiet.length, 1); assert.ok(!quiet[0].loud && !quiet[0].kick); assert.equal(roomAt(street, soft.x, soft.z)?.name, "HONEY");
  const hard = before(night(), "HONEY", 4), bang = run(hard, 1.5, { my: 1, run: 1 }).filter((e) => e.type === "door"); assert.ok(bang[0].loud && bang[0].kick);
});

test("a locked one rattles and says so, and gives to a run or a shot in the lock", () => {
  const w = before(night(), "POST"), i = doorOf("POST"), heard = run(w, 1.5, { my: 1 });
  assert.ok(heard.some((e) => e.type === "rattle")); assert.ok(!w.doors[i].open); assert.match(nearOf(w, false), /^Locked/);
  const kicked = before(night(), "POST", 4); run(kicked, 1.5, { my: 1, run: 1 }); assert.ok(kicked.doors[i].open);
  for (const name of ["POST", "BOOKS", "REGAL"]) { const shot = before(night(), name, 2.5), d = doors[doorOf(name)], got = [-1, 1].some((e) => { const one = before(night(), name, 2.5); one.yaw += Math.atan2(e * LOCK, 2.5); one.pitch = Math.atan2(1.03 - one.eye, 2.5); run(one, 0.3, { fire: 1, aim: true }); return one.doors[doorOf(name)].open; }); assert.ok(got && d && shot, name); }
});

test("bullets go through a wooden door and not through brick, and nobody can see through either", () => {
  const through = (z) => { const w = before(night(true), "HONEY", 1.6), e = w.crew.find((o) => !o.post); w.z = z ?? w.z; w.crew = [e]; Object.assign(e, { x: 11, z: w.z, yaw: Math.PI / 2, wait: 99 }); const hp = e.hp; let most = hp; run(w, 0.5, { fire: 1 }, () => { Object.assign(e, { x: 11, z: w.z, state: "calm", know: 0 }); most = Math.min(most, e.hp); }); return hp - most; };
  assert.ok(through() > 0); assert.equal(through(-20.9), 0);
  visit(street); const w = before(night(), "HONEY"); run(w, 0.02); assert.ok(cast(7.6, 0.8, w.z, 1, 0, 0, 2.5)); assert.ok(cast(7.6, 1.5, w.z, 1, 0, 0, 2.5), "its glass is dark");
  const g = street.glass.find((o) => o.leaf === doorOf("HONEY")); w.broken = { [g.i]: { down: true, at: [] } }; run(w, 0.02); assert.equal(cast(7.6, 1.5, w.z, 1, 0, 0, 2.5), null, "until it's out");
});

test("you can walk up the stairs, and down again", () => {
  const w = night(), at = street.wells.find((o) => o.s === 1 && o.from > -18); Object.assign(w, { x: at.x, z: at.from, y: 0, yaw: 0, pitch: 0 });
  run(w, 3, { my: 1 }); assert.ok(Math.abs(w.y - upper) < 0.02, `${w.y}`); run(w, 3.2, { my: -1 }); assert.ok(w.y < 0.05, `${w.y}`);
});

test("somebody at an upstairs window can be taken from behind", () => {
  const w = night(true), e = w.crew.find((o) => o.post) ?? null, more = street.job.more.find((o) => o.y), one = e ?? { ...w.crew[0], ...more, post: true, home: [more.x, more.z] };
  w.crew = [one]; Object.assign(w, { x: one.x + Math.sign(one.x) * 0.9, z: one.z, y: upper, yaw: Math.sign(one.x) * Math.PI / 2 }); one.state = "calm"; one.know = 0;
  run(w, 0.1, {}, () => { one.know = 0; one.state = "calm"; }); assert.equal(w.behind, one); w.y = 0; run(w, 0.05); assert.ok(!w.behind, "but not through the floor");
});

test("the crew come in after you, upstairs too, and somebody calls out which shop", () => {
  for (const [name, up] of [["BARBER", false], ["HONEY", true], ["CHEMIST", true]]) {
    const r = room(name), [x, z] = up ? r.loft[2] : r.corners[2], w = night(true, 7); w.crew = w.crew.filter((e) => !e.post).slice(0, 4); Object.assign(w, { x, z, y: up ? upper : 0 });
    w.crew.forEach((e, i) => Object.assign(e, { x: r.out[0] - r.s * (2 + (i % 2)), z: r.out[1] - 2 + i, state: "fight", last: [x, z, up ? upper : 0], lost: 0, know: 1 }));
    let inside = 0, high = 0; run(w, 20, {}, () => { w.hp = 100; inside = Math.max(inside, w.crew.filter((e) => roomAt(street, e.x, e.z) === r).length); high = Math.max(high, ...w.crew.map((e) => e.y ?? 0)); });
    assert.ok(inside >= 1 && inside < 4, `${name}: ${inside} went in and the rest kept watch`); if (up) assert.ok(high > upper - 0.1, `${name}: ${high}`);
  }
});

test("the last one left goes for whoever's nearest, and brings them back", () => {
  const w = night(true, 5); w.downs = 4; const [a, b] = w.crew.filter((e) => !e.post); w.crew = [a, b]; Object.assign(w, { x: 0, z: -4 });
  Object.assign(a, { x: 0, z: -24, state: "fight", last: [0, -4, 0], lost: 0, know: 1 }); Object.assign(b, { x: 2, z: -58, home: [2, -58], to: null, state: "calm" });
  let went = false, came = false; run(w, 18, {}, () => { w.hp = 100; w.x = 14; w.z = -12; went ||= a.fled === b; came ||= b.state === "look" || b.state === "fight"; }); assert.ok(went && came);
});

test("the dead find you upstairs as well", () => {
  const w = createDead({ random: seeded(4), hard: "fair", kit: [{ kind: "rifle" }, { kind: "pistol" }] }), [x, z] = room("FINCH").loft[2]; Object.assign(w, { x, z, y: upper });
  let hurt = false; run(w, 75, {}, () => { hurt ||= w.hp < 100 && w.crew.some((e) => e.y > upper - 0.1); w.hp = 100; }); assert.ok(hurt);
});

test("a whole night in and out of the shops, and nobody's ever lost for somewhere to stand", () => {
  const w = night(true, 1), next = seeded(77); let way = [];
  for (let i = 0; i < 60 * 60; i++) {
    if (!way.length) { const r = rooms[Math.floor(next() * 14)], up = r.loft && next() < 0.6, [x, z] = (up ? r.loft : r.corners)[0]; visit(street); way = path(w.x, w.z, x, z, null, w.y, up ? upper : 0); }
    const go = way[0]; if (go && Math.hypot(go[0] - w.x, go[1] - w.z) < 0.35) way.shift(); else if (go) w.yaw = Math.atan2(w.x - go[0], w.z - go[1]);
    step(w, { ...STILL, my: way.length && i % 600 > 180 ? 1 : 0, run: i % 900 > 600 ? 1 : 0 }, 1 / 60); w.hp = 100; w.events.length = 0;
    for (const e of w.crew) assert.ok(Number.isFinite(e.x + e.z + (e.y ?? 0)));
  }
});
