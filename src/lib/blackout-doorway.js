// The way out of the shed: you turn from the guns to the door, push it, and walk through into wherever you're going, which is what's outside it.
// The shed is drawn by itself, over the top of the real place, so the place is only ever seen through the door.
import * as T from "three";
import { MADE, fittings } from "./blackout-guns.js";
import { Batch, CLOTH, PAPER, PLANK, TIN, surfaced } from "./blackout-make.js";
import { DOOR_AT, WIDE, outAt } from "./blackout-out.js";

const grey = (v) => new T.Color(v, v, v);
const LEFT = -1.9, RIGHT = 1.7, BACK = 4.6, HIGH = 2.5, TOP = 2.06, HALF = WIDE / 2; // the door's in the wall at 0, and out is the other way from the back

export function createDoorway() {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(74, 16 / 9, 0.05, 20), stuff = surfaced();
  cam.rotation.order = "YXZ";
  const room = new T.AmbientLight(0xffffff, 0.42), lamp = new T.PointLight(0xffffff, 2.6, 7, 1.2), night = new T.PointLight(0xffffff, 0, 7, 1.1);
  lamp.position.set(-0.7, 2.02, 2.5); night.position.set(0, 1.5, -1.2);
  scene.add(room, lamp, night);
  const b = new Batch(true);
  // The boards of it: up the walls, along the floor, and the roof over that.
  const boards = (from, to, put) => { for (let i = 0, at = from; at < to; i++) { const wide = Math.min(to - at, 0.17 + ((i * 37) % 11) * 0.006); put(at, at + wide - 0.006, 0.2 + ((i * 29) % 7) * 0.014, ((i * 13) % 5) * 0.003); at += wide; } };
  b.box(LEFT - 0.1, LEFT - 0.05, 0, HIGH, 0, BACK, 0.02); b.box(RIGHT + 0.05, RIGHT + 0.1, 0, HIGH, 0, BACK, 0.02); b.box(LEFT, RIGHT, -0.06, -0.04, -0.04, BACK, 0.02);
  boards(0, BACK, (z, to, t, out) => { b.box(LEFT - 0.05, LEFT + out, 0, HIGH, z, to, t, PLANK); b.box(RIGHT - out, RIGHT + 0.05, 0, HIGH, z, to, t, PLANK); });
  boards(LEFT, RIGHT, (x, to, t, out) => { b.box(x, to, -0.04, out * 0.5, -0.05, BACK, t * 1.25, PLANK); b.box(x, to, 0, HIGH, BACK, BACK + 0.05, t, PLANK); });
  for (const [from, to] of [[LEFT, -HALF - 0.08], [HALF + 0.08, RIGHT]]) boards(from, to, (x, end, t) => b.box(x, end, 0, HIGH, -0.05, 0, t, PLANK));
  b.box(-HALF - 0.08, HALF + 0.08, TOP + 0.08, HIGH, -0.05, 0, 0.24, PLANK);
  b.box(LEFT, RIGHT, HIGH, HIGH + 0.05, -0.05, BACK, 0.1, PLANK);
  for (const z of [1, 2.3, 3.6]) b.box(LEFT, RIGHT, HIGH - 0.13, HIGH, z - 0.05, z + 0.05, 0.3, PLANK);
  // The frame, worn pale where hands go, and the step.
  for (const s of [-1, 1]) b.box(s * HALF, s * (HALF + 0.09), 0, TOP + 0.09, -0.08, 0.03, 0.46, PLANK);
  b.box(-HALF - 0.09, HALF + 0.09, TOP, TOP + 0.09, -0.08, 0.03, 0.42, PLANK); b.box(-HALF, HALF, -0.03, 0.02, -0.14, 0.05, 0.5, PLANK);
  // By the door: a coat and a cap on their pegs, and the list of who's out.
  b.box(-1.5, -0.72, 1.66, 1.74, 0, 0.02, 0.4, PLANK);
  for (const x of [-1.36, -1.1, -0.84]) b.rod([x, 1.69, 0.02], [x, 1.72, 0.1], 0.011, 0.7, { seg: 6 });
  for (let i = 0; i < 6; i++) { const o = (i - 2.5) / 2.5; b.rod([-1.34 + o * 0.17, 0.88 + (i % 2) * 0.025, 0.07 + (i % 2) * 0.03], [-1.34 + o * 0.085, 1.62 - Math.abs(o) * 0.05, 0.075], 0.05, 0.3 + ((i * 3) % 4) * 0.06, { seg: 9, end: 0.72, flat: 0.8, pat: CLOTH }); } // it hangs in folds
  for (const s of [-1, 1]) b.rod([-1.34 + s * 0.21, 0.98, 0.1], [-1.34 + s * 0.1, 1.6, 0.09], 0.046, s < 0 ? 0.42 : 0.34, { seg: 9, end: 0.9, pat: CLOTH });
  b.rod([-1.43, 1.63, 0.1], [-1.25, 1.63, 0.1], 0.036, 0.55, { seg: 9, pat: CLOTH }); for (let i = 0; i < 3; i++) b.rod([-1.34, 1.4 - i * 0.16, 0.13], [-1.34, 1.4 - i * 0.16, 0.142], 0.013, 0.9, { seg: 8 });
  b.rod([-0.84, 1.62, 0.11], [-0.84, 1.7, 0.09], 0.1, 0.13, { seg: 12, end: 0.9, pat: CLOTH });
  b.box(0.82, 1.2, 1.3, 1.78, 0, 0.014, 0.85, PAPER); for (let i = 0; i < 7; i++) b.box(0.87, 1.04 + ((i * 5) % 4) * 0.03, 1.7 - i * 0.052, 1.71 - i * 0.052, 0.014, 0.016, 0.2);
  for (const [x, tall] of [[1.38, 1.5], [1.52, 1.42]]) { b.rod([x, 0, 0.3], [x + 0.03, tall, 0.04], 0.016, 0.5, { seg: 7, pat: PLANK }); b.box(x - 0.1, x + 0.1, 0.02, 0.2, 0.26, 0.33, 0.28, TIN); }
  // The bench along the wall, and the lamp over it.
  b.box(LEFT, LEFT + 0.62, 0.86, 0.93, 0.95, BACK, 0.5, PLANK); for (const z of [1.02, 2.5, 3.9]) b.box(LEFT + 0.5, LEFT + 0.58, 0, 0.86, z, z + 0.08, 0.34, PLANK); b.box(LEFT, LEFT + 0.56, 0.3, 0.34, 1, BACK, 0.3, PLANK);
  b.box(LEFT + 0.12, LEFT + 0.34, 0.93, 1.07, 1.3, 1.6, 0.34, PLANK); b.rod([LEFT + 0.3, 0.93, 1.9], [LEFT + 0.3, 1.02, 1.9], 0.04, 1, { seg: 12 }); b.rod([LEFT + 0.2, 0.93, 2.1], [LEFT + 0.2, 1.08, 2.1], 0.05, 0.5, { seg: 12, pat: TIN });
  for (const [z, d] of [[2.9, 0.3], [3.05, 0.22], [3.16, 0.34]]) { b.rod([LEFT + d, 0.93, z], [LEFT + d, 1.06, z], 0.034, 0.4, { seg: 10 }); b.rod([LEFT + d, 1.06, z], [LEFT + d, 1.16, z], 0.013, 0.5, { seg: 8 }); }
  b.rod([-0.7, HIGH, 2.5], [-0.7, 2.16, 2.5], 0.005, 0.5, { seg: 5 }); b.rod([-0.7, 2.18, 2.5], [-0.7, 2.06, 2.5], 0.035, 0.4, { seg: 16, end: 4 });
  scene.add(b.mesh(stuff));
  const bulb = new T.Mesh(new T.SphereGeometry(0.035, 12, 8), new T.MeshBasicMaterial({ color: grey(1) })); bulb.position.set(-0.7, 2.05, 2.5); scene.add(bulb);
  // What's left on the wall.
  for (const [kind, y, z] of [["long", 1.78, 2.25], ["shotgun", 1.5, 2.25], ["rifle", 1.78, 3.5], ["smg", 1.5, 3.3]]) {
    const gun = new T.Group(); fittings(gun, MADE[kind](gun, false))("plain"); gun.position.set(LEFT + 0.07, y, z); scene.add(gun);
    const pegs = new Batch(); for (const o of [-0.3, 0.02]) pegs.rod([LEFT, y - 0.05, z + o], [LEFT + 0.1, y - 0.04, z + o], 0.009, 0.8, { seg: 6 }); scene.add(pegs.mesh(stuff));
  }
  // The door, which goes outwards, on the hinges at its left.
  const d = new Batch(true), W = WIDE - 0.02;
  boards(0, W, (x, to, t) => d.box(x, to, 0.02, TOP - 0.01, -0.035, 0, t * 1.15, PLANK));
  for (const y of [0.24, 1.72]) d.box(0.03, W - 0.03, y, y + 0.15, 0, 0.028, 0.34, PLANK);
  d.mid(W / 2, 1.05, 0.014, 0.13, 1.56, 0.026, 0.3, PLANK, 0, 0, -0.5);
  for (const y of [0.28, 1.76]) d.box(0, 0.5, y + 0.02, y + 0.065, 0.028, 0.034, 0.14, TIN);
  d.rod([W - 0.09, 0.98, 0.07], [W - 0.09, 1.16, 0.07], 0.011, 0.75, { seg: 8 }); for (const y of [0.98, 1.16]) d.rod([W - 0.09, y, 0], [W - 0.09, y, 0.07], 0.01, 0.75, { seg: 6 });
  const door = new T.Group(); door.position.set(-HALF + 0.01, 0, -0.01); door.add(d.mesh(stuff)); scene.add(door);
  return {
    scene, cam,
    /** Sets it as it is so far into the walk, for an eye `tall` off the ground, in the same lens as outside. */
    set(t, tall, { fov, aspect }, lit) {
      const at = outAt(t); cam.position.set(at.x, tall + at.up, at.z); cam.rotation.set(at.pitch, at.yaw, at.roll);
      if (cam.fov !== fov || cam.aspect !== aspect) { cam.fov = fov; cam.aspect = aspect; }
      cam.updateProjectionMatrix(); door.rotation.y = at.open * 1.85; night.intensity = at.open * (0.5 + lit * 1.6);
    },
    /** How far off the doorway is, with the door and everything in front of it: nothing outside is drawn any nearer than that. */
    near: (t) => Math.max(0.05, outAt(t).z - DOOR_AT - 0.06),
  };
}
