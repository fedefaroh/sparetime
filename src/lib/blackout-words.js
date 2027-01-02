// Everything Blackout writes over the picture, read off the night as it goes. No React.
import { PART, fitWords, goesOn } from "./blackout-finds.js";
import { BOARDS } from "./blackout-ways.js";
import { HOURS, close, leftOf } from "./blackout-dead.js";
import { countOf, othersLeft } from "./blackout-everybody.js";
import { BACK } from "./blackout-teams.js";
import { printedOn } from "./gamepad.js";
import { DARK, GUNS, MAPS, fitted, gunOf, held, hourOf } from "./blackout-rules.js";

/** What time it is, to the nearest five minutes gone. */
export function clockOf(w) {
  const hour = hourOf(w);
  return `${Math.floor(hour) || 12}:${String(Math.floor(((hour % 1) * 60) / 5) * 5).padStart(2, "0")}`;
}
const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
export const secondsLeft = (w) => Math.max(0, Math.ceil(DARK - w.time + w.offAt));

/** What there is to do. */
export function taskOf(w) {
  if (w.back) return "";
  if (w.yard) return "Nobody here shoots back. Try whatever you like.";
  if (w.sides) {
    if (w.state === "down") return `You’re down. Back in ${Math.max(1, Math.ceil(BACK - w.downFor))}.`;
    return bigOf(w)?.text ?? `First side to ${w.firstTo} wins.${w.crew.some((e) => e.ours) ? " Stay with the others." : ""}`;
  }
  if (w.all) {
    const left = othersLeft(w);
    return left === 1 ? shownOne(w) ? "One left. The strip shows where." : "Just you and one other. Find them first." : left ? `${countOf(left)} others. Be the last one up.` : "That’s everybody.";
  }
  if (w.hours) {
    const { phase, n } = w.hours;
    const left = leftOf(w);
    if (w.power) return "They can’t face the light. It won’t last.";
    if (phase === "quiet") return n ? `Quiet until ${HOURS[n].toLowerCase()}. ${w.hours.find?.got === false ? "Somebody’s lit a lantern in one of the shops." : "Fill your pockets, and board up."}` : "They come out at midnight. Board up, and last until six.";
    if (w.crew.some((e) => e.kind === "smith" && !e.dead)) return "The smith’s up. Boards won’t hold them, so keep moving.";
    return left > 3 ? `${HOURS[n]}. Here they come.` : "Only a few left. The strip shows where.";
  }
  if (w.pump) {
    const { on, started, full, stage } = w.pump;
    if (full >= 1) return "It’s up to pressure. Throw the switch.";
    if (started && !on) return "The pump’s stopped. Start it again.";
    if (started) return ["Keep them off the pump.", "The first rows are lit. Keep them off the pump.", "Half the orchard’s lit. Keep them off the pump.", "Nearly there. Keep them off the pump."][stage];
    return w.z < w.place.words.nearAt ? w.place.words.near : w.place.words.go;
  }
  if (w.search) {
    const { got, open, read, seen, room } = w.search, left = roomsLeft(w);
    if (open) return "It’s unlocked. The switch is on the back wall.";
    if (got) return "You’ve got the key. Get to the boiler room.";
    if (seen.includes(room)) return `There it is, in room ${room}. Take the key.`;
    if (!read) return "The boiler room’s locked. The book on the front desk says where the key is.";
    return left.length > 1 ? `The key’s in a wardrobe in room ${left.slice(0, -1).join(", ")} or ${left.at(-1)}.` : `It has to be room ${left[0]}.`;
  }
  if (w.sweep) {
    if (w.sweep.got) return "The light’s on you. Get behind something.";
    if (w.z < w.place.words.nearAt) return w.place.words.near;
    return w.sweep.on ? w.place.words.go : "The light’s out, and they all know. Get to the control tower.";
  }
  if (w.mend) {
    const left = w.mend.breaks.filter((b) => !b.done), { next } = w.mend;
    if (!left.length) return w.place.words.near;
    if (next?.passed) return "You’ve passed a break. It’s back down the line.";
    if (next) return "There’s the wire, on the ground. Mend it at the pole.";
    return left.length === 3 ? w.place.words.go : `${left.length === 2 ? "Two breaks" : "One break"} left. Follow the line.`;
  }
  if (w.raise) {
    const { n, on, started, tripped } = w.raise;
    if (tripped) return "They’ve pulled a cable. Throw the switch again.";
    if (on) return ["The first stretch is coming up. Keep them off the cables.", "The second’s coming up. Keep them off the cables.", "The last stretch. Keep them off the cables."][n];
    if (n) return ["One’s lit. The next switch is on the landing above.", "Two are lit. The next switch is on the landing above.", "All three are lit. The last switch is at the top."][n - 1];
    return started ? "Go back up, and throw the first switch again." : w.z < w.place.words.nearAt ? w.place.words.near : w.place.words.go;
  }
  if (w.fuse) {
    if (w.power) return "They’re all coming. Get back down the street.";
    if (!w.fuse.got) return "Find the fuse. It’s in a shop with a light on.";
    return w.z < w.place.words.nearAt ? "The switch is against the far wall." : "Take the fuse to the yard at the top.";
  }
  if (!w.morning) return w.z < w.place.words.nearAt ? w.place.words.near : w.place.words.go;
  if (w.state === "down") return "You’re down. Getting up…";
  return w.power ? `${clockOf(w)}. Keep the lights on until six.` : `The power’s off. ${secondsLeft(w)} seconds to put it back.`;
}

