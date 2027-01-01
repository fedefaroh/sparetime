import assert from "node:assert/strict";
import test from "node:test";
import { breaking, landed, touched } from "../src/lib/blackout-hits.js";
import { MAPS, cast, createNight, step, visit } from "../src/lib/blackout-rules.js";
import { through } from "../src/lib/blackout-autos.js";
import { BUILT, STREET, autos, glass } from "../src/lib/blackout-street.js";
import { HEFT, createWeight, fired, settle } from "../src/lib/blackout-weight.js";

const night = () => ({ place: STREET, events: [] });
const STUFF = ["wood", "metal", "stone", "brick", "plaster", "soft", "earth", "pane", "bark"];
const middle = (g) => [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2];

test("everything in every place is made of something", () => {
  for (const place of Object.values(MAPS)) for (const box of place.boxes) { const { stuff, out, face } = touched(place, [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.z1], [0, 0, 1], box); assert.ok(STUFF.includes(stuff), `${place.id} ${box.kind}: ${stuff}`); assert.ok(box.auto !== undefined || stuff === "bark" || (face && out > -0.15) || (out >= 0 && out < 0.3)); }
  assert.equal(touched(STREET, [0, 0, -20], [0, 1, 0], null).stuff, "stone"); assert.equal(touched(MAPS.forest, [0, 0, -40], [0, 1, 0], null).stuff, "earth");
  assert.equal(touched(STREET, [-8, 5, -8], [1, 0, 0], { kind: "", x0: -16, x1: -8 }).stuff, BUILT[0][0]); assert.equal(touched(STREET, [-8, 0.4, -8], [1, 0, 0], { kind: "" }).stuff, "wood");
});

