import { boxes as wood, rideAt } from "../src/lib/blackout-forest.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DARK, GUNS, arm, fitted, fovOf, gunOf, HARD, MAPS, NIGHT, again, cast, createMorning, createNight, held, lightAt, path, step, visit } from "../src/lib/blackout-rules.js";
import { LEVELS, READY, SPEEDS, WALL, blackoutText, fitsFor, parseBlackout, withLights, withMorning } from "../src/lib/blackout-saved.js";
import { blackoutSound, quietBlackout } from "../src/lib/blackout-sound.js";
import { LAMPS, SWITCH } from "../src/lib/blackout-street.js";
import { drawCabinet } from "../src/lib/blackout-cabinet.js";
import { DEAD, EVERYBODY, MORNING, PLACES, SPOTS, createValley, scaleFor } from "../src/lib/blackout-valley.js";
import { GUN_WORDS, LESSONS, actionOf, clockOf, goalsOf, gunFacts, gunSays, gunsOf, hereOf, nearOf, stoppedWords, taskOf } from "../src/lib/blackout-words.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const STILL = { mx: 0, my: 0, dyaw: 0, dpitch: 0, fire: 0, aim: false, run: 0, use: 0 };
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const run = (w, seconds, doing = {}, once = {}) => {
  const heard = [];
  for (let i = 0; i < seconds * 120; i += 1) {
    step(w, { ...STILL, ...doing, ...(i ? {} : once) }, 1 / 120);
    heard.push(...w.events.splice(0));
  }
  return heard;
};
const alone = (w) => {
  w.crew = [];
  return w;
};
const atSwitch = (w) => Object.assign(w, { x: SWITCH.x, z: SWITCH.z + 1.1, yaw: 0, pitch: 0 });

test("walking, jumping, changing guns and shooting", () => {
  const w = alone(createNight({ random: seeded(1) }));
  const from = w.z;
  run(w, 1, { my: 1 });
  assert.ok(w.z < from - 3, "forwards is up the street");
  assert.ok(run(w, 1.5, {}, { jump: true }).some(({ type }) => type === "land"));
  const { kind } = held(w);
  run(w, 1, {}, { swap: true });
  assert.notEqual(held(w).kind, kind);
  const { ammo } = held(w);
  assert.ok(run(w, 0.5, {}, { tap: true }).some(({ type }) => type === "shot"));
  assert.equal(held(w).ammo, ammo - 1);
  run(w, 3, {}, { reload: true });
  assert.equal(held(w).ammo, GUNS[held(w).kind].mag);
});

test("the same night twice is the same, and nothing in it goes wrong", () => {
  const play = () => {
    const w = createNight({ random: seeded(7), hard: "hard" });
    for (let i = 0; i < 40; i += 1) {
      run(w, 0.5, { my: i % 3 ? 1 : 0, dyaw: Math.sin(i) / 200, fire: i % 4 === 0 });
      assert.ok([w.x, w.y, w.z, w.yaw, w.hp, ...w.crew.flatMap((e) => [e.x, e.z])].every(Number.isFinite));
    }
    return [w.x, w.z, w.hp, w.state, w.fired];
  };
  assert.deepEqual(play(), play());
});

test("a lamp makes you easy to see, until it's shot out", () => {
  const w = alone(createNight({ random: seeded(3) }));
  const [lamp] = LAMPS;
  const at = [lamp.x, 1.2, lamp.z + 1];
  const lit = lightAt(w, ...at);
  w.lamps[0].on = false;
  assert.ok(lightAt(w, ...at) < lit * 0.5);
});

test("Bell Row: the switch wants its fuse, and once it's on you have to get back down", () => {
  const w = atSwitch(alone(createNight({ random: seeded(4) })));
  run(w, 2, { use: 1 });
  assert.equal(nearOf(w, false), "There’s no fuse in it");
  assert.equal(w.power, 0);
  Object.assign(w, { x: w.fuse.x + (w.fuse.x < 0 ? 1 : -1), z: w.fuse.z });
  run(w, 0.1);
  assert.equal(nearOf(w, true), "Use to take the fuse");
  assert.ok(run(w, 0.1, {}, { take: true }).some(({ type }) => type === "fuse"));
  atSwitch(w);
  run(w, 0.1);
  assert.equal(nearOf(w, false), "Hold E to put the fuse in");
  assert.ok(run(w, 4, { use: 1 }).some(({ type }) => type === "power"));
  assert.equal(w.state, "play");
  assert.ok(w.crew.length > 0, "they come to see who did it");
  alone(w).wave = [];
  Object.assign(w, { x: 0, z: -7, yaw: Math.PI });
  assert.ok(run(w, 1, { my: 1 }).some(({ type }) => type === "dawn"));
  assert.equal(w.state, "done");
  assert.equal(taskOf(w), "");

  const down = createNight({ random: seeded(5) });
  down.crew[0].dead = true;
  Object.assign(down, { hp: 0, state: "down" });
  again(down);
  assert.deepEqual([down.state, down.hp, down.crew[0].dead], ["play", 100, true]);
});