/** The rooms in the book that you haven't looked in. Once you've found it, only that one. */
const roomsLeft = ({ search: { maybe, seen, room } }) => (seen.includes(room) ? [room] : maybe.filter((n) => !seen.includes(n)));

/** What should be stopped for, if there's been anything. Everything else that happens goes on the list. */
const bigOf = (w) => w.news.findLast((n) => n.big);
/** What brings that line back in a match: one side nearly having it, or there being only one of them left. */
export const freshOf = (w) => `${bigOf(w)?.text ?? ""}${w.all && shownOne(w) ? " one" : ""}`;
/** The same line as a few big words and the rest of it. */
export function headOf(task) { const [, head, rest] = /^(.+?[.!?…])(?: (.+))?$/.exec(task) ?? [null, task]; return [head.replace(/\.$/, ""), rest ?? ""]; }
const LISTED = 4, SHOUTED = 3.5;
/** The last few things to happen, oldest first: who got whom as { by, gun, of, mine }, and anything else, or anything shouted, as { who, text }. */
export function listOf(w) {
  const shouts = w.says.filter((one) => w.time - one.at < SHOUTED).map(({ at, who, text }) => ({ at, who: w.sides ? who.name : "", text: `“${text}”` }));
  return [...(w.news ?? []).filter((n) => !n.big).map(({ at, text, by, of, gun, mine }) => (by ? { at, by, of, gun, mine } : { at, text })), ...shouts].sort((a, b) => a.at - b.at).slice(-LISTED);
}
/** Where whatever you could use is, so that what to press is written on it. Nothing if it's a zombie, who won't hold still, or it hasn't a place. */
export function spotOf(w) {
  const { SWITCH } = w.place;
  if (w.back || w.state !== "play" || (w.hours && close(w).length)) return null;
  if (boards(w)) { const { x, z, way } = w.boarding; return { x, y: way.y0 ? 1.5 : 1.25, z }; }
  if (w.part) return { x: w.part.x, y: w.part.y + 0.1, z: w.part.z };
  if (w.box) return { x: w.box.x, y: w.box.y + 0.3, z: w.box.z };
  if (w.hours && w.atSwitch && !w.power) return { x: SWITCH.x, y: SWITCH.y, z: SWITCH.z };
  if (w.behind) return { x: w.behind.x, y: (w.behind.y ?? 0) + 1.2, z: w.behind.z };
  if (w.time - (w.stuck ?? -9) < 1.6 && w.stuckOn !== undefined) { const d = w.place.doors[w.stuckOn]; return { x: d.x, y: w.eye - 0.5, z: d.z }; }
  if (w.atSwitch && !w.power) return { x: SWITCH.x, y: SWITCH.y, z: SWITCH.z };
  return w.near ? { x: w.near.x, y: w.near.y, z: w.near.z } : null;
}
/** Whether the strip gives the last of them away. If it was only ever the two of you, you have to look first. */
const shownOne = (w) => othersLeft(w) === 1 && (w.all > 1 || w.time > 45);

