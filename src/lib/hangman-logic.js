// Hangman's rules: which word comes next, what a letter does, and what is kept. No React.
import { BOXES } from "./hangman-words.js";

export { BOXES };
export const HANGMAN_KEY = "sparetime.hangman.stats";
export const MISSES = 6;
export const LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard" };
export const LONGEST_WORD = 24;
export const LONGEST_CLUE = 80;

const LETTER = /^[a-z]$/;
const lettersOf = (word) => new Set([...word].filter((letter) => LETTER.test(letter)));

/**
 * How hard a word is: the misses it takes to see two thirds of it, trying letters from the
 * commonest in English down. "kayak" is far harder than "constellation". Ties go to the word
 * with fewer different letters, which gives less away.
 */
const COMMON = "eariotnslcudpmhgbfywkvxzjq";
export function hardness(word) {
  const letters = [...word].filter((letter) => LETTER.test(letter));
  let [seen, misses] = [0, 0];
  for (const letter of COMMON) {
    const found = letters.filter((one) => one === letter).length;
    if (found) seen += found;
    else misses += 1;
    if (seen * 3 >= letters.length * 2) break;
  }
  return misses + (26 - new Set(letters).size) / 100;
}

// Every word, with a level: the easiest third of its box, the middle, and the hardest.
export const WORDS = BOXES.flatMap(({ id, words }) => {
  const third = words.length / 3;
  return words
    .map((entry) => ({ ...entry, box: id, hard: hardness(entry.word) }))
    .sort((a, b) => a.hard - b.hard || (a.word < b.word ? -1 : 1))
    .map((entry, index) => ({ ...entry, level: Object.keys(LEVELS)[Math.floor(index / third)] }));
});
const BY_WORD = new Map(WORDS.map((entry) => [entry.word, entry]));
export const entryOf = (word) => BY_WORD.get(word) ?? null;
export const boxName = (id) => BOXES.find((box) => box.id === id)?.name ?? "Any box";

const fresh = (word, more = {}) => ({ word, guessed: [], hinted: false, ...more });

/** A word from the chosen box and level: one not found yet if there is one, and never the last one again. */
export function nextRound({ box, level, found, round }, random = Math.random) {
  const pool = WORDS.filter((entry) => entry.level === level && (box === "any" || entry.box === box) && entry.word !== round?.word);
  const left = pool.filter(({ word }) => !found.includes(word));
  const from = left.length ? left : pool;
  return fresh(from[Math.min(from.length - 1, Math.floor(random() * from.length))].word);
}

export const newGame = (random) => {
  const start = { box: "any", level: "easy", wins: 0, losses: 0, found: [], round: null };
  return { ...start, round: nextRound(start, random) };
};

/** Where a round stands. A clue costs one miss. */
export function standing(round) {
  const letters = lettersOf(round.word);
  const wrong = round.guessed.filter((letter) => !letters.has(letter));
  const right = round.guessed.filter((letter) => letters.has(letter));
  const misses = Math.min(MISSES, wrong.length + (round.hinted ? 1 : 0));
  const status = right.length === letters.size ? "won" : misses >= MISSES ? "lost" : "playing";
  return { wrong, right, misses, left: MISSES - misses, status };
}

function settle(game, round) {
  const { status } = standing(round);
  const next = { ...game, round };
  if (status === "playing" || round.friend) return next; // a word somebody set is just for the two of you
  if (status === "lost") return { ...next, losses: game.losses + 1 };
  return { ...next, wins: game.wins + 1, found: game.found.includes(round.word) ? game.found : [...game.found, round.word] };
}

export function guessLetter(game, value) {
  const letter = String(value ?? "").toLowerCase();
  const { round } = game;
  if (!LETTER.test(letter) || round.guessed.includes(letter) || standing(round).status !== "playing") return game;
  return settle(game, { ...round, guessed: [...round.guessed, letter] });
}

export const clueOf = (round) => (round.friend ? round.clue : entryOf(round.word)?.clue) || "";
/** A clue can be asked for once, and never costs the round. */
export const canAsk = (round) => Boolean(clueOf(round)) && !round.hinted && standing(round).status === "playing" && standing(round).left > 1;
export const askClue = (game) => (canAsk(game.round) ? { ...game, round: { ...game.round, hinted: true } } : game);

export const anotherWord = (game, random) => ({ ...game, round: nextRound(game, random) });
/** Changing the box or level deals a new word; the old one goes back uncounted. */
export function choose(game, change, random) {
  const next = { ...game, ...change };
  return next.box === game.box && next.level === game.level && !game.round.friend ? game : anotherWord(next, random);
}

/** A word typed for somebody else. Returns { round } or { error }. */
export function setWord(text, clue = "") {
  const word = String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019]/g, "'").toLowerCase().trim().replace(/\s+/g, " ");
  if (!word) return { error: "Write a word first." };
  if (!/^[a-z' -]+$/.test(word)) return { error: "Only the letters A to Z, with spaces, hyphens or apostrophes." };
  if (lettersOf(word).size < 2) return { error: "It needs at least two different letters." };
  if (word.length > LONGEST_WORD) return { error: `That’s too long. ${LONGEST_WORD} letters and spaces is the most.` };
  return { round: fresh(word, { friend: true, clue: String(clue).trim().slice(0, LONGEST_CLUE) }) };
}

/** What was kept, with anything damaged left out. Scores from before there were boxes carry on. */
export function parseHangman(raw, random) {
  const game = newGame(random);
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return game;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return game;
  const count = (number) => (Number.isSafeInteger(number) && number > 0 ? number : 0);
  const kept = {
    box: BOXES.some(({ id }) => id === value.box) ? value.box : "any",
    level: Object.hasOwn(LEVELS, value.level) ? value.level : "easy",
    wins: count(value.wins),
    losses: count(value.losses),
    found: Array.isArray(value.found) ? [...new Set(value.found)].filter((word) => BY_WORD.has(word)) : [],
  };
  return { ...kept, round: parseRound(value.round) ?? nextRound({ ...kept, round: null }, random) };
}
function parseRound(value) {
  if (!value || typeof value.word !== "string" || !Array.isArray(value.guessed)) return null;
  const guessed = [...new Set(value.guessed)].filter((letter) => typeof letter === "string" && LETTER.test(letter));
  const hinted = value.hinted === true;
  if (!value.friend) return BY_WORD.has(value.word) ? { word: value.word, guessed, hinted } : null;
  const { round } = setWord(value.word, typeof value.clue === "string" ? value.clue : "");
  return round ? { ...round, guessed, hinted } : null;
}
/** True when a word has been started and not finished. */
export const isUnderWay = ({ round }) => (round.guessed.length > 0 || round.hinted || round.friend === true) && standing(round).status === "playing";
export const boxesDone = ({ found }) => BOXES.filter(({ words }) => words.every(({ word }) => found.includes(word)));
