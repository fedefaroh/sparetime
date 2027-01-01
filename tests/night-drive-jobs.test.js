// Night Shift: twelve jobs, the rules they're judged by, and what's kept of them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CARS, step, speedOf } from "../src/lib/night-drive.js";
import { drawDrive, sceneOf } from "../src/lib/night-drive-draw.js";
import { unpackDrive } from "../src/lib/night-drive-ghost.js";
import { JOBS, apartOf, callText, carFor, carsText, clockText, createJob, endRows, endText, findJob, isStop, jobAfter, lampsAt, leftOf, leftText, middleOf, newsText, nextText, roadOf, stepJob, timeOf } from "../src/lib/night-drive-jobs.js";
import { Light } from "../src/lib/night-drive-light.js";
import { ROADS, SEG, along, edgeAt, findRoad } from "../src/lib/night-drive-roads.js";
import { addJob, bestDrive, doneCount, isDone, parseShift, shiftText } from "../src/lib/night-drive-shift.js";
import { airOf, isTime, isWeather } from "../src/lib/night-drive-sky.js";
import { createTrip, gapNow, interrupt, othersOf, stepTrip } from "../src/lib/night-drive-trip.js";
import { SAVED_DATA } from "../src/lib/saved-data.js";

const GO = { steer: 0, gas: 1, brake: 0, hand: false };
const starts = (call) => call.at ?? (call.bay ?? call.kerb)[0];

/** Somebody careful, who slows for bends, pulls in where it says and turns the wheel like a key: left, right or not at all. */
function hands({ drive, run }) {
  const road = findRoad(drive.road);
  const call = run.job.calls[run.next];
  const stop = isStop(call);
  const [v, slip] = [Math.max(3, speedOf(drive)), Math.min(1, drive.world.grip)];
  let most = 60;
  for (let on = 0; on < (v * v) / (14 * slip) + 8; on += SEG) most = Math.min(most, Math.sqrt((0.75 * slip * 9.8) / Math.max(Math.abs(along(road, road.bend, drive.at + on)), 0.0008) + 12 * slip * on));
  const gap = starts(call) + (call.bay ? 12 : 22) - drive.at;
  let lane = 1.2;
  if (stop) {
    most = Math.min(most, Math.sqrt(Math.max(0, gap) * 8 * slip) + (gap > 1 ? 1.2 : 0));
    if (gap < (call.bay ? 26 : 60)) lane = call.bay ? call.side * 7 : 2.6;
  }
  const look = v * 0.7 + (stop ? 3 : 0);
  const miss = drive.across - lane + look * Math.sin(drive.facing) - along(road, road.bend, drive.at + look * 0.6) * look * look * 0.5;
  const halt = stop && gap <= 1;
  return { hand: false, steer: Math.abs(miss) < 0.5 ? 0 : -Math.sign(miss), gas: !halt && v < most ? 1 : 0, brake: (halt && drive.ahead > 0.3) || (v > most * 1.1 && drive.ahead > 1) ? 1 : 0 };
}
/** Does a whole job. Returns the trip and everything that was said. */
function doJob(job, more = {}) {
  const trip = createTrip({ mode: "job", job, car: job.cars[0], ...more });
  const said = [];
  for (let i = 0; i < 60 * 400 && trip.time === null; i += 1) {
    const { what } = stepTrip(trip, hands(trip));
    if (what) said.push(what);
  }
  return { trip, said };
}
/** Puts the car somewhere on a job, and lets a sixtieth of a second go by. */
const put = (run, at, more = {}) => stepJob(run, { moved: true, at, across: 1.9, ahead: 10, side: 0, knock: 0, ...more });
const rest = (run, at, across, steps = 31) => Array.from({ length: steps }, () => put(run, at, { across, ahead: 0 })).filter(Boolean);