/** What can't wait. It takes the place of the job, under the strip. */
export function warnOf(w) {
  if (w.back || w.state === "down") return "";
  if (w.pulling) return w.raise ? "Somebody’s at a cable!" : w.pump ? "Somebody’s at the pump!" : "Somebody’s at the switch!";
  return w.sweep?.near ? "The light’s coming" : "";
}
/** What the gun in your hands wants, which is written over it. */
export function gunSays(w, touching) {
  if (w.back || w.state === "down") return "";
  if (w.reload) return "Reloading";
  const { ammo, spare } = held(w);
  if (spare === 0 && !ammo) return w.guns[1 - w.slot].ammo + w.guns[1 - w.slot].spare ? `Nothing left in it. ${touching ? "Swap" : "Q"} for the other` : "Nothing left. Find a box";
  if (ammo <= gunOf(w).mag * 0.25 && spare !== 0) return touching ? "Press Reload" : "R to reload";
  return "";
}
const noTorch = (w) => Boolean((w.place.rooms && !w.torched && !w.near && !w.hours && Math.abs(w.x) > 9.6 && w.z < -6 && w.z > -62 && w.shine < 0.05) || w.place.unlit && !w.torched && !w.near && (w.place.unlit === true ? w.shine < 0.06 : w.shine < w.place.unlit && w.time < 25));
/** Whether it's dark enough that you'd want your torch, and you haven't found it yet. */
export const wantsTorch = (w) => !w.back && w.state !== "down" && noTorch(w);
/** One of these lines as something to press: "Hold E to mend the wire" is { hold, keys: "E", words: "Mend the wire" }. Any other is only words. */
export function actionOf(line) {
  const said = /^(?:Nothing left in it\. )?(Hold )?(E|Use|R|Q|Swap|F) (?:to|for) (.+)$/.exec(line);
  if (!said) return { hold: false, keys: "", words: line };
  const [, hold, keys, does] = said;
  return { hold: Boolean(hold), keys, words: does === "the other" ? "Nothing left" : does[0].toUpperCase() + does.slice(1) };
}
/** What a controller's buttons do here, as the keys that do the same. One of them uses whatever's there, and loads the gun when nothing is. */
const ON_PAD = { E: "x", R: "x", Q: "y", F: "rb", G: "lb" };
/** A key as it is on the controller in your hands, `kind`, or as it is if there isn't one. */
export const capOn = (kind, key) => (kind ? printedOn(kind, ON_PAD[key] ?? key) : key);
/** The same in a whole line, for anybody having it read to them. */
export const readOn = (kind, line) => { const { hold, keys, words } = actionOf(line); return kind && keys ? `${hold ? "Hold " : ""}${capOn(kind, keys)}: ${words}` : line; };
/** Whether that one button would use something now, and not load your gun. */
export const usesHere = (w) => Boolean(w.pulling || actionOf(nearOf(w)).keys === "E" || ((w.near || w.box) && held(w).spare === 0));
/** What you could do with whatever's in front of you, and nothing about your gun or your torch, which have places of their own. */
export function hereOf(w, touching) {
  if (warnOf(w)) return "";
  const line = nearOf(w, touching);
  return line === gunSays(w, touching) || /torch/i.test(line) ? "" : line;
}
/** Something that's filling up while you keep them off it: { name, full }. */
export function risingOf(w) {
  if (w.back) return null;
  if (w.pump?.started && w.pump.full < 1) return { name: "Pressure", full: w.pump.full };
  if (w.raise?.started && w.raise.n < 3 && (w.raise.on || w.raise.tripped)) return { name: ["First stretch", "Second stretch", "Last stretch"][w.raise.n], full: w.raise.full };
  return null;
}