test("Bell Row: down low and from behind nobody hears you, and a bottle sends them to look", () => {
  const w = createNight({ random: seeded(8), hard: "hard" });
  const guard = w.crew.find((e) => e.face !== undefined && e.x < -8);
  w.crew = [guard];
  Object.assign(w, { x: guard.x - 3, z: guard.z, yaw: -Math.PI / 2, crouch: true });
  const heard = run(w, 0.9, { my: 1 });
  assert.equal(guard.state, "calm");
  assert.equal(w.behind, guard);
  assert.ok(![...heard, ...run(w, 0.1, {}, { take: true })].some(({ type }) => type === "shot"));
  assert.ok(guard.dead);

  const far = createNight({ random: seeded(9) });
  const two = far.crew.filter((e) => e.part === 0 && e.x > -8);
  assert.ok(run(far, 3, {}, { throw: true }).some(({ type }) => type === "smash"));
  assert.ok(two.some((e) => e.state === "look"), "somebody goes to see");
  assert.ok(two.every((e) => e.state !== "fight"), "nobody knows it was you");
  assert.equal(far.bottles, 2);
});

test("Until Morning: with nobody at the switch it's lost, and left alone it's six in the end", () => {
  const w = createMorning({ random: seeded(6) });
  assert.equal(clockOf(w), "12:00");
  for (let i = 0; i < NIGHT + DARK && w.state !== "lost"; i += 1) run(w, 1);
  assert.equal(w.state, "lost");
  assert.match(stoppedWords(w, "lost").text, /^They held the switch at \d+:\d\d, /);

  const quiet = createMorning({ random: seeded(6) });
  for (let i = 0; i < NIGHT + 5 && quiet.state === "play"; i += 1) {
    alone(quiet);
    run(quiet, 1);
  }
  assert.equal(quiet.state, "done");
  assert.equal(stoppedWords(quiet, "done").text, "The lights never went out.");
});

test("what's saved survives, and damage never does harm", () => {
  const plain = (...kinds) => kinds.map((kind) => ({ kind, fit: "plain" }));
  const fresh = { hard: "fair", speed: 1, aim: 1, by: "both", kit: plain("rifle", "pistol"), knows: false, lit: [], mornings: 0, dead: 0, last: 0, way: "everybody", home: [7, 8, 9], each: 5, to: 25, lights: false };
  for (const raw of [null, "", "{", "7", "null", "[]", '{"version":2,"mornings":9}', '{"version":1,"hard":"toString","speed":"x","lit":"street","mornings":-1}', '{"version":1,"lit":["moon","nowhere"],"mornings":1.5}', '{"version":1,"by":"feet","aim":null,"knows":1,"kit":[{"kind":"pistol"},{"kind":"toString"}]}']) assert.deepEqual(parseBlackout(raw), fresh, raw);
  const mine = withMorning(withLights({ ...fresh, hard: "hard", speed: 1.5 }, "street"));
  assert.deepEqual(parseBlackout(blackoutText(mine)), { ...fresh, hard: "hard", speed: 1.5, lit: ["street"], mornings: 1 });
  assert.deepEqual(withLights(mine, "street").lit, ["street"]);
  assert.equal(parseBlackout('{"version":1,"speed":99}').speed, SPEEDS.most);
  assert.deepEqual(SAVED_DATA.blackout.keys, ["sparetime.blackout"]);
});

test("the places and how hard it is are the same everywhere", () => {
  assert.deepEqual(PLACES.filter((place) => place.ready).map((place) => place.id), READY);
  assert.deepEqual(LEVELS.map(([id]) => id), Object.keys(HARD));
  assert.equal(PLACES.length, 6);
});

