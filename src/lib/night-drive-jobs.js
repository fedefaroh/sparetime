// The twelve jobs of Night Shift, two on each road, and the rules they're judged by. No React.
import { CARS, CAR_LIST } from "./night-drive.js";
import { WIDER, SEG, edgeAt, findRoad } from "./night-drive-roads.js";

const SIX = CAR_LIST.map(({ id }) => id);

/**
 * `from` is where you set off, `allow` the seconds you have, and `cars` the ones that will do. The `calls` are the places to go, in order: `at` is a line
 * you cross, `bay` a lay-by you stop in, and `kerb` a stretch of pavement you stop beside. Metres go on counting past the end of the road, for a second time round.
 * `gentle` means there's glass aboard, and `same` is how many seconds apart the two laps may be.
 */
export const JOBS = Object.freeze([
  { id: "milk", road: "hill", from: 0, start: "The last houses", time: "dawn", weather: "clear", cars: ["parcel"], allow: 175, name: "Milk for three farms", brief: "Three farms, three gates. Stop at each one, then come home.",
    calls: [{ name: "The first farm", bay: [192, 236], side: 1 }, { name: "The top farm", bay: [2240, 2284], side: -1 }, { name: "Farm lane", bay: [3128, 3172], side: 1 }, { name: "The last houses", at: 3400 }] },
  { id: "walkers", road: "hill-back", from: 1950, start: "The top, by the stones", time: "night", weather: "rain", cars: SIX, allow: 75, name: "Caught in the rain", brief: "Two walkers are at the stones, soaked through. Bring them down by the hairpins.",
    calls: [{ name: "The wood", at: 2250 }, { name: "The hairpins", at: 2850 }, { name: "The last houses", at: 3440 }] },
  { id: "train", road: "town", from: 830, start: "The canal bridge", time: "night", weather: "clear", cars: ["cab"], allow: 80, name: "The last train", brief: "Your passenger is at the canal, and the train is at Station Road. Stop at the kerb there.",
    calls: [{ name: "The arcade", at: 1150 }, { name: "The square", at: 1630 }, { name: "Station Road", kerb: [2150, 2200], side: 1 }] },
  { id: "papers", road: "town", from: 0, start: "The square", time: "dawn", weather: "fog", cars: ["wren", "parcel"], allow: 100, name: "Morning papers", brief: "Four bundles for four streets. Stop at the kerb by the lamps.",
    calls: [{ name: "Market Street", kerb: [260, 310], side: 1 }, { name: "Station Road", kerb: [560, 610], side: 1 }, { name: "Mill Lane", kerb: [1060, 1110], side: 1 }, { name: "Long Row", kerb: [1380, 1430], side: 1 }] },
  { id: "bulb", road: "coast", from: 0, start: "The harbour", time: "night", weather: "storm", cars: SIX, allow: 50, gentle: true, unlit: true, name: "A new bulb", brief: "The lighthouse is dark, and the bulb is glass. One hard knock and it’s broken.",
    calls: [{ name: "The cliff road", at: 400 }, { name: "Lighthouse point", bay: [976, 1040], side: -1 }] },
  { id: "catch", road: "coast-back", from: 0, start: "The harbour", time: "late", weather: "clear", cars: SIX, allow: 150, name: "The early catch", brief: "Fish on ice, all the way round to the far side of the harbour. The ice is melting.",
    calls: [{ name: "The pines", at: 1092 }, { name: "The causeway", at: 1732 }, { name: "Lighthouse point", at: 2592 }, { name: "The harbour", at: 3500 }] },
  { id: "ranger", road: "forest", from: 0, start: "The forest gate", time: "night", weather: "fog", cars: ["badger"], allow: 145, name: "The ranger’s round", brief: "Look in at the hide, the cabin and the log pile. You won’t see far.",
    calls: [{ name: "The hide", bay: [448, 500], side: 1 }, { name: "The cabin", bay: [1196, 1252], side: -1 }, { name: "The log pile", bay: [2544, 2592], side: 1 }] },
  { id: "doctor", road: "forest-back", from: 0, start: "The forest gate", time: "night", weather: "snow", cars: ["wren", "badger"], allow: 90, name: "A doctor for the cabin", brief: "Snow on the ground, and the doctor beside you. Stop at the cabin.",
    calls: [{ name: "The stream", at: 502 }, { name: "The switchbacks", at: 1202 }, { name: "The cabin", bay: [1400, 1456], side: 1 }] },
  { id: "mail", road: "airfield", from: 1500, start: "The hangars", time: "night", weather: "rain", cars: ["magpie"], allow: 60, name: "The mail plane", brief: "Its engines are running. Down the long runway, round the far end and through the barrels.",
    calls: [{ name: "The far end", at: 2230 }, { name: "The barrels", at: 2560 }, { name: "The main runway", at: 3000 }] },
  { id: "same", road: "airfield", from: 2830, start: "The main runway", time: "dusk", weather: "clear", cars: SIX, allow: 270, same: 3, name: "Two the same", brief: "New tyres to try. Take a run at the line, then two laps within three seconds of each other.",
    calls: [{ name: "The line", at: 3060 }, { name: "The first lap", at: 6120 }, { name: "The second lap", at: 9180 }] },
  { id: "light", road: "mast", from: 0, start: "The bottom gate", time: "night", weather: "snow", cars: ["wren", "badger", "cab"], allow: 115, unlit: true, name: "The red light’s out", brief: "Up the four turns in the snow, to the lay-by at the foot of the mast.",
    calls: [{ name: "The second turn", at: 800 }, { name: "The fourth turn", at: 1400 }, { name: "The mast", bay: [2060, 2112], side: -1 }] },
  { id: "down", road: "mast", from: 2130, start: "By the mast", time: "late", weather: "rain", cars: ["alderman"], allow: 90, name: "Down before light", brief: "The oldest car, the longest hill and a wet road. Brake early.",
    calls: [{ name: "The shelf", at: 2950 }, { name: "Into the trees", at: 3400 }, { name: "The bottom gate", at: 4340 }] },
]);
export const findJob = (id) => JOBS.find((job) => job.id === id);
/** The one after this, and after the last the first. */
export const jobAfter = (job) => JOBS[(JOBS.indexOf(job) + 1) % JOBS.length];
/** The car you'd take: the one you like, if it'll do for this. */
export const carFor = (job, car) => (job.cars.includes(car) ? car : job.cars[0]);