/** What there is to do about the way in that's in front of you: "nail", "run" if it's boarded right up, or nothing. */
const boards = (w) => (!w.boarding ? "" : w.boarding.on.up < BOARDS ? "nail" : w.near || w.box ? "" : "run");
/** What you could do right here. `use` and `load` are what to press. */
export function nearOf(w, touching) {
  if (w.back || w.state === "down") return "";
  const use = touching ? "Hold Use" : "Hold E", gun = gunSays(w, touching);
  if (w.hours && close(w).length) return `${touching ? "Use" : "E"} to push them off`;
  if (boards(w) && !(gun && boards(w) === "run")) return boards(w) === "nail" ? w.nailing ? "Nailing it up…" : `${use} to ${w.boarding.on.up ? "put up another board" : "board it up"}` : "Run at it to get through";
  if (w.part) return goesOn(w, w.part) ? `${touching ? "Use" : "E"} to fit a ${PART[w.part.part]}` : `That won’t go on the ${GUNS[held(w).kind].name.toLowerCase()}`;
  if (w.box) return `${touching ? "Use" : "E"} to fill your pockets`;
  if (w.hours && w.atSwitch && !w.power) return w.hours.ready ? w.use > 0 ? "Every light there is…" : `${use} to put every light on` : "Too hot to throw again until it strikes";
  if (w.pulling) return warnOf(w);
  if (w.behind) return `${touching ? "Use" : "E"} to take them down quietly`;
  if (w.time - (w.stuck ?? -9) < 1.6) return touching ? "Locked. Run at it, or shoot the lock" : "Locked. Run at it, or shoot the lock off";
  if (w.byFuse) return `${touching ? "Use" : "E"} to take the fuse`;
  if (w.search) {
    const { byBook, byRoom, byKey, byLock, got, open, bare, bareAt } = w.search;
    if (byBook) return `${touching ? "Use" : "E"} to read the book`;
    if (byKey) return `${touching ? "Use" : "E"} to take the key`;
    if (byRoom) return w.use > 0 ? "Looking…" : `${use} to look in the wardrobe`;
    if (byLock) return !got ? "Locked. The key’s in one of the rooms" : w.use > 0 ? "Unlocking it…" : `${use} to unlock it`;
    if (w.time - bareAt < 2.2) return bare % 2 ? "Nothing but coats" : "Nothing but hangers";
    if (open && w.atSwitch) return w.busy ? "Not while they’re after you" : w.use > 0 ? "Putting it back on…" : `${use} to throw the switch`;
  }
  if (w.sweep?.near) return warnOf(w);
  if (w.mend?.at) return w.mend.busy ? "Mending it…" : w.mend.at.full ? `${use} to go on mending it` : `${use} to mend the wire`;
  if (w.mend && w.atSwitch && w.mend.breaks.some((b) => !b.done)) return "Nothing in it. The line’s still cut";
  if (w.atPump) return w.use > 0 ? "Turning it over…" : !w.pump.started && w.busy ? "Not while they’re after you" : `${use} to start the pump`;
  if (w.pump && w.atSwitch) return w.pump.full < 1 ? "Nothing in it until there’s pressure" : w.use > 0 ? "Putting it back on…" : `${use} to throw the switch`;
  if (w.raise?.at) return w.use > 0 ? "Bringing it up…" : `${use} to throw the switch`;
  if (w.raise && w.atSwitch) return w.raise.n < 3 ? "Nothing in it until the landings are lit" : w.use > 0 ? "Putting it all back on…" : `${use} to throw the last switch`;
  if (w.atSwitch && !w.power && !w.search) {
    if (w.fuse && !w.fuse.got) return "There’s no fuse in it";
    if (!w.morning && w.busy) return "Not while they’re after you";
    return w.use > 0 ? "Putting it back on…" : `${use} to ${w.morning ? "put it back on" : w.fuse ? "put the fuse in" : "throw the switch"}`;
  }
  if (w.reload) return gun;
  if (w.yard?.byGuns) return `${touching ? "Use" : "E"} to change guns`;
  if (gun) return gun;
  if (noTorch(w)) return touching ? "Torch lights the way" : "F for your torch";
  return w.near ? `${touching ? "Use" : "E"} to take the ${GUNS[w.near.kind].name.toLowerCase()}${w.near.find && w.near.fit !== "plain" ? ` with ${fitWords(w.near.fit)}` : ""}` : "";
}