test("a place lights up when its power's back or your torch is on it", () => {
  const view = createValley(320, 200);
  const light = (on, looking) => {
    view.draw(on, looking, 3);
    return SPOTS.map((id) => {
      const [l, t, r, b] = view.boxes[id].map(Math.round);
      let all = 0;
      for (let y = t; y < b; y += 1) for (let x = l; x < r; x += 1) all += view.p.level[y * 320 + x] ?? 0;
      return all;
    });
  };
  const dark = light({}, {});
  assert.ok(dark.every(Number.isFinite));
  for (const id of SPOTS) {
    const i = SPOTS.indexOf(id);
    assert.ok(light({ [id]: 1 }, {})[i] > dark[i] * 1.1, `${id} lit`);
    assert.ok(light({}, { [id]: 1 })[i] > dark[i] * 1.1, `${id} looked at`);
  }
  assert.deepEqual(light({}, {}), dark, "and dark again after");
});

test("the fuse board draws whatever's put on it, inside itself", () => {
  const p = drawCabinet(200, 60, { wells: [{ x: 60, y: 14, w: 80, h: 34 }], keys: [{ x: 4, y: 40, w: 20, h: 18, on: true }], fuses: [{ x: 6, y: 16, w: 46, h: 22, on: true }, { x: 150, y: 16, w: 60, h: 30, main: true, down: true }, { x: 10, y: 50, w: 40, h: 22, off: true }] });
  assert.ok([...p.level].every(Number.isFinite));
  assert.ok(p.level[30 * 200 + 190] > 0.7 && p.level[30 * 200 + 100] < 0.1);
});

test("what's written says how to do it with keys and with thumbs", () => {
  const w = alone(createNight({ random: seeded(8) }));
  for (const { keys, thumbs, done } of LESSONS) {
    for (const [caps, does] of [...keys, ...(thumbs ?? [])]) assert.ok(caps.length && does.split(" ").length <= 3, "keys and a word or two, not a sentence");
    assert.equal(Boolean(done(w, new Set())), false);
  }
  assert.deepEqual(actionOf("Hold E to mend the wire"), { hold: true, keys: "E", words: "Mend the wire" });
  assert.deepEqual(actionOf("Mending it…"), { hold: false, keys: "", words: "Mending it…" });
  // What the gun wants is written over the gun, and never where you're looking.
  w.guns[0].ammo = 1;
  assert.equal(gunSays(w, false), "R to reload");
  assert.equal(hereOf(w, false), "");
  w.guns[0].ammo = GUNS.rifle.mag;
  const { name, ammo, mag, other } = gunsOf(w);
  assert.ok(name && ammo === mag && other.includes(","));
});

test("the game isn't fetched with the rest of Sparetime, and has no sound button", () => {
  for (const file of ["saved-data", "saved-work", "blackout-saved"]) assert.doesNotMatch(readFileSync(`src/lib/${file}.js`, "utf8"), /from ".\/blackout-(rules|view|valley)/);
  for (const file of ["blackout/Night.jsx", "blackout/Front.jsx", "programs/BlackoutProgram.jsx"]) {
    const source = readFileSync(`src/components/sparetime/${file}`, "utf8");
    assert.doesNotMatch(source, /from "(three|@\/lib\/blackout-view)"/);
    assert.doesNotMatch(source, /sound (on|off)/i);
  }
});

test("sounds never get in the way where there is no audio", () => {
  const w = createNight();
  for (const type of ["shot", "theirs", "hit", "down", "power", "cut", "dawn", "nothing"]) blackoutSound({ type, gun: "rifle", e: w.crew[0] }, w);
  quietBlackout();
});

test("every place can be walked from where you start to its switch, and everybody in it stands on open ground", () => {
  for (const id of READY) {
    const place = MAPS[id];
    visit(place);
    assert.equal(place.id, id);
    const { START, SWITCH, STARTS, CREW, LOOSE, LAMPS, boxes } = place;
    const inside = ({ x, z, y = 0 }) => boxes.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y0 < y + 1.7 && b.y1 > y + 0.3);
    for (const to of [...CREW, ...STARTS.slice(1), ...LOOSE, { x: SWITCH.x, z: SWITCH.z + 0.9 }]) assert.ok(path(START.x, START.z, to.x, to.z).length, `${id}: a way to ${to.x}, ${to.z}`);
    for (const { x, z, to } of CREW) {
      assert.ok(!inside({ x, z }), `${id}: somebody's in the wall at ${x}, ${z}`);
      if (to) assert.ok(!inside({ x: to[0], z: to[1] }) && path(x, z, ...to).length, `${id}: a walk to ${to}`);
    }
    for (const at of STARTS) assert.ok(!inside(at), `${id}: starting in a wall at ${at.x}, ${at.z}`);
    assert.ok(LAMPS.length === 7 || LAMPS.length === 0, "each one's shadow takes room on the graphics card, and there isn't more");
    assert.ok(CREW.every(({ part }) => part < place.parts.length));
    for (const key of ["go", "near", "safe", "waits", "title", "text"]) assert.ok(place.words[key], `${id}: ${key}`);
  }
});

