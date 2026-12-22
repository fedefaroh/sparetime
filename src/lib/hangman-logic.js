export const HANGMAN_DIFFICULTIES = Object.freeze({
  easy: Object.freeze({ label: "Easy", min: 3, max: 5 }),
  medium: Object.freeze({ label: "Medium", min: 6, max: 8 }),
  hard: Object.freeze({ label: "Hard", min: 9, max: 12 }),
});

const WORDS = Object.freeze({
  easy: ["apple", "beach", "cabin", "dream", "flame", "ghost", "river", "stone", "train", "house"],
  medium: ["archive", "lantern", "morning", "passage", "picture", "station", "traffic", "weather", "whistle", "workshop"],
  hard: ["adventure", "afterglow", "blueprint", "collection", "handwritten", "nightshade", "recreation", "reflection", "stationery", "typewriter"],
});

export function wordLibrary(difficulty = "easy") {
  return WORDS[difficulty] ?? WORDS.easy;
}

export function chooseWord(difficulty = "easy", random = Math.random, previous = null) {
  const words = wordLibrary(difficulty);
  const available = words.length > 1 ? words.filter((word) => word !== previous) : words;
  return available[Math.floor(random() * available.length)] ?? words[0];
}

export function newRound(difficulty = "easy", random = Math.random, previous = null) {
  const word = chooseWord(difficulty, random, previous);
  return { difficulty, word, guessed: [], wrong: [], attempts: 6, status: "playing" };
}

export function guess(round, letter) {
  const value = String(letter ?? "").toLowerCase();
  if (!/^[a-z]$/.test(value) || round.status !== "playing" || round.guessed.includes(value) || round.wrong.includes(value)) return round;
  const next = { ...round, guessed: [...round.guessed], wrong: [...round.wrong] };
  if (round.word.includes(value)) next.guessed.push(value);
  else {
    next.wrong.push(value);
    next.attempts -= 1;
  }
  const solved = [...new Set(round.word)].every((character) => next.guessed.includes(character));
  if (solved) next.status = "won";
  else if (next.attempts <= 0) next.status = "lost";
  return next;
}

export function maskedWord(round) {
  return [...round.word].map((letter) => round.guessed.includes(letter) ? letter : "_").join(" ");
}