/** How easily they can see you: 0 in the dark, 2 in the light. */
export const lightOf = (w) => (w.lit > 0.55 ? 2 : w.lit > 0.24 ? 1 : 0);
export const LIGHT = ["Hidden", "Half seen", "Seen"];
/** Where you're going, for the compass: { x, z }, and more than one if you don't know which. */
export function goalsOf(w) {
  if (w.back || w.yard) return [];
  if (w.sides) return [];
  if (w.all) return shownOne(w) ? w.crew.filter((e) => !e.dead) : [];
  if (w.hours) return w.hours.phase === "out" && !w.hours.due.length && leftOf(w) <= 3 ? w.crew.filter((e) => !e.dead) : w.hours.boxes.filter((b) => b.full);
  const { SWITCH } = w.place;
  if (w.morning) return [SWITCH];
  if (w.search) {
    const { got, open, read } = w.search;
    if (got) return [open ? SWITCH : w.job.lock];
    return read || w.search.seen.includes(w.search.room) ? w.job.rooms.filter(({ number }) => roomsLeft(w).includes(number)) : [w.job.book];
  }
  if (w.pump) return [w.pump.full < 1 ? w.pump.at : SWITCH];
  if (w.mend) { // it points on up the line, from pole to pole, until there's a break to go to
    const left = w.mend.breaks.filter((b) => !b.done), { next } = w.mend;
    return !left.length ? [SWITCH] : [next ?? w.job.poles.find(({ z }) => z < w.z - 4) ?? SWITCH];
  }
  if (w.raise) return [w.raise.feed !== null ? w.job.feeds[w.raise.feed] : w.job.landings[w.raise.n] ?? SWITCH];
  if (!w.fuse) return [SWITCH];
  if (w.power) return [{ x: 0, z: w.job.home + 2 }];
  if (w.fuse.got) return [SWITCH];
  return w.job.fuses.filter((at) => at.z === w.fuse.z || !w.looked?.includes(at.z)); // a shop you've been in and found nothing in isn't one of them
}

/** The gun in your hands and the one you aren't holding. */
export function gunsOf(w) {
  const [have, other] = [held(w), w.guns[1 - w.slot]];
  return { name: GUNS[have.kind].name, ammo: have.ammo, mag: fitted(have.kind, have.fit).mag, other: `${GUNS[other.kind].name}, ${other.ammo}`, rest: other.kind, spare: have.spare ?? null, bottles: !w.yard && (w.job || w.game) ? w.bottles : null };
}

/** What there is to learn, one after another, as keys and a word or two: each goes once you've done it, or after a few seconds. What's worth knowing besides is in How to Play.
 *  A phone's buttons already say what they do, so there it's only what your thumbs are for. */
export const LESSONS = [
  { keys: [[["W", "A", "S", "D"], "Walk"], [["Mouse"], "Look"]], thumbs: [[["Left thumb"], "Walk"], [["Drag"], "Look"]], pad: [[["Left stick"], "Walk"], [["Right stick"], "Look"]], done: (w) => w.stride > 3 },
  { keys: [[["Right-click"], "Aim"], [["Click"], "Shoot"]], pad: [[["lt"], "Aim"], [["rt"], "Shoot"]], done: (w, did) => w.fired > 0 && did.has("aim") },
  { keys: [[["C"], "Get down"], [["Space"], "Jump"]], pad: [[["b"], "Get down"], [["a"], "Jump"]], done: (w, did) => w.crouch || did.has("jump") },
  { keys: [[["Shift"], "Run"], [["T"], "What to do"]], pad: [[["Press the left stick"], "Run"], [["D-pad up"], "What to do"]], done: (w) => w.run > 0.8 },
];
/** And in the yard, where the gun wall is always one press away. */
export const YARD_LESSONS = [
  { keys: [[["Right-click"], "Aim"], [["Click"], "Shoot"]], pad: [[["lt"], "Aim"], [["rt"], "Shoot"]], done: (w, did) => w.fired > 0 && did.has("aim") },
  { keys: [[["E"], "Change guns"]], thumbs: [[["Use"], "Change guns"]], pad: [[["D-pad up"], "Change guns"]], stay: true, done: (w, did) => did.has("rack") },
];
export const lessonsOf = (w) => (w.yard ? YARD_LESSONS : LESSONS);
/** What time it is and how many are about, where the other nights say how well you're hidden. */
export const aboutOf = (w) => (w.all ? (w.back ? "" : `${countOf(othersLeft(w))} left`) : !w.hours ? "" : w.hours.phase === "out" ? `${HOURS[w.hours.n]}, ${leftOf(w)} about` : w.back ? "" : `Quiet until ${HOURS[w.hours.n].toLowerCase()}`);

