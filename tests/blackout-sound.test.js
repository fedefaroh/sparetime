import test from "node:test";
import assert from "node:assert/strict";
import { airOf, gust, runningIn, stirring } from "../src/lib/blackout-air.js";
import { between, heardFrom, spaceAt, wayOf } from "../src/lib/blackout-heard.js";
import { MAPS, createNight, visit } from "../src/lib/blackout-rules.js";
import { ECHOES, SHOTS, TAKES, echoOf, shotOf } from "../src/lib/blackout-shots.js";

const at = (id, x, z, yaw = 0, y = 0) => { const w = createNight(); w.place = MAPS[id]; visit(w.place); return Object.assign(w, { x, z, y, yaw, eye: y + 1.6 }); };
const PLACES = ["street", "orchard", "hotel", "airfield", "forest", "mast"];
const near = (a, b) => Math.abs(a - b) < 1e-6;

test("you can tell which side a sound's on, and whether it's in front of you, however you're turned", () => {
  const w = at("airfield", 0, -60);
  const [right, , back] = wayOf(w, 0, 1.6, -70); assert.ok(near(right, 0) && near(back, -1), "ahead");
  assert.ok(wayOf(w, 10, 1.6, -60)[0] > 0.99); assert.ok(wayOf(w, -10, 1.6, -60)[0] < -0.99); assert.ok(wayOf(w, 0, 1.6, -50)[2] > 0.99);
  w.yaw = Math.PI / 2; assert.ok(wayOf(w, -10, 1.6, -60)[2] < -0.99, "turned to the left, what was on the left is ahead"); assert.ok(wayOf(w, 0, 1.6, -70)[0] > 0.99);
  w.yaw = 0; assert.ok(wayOf(w, 0, 9, -60.5)[1] > 0.9, "and above"); assert.ok(heardFrom(w, 0, 1.6, -50).high < heardFrom(w, 0, 1.6, -70).high, "duller from behind");
});

test("a wall dulls it, and it's fainter for being further", () => {
  const w = at("street", 0, -20), r = w.place.rooms.find((one) => one.z0 < -20 && one.x0 > 0), x = (r.x0 + r.x1) / 2, z = r.z0 + 1.2;
  assert.ok(between(w, x, 1.3, z) > 0.3); assert.equal(between(w, 0, 1.3, -12), 0); assert.ok(heardFrom(w, x, 1.3, z).high < heardFrom(w, 0, 1.3, -12).high); assert.ok(heardFrom(w, 0, 1.3, -60).high < heardFrom(w, 0, 1.3, -24).high);
});

test("every place sounds like what it is, in and out of doors", () => {
  const kinds = { street: [[0, -20, "street"]], orchard: [[0, -50, "orchard"], [0, -104, "room"]], hotel: [[0, -50, "hall"], [12, -40, "hush"], [0, -6, "street"]], airfield: [[0, -60, "field"], [-20, -22, "hangar"], [0, -114, "room"]], forest: [[0, -50, "wood"], [0, -122, "hut"]], mast: [[0, -30, "hill"], [0, -52, "room"], [22, -57, "hut"]] };
  for (const id of PLACES) for (const [x, z, kind] of kinds[id]) assert.equal(spaceAt(MAPS[id], x, z).kind, kind, `${id} ${x} ${z}`);
  assert.equal(spaceAt(MAPS.mast, 2.75, -93, 12).floor, "metal"); assert.equal(spaceAt(MAPS.forest, 0, -50).floor, "snow"); assert.equal(spaceAt(MAPS.hotel, 12, -40).floor, "carpet");
  const r = MAPS.street.rooms[0]; assert.deepEqual(spaceAt(MAPS.street, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2), { kind: "room", roof: true, floor: "wood" });
  for (const id of PLACES) for (let x = -30; x <= 30; x += 2) for (let z = -124; z < 0; z += 2) assert.ok(ECHOES[spaceAt(MAPS[id], x, z).kind]);
});

test("no two guns sound alike, nobody's shot is the same twice, and none of them is louder than it should be", () => {
  const rate = 24_000, lasts = (d) => { let all = 0; for (const v of d) all += v * v; let sum = 0; for (let i = 0; i < d.length; i += 1) { sum += d[i] * d[i]; if (sum > all * 0.99) return i / rate; } return 0; };
  const long = Object.fromEntries(Object.keys(SHOTS).map((gun) => { const d = shotOf(gun, 0, rate); assert.ok(d.every((v) => Math.abs(v) <= 1.0001)); return [gun, lasts(d)]; }));
  assert.ok(long.smg < long.pistol && long.pistol < long.rifle && long.rifle < long.shotgun, JSON.stringify(long));
  assert.notDeepEqual(shotOf("rifle", 0, rate), shotOf("rifle", 1, rate)); assert.ok(TAKES > 2); assert.ok(lasts(shotOf("rifle", 0, rate, true)) < long.rifle);
  for (const kind in ECHOES) for (const ear of echoOf(kind, rate)) assert.ok(ear.every(Number.isFinite) && ear.at(-1) ** 2 < 1e-4, kind);
});