test("the orchard: the pump first, then the switch", () => {
  const w = alone(createNight({ random: seeded(9), place: "orchard" }));
  const { SWITCH: there } = MAPS.orchard;
  Object.assign(w, { x: there.x, z: there.z + 1.1 });
  assert.match(taskOf(w), /pump/);
  assert.ok(!run(w, 3, { use: 1 }).some(({ type }) => type === "power"), "there's nothing in the switch yet");
  assert.match(nearOf(w), /pressure/);
  Object.assign(w, { x: w.pump.at.x, z: w.pump.at.z });
  assert.deepEqual(goalsOf(w), [w.pump.at]);
  assert.ok(run(w, 3, { use: 1 }).some(({ type }) => type === "pump"));
  w.wave = [];
  const heard = run(w, w.pump.long + 1);
  assert.equal(heard.filter(({ type }) => type === "stretch").length, 3);
  assert.equal(heard.filter(({ type }) => type === "ready").length, 1);
  assert.deepEqual(goalsOf(w), [there]);
  Object.assign(w, { x: there.x, z: there.z + 1.1 });
  assert.ok(run(w, 4, { use: 1 }).some(({ type }) => type === "power"));
  assert.match(stoppedWords(w, "done").title, /orchard/);
  // Two places at once don't get in each other's way.
  const street = alone(createNight({ random: seeded(1) }));
  const orchard = alone(createNight({ random: seeded(1), place: "orchard" }));
  for (let i = 0; i < 20; i += 1) for (const one of [street, orchard]) run(one, 0.5, { my: 1 });
  assert.ok(street.z < -20 && orchard.z < -17);
});

test("the hotel: doors stop shots until somebody walks into them, and shut again for the next night", () => {
  const w = alone(createNight({ random: seeded(4), place: "hotel" }));
  assert.match(taskOf(w), /boiler room/);
  const i = w.place.doors.findIndex(({ x, along }) => along === "x" && x === 0);
  const door = w.place.doors[i];
  Object.assign(w, { x: door.x, z: door.z + 1.5, yaw: 0 });
  assert.ok(!w.doors[i].open && !door.box.open);
  const heard = run(w, 1.5, { my: 1 });
  assert.equal(heard.filter(({ type }) => type === "door").length, 1);
  assert.ok(w.doors[i].open && w.z < door.z - 0.5);
  // Another night has its own doors, and going back to the first finds them as they were left.
  const next = alone(createNight({ random: seeded(4), place: "hotel" }));
  run(next, 0.1);
  assert.ok(!next.doors[i].open && !door.box.open);
  run(w, 0.1);
  assert.ok(door.box.open);
});

test("the hotel: its switch puts its own lights back, and the torch is mentioned once it's needed", () => {
  const w = alone(createNight({ random: seeded(9), place: "hotel" }));
  Object.assign(w, { x: -14.2, z: -15.6 });
  run(w, 0.2);
  assert.match(nearOf(w, false), /F for your torch/);
  run(w, 0.2, {}, { torch: true });
  assert.ok(!/torch/i.test(nearOf(w, false) ?? ""));
  const { SWITCH: there } = MAPS.hotel;
  Object.assign(w.search, { got: true, open: true });
  Object.assign(w, { x: there.x, z: there.z + 1.1 });
  assert.ok(run(w, 4, { use: 1 }).some(({ type }) => type === "power"));
  assert.match(stoppedWords(w, "done").title, /hotel/);
});

