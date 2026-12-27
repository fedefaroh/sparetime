// Night Post's rules. Each letter goes to one house and no house gets two in a night. A letter can
// go wherever what's left of its address fits and everything it tells you is true. No React.
import { HOLES, holeOf } from "./night-post-people.js";
import { NIGHTS } from "./night-post-letters.js";

export const findNight = (id) => NIGHTS.find((night) => night.id === id) ?? null;
export const holesOf = (night) => HOLES.filter(({ place }) => night.places.includes(place));

/** An address line in pieces: { text } can be read, { length } is smudged and says only how wide. */
export function piecesOf(line) {
  return line.split(/(\[[^\]]*\])/).filter(Boolean).map((piece) => (piece[0] === "[" ? { length: piece.length - 2 } : { text: piece }));
}
/** Whether a line could be these words. A smudge could hide any number of letters, even none. */
export function reads(line, words) {
  const plain = piecesOf(line).map(({ text }) => (text ? text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : ".*"));
  return new RegExp(`^${plain.join("")}$`).test(words);
}
const addressFits = ({ name, house }, hole) => (!name || reads(name, hole.who)) && (!house || reads(house, hole.name) || (hole.place === "hotel" && reads(house, "The Valley Hotel")));
const factsOf = ({ says = [], holds = [] }) => [...new Set([...says, ...holds])];
const has = (hole, fact) => hole.facts.some(([tag]) => tag === fact);

/** Every hole a letter could go in, by its address and by what it tells you. */
export const fitting = (letter, holes) => holes.filter((hole) => addressFits(letter, hole) && factsOf(letter).every((fact) => has(hole, fact)));

/**
 * The next letter that has only one hole left: { letter, hole, could }. `placed` holds each
 * placed letter's hole, by number. Null when nothing follows, which never happens in a real night.
 */
export function nextLetter(night, placed) {
  const holes = holesOf(night);
  const taken = new Set(Object.values(placed));
  const left = night.letters.map((_, index) => index).filter((index) => placed[index] === undefined);
  // The ones that need nothing else come first.
  const steps = left.map((index) => {
    const could = fitting(night.letters[index], holes);
    return { letter: index, could, open: could.filter(({ id }) => !taken.has(id)) };
  }).sort((a, b) => a.could.length - b.could.length);
  const step = steps.find(({ open }) => open.length === 1);
  return step ? { letter: step.letter, hole: step.open[0], could: step.could } : null;
}

const list = (names, joint) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${joint} ${names[names.length - 1]}`);

/** Help from where someone is: { letter, words }. A letter in a hole it can't be for comes first. */
export function hintFor(night, placed) {
  const holes = holesOf(night);
  const wrong = Object.entries(placed).find(([index, id]) => night.letters[index].to !== id);
  if (wrong) return { letter: Number(wrong[0]), words: `Letter ${Number(wrong[0]) + 1} isn’t for ${holeOf(wrong[1]).name}.` };
  const step = nextLetter(night, placed);
  if (!step) return null;
  const letter = night.letters[step.letter];
  const { name } = step.hole;
  const byAddress = holes.filter((hole) => addressFits(letter, hole));
  const start = `Letter ${step.letter + 1} is for ${name}.`;
  if (step.could.length > 1) {
    const others = step.could.filter(({ id }) => id !== step.hole.id).map((hole) => hole.name);
    return { letter: step.letter, words: `${start} It could have been for ${list(others, "or")}, but ${others.length > 1 ? "those have their letters" : "that has its letter"} tonight.` };
  }
  if (byAddress.length === 1) return { letter: step.letter, words: `${start} Nothing else fits what’s left of the address.` };
  const fact = factsOf(letter)[0];
  const words = step.hole.facts.find(([tag]) => tag === fact)[1];
  const where = letter.says?.includes(fact) ? "the back" : "the shape against the lamp";
  return { letter: step.letter, words: `${start} From ${where}, it’s for someone who ${words}.` };
}

/** What comes back when the round is sent: the numbers of the letters in the wrong holes. */
export const comesBack = (night, placed) => night.letters.map((_, index) => index).filter((index) => placed[index] !== night.letters[index].to);