export const isStop = (call) => call.at === undefined;
const [HALF_A_SECOND, STILL] = [30, 0.4]; // steps, and metres a second
const HARD = 4; // metres a second into something, which breaks glass
const [IN_BAY, AT_KERB] = [4.6, 2]; // how far over, in metres, counts as having pulled in
const startOf = (call) => call.at ?? (call.bay ?? call.kerb)[0];
const endOf = (call) => call.at ?? (call.bay ?? call.kerb)[1];
export const middleOf = (call) => (startOf(call) + endOf(call)) / 2;
/** The road as everybody knows it, whichever way round the job goes. */
export const roadOf = (job) => findRoad(job.road.replace("-back", ""));
export const milesOf = (job) => ((middleOf(job.calls.at(-1)) - job.from) / 1609.3).toFixed(1);

/** The work lamps for one place: { at, set: { segment: [{ kind, out }] } }. One each side of a line, or two on the side you stop. */
export function lampsAt(job, next) {
  const call = job.calls[next];
  if (!call) return null;
  const road = findRoad(job.road);
  const set = {};
  const put = (at, out) => (set[Math.floor((at % road.length) / SEG)] ??= []).push({ kind: "call", out });
  if (!isStop(call)) for (const side of [-1, 1]) put(call.at, side * 5.7);
  else if (call.kerb) for (const at of call.kerb) put(at, call.side * 5.3);
  else call.bay.forEach((at, i) => put(at, call.side * Math.max(5.7, edgeAt(road, (at + (i ? -14 : 14)) % road.length, call.side) - WIDER - 1.6))); // at the back of the lay-by, out of your way
  return { at: middleOf(call), set };
}

/** A job under way. `made` is what you've done of it, [{ name, time }] in ms, and `end` how it went once it's over. */
export const createJob = (job) => ({ job, ticks: 0, next: 0, made: [], waiting: 0, past: false, broken: false, lamps: lampsAt(job, 0), end: null });
export const timeOf = ({ ticks }) => Math.round((ticks * 1000) / 60);
/** ms left, below 0 once you're late. */
export const leftOf = (run) => run.job.allow * 1000 - timeOf(run);
/** How long each part took, from the times you got to each place. */
export const legsOf = (times) => times.map((time, i) => time - (times[i - 1] ?? 0));
/** How far apart the two laps were, in ms. What comes before the first is only the run up to the line. */
export const apartOf = (times) => {
  const [, first, second] = legsOf(times);
  return Math.abs(second - first);
};

/** How far along you are next to a stop. Going right round and coming to it again is as good as backing up. */
const near = (job, call, at) => {
  const { length } = findRoad(job.road);
  if (at < 0 && Math.abs(at + length - middleOf(call)) < 60) return at + length; // got to from behind the start, which you can where there's no edge to the road
  return at - Math.max(0, Math.round((at - middleOf(call)) / length)) * length;
};

