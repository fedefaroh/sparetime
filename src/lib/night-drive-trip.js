// One time out in the car: a job on Night Shift, round against the clock or your friends, or wherever you like in Just Drive. No React.
import { createDrive, step } from "./night-drive.js";
import { createRecorder, ghostAt, record, secondsTo } from "./night-drive-ghost.js";
import { createJob, stepJob, timeOf } from "./night-drive-jobs.js";
import { findRoad } from "./night-drive-roads.js";
import { hourOf, later, trafficOf, worldOf } from "./night-drive-sky.js";
import { createTraffic, seeTraffic, stepTraffic } from "./night-drive-traffic.js";
import { askTurn, cameRound, stepTurn } from "./night-drive-turn.js";

/**
 * `mode` is "job", "clock", "friends" or "free". A `job` brings its own road, start and sky. `car` is one of the six, or in Just Drive one from the Garage. `at` is where it sets off from; the clock always starts at the start.
 * `rivals` are remembered drives, [{ name, who, car, time, splits, notes }], and the first is the one to beat.
 * `parts` are your best times for the road's three parts, or null, for the clock.
 * `time` is how late it is, one of the four. `rules` are Just Drive's: { grip, gravity, traffic, passing }.
 */
export function createTrip({ mode, road = "hill", car: chosen, at = 0, time = "night", weather = "rain", best = null, parts = null, rivals = [], rules = {}, job = null }) {
  if (job) ({ road, time, weather } = job);
  const timed = mode !== "free";
  const from = job ? job.from : timed ? 0 : at;
  const car = timed && typeof chosen !== "string" ? "wren" : chosen; // built cars are only for Just Drive
  return {
    mode, timed, hour: hourOf(time), best: timed ? best : null, rivals: timed ? rivals : [],
    drive: createDrive(road, car, from, worldOf(weather, timed ? {} : rules)),
    traffic: timed ? [] : createTraffic(road, trafficOf(rules.traffic), from),
    recorder: timed ? createRecorder() : null, splits: [], time: null, topSpeed: 0,
    parts: mode === "clock" ? parts : null, paused: false, // stopped the clock on the way, so it can't be a best
    run: job ? createJob(job) : null,
  };
}
/** The drive was paused, or left. Against the clock that means it can't set a best time, once you've set off; you can still finish it. */
export function interrupt(trip) {
  if ((trip.mode === "clock" || trip.mode === "job") && trip.drive.moved && trip.time === null) trip.paused = true;
}
/** Just Drive: the weather or the rules change while you're out. */
export function changeWorld(trip, weather, rules) {
  trip.drive.world = worldOf(weather, rules);
  const count = trafficOf(rules.traffic);
  if (trip.traffic.length !== count) trip.traffic = createTraffic(trip.drive.road, count, trip.drive.at);
}

/** Just Drive: a sixtieth of a second of the night goes by, if you've let it. The hour you chose before setting off stays chosen. */
export function passTime(trip, rules) {
  if (!trip.timed && rules.passing && trip.drive.moved) trip.hour = later(trip.hour);
}

function partDone({ drive, splits, parts }) {
  const { at, names } = findRoad(drive.road).parts;
  const which = at.indexOf(splits.length - 1);
  if (which < 0) return null;
  const time = splits.at(-1) - (which ? splits[at[which - 1]] : 0);
  return { name: names[which], time, gap: parts ? time - parts[which] : null };
}

/** One sixtieth of a second. Returns { round, passed: { metres, time, gap, part } or null }; `gap` is null with nothing to compare. `part` is
 * the part of the road that ended here, { name, time, gap } next to your best there, or null. On a job there's only `what` happened: see stepJob. */
export function stepTrip(trip, input) {
  const { drive, recorder, splits } = trip;
  if (trip.time !== null) return { round: false, passed: null };
  if (!trip.timed) askTurn(drive, input); // Night Shift keeps to one way round
  if (drive.turn) {
    stepTurn(drive, trip.traffic);
    if (trip.traffic.length) stepTraffic(trip.traffic, drive);
    return { round: false, passed: null };
  }
  if (recorder && (drive.moved || input.gas || input.brake)) record(recorder, drive);
  const round = step(drive, input);
  if (!trip.timed) cameRound(drive, trip.traffic);
  if (drive.moved && trip.traffic.length) stepTraffic(trip.traffic, drive);
  if (trip.run) {
    const what = stepJob(trip.run, drive);
    if (what === "end") trip.time = timeOf(trip.run);
    if (what === "call" || what === "end") splits.push(trip.run.made.at(-1).time);
    return { round: false, passed: null, what };
  }
  trip.topSpeed = Math.max(trip.topSpeed, Math.hypot(drive.ahead, drive.side));
  if (!trip.timed) return { round, passed: null };
  if (round) trip.time = drive.last;
  const metres = findRoad(drive.road).checks[splits.length];
  if (round || metres === undefined || drive.at < metres) return { round, passed: null };
  const time = Math.round(drive.time * 1000);
  splits.push(time);
  const before = toBeat(trip)?.splits?.[splits.length - 1];
  return { round, passed: { metres, time, gap: before === undefined ? null : time - before, part: partDone(trip) } };
}

/** Seconds on the clock. A job's goes on past the end of the road. */
const onClock = ({ run, drive }) => (run ? timeOf(run) / 1000 : drive.time);
/** Every other car there is to draw at this moment. */
export function othersOf(trip) {
  const { rivals, traffic, drive } = trip;
  const remembered = rivals.flatMap(({ name, car, notes }) => {
    const spot = ghostAt(notes, onClock(trip));
    return spot ? [{ ...spot, car, name, faint: true }] : [];
  });
  return [...remembered, ...seeTraffic(traffic, drive)];
}
/** Who a time is measured against: { time, splits, who }, or null. */
export const toBeat = ({ rivals, best }) => (rivals[0] ? { ...rivals[0], who: rivals[0].who ?? rivals[0].name } : best && { ...best, who: "your best" });
/** How many ms behind the one to beat you are here (less than 0 is ahead), or null. */
export function gapNow(trip) {
  const { rivals, drive } = trip;
  const then = rivals.length && drive.moved ? secondsTo(rivals[0].notes, drive.at) : null;
  return then === null ? null : (onClock(trip) - then) * 1000;
}