test("each place has air of its own, less of it indoors, more of it up the mast, and nothing that could be somebody's feet", () => {
  for (const id of PLACES) { const w = at(id, 0, -50); for (const one of Object.values(airOf(w))) assert.ok(one.level >= 0 && one.level < 0.9 && one.pitch > 40); for (let t = 0; t < 200; t += 1) assert.ok(gust(t) >= 0 && gust(t) <= 1); }
  assert.ok(airOf(at("mast", 0, -52)).wind.level < airOf(at("mast", 0, -30)).wind.level); assert.ok(airOf(at("mast", 2.75, -93, 0, 12)).wind.level > airOf(at("mast", 2.75, -93)).wind.level * 1.5);
  let n = 0.1; const chance = () => { n = (n * 9301 + 0.2113) % 1; return n; };
  for (const id of PLACES) { const w = at(id, 0, -50); w.time = 5; assert.equal(stirring(w, 9, chance), null); for (let i = 0; i < 30; i += 1) { const one = stirring(w, 0, chance); assert.ok(one.next > w.time + 1 && one.at.every(Number.isFinite)); assert.ok(!["step", "tread"].includes(one.what)); } }
  const w = at("mast", 0, -30); w.power = 0; assert.equal(runningIn(w).length, 0); w.power = 1; assert.equal(runningIn(w).length, 2);
});

test("every sound there is can be played, and stopping stops all of them", async () => {
  const going = new Set(), made = [];
  const param = () => ({ value: 0, setValueAtTime(v, t) { assert.ok(Number.isFinite(v) && Number.isFinite(t)); }, setTargetAtTime(v) { assert.ok(Number.isFinite(v)); }, exponentialRampToValueAtTime(v) { assert.ok(v > 0, "a ramp can't get to nothing"); }, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = (more = {}) => ({ connect: (to) => to, disconnect() {}, ...more });
  class AudioContext {
    constructor() { Object.assign(this, { sampleRate: 8000, currentTime: 1, state: "running", destination: node() }); made.push(this); }
    createGain() { return node({ gain: param() }); }
    createBiquadFilter() { return node({ frequency: param(), Q: param() }); }
    createDynamicsCompressor() { return node(); }
    createConvolver() { return node(); }
    createStereoPanner() { return node({ pan: param() }); }
    createPanner() { return node({ positionX: param(), positionY: param(), positionZ: param() }); }
    createBuffer(n, size) { const all = Array.from({ length: n }, () => new Float32Array(size)); return { getChannelData: (i) => all[i] }; }
    source(more) { const one = node({ ...more, start(at0, from, long) { if (long === undefined && (!more.playbackRate || one.loop)) going.add(one); }, stop() { going.delete(one); } }); return one; }
    createBufferSource() { return this.source({ playbackRate: param() }); }
    createOscillator() { return this.source({ frequency: param() }); }
  }
  globalThis.window = { AudioContext };
  const { blackoutAir, blackoutSound, quietBlackout, readyBlackout } = await import("../src/lib/blackout-sound.js");
  const w = at("mast", 0, -30); w.power = 1; w.time = 9; await readyBlackout(w);
  blackoutAir(w); w.time = 30; w.x = 4; made[0].currentTime = 2; blackoutAir(w); assert.ok(going.size > 6, "the wind, and the generator");
  for (const gun in SHOTS) for (const quiet of [false, true]) blackoutSound({ type: "shot", gun, quiet, marks: [{ at: [2, 1, -40], normal: [0, 0, 1], stuff: "metal" }] }, w);
  for (const gun of ["rifle", "stub", undefined]) blackoutSound({ type: "theirs", e: { x: 9, z: -44, gun, y: 0 }, past: true, at: [1, 1, -31], normal: [0, 0, 1], stuff: "wood" }, w);
  for (const [x, z, y] of [[0, -30, 0], [2.75, -93, 12], [0, -52, 0]]) { Object.assign(w, { x, z, y }); for (const loud of [0, 5, 13]) blackoutSound({ type: "step", loud }, w); blackoutSound({ type: "tread", x: x + 3, z, near: 0.5 }, w); }
  for (const type of ["hit", "hurt", "swap", "reload", "jump", "land", "fuse", "power", "cut", "dawn", "torch", "nothing"]) blackoutSound({ type, long: 2, hard: 0.5 }, w);
  for (const type of ["door", "rattle", "stack", "horn", "flare", "fell", "swipe", "hands", "beat"]) blackoutSound({ type, x: 3, z: -40, n: 1 }, w);
  for (const kind of ["walker", "crawler", "runner", "big"]) blackoutSound({ type: "groan", kind, x: 1, z: -33 }, w);
  for (const kind of ["window", "dish", "bulb", "bottle", "tire", "panel"]) blackoutSound({ type: "break", kind, down: true, at: [3, 1, -40], i: 0 }, w);
  quietBlackout(); assert.equal([...going].filter((one) => one.loop || !one.playbackRate).length, 0, "nothing's left going");
  delete globalThis.window;
});