test("there are twelve jobs, two on every road that comes round, and no two are alike", () => {
  assert.equal(JOBS.length, 12);
  for (const { id, endless } of ROADS) assert.equal(JOBS.filter((job) => roadOf(job).id === id).length, endless ? 0 : 2, id);
  for (const of of [({ id }) => id, ({ name }) => name, ({ brief }) => brief, ({ road, from, calls }) => `${road} ${from} ${calls.length}`]) assert.equal(new Set(JOBS.map(of)).size, 12);
  for (const job of JOBS) {
    assert.ok(isTime(job.time) && isWeather(job.weather), job.id);
    assert.ok(job.cars.length && job.cars.every((id) => CARS[id]), `${job.id} is for the six`);
    assert.ok(job.allow >= 45 && job.allow <= 300, job.id);
    const order = [job.from, ...job.calls.map(middleOf)];
    assert.ok(order.every((at, i) => i === 0 || at > order[i - 1] + 60), `${job.id} goes one way`);
    assert.equal(jobAfter(job), JOBS[(JOBS.indexOf(job) + 1) % 12]);
  }
  assert.ok(new Set(JOBS.map(({ weather }) => weather)).size >= 5 && new Set(JOBS.map(({ time }) => time)).size === 4, "every sort of night");
  for (const id of Object.keys(CARS)) assert.ok(JOBS.some(({ cars }) => cars.includes(id)), `${id} has work`);
});

test("wherever a job stops, there's room to pull in", () => {
  for (const job of JOBS) for (const call of job.calls.filter(isStop)) {
    const road = findRoad(job.road);
    if (call.bay) assert.ok(edgeAt(road, middleOf(call), call.side) > 9, `${job.id}: ${call.name} is a lay-by`);
    else for (const at of call.kerb) assert.equal(road.kinds?.[Math.floor(at / SEG)] ?? "street", "street", `${job.id}: ${call.name}`);
  }
});

for (const half of [0, 1]) test(`a careful driver does every job on time, ${half ? "the last six" : "the first six"}`, () => {
  for (const job of JOBS.slice(half * 6, half * 6 + 6)) {
    const { trip, said } = doJob(job);
    assert.ok(trip.run.end, `${job.id} got there, not ${nextText(trip.run, trip.drive)}`);
    assert.deepEqual(said, [...job.calls.slice(1).map(() => "call"), "end"], job.id);
    assert.ok(trip.run.end.good, `${job.id} ${JSON.stringify(trip.run.end)} ${leftOf(trip.run)}`);
    assert.equal(trip.time, timeOf(trip.run));
    assert.deepEqual(trip.splits, trip.run.made.map(({ time }) => time));
    assert.ok(leftOf(trip.run) < job.allow * 1000 * 0.45, `${job.id} still asks something of you: ${leftOf(trip.run)}`);
  }
});

test("the clock starts when the car does, and a lap round doesn't start it again", () => {
  const trip = createTrip({ mode: "job", job: findJob("same"), car: "wren" });
  assert.deepEqual([trip.drive.at, trip.drive.road, trip.timed, trip.traffic.length], [2830, "airfield", true, 0]);
  for (let i = 0; i < 50; i += 1) stepTrip(trip, { ...GO, gas: 0 });
  assert.equal(timeOf(trip.run), 0);
  stepTrip(trip, GO);
  assert.equal(trip.run.ticks, 1);
  trip.drive.at = 3059.9;
  trip.run.ticks = 600;
  trip.drive.ahead = 20;
  assert.equal(stepTrip(trip, GO).what, "call");
  assert.ok(trip.run.ticks > 600 && trip.time === null);
});

test("places are done in order, at any speed, and never by skipping one or going the wrong way", () => {
  const run = createJob(findJob("train"));
  assert.equal(put(run, 820), null);
  assert.equal(put(run, 1149.9), null);
  assert.equal(put(run, 1152.4, { ahead: 60 }), "call", "however far it went in that sixtieth");
  assert.equal(put(run, 1100), null, "going back over it does nothing");
  assert.equal(put(run, 1153), null);
  assert.equal(run.next, 1);
  // A stop that's been missed holds everything after it.
  const papers = createJob(findJob("papers"));
  assert.equal(put(papers, 330), "past");
  assert.equal(put(papers, 340), null, "said once");
  assert.deepEqual(rest(papers, 580, 2.6), [], "the second street won't do for the first");
  assert.equal(papers.next, 0);
  assert.match(nextText(papers, { at: 330 }), /^Stop at Market Street, just behind you$/);
  assert.match(nextText(papers, { at: 960 }), /^Stop at Market Street, 0\.4 miles back$/);
  assert.deepEqual(rest(papers, 300, 2.6), ["call"], "back up, and it counts");
});

