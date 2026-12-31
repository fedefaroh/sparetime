// Somebody else at the wheel: a driver who looks at the road ahead, brakes for the bends and uses the
// same car, the same tyres and the same pedals as you. No React.
import { carOf, createDrive, holdOf, laidAt, speedOf, step, wheelFor } from "./night-drive.js";
import { createRecorder, record } from "./night-drive-ghost.js";
import { holdOn } from "./night-drive-laid.js";
import { SEG, along, findRoad } from "./night-drive-roads.js";

/** Who can drive with you, from the valley. `nerve` is how much of the grip they count on. */
export const PACERS = Object.freeze([
  Object.freeze({ id: "steady", name: "Somebody steady", tag: "Steady", who: "the steady driver", nerve: 0.5 }),
  Object.freeze({ id: "quick", name: "Somebody quick", tag: "Quick", who: "the quick driver", nerve: 0.9 }),
]);
const LONGEST = 60 * 480; // steps

/** What they do with the pedals and the wheel at this moment. */
export function driveLike(drive, nerve) {
  const road = findRoad(drive.road);
  const { gravity } = drive.world;
  const car = carOf(drive.car);
  const speed = Math.max(3, speedOf(drive));
  const hold = Math.min(1.3, holdOf(car, drive.world) * gravity * (car.grip / 1.24));
  const slow = 7 * Math.min(1, hold);
  let most = 66;
  for (let ahead = 0; ahead < (speed * speed) / (2 * slow) + 12; ahead += SEG) {
    const round = (nerve * hold * holdOn(laidAt(road, drive.at + ahead), car, drive.world) * 9.8) / Math.max(Math.abs(along(road, road.bend, drive.at + ahead)), 0.0008);
    most = Math.min(most, Math.sqrt(round + 2 * slow * ahead));
  }
  const look = 6 + speed * 0.45;
  // They aim at a place on the road ahead, and turn as much as it takes to get there.
  const bend = along(road, road.bend, drive.at + look * 0.6);
  const goes = drive.facing + Math.atan2(drive.side, speed);
  const miss = drive.across - Math.max(-2.4, Math.min(2.4, bend * 80)) + look * Math.sin(goes) - (bend * look * look) / 2;
  return { steer: wheelFor(drive, (-2 * miss * speed) / look ** 2), gas: speed < most ? 1 : 0, brake: speed > most + 1.5 ? 1 : 0, hand: false };
}

/** Once round, worked out in one go: { notes, time, splits }, or null if they never got home. */
export function paceRound(road, car, world, nerve) {
  const drive = createDrive(road, car, 0, world);
  const recorder = createRecorder();
  const splits = [];
  const checks = findRoad(road).checks ?? []; // none on a road driven the other way
  for (let i = 0; i < LONGEST; i += 1) {
    record(recorder, drive);
    if (step(drive, driveLike(drive, nerve))) return { notes: recorder.notes, time: drive.last, splits };
    if (drive.at >= checks[splits.length]) splits.push(Math.round(drive.time * 1000));
  }
  return null;
}
