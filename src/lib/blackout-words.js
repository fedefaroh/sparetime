// Everything Blackout writes over the picture, read off the night as it goes. No React.
import { DARK, GUNS, MAPS, held, hourOf } from "./blackout-rules.js";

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
  if (!w.morning) return w.z < w.place.words.nearAt ? w.place.words.near : w.place.words.go;
  if (w.state === "down") return "You’re down. Getting up…";
  return w.power ? `${clockOf(w)}. Keep the lights on until six.` : `The power’s off. ${secondsLeft(w)} seconds to put it back.`;
}

/** What you could do right here. `use` and `load` are what to press. */
export function nearOf(w, touching) {
  if (w.back || w.state === "down") return "";
  const [use, load] = touching ? ["Hold Use", "Reload"] : ["Hold E", "R"];
  if (w.pulling) return "Somebody’s at the switch!";
  if (w.atSwitch && !w.power) {
    if (!w.morning && w.busy) return "Not while they’re after you";
    return w.use > 0 ? "Putting it back on…" : `${use} to ${w.morning ? "put it back on" : "throw the switch"}`;
  }
  if (w.reload) return "Reloading";
  const { kind, ammo } = held(w);
  if (ammo <= GUNS[kind].mag * 0.25) return touching ? `Press ${load}` : `${load} to reload`;
  if (w.place.unlit && !w.torched && !w.near && (w.place.unlit === true ? w.shine < 0.06 : w.shine < w.place.unlit && w.time < 25)) return touching ? "Torch lights the way" : "F for your torch";
  return w.near ? `${touching ? "Use" : "E"} to swap your ${GUNS[kind].name.toLowerCase()} for the ${GUNS[w.near.kind].name.toLowerCase()}` : "";
}

export const lightOf = (w) => (w.back ? "" : w.lit > 0.55 ? "In the light: easily seen" : w.lit > 0.24 ? "Half in the light" : "In the dark: hard to see");
export const saidOf = (w) => w.says.filter((one) => w.time - one.at < 2.4).slice(-2).map((one) => `“${one.text}”`).join("  ");

/** The gun in your hands and the one you aren't holding. */
export function gunsOf(w) {
  const [have, other] = [held(w), w.guns[1 - w.slot]];
  return { name: GUNS[have.kind].name, ammo: have.ammo, mag: GUNS[have.kind].mag, other: `${GUNS[other.kind].name}, ${other.ammo}` };
}

/** One thing to learn at a time. Each goes once it's been done. */
export const LESSONS = [
  { keys: "W A S D to walk, and the mouse to look round", thumbs: "Left thumb to walk. Drag the picture to look round.", done: (w) => w.stride > 3 },
  { keys: "Right-click to aim, and again to stop. Click to shoot.", thumbs: "Aim, then Shoot. Drag from Shoot to turn as you fire.", done: (w, did) => w.fired > 0 && did.has("aim") },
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

export const KEYS = [
  ["W A S D", "Walk"], ["Mouse", "Look"], ["Right-click", "Aim, and again to stop. Or hold it. V does the same."], ["Click", "Shoot. Hold to keep going."], ["Space", "Jump"], ["Q", "Change guns. So do the wheel, 1 and 2."],
  ["R", "Reload"], ["C", "Get down, and up again"], ["Shift", "Hold to run"], ["E", "Pick up a gun, or hold for the switch"], ["F", "Torch"], ["P", "Stop. So does Escape."],
];
export const NO_MOUSE = [["Arrows", "Look"], ["/", "Aim at whoever’s nearest the middle"], ["Enter", "Shoot"]];
export const THUMBS = [["Left thumb", "Walk. Push it all the way to run."], ["Drag the picture", "Look"], ["Shoot", "Hold to keep going. Drag from it to turn."], ["Aim", "Aim, and again to stop"], ["Use", "Pick up a gun, or hold for the switch"]];