test("a stop is a stop: on the right side, off the road, and still for half a second", () => {
  const fresh = () => createJob(findJob("milk"));
  assert.deepEqual(rest(fresh(), 210, 5), ["call"]);
  assert.deepEqual(rest(fresh(), 210, 1.9), [], "in the road");
  assert.deepEqual(rest(fresh(), 210, -5), [], "on the wrong side");
  assert.deepEqual(rest(fresh(), 210, 5, 29), [], "too short");
  assert.deepEqual(rest(fresh(), 170, 5), [], "too soon");
  const rolling = fresh();
  for (let i = 0; i < 90; i += 1) assert.equal(put(rolling, 200 + i / 10, { across: 5, ahead: 2 }), null);
  const sliding = fresh();
  for (let i = 0; i < 90; i += 1) assert.equal(put(sliding, 210, { across: 5, ahead: 0, side: 3 }), null);
});

test("going all the way round to a stop you missed is as good as backing up", () => {
  const job = findJob("ranger");
  const run = createJob(job);
  const { length } = findRoad("forest");
  put(run, 520);
  assert.deepEqual(rest(run, 470 + length, 5), ["call"]);
});

test("late still finishes, and says so", () => {
  const job = findJob("doctor");
  const run = createJob(job);
  put(run, 510);
  put(run, 1210);
  run.ticks = 60 * 110;
  assert.deepEqual(rest(run, 1430, 5), ["end"]);
  assert.deepEqual([run.end.late, run.end.good], [true, false]);
  assert.deepEqual(endText(run), { title: "21 seconds late", text: "A doctor for the cabin isn’t done yet. You had 1:30, and took 1:51." });
  assert.equal(put(run, 1500), null, "and then it's over");
  assert.match(leftText(leftOf(run)), /^0:21 late$/);
});

test("knocks cost nothing on the clock, except that a hard one breaks the bulb", () => {
  const [bulb, milk] = [createJob(findJob("bulb")), createJob(findJob("milk"))];
  assert.equal(put(bulb, 50, { knock: 3 }), null, "a scrape is all right");
  assert.equal(put(bulb, 60, { knock: 9 }), "broken");
  assert.equal(put(bulb, 70, { knock: 9 }), null, "it only breaks once");
  assert.equal(put(milk, 50, { knock: 9 }), null);
  assert.deepEqual([bulb.ticks, milk.ticks], [3, 1]);
  put(bulb, 410);
  assert.deepEqual(rest(bulb, 1000, -5), ["end"]);
  assert.equal(bulb.end.good, false);
  assert.equal(endText(bulb).title, "The bulb broke");
});

test("two the same is judged by the laps, not by the run up to them", () => {
  const go = (second) => {
    const run = createJob(findJob("same"));
    for (const [at, seconds] of [[3061, 12], [6121, 100], [9181, second]]) {
      run.ticks = seconds * 60 - 1;
      put(run, at);
    }
    return run;
  };
  const [even, uneven] = [go(190.5), go(196)];
  assert.deepEqual([even.end.good, uneven.end.good, uneven.end.uneven], [true, false, true]);
  assert.ok(Math.abs(apartOf(even.made.map(({ time }) => time)) - 2500) < 40);
  assert.equal(endText(uneven).text, "Your laps were 8.0 seconds apart. It has to be within three.");
  assert.deepEqual(endRows(even), [["Up to the line", "0:12"], ["The first lap", "1:28"], ["The second lap", "1:30"]]);
  assert.equal(newsText({ ...even, next: 1 }, "call"), "Over the line. This lap counts.");
});

test("only the next place is lit: one lamp each side of a line, two beside a stop", () => {
  for (const job of JOBS) {
    const run = createJob(job);
    assert.deepEqual(run.lamps, lampsAt(job, 0));
    job.calls.forEach((call, i) => {
      const { set, at } = lampsAt(job, i);
      const lamps = Object.values(set).flat();
      const { count } = findRoad(job.road);
      assert.ok(Object.keys(set).every((k) => Number(k) >= 0 && Number(k) < count), job.id);
      assert.equal(at, middleOf(call));
      assert.equal(lamps.length, 2);
      const sides = lamps.map(({ out }) => Math.sign(out));
      assert.deepEqual(sides, isStop(call) ? [call.side, call.side] : [-1, 1], `${job.id} ${call.name}`);
      assert.ok(lamps.every(({ out }) => Math.abs(out) > 5), "off the road");
    });
    assert.equal(lampsAt(job, job.calls.length), null);
  }
  assert.ok(Object.isFrozen(findRoad("hill")), "the road itself is left alone");
});