test("the hotel: the book gives three rooms, the key's in one of them, and it opens the boiler room", () => {
  const homes = new Set();
  for (let seed = 1; seed < 60; seed += 1) {
    const { search, job } = createNight({ random: seeded(seed), place: "hotel" });
    homes.add(search.room);
    assert.equal(new Set(search.maybe).size, 3);
    assert.ok(search.maybe.includes(search.room));
    assert.equal(new Set(search.maybe.map((n) => Math.sign(job.rooms.find(({ number }) => number === n).x))).size, 2, "some along each corridor");
  }
  assert.equal(homes.size, 8);
  const w = alone(createNight({ random: seeded(6), place: "hotel" }));
  const { rooms, book, lock } = w.job;
  const put = ({ x, z }) => Object.assign(w, { x, z, vx: 0, vz: 0, yaw: 0 });
  // The door won't give without it.
  put({ x: lock.x, z: lock.z + 1 });
  run(w, 1.5, { my: 1, use: 1 });
  assert.ok(w.z > lock.z);
  assert.match(nearOf(w, false), /^Locked/);
  assert.deepEqual(goalsOf(w), [book]);
  put(book);
  run(w, 0.1, {}, { take: true });
  assert.equal(goalsOf(w).length, 3);
  const wrong = w.search.maybe.find((n) => n !== w.search.room);
  for (const number of [wrong, w.search.room]) {
    put(rooms.find((r) => r.number === number));
    run(w, 1.4, { use: 1 });
  }
  assert.deepEqual(goalsOf(w).map(({ number }) => number), [w.search.room], "and the strip points to it");
  assert.match(nearOf(w, false), /take the key/);
  run(w, 0.1, {}, { take: true });
  assert.ok(w.search.got && w.wave.length);
  for (let i = 0; i < 26; i += 1) {
    w.hp = 100;
    run(w, 0.5);
  }
  assert.ok(w.crew.length >= 4, "somebody comes to see");
  w.crew = [];
  put({ x: lock.x, z: lock.z + 1 });
  run(w, 2, { use: 1 });
  assert.ok(w.search.open);
  w.crew = [];
  run(w, 1.5, { my: 1 });
  assert.ok(w.z < lock.z);
  // Getting up again leaves you with it.
  Object.assign(w, { state: "down", hp: 0 });
  again(w);
  assert.ok(w.search.got && w.search.open && w.search.read);
});

test("the airfield: you can climb the tower, and its switch only works from the top", () => {
  const w = alone(createNight({ random: seeded(9), place: "airfield" }));
  assert.match(taskOf(w), /control tower/);
  const { SWITCH: there } = MAPS.airfield;
  Object.assign(w, { x: there.x, z: there.z - 1.2 });
  assert.ok(!run(w, 3, { use: 1 }).some(({ type }) => type === "power"));
  assert.ok(!w.atSwitch);
  // Up the stairs along the back, and round to the desk.
  Object.assign(w, { x: 3.3, z: -117.1, yaw: Math.PI / 2 });
  run(w, 2, { my: 1 });
  assert.ok(Math.abs(w.y - 3.8) < 0.05 && w.x < -2.8);
  w.yaw = Math.PI;
  run(w, 1, { my: 1 });
  w.yaw = -Math.PI / 2;
  run(w, 0.9, { my: 1 });
  w.yaw = Math.PI;
  run(w, 1, { my: 1 });
  assert.ok(Math.abs(w.y - 3.8) < 0.05);
  assert.ok(run(w, 4, { use: 1 }).some(({ type }) => type === "power"));
  assert.match(stoppedWords(w, "done").title, /airfield/);
});

