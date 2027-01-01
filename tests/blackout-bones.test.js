import assert from "node:assert/strict";
import test from "node:test";
import { AL, AR, FL, FORE, FR, HEAD, HL, HR, KL, KR, SHIN, SL, SR, THIGH, UPPER, createBody, createFall, reach, stand, stepFall } from "../src/lib/blackout-bones.js";

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const close = (a, b, by, say) => assert.ok(Math.abs(a - b) < by, `${say}: ${a} and ${b}`);
const night = { time: 1, x: 0, z: 10, eye: 1.6 };
const one = (more) => ({ x: 0, z: 0, yaw: 0, tall: 1, state: "calm", hurt: 0, flash: 0, mag: 18, hp: 100, ...more });
const whole = (p, say) => assert.ok(JSON.stringify(p).indexOf("null") < 0, say);

test("a limb bends at its joint, and never stretches", () => {
  for (const to of [[0, -0.5, -0.3], [0, -3, 0], [0.02, -0.02, 0]]) { const { mid, end } = reach([0, 0, 0], to, THIGH, SHIN, [0, 0, -1]); close(far([0, 0, 0], mid), THIGH, 1e-6, "the thigh"); close(far(mid, end), SHIN, 1e-6, "the shin"); }
});

test("arms and legs keep their lengths however somebody stands", () => {
  for (const state of ["calm", "look", "fight"]) for (const tall of [1, 0.5, 0]) for (const hold of ["long", "short", "lamp"]) {
    const m = createBody(2), e = one({ state, tall }); let p; for (let i = 0; i < 90; i++) { e.z -= i > 40 ? 0.03 : 0; p = stand(m, e, night, 1 / 60, { hold }); }
    whole(p, `${state} ${tall} ${hold}`);
    for (const l of p.legs) { close(far(l.hip, l.knee), THIGH, 1e-6, "a thigh"); close(far(l.knee, l.foot), SHIN, 1e-6, "a shin"); assert.ok(l.foot[1] > 0, "a foot's above the ground"); }
    for (const a of p.arms) { close(far(a.shoulder, a.elbow), UPPER, 1e-6, "an upper arm"); close(far(a.elbow, a.hand), FORE, 1e-6, "a forearm"); }
  }
});

test("a foot on the ground stays where it was put", () => {
  const m = createBody(0), e = one({}); let was = null, slid = 0, held = 0;
  for (let i = 0; i < 400; i++) {
    e.z -= 1.5 / 120; const feet = stand(m, e, night, 1 / 120).legs.map((l) => [l.foot[0] + e.x, l.foot[1], l.foot[2] + e.z]);
    if (was && i > 200) { const k = feet[0][1] < feet[1][1] ? 0 : 1; if (was[k][1] < 0.075 && feet[k][1] < 0.075) { slid += Math.abs(feet[k][2] - was[k][2]); held++; } }
    was = feet;
  }
  assert.ok(held > 60, "there's a foot down most of the time"); assert.ok(slid / held < 0.35 * (1.5 / 120), `it hardly slides: ${slid / held}`);
});

test("being hit knocks somebody back, and they get over it", () => {
  const m = createBody(1), e = one({ state: "fight" }); for (let i = 0; i < 60; i++) stand(m, e, night, 1 / 60);
  e.hurt = 1; let most = 0; for (let i = 0; i < 180; i++) { stand(m, e, night, 1 / 60); e.hurt = Math.max(0, e.hurt - 1 / 60); most = Math.max(most, Math.hypot(...m.knock)); }
  assert.ok(most > 0.1, `they're knocked: ${most}`); assert.ok(Math.hypot(...m.knock) < 0.05, "and steady again");
});

const standing = () => { const at = []; for (const [i, p] of [[HL, [-0.1, 0.86, 0]], [HR, [0.1, 0.86, 0]], [SL, [-0.2, 1.39, 0]], [SR, [0.2, 1.39, 0]], [HEAD, [0, 1.62, 0]], [5, [-0.22, 1.12, 0]], [6, [0.22, 1.12, 0]], [AL, [-0.2, 0.9, -0.1]], [AR, [0.2, 0.9, -0.1]], [KL, [-0.1, 0.45, -0.03]], [KR, [0.1, 0.45, -0.03]], [FL, [-0.1, 0.07, 0]], [FR, [0.1, 0.07, 0]], [13, [0.2, 0.9, -0.15]], [14, [0.2, 0.9, -0.8]]]) at[i] = p; return at; };
const down = (more) => { const f = createFall(standing(), { way: [0, 1], ...more }); for (let i = 0; i < 400 && stepFall(f, 1 / 60); i++); return f; };

test("whoever falls ends up lying on the ground, in one piece, and stops", () => {
  for (let seed = 0; seed < 24; seed++) {
    const f = down({ seed }); assert.ok(f.rest, "they come to rest"); whole(f.at, "every joint's somewhere");
    for (const p of f.at) assert.ok(p[1] > 0 && p[1] < 0.75, `nothing's under the floor or standing up (${seed}: ${p[1]})`);
    assert.ok(f.at[HEAD][1] < 0.6 && f.at[HL][1] < 0.5, `they're down (${seed})`);
    for (const [a, b, long] of f.rods) close(far(f.at[a], f.at[b]), long, long * 0.12 + 0.01, `a bone's length (${seed})`);
  }
});

test("no two people fall quite the same way", () => {
  const ends = [1, 2, 3, 4, 5, 6].map((seed) => down({ seed }).at[HEAD]);
  for (let i = 0; i < ends.length; i++) for (let j = 0; j < i; j++) assert.ok(far(ends[i], ends[j]) > 0.02, `${i} and ${j}`);
});

test("they fall against what's there, not through it", () => {
  const wall = { x0: -3, x1: 3, y0: 0, y1: 3, z0: 0.3, z1: 0.6 };
  for (let seed = 0; seed < 12; seed++) for (const p of down({ seed, boxes: [wall] }).at) assert.ok(p[2] < 0.32, `still this side of the wall (${seed}: ${p[2]})`);
});
