// Where you're looking from, on a road you can look all the way round on. It goes with the car however it's pointing. No React.
import { astray, hasField } from "./night-drive-field.js";
import { homeward, landOf } from "./night-drive-land.js";
import { shakeOf } from "./night-drive-laid.js";
import { along, findRoad, isMade, slopeAt } from "./night-drive-roads.js";
import { showRide } from "./night-drive-ride.js";
import { KNOCK, feelOf, speedOf } from "./night-drive.js";

export const MARKS = 240; // how many bits of tyre mark are kept
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
/** The same way round as `turn`, between half a turn left and half a turn right. */
export const about = (turn) => turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2;

/** Which roads can be looked at like this. */
export const isAround = (id) => /^(hill|coast|town|forest|airfield|mast|straight)(-back)?$/.test(id) || (isMade(id) && findRoad(id).id === id && !findRoad(id).tangled);

// ---- the view
/** Moves the camera a sixtieth of a second after the car. It goes wherever the car's nose does, all the way round. */
export function followAround(camera, drive, still) {
  const road = findRoad(drive.road);
  const back = Boolean(road.back);
  if (camera.around === undefined || (camera.road && camera.road.replace(/-back$/, "") !== drive.road.replace(/-back$/, ""))) camera.around = null;
  // It's turned round to go by the road's other name, but nothing's moved.
  if (camera.around && camera.around.back !== back) Object.assign(camera.around, { back, yaw: about(camera.around.yaw + Math.PI), across: -camera.around.across, slope: -camera.around.slope });
  camera.road = drive.road;
  const facing = facingOf(drive);
  const round = Math.cos(facing);
  const open = hasField(road);
  const near = open ? 1 - astray(drive.across) : 1; // out on the grass the road has no say in where you look
  if (open) steadyOn(camera, road, drive, near);
  const travel = drive.ahead > 2 ? Math.atan2(drive.side, Math.max(3, drive.ahead)) : 0;
  const ahead = along(road, road.bend, drive.at + 18 * round) * 11 * round * near;
  // Looking nearly along the road it leans a little toward where the road goes, as it always has. Turned away from it, it's right behind the car.
  const lean = Math.max(0, Math.cos(facing)) ** 2 * near;
  const goal = facing + travel * 0.75 + (ahead * 0.35 - (facing + travel * 0.75) * 0.13) * lean;
  const slope = slopeAt(road, drive.at) * round * near;
  if (!camera.around) camera.around = { back, yaw: goal, across: drive.across, slope, seen: null };
  const seen = camera.around;
  const gap = about(goal - seen.yaw);
  seen.yaw = about(seen.yaw + gap * (Math.abs(gap) > 0.5 ? 0.12 : 0.09));
  seen.slope += (slopeAt(road, drive.at + 4 * round) * round * near - seen.slope) * 0.08;
  const [pull, push] = [drive.turning * drive.ahead, drive.ahead - camera.before];
  camera.before = drive.ahead;
  if (drive.ride) showRide(camera, drive, still);
  else if (!still) {
    const soft = feelOf(drive.car)[2];
    camera.rolling = (camera.rolling + ((clamp(-pull * 0.0085 * soft, -0.15, 0.15) - camera.roll) * 0.05) / soft) * 0.8;
    camera.pitching = (camera.pitching + ((clamp(push * 0.3 * soft, -0.075, 0.05) - camera.pitch) * 0.045) / soft) * 0.8;
    camera.roll += camera.rolling;
    camera.pitch += camera.pitching;
  } else {
    camera.roll *= 0.88;
    camera.pitch *= 0.9;
  }
  // What the tyres leave in the wet when they let go.
  const marks = (seen.marks ??= []);
  const slipping = drive.slide > 0.3 || (drive.braking && drive.ahead > 12);
  if (slipping || seen.slipping) {
    const { at, across, facing: way } = homeward(road, drive);
    marks.push([at - 1.1 * Math.cos(way), across - 1.1 * Math.sin(way), way, slipping && seen.slipping ? 1 : 0]);
    if (marks.length > MARKS) marks.shift();
  }
  seen.slipping = slipping;
  // The springs do most of it. What's left is the buzz of the ground, and the tyres starting to let go.
  const rough = drive.ride ? speedOf(drive) * (drive.surface === "grass" ? 0.012 : shakeOf(drive.surface) * 0.5) + drive.ride.near ** 2 * 0.35
    : drive.surface === "grass" ? speedOf(drive) * 0.03 : speedOf(drive) * shakeOf(drive.surface);
  camera.shake = still ? 0 : Math.max(camera.shake * 0.86, rough, drive.knock > KNOCK ? Math.min(5, drive.knock * 0.5) : 0);
}
/** The view's kept as so much to one side of the road. Out in the open, the nearest road can be another one all at once: you go on looking the way you were. */
function steadyOn(camera, road, drive, near) {
  const here = homeward(road, { at: drive.at, across: drive.across, facing: 0 });
  const { h } = landOf(here.road).placeAt(here.at);
  const turned = camera.way === undefined || !camera.around ? 0 : about(h - camera.way);
  if (near < 1 || Math.abs(turned) > 0.05) camera.around && (camera.around.yaw = about(camera.around.yaw - turned));
  camera.way = h;
}
/** Which way the car's pointing. Turning round with Down held is one smooth swing, with nothing hidden. */
export function facingOf({ turn, facing }) {
  if (!turn) return facing;
  const quarter = Math.PI / 2;
  const share = turn.landed === undefined ? (facing - turn.from.facing) / (turn.way * 1.2 - turn.from.facing || 1) : null;
  return share === null ? (facing / 1.2) * quarter : turn.from.facing + (turn.way * quarter - turn.from.facing) * share;
}