test("the airfield: the searchlight stops on you in the open, loses you behind something, and can be shot out", () => {
  const night = (hard = "fair") => createNight({ random: seeded(5), place: "airfield", hard });
  // Out in the open with the light held on you.
  const w = night();
  const far = w.crew.find(({ part }) => part === 1);
  w.crew = [far];
  Object.assign(far, { x: -20, z: -73, yaw: 0, to: undefined });
  Object.assign(w, { x: -1, z: -56 });
  Object.assign(w.sweep, { at: [-1, -56], pace: 0 });
  assert.ok(run(w, 1).some(({ type }) => type === "caught"));
  assert.match(taskOf(w), /Get behind something/);
  assert.ok(lightAt(w, w.x, 1.2, w.z) > 0.8);
  // Down behind the sandbags it can't reach you, and after a while it goes back to looking.
  w.crew = [];
  Object.assign(w, { x: -6, z: -51.2, crouch: true });
  assert.ok(run(w, 6).some(({ type }) => type === "sweep"));
  assert.ok(!w.sweep.got);
  assert.match(taskOf(w), /between the light/);
  // It goes the whole way round, and keeping still behind them you're never seen.
  w.sweep.pace = 10;
  assert.ok(!run(w, 20).some(({ type }) => type === "caught"));
  // One shot puts it out for good, and everybody comes.
  const v = night("easy");
  Object.assign(v, { x: -12, z: -46, aim: 1 });
  v.yaw = Math.atan2(v.x - v.sweep.x, v.z - v.sweep.z);
  v.pitch = Math.atan2(v.sweep.y - v.eye, Math.hypot(v.x - v.sweep.x, v.z - v.sweep.z));
  assert.ok(run(v, 0.2, { aim: true }, { tap: true }).some(({ type }) => type === "blind"));
  assert.ok(!v.sweep.on && v.crew.every(({ state }) => state !== "calm"));
  assert.ok(v.crew.some(({ state }) => state === "look"), "on Easy they don't all come at once");
  assert.match(taskOf(v), /light’s out/);
  again(v);
  assert.ok(!v.sweep.on, "and it stays out");
});

test("the airfield: the fence stops people and not shots", () => {
  visit(MAPS.airfield);
  assert.equal(cast(33, 1.4, -20, 1, 0, 0, 10), null);
  const w = alone(createNight({ random: seeded(2), place: "airfield" }));
  Object.assign(w, { x: 32, z: -20, yaw: -Math.PI / 2 });
  run(w, 2, { my: 1 });
  assert.ok(w.x < 34);
});

test("the forest: the line's cut in three places, and it takes all three before the switch works", () => {
  const nights = new Set();
  for (let seed = 1; seed < 60; seed += 1) nights.add(createNight({ random: seeded(seed), place: "forest" }).mend.breaks.map(({ pole }) => pole).join());
  assert.equal(nights.size, 12, "every set of three there could be");
  const w = alone(createNight({ random: seeded(3), place: "forest" }));
  const { breaks } = w.mend;
  const put = ({ x, z }) => Object.assign(w, { x, z: z + 0.9, vx: 0, vz: 0, yaw: 0, hp: 100, state: "play" });
  run(w, 0.1);
  assert.match(taskOf(w), /cut in three places/);
  assert.ok(goalsOf(w)[0].z > breaks[0].z, "it points along the line, and not to the break");
  put(MAPS.forest.SWITCH);
  assert.ok(!run(w, 2, { use: 1 }).some(({ type }) => type === "power"));
  assert.match(nearOf(w, false), /still cut/);
  assert.match(taskOf(w), /passed a break/);
  // Letting go keeps what you've done of it, and starting brings somebody to look.
  put(breaks[0]);
  const heard = run(w, 4, { use: 1 });
  assert.ok(heard.some(({ type }) => type === "spark") && heard.some(({ type }) => type === "come"));
  const { full } = breaks[0];
  assert.ok(full > 0.4 && full < 0.6);
  w.crew = [];
  w.wave = [];
  run(w, 1);
  assert.equal(breaks[0].full, full);
  assert.match(nearOf(w, false), /go on mending/);
  for (const b of breaks) {
    put(b);
    for (let i = 0; i < 100 && !b.done; i += 1) {
      run(w, 0.1, { use: 1 });
      w.crew = [];
    }
    assert.ok(b.done);
  }
  again(w);
  w.crew = [];
  assert.ok(breaks.every(({ done }) => done), "going down never cuts it again");
  Object.assign(w, { x: 1.3, z: -124.2 });
  assert.ok(run(w, 2, { use: 1 }).some(({ type }) => type === "power"));
});

test("the forest: nothing's lying across the line, all the way up to the hut", () => {
  for (let z = -3; z > -118; z -= 0.25) {
    const x = rideAt(z);
    const across = wood.filter((b) => !b.wire && x > b.x0 - 0.5 && x < b.x1 + 0.5 && z > b.z0 - 0.4 && z < b.z1 + 0.4);
    assert.deepEqual(across.map(({ kind }) => kind), [], `at ${z}`);
  }
});

