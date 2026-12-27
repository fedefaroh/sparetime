// Turning round in the road, in Just Drive: come to a stop, then hold Down and a direction. The car swings
// across, it's dark for a moment while the lamps go over the hedge, and you're going back the way you came. No React.
import { HALF_ROAD, findRoad, inBay } from "./night-drive-roads.js";

const [HOLD, OUT, HOME] = [36, 50, 54]; // steps: held for, swinging out, and coming round
const [FAR, DIP] = [1.2, 14]; // radians each way, and steps of going dark
const LANE = 1.9; // metres right of the middle
const ease = (share) => share * share * (3 - 2 * share);

/** Where a drive is on the same road the other way round. */
const otherWay = (road) => (road.back ? road.from.id : `${road.id}-back`);
/** Whether there's room to turn here: stopped, or as good as, and off the verge. */
export function canTurn(drive) {
  const road = findRoad(drive.road);
  return Boolean(road.fresh) && drive.moved && Math.abs(drive.ahead) < 1 && (Math.abs(drive.across) < HALF_ROAD || inBay(road, drive.at, drive.across));
}

/** Before a step: sees whether you're asking. Both have to be pressed once you've stopped, so braking into a bend never does it. */
export function askTurn(drive, { steer, brake, gas }) {
  if (drive.turn) return;
  const both = brake > 0 && !gas && Math.abs(steer) > 0.6;
  if (!both) drive.asking = canTurn(drive) ? 1 : 0;
  else if (drive.asking > 0) drive.asking += 1;
  if (drive.asking <= HOLD) return;
  drive.asking = 0;
  drive.turn = { way: Math.sign(steer), step: 0, from: { across: drive.across, facing: drive.facing } };
}

/** A sixtieth of a second of it. The other cars are only looked at differently: they stay where they are. */
export function stepTurn(drive, traffic) {
  const { turn } = drive;
  turn.step += 1;
  Object.assign(drive, { side: 0, turning: 0, slide: 0, knock: 0, load: 0, braking: false, reversing: 0, gear: 0 });
  drive.ticks += 1;
  drive.time += 1 / 60;
  if (turn.step <= OUT) {
    const share = ease(turn.step / OUT);
    drive.ahead = 2.6 * share;
    drive.facing = turn.from.facing + (turn.way * FAR - turn.from.facing) * share;
    drive.wheel = drive.steer = turn.way * 0.6;
    drive.at += Math.cos(drive.facing) * drive.ahead / 60;
    drive.across = Math.max(-HALF_ROAD, Math.min(HALF_ROAD, drive.across + Math.sin(drive.facing) * drive.ahead / 60));
    if (turn.step === OUT) goBack(drive, traffic);
    return;
  }
  const share = ease((turn.step - OUT) / HOME);
  drive.ahead = 2.6;
  drive.facing = -turn.way * FAR * (1 - share);
  drive.across = turn.landed + (LANE - turn.landed) * share;
  drive.at += Math.cos(drive.facing) * drive.ahead / 60;
  drive.wheel = drive.steer = turn.way * 0.6 * (1 - share);
  if (turn.step >= OUT + HOME) Object.assign(drive, { turn: null, facing: 0, steer: 0, wheel: 0 });
}

function goBack(drive, traffic) {
  const road = findRoad(drive.road);
  const there = (metres) => (((road.length - metres) % road.length) + road.length) % road.length;
  drive.road = otherWay(road);
  drive.at = there(drive.at);
  drive.laps = 0;
  drive.turn.landed = Math.max(-2.4, Math.min(2.4, -drive.across));
  for (const one of traffic) Object.assign(one, { place: there(one.place), across: -one.across, way: -one.way, facing: one.facing ? 0 : Math.PI });
}

/** How much light is left in the picture, from 0 to 1. */
export const lightLeft = ({ turn }) => (turn ? Math.min(1, Math.abs(turn.step - OUT) / DIP) : 1);
