// Pulled over: you're out of the car and a few steps back from it, with its hazard lights going, wherever on the road you stopped. No React.
import { bodyOf } from "./night-drive-body.js";
import { createCamera, drawDrive } from "./night-drive-draw.js";
import { asSeen, lookedAt } from "./night-drive-turn.js";
import { Z, drawUnder, halfLong } from "./night-drive-workshop.js";

const [YAW, OUT] = [0.5, -3.7]; // which way you're looking at it, and how far across the road it stands
const [EVERY, LIT] = [56, 28]; // steps from one blink to the next, and how many of them it's lit for

/** Whether the hazard lights are lit. They always are when nothing moves. */
export const blinking = (tick, still) => still || tick % EVERY < LIT;

/** Draws it. `drive` is left as it was. `call` is the lamps of the job, if there are any here. */
export function drawPulledOver(p, driven, { air }, { tick = 0, still = false, call: lamps = null } = {}) {
  const drive = asSeen(driven);
  const { call } = lookedAt(driven, drive, { call: lamps });
  const body = bodyOf(drive.car);
  const tall = p.height > p.width * 0.9;
  const turn = -YAW;
  const there = Object.assign(Object.create(Object.getPrototypeOf(drive)), drive, { across: OUT, facing: 0, lamps: [false, false], ahead: 0, ticks: tick + 40 });
  const under = (picture, eye, { x, z, ground }) => drawUnder(picture, eye, { half: body.half, long: halfLong({ body }), turn, x, z, ground, much: 0.8 });
  const stand = { yaw: YAW, back: Z, up: 1.9, reach: 293 * (tall ? 0.94 : 1.02), low: tall ? 0.8 : 0.84, aside: tall ? 0 : -0.16, turn, lamps: drive.lamps, light: 0.42, lampX: 0, under, clear: 9 }; // no sign or post between you and the car
  drawDrive(p, there, { ...createCamera(), air, road: drive.road }, { shown: "nothing", still, stand, call });
  if (!blinking(tick, still)) return;
  const reach = stand.reach * Math.min(p.width / 320, p.height / 180);
  const [middle, horizon] = [p.width * (0.5 + stand.aside), p.height * stand.low - (stand.up * reach) / stand.back];
  const tail = Math.min(...body.lower.map(([forward]) => forward));
  for (const side of [-1, 1]) {
    const right = side * body.half * 0.88;
    const metre = reach / (Z + tail * Math.cos(turn) - right * Math.sin(turn));
    const x = right * Math.cos(turn) + tail * Math.sin(turn);
    p.glow(middle + x * metre, horizon + (stand.up - 0.78) * metre, 0.8 * metre, 0.75);
    p.rect(middle + (x - 0.05) * metre, horizon + (stand.up - 0.84) * metre, Math.max(2, 0.1 * metre), Math.max(2, 0.12 * metre), 1.2);
  }
}