/** What it says when it stops: { title, text }. */
export function stoppedWords(w, shown) {
  if (w.yard) return { title: "Stopped", text: "The boards will keep." };
  if (w.sides) {
    const [ours, theirs] = w.sides, mine = `You got ${w.downs || "none"} of them${w.downs ? " yourself" : ""}.`;
    if (shown === "done") return { title: "Your side wins", text: `${ours} to ${theirs}. ${mine}` };
    if (shown === "lost") return { title: "They got there first", text: `${theirs} to ${ours}. ${mine}` };
    return { title: "Stopped", text: "Nobody moves until you’re back." };
  }
  if (w.all) {
    const left = othersLeft(w);
    if (shown === "down") return { title: `${w.by?.name ?? "Somebody"} got you`, text: left === 1 ? "You were the last two." : `There were ${countOf(left).toLowerCase()} of them left.` };
    if (shown === "done") return { title: "You’re the last one up", text: w.all === 1 ? "There was only ever the one of them." : w.downs === w.all ? "And you got every one of them yourself." : w.downs ? "They saw to some of each other. You saw to the rest." : "You never had to touch one of them." };
    return { title: "Stopped", text: "Nobody moves until you’re back." };
  }
  if (w.hours) {
    const { n, ups } = w.hours;
    if (shown === "down") return { title: "They got you", text: n ? `You were as far as ${HOURS[n].toLowerCase()}. You’ll start just before it strikes, with what you had then.` : "It’s only midnight. You’ll start just before it strikes." };
    if (shown === "done") return { title: "It’s morning", text: ups ? `They got you ${times(ups)}, and you’re still here.` : "Six hours, and they never got you once." };
    return { title: "Stopped", text: "They’ll stay where they are until you’re back." };
  }
  const left = w.crew.filter((one) => !one.dead).length;
  if (shown === "down") return { title: "You’re down", text: `${left === 1 ? "One of them is" : `${left} of them are`} left. You’ll start from ${w.place.words.safe}.` };
  if (shown === "lost") return { title: "The lights stayed off", text: `They held the switch at ${clockOf(w)}, and the night went on without you.` };
  if (shown === "done" && !w.morning) {
    const { words, id } = w.place, every = Object.keys(MAPS).every((one) => one === id || w.before.includes(one));
    return every && words.all ? words.all : { title: words.title, text: words.text };
  }
  if (shown === "done") return { title: "It’s morning", text: w.outs ? `The lights went out ${times(w.outs)}, and you put them back${w.outs > 1 ? " every time" : ""}.` : "The lights never went out." };
  return { title: "Stopped", text: w.morning ? `It’s ${clockOf(w)}, and it’ll stay ${clockOf(w)} until you’re back.` : w.place.words.waits };
}

/** The keys as they lie on a keyboard: [key, what it does, how much room it takes]. */
export const BOARD = [
  [["1", "First gun"], ["2", "Second"], ["3", ""], ["4", ""], ["5", ""]],
  [["Q", "Swap"], ["W", "Forward"], ["E", "Use"], ["R", "Reload"], ["T", "The job"]],
  [["A", "Left"], ["S", "Back"], ["D", "Right"], ["F", "Torch"], ["G", "Bottle"]],
  [["Shift", "Run", 2.2], ["C", "Down"], ["V", "Aim"], ["P", "Stop"]],
  [["Space", "Jump", 1]],
];
export const NO_MOUSE = [["arrows", "look"], ["/", "aim at whoever’s nearest the middle"], ["Enter", "shoot"]];
/** A controller as you hold it: [button, what it does, where it lies]. */
export const PAD = [["lt", "Aim", "lt"], ["lb", "Bottle", "lb"], ["rb", "Torch", "rb"], ["rt", "Shoot", "rt"], ["D-pad", "Up for the job", "up"], ["start", "Stop", "st"], ["y", "Swap guns", "y"], ["Left stick", "Walk", "ls"], ["x", "Use, or reload", "x"], ["b", "Get down", "b"], ["Press it", "Run", "l3"], ["Right stick", "Look round", "rs"], ["a", "Jump", "a"]];
export const THUMBS = [["Left thumb", "Walk. Push it all the way to run."], ["Drag the picture", "Look round"], ["Shoot", "Hold to keep going. Drag from it to turn."], ["Aim", "Aim, and again to stop"], ["Use", "Pick up a gun, or hold for the switch"], ["Tap the compass", "What there is to do"]];
export const WORTH = [
  "The strip at the top points to where you’re going. When you’re hit, a thick mark on it and a curve round the middle show where from.",
  "Aim beside a corner and you lean out. Get down behind something, aim, and you come up just far enough to see over.",
  "Get down and nobody hears you. Come up behind somebody, press Use, and they go quietly. A bottle sends them to the noise, and breaks a lamp.",
  "In the dark they lose you. Your torch and your shots tell them where you are.",
  "On Bell Row, walk into a door to open it quietly, or run at it to kick it in. Shots go through wood, theirs as well.",
  "If you’re hit, get behind something for a few seconds and you’ll be all right.",
];

