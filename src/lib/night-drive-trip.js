// One time out in the car: round against the clock or your friends, or wherever you like in Just Drive. No React.
import { createDrive, step } from "./night-drive.js";
import { createRecorder, ghostAt, record, secondsTo } from "./night-drive-ghost.js";
import { findRoad } from "./night-drive-roads.js";
import { trafficOf, worldOf } from "./night-drive-sky.js";
import { createTraffic, seeTraffic, stepTraffic } from "./night-drive-traffic.js";

/**
 * `mode` is "clock", "friends" or "free". `car` is one of the six, or in Just Drive one from the Garage. `at` is where it sets off from; the clock always starts at the start.
 * `rivals` are remembered drives, [{ name, who, car, time, splits, notes }], and the first is the one to beat.
 * `rules` are Just Drive's: { grip, gravity, traffic }.
 */
export function createTrip({ mode, road = "hill", car: chosen, at = 0, weather = "rain", best = null, rivals = [], rules = {} }) {
  const timed = mode !== "free";
  const from = timed ? 0 : at;
  const car = timed && typeof chosen !== "string" ? "wren" : chosen; // built cars are only for Just Drive
  return {
    mode, timed, best: timed ? best : null, rivals: timed ? rivals : [],
    drive: createDrive(road, car, from, worldOf(weather, timed ? {} : rules)),
    traffic: timed ? [] : createTraffic(road, trafficOf(rules.traffic), from),
    recorder: timed ? createRecorder() : null, splits: [], time: null, topSpeed: 0,
  };
}
/** Just Drive: the weather or the rules change while you're out. */
export function changeWorld(trip, weather, rules) {
  trip.drive.world = worldOf(weather, rules);
  const count = trafficOf(rules.traffic);
  if (trip.traffic.length !== count) trip.traffic = createTraffic(trip.drive.road, count, trip.drive.at);
}

/** One sixtieth of a second. Returns { round, passed: { metres, time, gap } or null }; `gap` is null with nothing to compare. */
export function stepTrip(trip, input) {
  const { drive, recorder, splits } = trip;
  if (trip.time !== null) return { round: false, passed: null };
  if (recorder && (drive.moved || input.gas || input.brake)) record(recorder, drive);
  const round = step(drive, input);
  if (drive.moved && trip.traffic.length) stepTraffic(trip.traffic, drive);
  trip.topSpeed = Math.max(trip.topSpeed, Math.hypot(drive.ahead, drive.side));
  if (!trip.timed) return { round, passed: null };
  if (round) trip.time = drive.last;
  const metres = findRoad(drive.road).checks[splits.length];
  if (round || metres === undefined || drive.at < metres) return { round, passed: null };
  const time = Math.round(drive.time * 1000);
  splits.push(time);
  const before = toBeat(trip)?.splits?.[splits.length - 1];
  return { round, passed: { metres, time, gap: before === undefined ? null : time - before } };
}

/** Every other car there is to draw at this moment. */
export function othersOf({ rivals, traffic, drive }) {
  const remembered = rivals.flatMap(({ name, car, notes }) => {
    const spot = ghostAt(notes, drive.time);
    return spot ? [{ ...spot, car, name, faint: true }] : [];
  });
  return [...remembered, ...seeTraffic(traffic, drive)];
}
/** Who a time is measured against: { time, splits, who }, or null. */
export const toBeat = ({ rivals, best }) => (rivals[0] ? { ...rivals[0], who: rivals[0].who ?? rivals[0].name } : best && { ...best, who: "your best" });
/** How many ms behind the one to beat you are here (less than 0 is ahead), or null. */
export function gapNow({ rivals, drive }) {
  const then = rivals.length && drive.moved ? secondsTo(rivals[0].notes, drive.at) : null;
  return then === null ? null : (drive.time - then) * 1000;
}
