// Drawing a car as it's set up to be photographed, and taking the photograph. No React.
import { createCamera, drawDrive } from "./night-drive-draw.js";
import { createDrive } from "./night-drive.js";
import { buildCar } from "./night-drive-garage.js";
import { Light } from "./night-drive-light.js";
import { pack } from "./night-drive-prints.js";
import { frameOf, placeOf } from "./night-drive-shoot.js";
import { airOf } from "./night-drive-sky.js";
import { Z, drawUnder, drawWorkshop, halfLong } from "./night-drive-workshop.js";

const MUCH = { soft: 1.1, one: 0.55, own: 0.05 }; // how bright the lamps you've brought are
/** Draws it as the camera sees it. `kept` is what the last one returned, and saves drawing the room again: see drawWorkshop. */
export function drawShot(p, car, shot, { tick = 40, still = false, prints = [], kept = null } = {}) {
  const { light, turn, up, near, aside, low } = shot;
  const [place, air] = [placeOf(shot.place), airOf(shot.time, shot.weather)];
  if (!place.road) return drawWorkshop(p, car, { turn, tick, still, air, light, paper: place.paper, prints, up, near, aside, low, kept });
  const drive = Object.assign(createDrive(place.road, car, place.at), { across: place.out, facing: 0, ticks: tick, lamps: [false, false] });
  const under = (picture, eye, { x, z, ground }) => drawUnder(picture, eye, { half: car.body.half, long: halfLong(car), turn, x, z, ground, much: 0.8 });
  const stand = { yaw: place.look, back: Z, up, reach: 293 * near, low: 0.82, aside, turn, lamps: [light === "own", light === "own"], light: MUCH[light], lampX: light === "one" ? -1.6 : 0, under };
  drawDrive(p, drive, { ...createCamera(), air, road: place.road }, { shown: "nothing", stand });
  return null;
}

/** Takes one of this car, set up like this, `at` this moment, with `prints` on the wall: { id, at, name, plan, shot, picture }. */
export async function takePrint({ name, plan }, shot, at, prints = []) {
  const [, , width, height] = frameOf(shot.frame);
  const p = new Light(width, height);
  drawShot(p, buildCar({ id: 0, name, plan }), shot, { prints });
  return { id: at, at, name, plan, shot: { ...shot }, picture: await pack(p.tones()) };
}