/** What's worth knowing in Dead Hours instead. */
export const DEAD_WORTH = [
  "They come out of the doorways each time the clock strikes, and more of them every hour. Get to six.",
  "Board up doorways and windows while it’s quiet. They pull boards off one at a time, and you’ll hear which way in is going. You can shoot between them, and run at them to get out.",
  "Each time it goes quiet, one of the shut shops has its windows lit. There’s a better gun in there, or something to fit to yours. Run at the door if it’s locked.",
  "You only have the rounds you find. The strip points to the boxes, and an open one fills your pockets.",
  "Where you aim counts. The head’s quickest. A leg gone leaves one crawling, and an arm gone leaves it less to grab with. The biggest just slow down.",
  "Somebody in a long pale dress calls the others to you. They breathe in first, and a shot then stops it.",
  "At five the smith gets up. Boards don’t hold them and you can’t push them off, but you’re quicker than they are.",
  "Use pushes off whoever’s in front of you, even with nothing left to shoot. A bottle sends them to the noise.",
  "The switch in the yard puts every light on for a few seconds, and they can’t face it. It works once an hour.",
  "Short ticks under the strip are the ones close by. If they get you, you start again from just before it last struck.",
];

/** And in Last One Up. */
export const ALL_WORTH = [
  "Nobody’s on your side, or on each other’s. Be the last one on your feet.",
  "You know them by their hats, and each of them goes about it their own way. You’ll learn who hides and who comes running.",
  "Bright marks on the strip are where shots came from. Go and see, or let them get on with it.",
  "They hear shots and running. Come up quietly behind somebody, press Use, and nobody hears a thing.",
  "A bottle sends whoever hears it to the noise. The switch in the yard puts the road’s lights on for everybody, and each can be shot out.",
  "If you’re hit, get behind something for a few seconds. Leave it long enough and they’ll all come looking.",
];

/** And in Teams. */
export const TEAMS_WORTH = [
  "Your four wear white armbands, and there’s a white mark over each of them, fainter when there’s something in the way. You can’t hurt them.",
  "Two of them stay by you. Go into a shop, and one comes in with you while the other keeps the door.",
  "They shout when they see somebody, and say where.",
  "Go down, and you’re back at your own end in a moment, out of sight. So are they, at theirs.",
  "The switch in the yard puts the road’s lights on for both sides. Each can be shot out.",
  "If you’re hit, get behind something for a few seconds and you’ll be all right.",
];