test("pausing or leaving means a job can be finished but isn't done", () => {
  const trip = createTrip({ mode: "job", job: findJob("train"), car: "cab" });
  interrupt(trip);
  assert.equal(trip.paused, false, "not before you've set off");
  stepTrip(trip, GO);
  interrupt(trip);
  assert.equal(trip.paused, true);
  const { trip: over } = doJob(findJob("train"));
  assert.deepEqual(endText(over.run, { paused: true }), { title: "Finished", text: "You paused on the way, so this one isn’t marked done." });
  assert.match(endText(over.run).text, /^The last train, in 1:\d\d, with \d+ seconds? to spare\.$/);
  assert.match(endText(over.run, { best: 200_000 }).text, /That’s your best yet, by \d+\.\d seconds\.$/);
  assert.match(endText(over.run, { best: 30_000 }).text, /Your best is 0:30\.$/);
});

test("your best at a job drives with you, all the way, even past the end of the road", () => {
  const job = findJob("same");
  const { trip } = doJob(job);
  const shift = addJob(parseShift(null), "same", { good: true, time: trip.time, times: trip.splits, car: "wren", notes: trip.recorder.notes });
  const best = bestDrive(parseShift(shiftText(shift)).jobs.same);
  assert.deepEqual([best.time, best.splits, best.car], [trip.time, trip.splits, "wren"]);
  const again = createTrip({ mode: "job", job, car: "cab", rivals: [best], best });
  const seen = new Set();
  for (let i = 0; i < 60 * 200; i += 1) {
    stepTrip(again, hands(again));
    if (again.time !== null) break;
    const [other] = othersOf(again);
    if (other) seen.add(Math.floor(other.at / findRoad("airfield").length));
  }
  assert.ok(seen.has(2), "it's there on the second lap");
  assert.ok(Number.isFinite(gapNow({ ...again, drive: { ...again.drive, at: 5000 } })));
});

test("a job that's done stays done, and only a better time takes its place", () => {
  const notes = [[0, 1.9, 0], [3, 1.9, 0]];
  const go = (time, more = {}) => ({ good: true, late: false, time, times: [time - 2000, time - 1000, time], car: "cab", notes, ...more });
  let shift = parseShift(null);
  assert.deepEqual([shift.on, shift.beside, doneCount(shift)], ["milk", false, 0]);
  shift = addJob(shift, "train", go(82_000, { good: false, late: true }));
  assert.deepEqual([shift.jobs.train, isDone(shift.jobs.train), doneCount(shift)], [{ late: true }, false, 0]);
  shift = addJob(shift, "train", go(70_000));
  assert.deepEqual([shift.jobs.train.time, doneCount(shift)], [70_000, 1]);
  assert.equal(addJob(shift, "train", go(71_000)), shift);
  assert.equal(addJob(shift, "train", go(90_000, { good: false, late: true })), shift);
  shift = addJob(shift, "train", go(65_000));
  assert.equal(shift.jobs.train.time, 65_000);
  assert.deepEqual(parseShift(shiftText(shift)), shift);
  assert.ok(unpackDrive(shift.jobs.train.drive));
  // A drive too long to remember still counts.
  assert.deepEqual([bestDrive({ time: 9, times: null, car: "cab", drive: null }), bestDrive(undefined), bestDrive({ late: true })], [null, null, null]);
});

