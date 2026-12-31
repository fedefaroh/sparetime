// A step is a sixtieth of a second, and many screens show more pictures than that. Between two steps everything is drawn
// a little further on, the way it was going, so nothing waits and nothing jumps. No React.
import { about } from "./night-drive-seen.js";

const JUMP = 2; // metres in a step that aren't driving: it's been put somewhere

/** Where everything is now, to know how far it goes in the next step. */
export function noteOf({ drive, traffic }, camera) {
  const { around } = camera;
  return {
    road: drive.road, at: drive.at, across: drive.across, facing: drive.facing, wheel: drive.wheel,
    roll: camera.roll, pitch: camera.pitch, heave: camera.heave ?? 0,
    yaw: around?.yaw, slope: around?.slope, traffic: traffic.map(({ place, across, facing }) => [place, across, facing]),
  };
}

/** Moves it all on by `share` of a step from where it stood at `note`, for one picture. Gives back what puts it all right again. */
export function goOn({ drive, traffic }, camera, note, share) {
  if (!note || share <= 0 || note.road !== drive.road || drive.knock > 0 || drive.turn || Math.abs(drive.at - note.at) > JUMP) return () => {};
  const undo = [];
  const move = (thing, key, by) => {
    const was = thing[key];
    if (was === undefined || !Number.isFinite(by)) return;
    undo.push(() => { thing[key] = was; });
    thing[key] = was + by * share;
  };
  for (const key of ["at", "across", "wheel"]) move(drive, key, drive[key] - note[key]);
  move(drive, "facing", about(drive.facing - note.facing));
  for (const key of ["roll", "pitch", "heave"]) move(camera, key, (camera[key] ?? 0) - note[key]);
  if (camera.around && note.yaw !== undefined) {
    move(camera.around, "yaw", about(camera.around.yaw - note.yaw));
    move(camera.around, "slope", camera.around.slope - note.slope);
  }
  if (traffic.length === note.traffic.length) traffic.forEach((one, i) => {
    const [place, across, facing] = note.traffic[i];
    if (Math.abs(one.place - place) > JUMP) return;
    move(one, "place", one.place - place);
    move(one, "across", one.across - across);
    move(one, "facing", one.facing - facing);
  });
  return () => undo.forEach((back) => back());
}