/** A sixtieth of a second, once the car has moved. Says what happened: "call", "past", "broken", "end" or null. */
export function stepJob(run, drive) {
  if (run.end || !drive.moved) return null;
  run.ticks += 1;
  const { job } = run;
  const call = job.calls[run.next];
  if (job.gentle && !run.broken && drive.knock > HARD) {
    run.broken = true;
    return "broken";
  }
  if (isStop(call)) {
    const at = near(job, call, drive.at);
    const there = at > startOf(call) - 4 && at < endOf(call) + 4 && drive.across * call.side > (call.bay ? IN_BAY : AT_KERB);
    run.waiting = there && Math.hypot(drive.ahead, drive.side) < STILL ? run.waiting + 1 : 0;
    const past = at > endOf(call) + 6;
    const news = past && !run.past;
    run.past = past;
    if (news) return "past";
    if (run.waiting < HALF_A_SECOND) return null;
  } else if (drive.at < call.at) return null;
  run.made.push({ name: call.name, time: timeOf(run) });
  Object.assign(run, { next: run.next + 1, waiting: 0, past: false });
  run.lamps = lampsAt(job, run.next);
  if (run.next < job.calls.length) return "call";
  const late = leftOf(run) < 0;
  const uneven = Boolean(job.same) && apartOf(run.made.map(({ time }) => time)) > job.same * 1000;
  run.end = { late, broken: run.broken, uneven, good: !late && !run.broken && !uneven };
  return "end";
}

const small = (name) => name.replace(/^The /, "the ");
/** 153000 → "2:33" */
export const clockText = (ms) => {
  const seconds = Math.floor(Math.abs(ms) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const upTo = (ms) => Math.ceil(ms / 1000) * 1000; // with 0.4 of a second left you aren't late yet, so it says a second
export const leftText = (ms) => (ms >= 0 ? `${clockText(upTo(ms))} left` : `${clockText(upTo(-ms))} late`);
const seconds = (ms) => {
  const count = Math.max(1, Math.ceil(Math.abs(ms) / 1000));
  return count < 60 ? `${count} second${count === 1 ? "" : "s"}` : clockText(count * 1000);
};
/** One of the places, as it's written on the job. */
export const callText = (call) => (isStop(call) ? `Stop at ${small(call.name)}` : call.name);
/** What's next, and how far: "Stop at the cabin, 0.4 miles". */
export function nextText(run, drive) {
  const call = run.job.calls[run.next];
  if (!call) return "";
  const what = isStop(call) ? callText(call) : `Next, ${small(call.name)}`;
  const at = near(run.job, call, drive.at);
  const back = (at - endOf(call)) / 1609.3;
  if (run.past) return `${what}, ${back < 0.05 ? "just behind you" : `${back.toFixed(1)} miles back`}`;
  const miles = Math.max(0, startOf(call) - at) / 1609.3;
  return `${what}, ${miles < 0.05 ? "just here" : `${miles.toFixed(1)} miles`}`;
}
/** What it says as you go, after stepJob. `gap` is how you stand next to your best, in words, or null. */
export function newsText(run, what, gap = null) {
  const { job, made } = run;
  if (what === "broken") return "That was the bulb. You can still finish the drive.";
  if (what === "past") return `You’ve gone past ${small(job.calls[run.next].name)}. Back up to the lamps.`;
  if (what !== "call") return null;
  if (job.same) return run.next === 1 ? "Over the line. This lap counts." : `The first lap, ${clockText(legsOf(made.map(({ time }) => time))[1])}. Now the same again.`;
  return `${made.at(-1).name}. ${leftText(job.allow * 1000 - made.at(-1).time)}.${gap ? ` ${gap[0].toUpperCase()}${gap.slice(1)}.` : ""}`;
}

/** How it ended: { title, text }. `paused` means it can't be marked done, and `best` is your best before this, in ms, or null. */
export function endText(run, { paused = false, best = null } = {}) {
  const { job, end } = run;
  const [time, left] = [timeOf(run), leftOf(run)];
  const apart = job.same ? `Your laps were ${(apartOf(run.made.map((each) => each.time)) / 1000).toFixed(1)} seconds apart.` : null;
  if (end.late) return { title: `${seconds(left)} late`, text: `${job.name} isn’t done yet. You had ${clockText(job.allow * 1000)}, and took ${clockText(upTo(time))}.` };
  if (end.broken) return { title: "The bulb broke", text: `You were on time, with ${seconds(left)} to spare. It wants a gentler drive.` };
  if (end.uneven) return { title: "Not quite the same", text: `${apart} It has to be within three.` };
  if (paused) return { title: "Finished", text: "You paused on the way, so this one isn’t marked done." };
  const beside = best === null ? "" : time < best ? ` That’s your best yet, by ${(Math.max(100, best - time) / 1000).toFixed(1)} seconds.` : ` Your best is ${clockText(best)}.`;
  return { title: "On time", text: `${job.name}, in ${clockText(time)}, with ${seconds(left)} to spare.${apart ? ` ${apart}` : ""}${beside}` };
}
/** The places and when you got to each, for under that: [[name, time]]. Two the same is about the laps, so it gives those. */
export const endRows = ({ job, made }) => (job.same ? legsOf(made.map(({ time }) => time)).map((leg, i) => [i ? made[i].name : "Up to the line", clockText(leg)]) : made.map(({ name, time }) => [name, leftText(job.allow * 1000 - time)]));

/** Which cars will do, in words. */
export function carsText({ cars }) {
  if (cars.length === SIX.length) return "Any of the six";
  return cars.map((id, i) => (i ? small(CARS[id].name) : CARS[id].name)).join(", ").replace(/, ([^,]*)$/, " or $1");
}