test("the forest: a torch on you gives you away, and the same one turned the other way doesn't", () => {
  const night = (yaw) => {
    const w = createNight({ random: seeded(4), place: "forest" });
    const e = w.crew.find(({ kind }) => kind === "lamp");
    w.crew = [e];
    Object.assign(w, { x: rideAt(-60), z: -60 });
    Object.assign(e, { x: rideAt(-60), z: -52, yaw, to: undefined, home: [rideAt(-60), -52] });
    run(w, 0.5); // the light on you takes a moment to count
    return w.lit;
  };
  assert.ok(night(0) > night(Math.PI) + 0.3);
});

test("the mast: you can climb it, and its switch only works from the top", () => {
  const w = alone(createNight({ random: seeded(6), place: "mast" }));
  const { SWITCH: there } = MAPS.mast;
  Object.assign(w, { x: there.x, z: there.z + 1.15 });
  assert.ok(!run(w, 4, { use: 1 }).some(({ type }) => type === "power"), "not from underneath");
  Object.assign(w, { x: 2.9, z: -90.4 });
  for (const [x, z] of [[2.9, -92.2], [2.9, -97.9], [-2.9, -97.9], [-2.9, -92.1], [2.9, -92.1], [2.9, -94.2], [0, -96.8]]) {
    for (let i = 0; i < 800 && Math.hypot(x - w.x, z - w.z) > 0.3; i += 1) {
      w.yaw = Math.atan2(w.x - x, w.z - z);
      step(w, { ...STILL, my: 1 }, 1 / 120);
    }
    assert.ok(Math.hypot(x - w.x, z - w.z) <= 0.3, `stuck on the way to ${x}, ${z}`);
  }
  assert.ok(Math.abs(w.y - 12) < 0.05);
  assert.ok(!run(w, 4, { use: 1 }).some(({ type }) => type === "power"), "not until the landings are lit");
  assert.match(nearOf(w, false), /until the landings are lit/);
  w.raise.n = 3;
  assert.ok(run(w, 4, { use: 1 }).some(({ type }) => type === "power"));
});

test("the mast: a landing at a time, and they come for the cables", () => {
  const w = alone(createNight({ random: seeded(8), place: "mast" }));
  const { landings, feeds } = MAPS.mast.job;
  const put = ({ x, y, z }) => Object.assign(w, { x, y, z, vx: 0, vz: 0, vy: 0, hp: 100, state: "play" });
  put({ ...landings[1] });
  run(w, 2, { use: 1 });
  assert.ok(!w.raise.on, "the second does nothing before the first");
  put(landings[0]);
  run(w, 1.2, { use: 1 });
  assert.ok(w.raise.on && w.wave.length);
  assert.match(taskOf(w), /cables/);
  // Left alone, one of them gets to a cable and pulls it, and what was there halves.
  const heard = [];
  for (let i = 0; i < 80 && w.raise.on; i += 1) {
    put(landings[0]);
    heard.push(...run(w, 0.25));
    if (w.pulling) assert.deepEqual(goalsOf(w), [feeds[w.raise.feed]]);
  }
  assert.ok(heard.some(({ type }) => type === "stall") && w.raise.tripped && w.raise.n === 0);
  for (const [n, at] of landings.entries()) {
    put(at);
    for (let i = 0; i < 400 && w.raise.n === n; i += 1) {
      w.crew = [];
      w.wave = [];
      run(w, 0.1, { use: w.raise.on ? 0 : 1 });
    }
    assert.equal(w.raise.n, n + 1);
    assert.ok(Math.abs(w.y - at.y) < 0.05, "standing on it");
    Object.assign(w, { state: "down", hp: 0 });
    again(w);
    assert.equal(w.raise.n, n + 1, "going down never puts it out");
    run(w, 0.5);
    assert.ok(Math.abs(w.y - at.y) < 0.05, "and you get up on it");
  }
  assert.deepEqual(goalsOf(w), [MAPS.mast.SWITCH]);
});