/** The middle of it. */
const middleOf = (g) => [(g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, (g.z0 + g.z1) / 2];
/** A shot at the middle of something, from `far` metres out in front of it. */
const shotAt = (w, g, far = 3) => { const to = middleOf(g), from = to.map((v, k) => v + g.way[k] * far), d = g.way.map((v) => -v), hit = cast(...from, ...d, 40); return landed(w, from, from.map((v, k) => v + d[k] * (hit?.t ?? 40)), hit ? [hit.nx, hit.ny, hit.nz] : null, hit?.box); };

test("every window on a car cracks, comes out, and leaves a way through that lasts the night", () => {
  for (const car of autos) for (const g of car.glass.filter((one) => one.kind === "sheet")) {
    const w = createNight({}); w.place = { ...STREET, autos: STREET.autos }; step(w, { mx: 0, my: 0, dyaw: 0, dpitch: 0, fire: 0, aim: false, run: 0, use: 0 }, 1 / 120); w.events.length = 0;
    assert.ok(shotAt(w, g).glass, `${car.kind} ${g.i}`); assert.equal(w.broken[g.i].down, false); shotAt(w, g); assert.equal(w.broken[g.i].down, true); assert.equal(Object.keys(w.broken).length, 1, "only the one it was aimed at");
    const to = middleOf(g), from = to.map((v, k) => v + g.way[k] * 2), d = g.way.map((v) => -v), was = cast(...from, ...d, 40).t;
    step(w, { mx: 0, my: 0, dyaw: 0, dpitch: 0, fire: 0, aim: false, run: 0, use: 0 }, 1 / 120); const now = cast(...from, ...d, 40); assert.ok(!now || now.t > was + 0.2, "and the next one goes in");
    createNight({}); assert.ok(Math.abs(cast(...from, ...d, 40).t - was) < 1e-9, "a new night has its glass back");
  }
});

test("two windows out is a way right through a car, for eyes as well as shots", () => {
  const w = createNight({}), car = autos[0], [near, far] = car.glass.filter((g) => g.kind === "sheet" && Math.abs(g.way[0]) > 0.9).filter((g, _, all) => Math.abs(middleOf(g)[2] - middleOf(all[0])[2]) < 0.01), [x, y, z] = middleOf(near), d = [Math.sign(car.x - x), 0, 0], from = [x - d[0] * 2, y, z];
  const go = () => cast(...from, ...d, 5); assert.ok(go().t < 2.2); w.gaps = { 0: [near] }; car.hollow.gaps = w.gaps[0]; assert.ok(go().t > 3 && go().t < 4, "into the far side"); car.hollow.gaps = [near, far]; assert.equal(go(), null); car.hollow.gaps = [far]; assert.ok(go().t < 2.2, "not without the near one"); car.hollow.gaps = undefined;
  assert.equal(through(near, from, d).out, false); assert.equal(through(far, from, d).out, true); assert.equal(through(near, from, [0, 1, 0]), null);
});

test("tires go flat where they're hit, lights and mirrors go out, and bodywork's tin", () => {
  for (const car of autos) for (const g of car.glass.filter((one) => one.kind === "tire")) {
    const w = { place: STREET, events: [] }, d = car.along ? [-g.side, 0, 0] : [0, 0, -g.side], from = g.hub.map((v, k) => v - d[k] * 2); visit(STREET); const hit = cast(...from, ...d, 9), m = landed(w, from, from.map((v, k) => v + d[k] * hit.t), [hit.nx, hit.ny, hit.nz], hit.box);
    assert.ok(m.glass); assert.equal(m.car, car.n); assert.deepEqual(Object.keys(w.broken), [String(g.i)]);
  }
  const van = autos.find((one) => one.kind === "van"); assert.equal(touched(STREET, [-2.5, 1.0, -27], [0, 0, 1], van.hollow).stuff, "metal"); assert.ok(touched(STREET, [-2.5, 1.6, -32.2], [0, 0, -1], van.hollow).out < -0.8, "on its sloping front, not in front of it");
});

test("a car with an alarm goes off once, and whoever isn't busy comes to see", () => {
  const car = autos.find((one) => one.alarm), w = createNight({ random: () => 0.5 }), still = { mx: 0, my: 0, dyaw: 0, dpitch: 0, fire: 0, aim: false, run: 0, use: 0 }; let horns = 0;
  landed(w, [0, 0.6, -14], [2.1, 0.6, -14], [-1, 0, 0], car.hollow); assert.ok(w.alarm);
  for (let i = 0; i < 120 * 11; i++) { w.hp = 100; step(w, still, 1 / 120); horns += w.events.filter((e) => e.type === "horn").length; w.events.length = 0; if (i === 5) assert.ok(w.crew.some((e) => e.state === "look" && Math.hypot(e.last[0] - car.x, e.last[1] - car.z) < 2)); }
  assert.ok(horns > 10 && horns < 18, `${horns}`); assert.equal(w.alarm, null); landed(w, [0, 0.6, -14], [2.1, 0.6, -14], [-1, 0, 0], car.hollow); assert.equal(w.alarm, null, "only the once");
});

test("every window you can see breaks: the old houses', the shut doors', and all the shops'", () => {
  for (const s of [-1, 1]) assert.equal(glass.filter((g) => g.kind === "pane" && g.s === s && g.z0 > -6).length, 4);
  assert.equal(glass.filter((g) => g.door).length, 9); assert.ok(glass.filter((g) => g.kind === "goods").length > 100);
  for (const g of glass) { assert.equal(glass[g.i], g); assert.ok(g.x1 > g.x0 - 1e-9 && g.y1 > g.y0 && g.z1 > g.z0 - 1e-9, g.kind); }
});

test("a shop window cracks, comes down with the next one, and then there's nothing left to break", () => {
  const w = night(), i = glass.findIndex((g) => g.kind === "window"), to = middle(glass[i]), from = [0, 1.6, to[2]], at = [glass[i].s * 8, to[1], to[2]];
  assert.ok(breaking(w, from, at)); assert.equal(w.broken[i].down, false); assert.ok(breaking(w, from, at)); assert.equal(w.broken[i].down, true); assert.ok(breaking(w, from, at), "the frame's still there");
  assert.deepEqual(w.events.map((e) => [e.type, e.down]), [["break", false], ["break", true]]);
});

test("bottles go with one, and a shot carries on through to what's behind", () => {
  const w = night(), i = glass.findIndex((g) => g.kind === "bottle"), [x, y, z] = middle(glass[i]), m = landed(w, [x - 2, y, z], [x + 2, y, z], [-1, 0, 0], { kind: "wood" });
  assert.equal(w.broken[i].down, true); assert.equal(m.stuff, "wood"); assert.equal(m.glass, false, "so it still leaves a hole");
  const miss = night(); breaking(miss, [x - 2, y + 1, z], [x + 2, y + 1, z]); assert.equal(miss.broken, undefined);
});

test("bottles stand on something, and nothing's in the same place twice", () => {
  const stood = glass.filter((g) => g.kind === "bottle"); assert.ok(stood.length > 30);
  for (const g of stood) assert.ok(g.y0 === 0 || STREET.boxes.some((b) => Math.abs(b.y1 - g.y0) < 0.03 && g.x > b.x0 && g.x < b.x1 && g.z > b.z0 && g.z < b.z1), `${g.x} ${g.y0} ${g.z}`);
  for (const a of stood) for (const b of stood) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r || a.y0 !== b.y0);
  for (const g of stood) for (const o of [...STREET.LOOSE, ...STREET.job.fuses]) assert.ok(Math.hypot(g.x - o.x, g.z - o.z) > 0.3, "clear of what's lying there");
});