/** What's different about each of those on the other maps: [which line, what it says instead]. */
const THERE = {
  forest: {
    everybody: [[2, "Bright marks on the strip are where shots came from. Snow coming off a tree is somebody’s shot too, and it might have been at you."], [4, "A bottle sends whoever hears it to the noise. The switch in the hut, at the end of the line, lights a lamp on every pole for everybody, and each can be shot out."]],
    teams: [[1, "Two of them stay by you, from one tree to the next. When one says to keep somebody busy, shoot, and they’ll go round."], [4, "The switch in the hut, at the end of the line, lights a lamp on every pole for both sides. Each can be shot out."]],
  },
  orchard: {
    everybody: [[2, "Bright marks on the strip are where shots came from. Look down the rows before you cross one: there’s a trunk to stand behind every few steps, and somebody may be behind the next."], [4, "A bottle sends whoever hears it to the noise. The switch at the back of the pump house lights the lamps down every row for everybody, and each can be shot out."]],
    teams: [[1, "Two of them stay by you, from one tree to the next. When one says to keep somebody busy, shoot, and they’ll go round."], [4, "The switch at the back of the pump house lights the lamps down every row for both sides. Each can be shot out."]],
  },
  hotel: {
    everybody: [[2, "Bright marks on the strip are where shots came from. Nearly every room has a second way in, so look behind you as well as at the door."], [4, "A bottle sends whoever hears it to the noise. The switch in the boiler room, past the kitchen, lights the whole hotel for everybody, and each lamp can be shot out."]],
    teams: [[1, "Two of them stay by you: go into a room, and one comes in with you while the other keeps the door. Others find another way round."], [4, "The switch in the boiler room, past the kitchen, lights the whole hotel for both sides. Each lamp can be shot out."]],
  },
  airfield: {
    everybody: [[2, "The searchlight isn’t on anybody’s side. Whoever it stops on is shown to everybody else, and then it moves along. Get behind something, or shoot it out."], [4, "A bottle sends whoever hears it to the noise. The switch at the top of the control tower lights the whole airfield for everybody, and each lamp can be shot out."]],
    teams: [[1, "Two of them stay by you, and everybody goes from one thing to the next, not straight over the runway. The searchlight shows up whoever it stops on, on either side."], [4, "The switch at the top of the control tower lights the whole airfield for both sides. Each lamp can be shot out, and so can the searchlight."]],
  },
  mast: {
    everybody: [[2, "Look up now and then. Somebody may be holding a landing, and there’s iron on the rail at each one to get down behind. From the top you can see everybody, and everybody can see you."], [4, "A bottle sends whoever hears it to the noise. The switch at the top of the mast lights the whole hill for everybody, and each lamp can be shot out."]],
    teams: [[1, "Two of them stay by you. Go up the mast, and one comes up with you while the other keeps the foot of the stairs."], [4, "The switch at the top of the mast lights the whole hill for both sides. Each lamp can be shot out, up to the last red one."]],
  },
};
/** What's worth knowing on a map, played either way. */
export const worthOn = (way, place) => (THERE[place]?.[way] ?? []).reduce((all, [n, line]) => all.with(n, line), way === "teams" ? TEAMS_WORTH : ALL_WORTH);

/** And in the yard. */
export const YARD_WORTH = [
  "The numbers on the walls are how far it is from the white line.",
  "The board in the corner is the one you last shot at. The ringed hole is the newest.",
  "The boards take as much as anybody out there does: once in the head is worth two or three in the body.",
  "Change what’s fitted and try the same board again. That’s the quickest way to see what it does.",
];

/** What each gun on the wall is for. */
export const GUN_WORDS = {
  rifle: "Good at most things, near or far.", smg: "Quick and light. Best across a room.", shotgun: "One shot close up, and not much use far off.", long: "One careful shot from the far end. Slow to do it twice.",
  pistol: "Quick to bring up when the other one’s empty.", revolver: "Six heavy shots, and a long wait for six more.", stub: "Two barrels, for when they’re on top of you.",
};
export const FITTED_WORDS = { quiet: "Only those close by hear it. It doesn’t hit quite as hard.", more: "Half as many shots again, and longer to load.", steady: "Kicks less and shoots straighter. Slower to bring up to your eye." };
/** What a gun does, in plain numbers: [what, how much, whether what's fitted has changed it]. */
export function gunFacts(g, plain = g) {
  const hits = (one) => Math.ceil(100 / (one.damage * (one.shots ?? 1)));
  const facts = [
    ["Shots", (one) => `${one.mag}`],
    ["To put one down", (one) => (hits(one) === 1 ? "1 hit" : `${hits(one)} hits`)],
    ["Good to", (one) => `${Math.min(80, Math.round(one.far / 5) * 5 || one.far)} m${one.far > 80 ? "+" : ""}`],
    ["Heard from", (one) => `${Math.round(one.loud)} m`],
    ["To load", (one) => (one.shell ? `${one.shell.toFixed(1)} s each` : `${one.reload.toFixed(1)} s`)],
  ];
  return facts.map(([name, say]) => [name, say(g), say(g) !== say(plain)]);
}
