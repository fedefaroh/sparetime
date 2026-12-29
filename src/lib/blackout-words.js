// Everything Blackout writes over the picture, read off the night as it goes. No React.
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
  if (w.job) {
    if (w.power) return "They’re all coming. Get back down the street.";
    if (!w.fuse.got) return "Find the fuse. It’s in a shop with a light on.";
    return w.z < w.place.words.nearAt ? "The switch is against the far wall." : "Take the fuse to the yard at the top.";
  }
  if (!w.morning) return w.z < w.place.words.nearAt ? w.place.words.near : w.place.words.go;
  if (w.state === "down") return "You’re down. Getting up…";
  return w.power ? `${clockOf(w)}. Keep the lights on until six.` : `The power’s off. ${secondsLeft(w)} seconds to put it back.`;
}

/** What you could do right here. `use` and `load` are what to press. */
export function nearOf(w, touching) {
  if (w.back || w.state === "down") return "";
  const [use, load] = touching ? ["Hold Use", "Reload"] : ["Hold E", "R"];
  if (w.pulling) return "Somebody’s at the switch!";
  if (w.behind) return `${touching ? "Use" : "E"} to take them down quietly`;
  if (w.byFuse) return `${touching ? "Use" : "E"} to take the fuse`;
  if (w.atSwitch && !w.power) {
    if (w.job && !w.fuse.got) return "There’s no fuse in it";
    if (!w.morning && w.busy) return "Not while they’re after you";
    return w.use > 0 ? "Putting it back on…" : `${use} to ${w.morning ? "put it back on" : w.job ? "put the fuse in" : "throw the switch"}`;
  }
  if (w.reload) return "Reloading";
  const { kind, ammo } = held(w);
  if (ammo <= gunOf(w).mag * 0.25) return touching ? `Press ${load}` : `${load} to reload`;
  if (w.place.unlit && !w.torched && !w.near && (w.place.unlit === true ? w.shine < 0.06 : w.shine < w.place.unlit && w.time < 25)) return touching ? "Torch lights the way" : "F for your torch";
  return w.near ? `${touching ? "Use" : "E"} to swap your ${GUNS[kind].name.toLowerCase()} for the ${GUNS[w.near.kind].name.toLowerCase()}` : "";
}

/** How easily they can see you: 0 in the dark, 2 in the light. */
export const lightOf = (w) => (w.lit > 0.55 ? 2 : w.lit > 0.24 ? 1 : 0);
export const LIGHT = ["Hidden", "Half seen", "Seen"];
/** Where you're going, for the compass: { x, z }, and more than one if you don't know which. */
export function goalsOf(w) {
  if (w.back) return [];
  const { SWITCH } = w.place;
  if (w.morning) return [SWITCH];
  if (!w.job) return [SWITCH];
  if (w.power) return [{ x: 0, z: w.job.home + 2 }];
  if (w.fuse.got) return [SWITCH];
  return w.job.fuses.filter((at) => at.z === w.fuse.z || !w.looked?.includes(at.z)); // a shop you've been in and found nothing in isn't one of them
}
export const saidOf = (w) => w.says.filter((one) => w.time - one.at < 2.4).slice(-2).map((one) => `“${one.text}”`).join("  ");

/** The gun in your hands and the one you aren't holding. */
export function gunsOf(w) {
  const [have, other] = [held(w), w.guns[1 - w.slot]];
  return { name: GUNS[have.kind].name, ammo: have.ammo, mag: fitted(have.kind, have.fit).mag, other: `${GUNS[other.kind].name}, ${other.ammo}`, rest: other.kind, bottles: w.job ? w.bottles : null };
}

/** One thing to learn at a time. Each goes once it's been done. */
export const LESSONS = [
  { keys: "W A S D to walk, and the mouse to look", thumbs: "Left thumb to walk. Drag the picture to look round.", done: (w) => w.stride > 3 },
  { keys: "G to throw a bottle. They go to see what it was, and it’ll break a lamp.", thumbs: "Throw a bottle and they go to see what it was. It’ll break a lamp.", done: (w, did) => !w.job || w.fired > 0 || did.has("throw") },
  { keys: "C to get down, and nobody hears you. Come up behind them and press E.", thumbs: "Down, and nobody hears you. Come up behind them and press Use.", done: (w, did) => !w.job || w.fired > 0 || did.has("hush") },
  { keys: "Right-click to aim. Click to shoot.", thumbs: "Aim, then Shoot. Drag from Shoot to turn as you fire.", done: (w, did) => w.fired > 0 && did.has("aim") },
  { keys: "Space to jump. It gets you over walls and onto crates.", thumbs: "Jump gets you over walls and onto crates.", done: (w, did) => did.has("jump") },
  { keys: "Q to change guns", thumbs: "Swap changes guns.", done: (w, did) => did.has("swap") },
  { keys: "C to get down behind something. Aim from there and you look over it.", thumbs: "Down gets you behind something. Aim from there and you look over it.", done: (w) => w.crouch },
];

/** What it says when it stops: { title, text }. */
export function stoppedWords(w, shown) {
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
export const THUMBS = [["Left thumb", "Walk. Push it all the way to run."], ["Drag the picture", "Look round"], ["Shoot", "Hold to keep going. Drag from it to turn."], ["Aim", "Aim, and again to stop"], ["Use", "Pick up a gun, or hold for the switch"], ["Tap the compass", "What there is to do"]];
export const WORTH = [
  "The strip at the top points to where you’re going. When you’re hit, a thick mark on it and a curve round the middle show where from.",
  "Aim beside a corner and you lean out. Get down behind something, aim, and you come up just far enough to see over.",
  "In the dark they lose you. Your torch and your shots tell them where you are.",
  "If you’re hit, get behind something for a few seconds and you’ll be all right.",
];

/** What each gun on the wall is for. */
export const GUN_WORDS = {
  rifle: "Good at most things, near or far.", smg: "Quick and light. Best across a room.", shotgun: "One shot close up, and not much use across the street.", long: "One careful shot from the far end. Slow to do it twice.",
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