test("glass changes nothing about a fight: the same shots land the same with it or without it", () => {
  const luck = () => { let n = 41; return () => { n = (n * 48271) % 2147483647; return n / 2147483647; }; };
  const play = (place) => { const w = createNight({ random: luck() }); w.place = place; const seen = []; for (let i = 0; i < 900; i++) { w.hp = 100; w.guns[0].ammo = 20; step(w, { mx: 0, my: i % 200 < 100 ? 1 : 0, dyaw: 0, dpitch: 0, fire: i % 20 < 4 ? 1 : 0, aim: i % 90 > 40, run: 0, use: 0 }, 1 / 60); seen.push(w.events.filter((e) => e.type !== "break").map((e) => e.type).join()); w.events.length = 0; w.yaw = Math.sin(i / 70) * 1.2; } assert.ok(w.fired > 40, `it's a real fight: ${w.fired}`); return JSON.stringify([w.x, w.z, w.hp, w.fired, w.landed, w.downs, w.crew.map((e) => [e.x, e.z, e.hp, e.state]), seen]); };
  const quiet = autos.map((one) => ({ ...one, alarm: false })); // a car's glass and a shop door's are meant to let shots by, so that's left whole
  assert.equal(play({ ...STREET, autos: quiet, glass: glass.filter((g) => g.kind !== "sheet" && !g.door) }), play({ ...STREET, autos: quiet, glass: [], touch: undefined }));
});

test("every gun is thrown back by a shot and comes to rest again, and the big ones take longer", () => {
  const time = {};
  for (const kind of Object.keys(HEFT)) { const m = createWeight(); fired(m, kind); let most = 0, last = 0; for (let i = 0; i < 240; i++) { const { back, up } = settle(m, 1 / 120); most = Math.max(most, back); if (Math.abs(back) > HEFT[kind].back * 0.1 || Math.abs(up) > HEFT[kind].up * 0.1) last = i / 120; } assert.ok(most > HEFT[kind].back * 0.7 && most < HEFT[kind].back * 1.5, `${kind} ${most}`); assert.ok(last < 0.8, `${kind} is still in time`); time[kind] = last; }
  assert.ok(time.shotgun > time.rifle && time.long > time.pistol && time.smg < time.revolver);
  const m = createWeight(); let most = 0; for (let i = 0; i < 400; i++) { if (i % 9 === 0) fired(m, "smg"); most = Math.max(most, settle(m, 1 / 120).back); } assert.ok(most < 0.06, `held down, it stays in your hands: ${most}`);
});