test("the orchard: left alone they shut the pump off, and what's lit stays lit", () => {
  const w = alone(createNight({ random: seeded(5), place: "orchard" }));
  Object.assign(w, { x: w.pump.at.x, z: w.pump.at.z });
  run(w, 3, { use: 1 });
  w.pump.full = 0.24;
  const heard = [];
  for (let i = 0; i < 80 && w.pump.on; i += 1) { // out of the way, by the gate
    Object.assign(w, { x: 0, z: -2.2, hp: 100 });
    heard.push(...run(w, 0.5));
  }
  assert.ok(heard.some(({ type }) => type === "stall"));
  assert.ok(w.pump.stage >= 1);
  Object.assign(w, { state: "down", hp: 0 });
  again(w);
  assert.equal(w.pump.full, w.pump.stage / 4);
  assert.ok(!w.pump.on && w.wave.every(({ at }) => at > w.pump.full));
});

test("the mast: it ends one way with somewhere still dark, and another with nowhere left", () => {
  const others = READY.filter((id) => id !== "mast");
  const title = (before) => stoppedWords(createNight({ random: seeded(3), place: "mast", before }), "done").title;
  assert.match(title([]), /mast/);
  assert.match(title(others.slice(1)), /mast/);
  assert.match(title(others), /valley/);
});

test("the guns on the wall are the ones you take, with what's fitted to them", () => {
  assert.deepEqual(WALL.flat().sort(), Object.keys(GUNS).sort());
  for (const [side, kinds] of WALL.entries()) for (const kind of kinds) {
    assert.ok(GUN_WORDS[kind]);
    for (const [fit] of fitsFor(kind)) {
      const kit = [{ kind: "rifle", fit: "plain" }, { kind: "pistol", fit: "plain" }];
      kit[side] = { kind, fit };
      assert.deepEqual(parseBlackout(JSON.stringify({ version: 1, kit })).kit, kit);
      const w = createNight({ random: seeded(3), kit });
      assert.equal(w.guns[side].ammo, fitted(kind, fit).mag);
      const changed = gunFacts(fitted(kind, fit), GUNS[kind]).some(([, , is]) => is);
      assert.equal(changed, fit === "quiet" || fit === "more", `${kind} ${fit}`);
    }
  }
  assert.equal(parseBlackout('{"version":1,"kit":[{"kind":"rifle"},{"kind":"stub","fit":"more"}]}').kit[1].fit, "plain");
  assert.ok(fitted("rifle", "quiet").loud < GUNS.rifle.loud && fitted("rifle", "quiet").damage < GUNS.rifle.damage);
  const w = arm(createNight({ random: seeded(3) }), [{ kind: "long", fit: "plain" }, { kind: "stub", fit: "plain" }]);
  assert.equal(gunOf(w).name, "Long rifle");
  assert.ok(fovOf({ ...w, aim: 1 }) < fovOf({ ...w, aim: 0 }));
});

test("the compass points at what's left to find", () => {
  const w = createNight({ random: seeded(4) });
  assert.equal(goalsOf(w).length, 2);
  w.looked = [w.job.fuses.find((at) => at.z !== w.fuse.z).z];
  assert.deepEqual(goalsOf(w).map((at) => at.z), [w.fuse.z]);
  w.fuse.got = true;
  assert.deepEqual(goalsOf(w), [w.place.SWITCH]);
  w.back = 1;
  assert.deepEqual(goalsOf(w), []);
});

test("the valley fits any screen, with every place on its own ground", () => {
  for (const [w, h] of [[320, 320], [364, 500], [390, 600], [844, 290], [1280, 540], [1920, 960], [2560, 1180]]) {
    const scale = scaleFor(w, h);
    const [W, H] = [Math.ceil(w / scale), Math.ceil(h / scale)];
    const { boxes } = createValley(W, H);
    assert.ok(!SPOTS.includes(MORNING) && !SPOTS.includes(EVERYBODY)); // the clock and the inn are only there to look at
    for (const id of [...PLACES.map((one) => one.id), DEAD]) {
      const [l, t, r, b] = boxes[id];
      assert.ok(l >= 0 && t >= 0 && r <= W && b <= H && b > t, `${id} at ${w} by ${h}: ${[l, t, r, b].map(Math.round)} in ${W} by ${H}`);
      assert.ok((r - l) * scale >= 44 && (b - t) * scale >= 36, `${id} at ${w} by ${h}`);
      for (const other of SPOTS.slice(0, SPOTS.indexOf(id))) { // pointing at one is never pointing at another as well
        const [L, T, R, B] = boxes[other];
        assert.ok(l >= R || L >= r || t >= B || T >= b, `${id} and ${other} at ${w} by ${h}`);
      }
    }
  }
});