test("damage to what's kept is put right, one job at a time", () => {
  const none = parseShift(null);
  for (const bad of ["{", "7", "null", '{"version":9,"on":"train"}', '{"version":1,"on":"toString","jobs":7}']) assert.deepEqual(parseShift(bad), none, bad);
  const { on, beside, jobs } = parseShift(JSON.stringify({ version: 1, on: "bulb", beside: true, jobs: { train: { time: 70_000, times: [3, 2, 70_000], car: "cab", drive: 7 }, mail: { time: 50_000, car: "wren" }, papers: { time: 999_999, car: "wren" }, milk: 7, bulb: { late: "x" }, moon: { time: 5, car: "wren" } } }));
  assert.deepEqual([on, beside, jobs], ["bulb", true, { train: { time: 70_000, times: null, car: "cab", drive: null }, bulb: { late: false } }], "the wrong car, or longer than there was, was never done");
  assert.ok(SAVED_DATA["night-drive"].keys.includes("sparetime.night-drive.shift"), "backed up, and deleted with the rest");
});

test("the words read properly", () => {
  for (const job of JOBS) {
    for (const call of job.calls) assert.doesNotMatch(callText(call), /Stop at The /);
    assert.doesNotMatch(carsText(job), /undefined/);
    assert.doesNotMatch(`${job.name} ${job.brief}`, /—|!/);
  }
  assert.deepEqual([carsText(findJob("papers")), carsText(findJob("light")), carsText(findJob("bulb"))], ["The Wren or the Parcel", "The Wren, the Badger or the Night Cab", "Any of the six"]);
  assert.deepEqual([clockText(153_000), leftText(400), leftText(-400), leftText(61_000)], ["2:33", "0:01 left", "0:01 late", "1:01 left"]);
  assert.deepEqual([carFor(findJob("papers"), "parcel"), carFor(findJob("papers"), "magpie")], ["parcel", "wren"]);
  const run = createJob(findJob("train"));
  assert.equal(nextText(run, { at: 830 }), "Next, the arcade, 0.2 miles");
  put(run, 1150);
  run.made[0].time = 18_000;
  assert.equal(newsText(run, "call", "0.4 ahead of your best"), "The arcade. 1:02 left. 0.4 ahead of your best.");
});

test("no job moves the car or the road any differently from the rest of Night Drive", () => {
  const job = findJob("down");
  const trip = createTrip({ mode: "job", job, car: "alderman" });
  const free = createTrip({ mode: "free", road: "mast", car: "alderman", at: job.from, time: job.time, weather: job.weather, rules: { traffic: "none", grip: "usual", gravity: "usual" } });
  for (let i = 0; i < 600; i += 1) {
    stepTrip(trip, GO);
    step(free.drive, GO);
  }
  assert.deepEqual([trip.drive.at, trip.drive.across, trip.drive.ahead], [free.drive.at, free.drive.across, free.drive.ahead]);
});

test("the times from before there were jobs are kept, and can still be read", () => {
  const read = (path) => readFileSync(new URL(`../src/components/sparetime/${path}`, import.meta.url), "utf8");
  const times = read("nightdrive/Times.jsx");
  for (const kept of ["Laps from before", "timesOn(drives, road)", "bestParts", "attempts"]) assert.ok(times.includes(kept), kept);
  const program = read("programs/NightDriveProgram.jsx");
  assert.doesNotMatch(program, /writeStoredString\((NIGHT_DRIVE_ATTEMPTS_KEY|NIGHT_DRIVE_GHOSTS_KEY)/, "nothing writes over them");
  for (const key of ["sparetime.night-drive", "sparetime.night-drive.ghosts", "sparetime.night-drive.attempts"]) assert.ok(SAVED_DATA["night-drive"].keys.includes(key), key);
});

test("the lamps are drawn in the road for the job, and nowhere else", () => {
  for (const [id, next, back] of [["train", 2, 12], ["ranger", 1, 24], ["light", 0, 40]]) {
    const job = findJob(id);
    const { drive, camera } = sceneOf(job.road, job.cars[0], starts(job.calls[next]) - back, airOf(job.time, job.weather));
    const [without, withThem] = [null, lampsAt(job, next)].map((call) => {
      const picture = new Light(320, 180);
      drawDrive(picture, drive, camera, { still: true, call });
      return picture.level.slice();
    });
    assert.ok(withThem.filter((level, i) => level > without[i] + 0.2).length > 60, id);
    assert.ok(!Object.values(findRoad(job.road).landmarks).flat().some(({ kind }) => kind === "call"));
  }
});
