// Dice rules and saved state. Plain JavaScript so the Node tests can use it.
export const DICE_KEY = "sparetime.dice";
export const MAX_DICE = 6;
export const HISTORY_LIMIT = 10;
const DEFAULT_COUNT = 2;

const isFace = (value) => Number.isInteger(value) && value >= 1 && value <= 6;
const isCount = (value) => Number.isInteger(value) && value >= 1 && value <= MAX_DICE;
const isRoll = (value) => Array.isArray(value) && isCount(value.length) && value.every(isFace);

function secureByte() {
  return crypto.getRandomValues(new Uint8Array(1))[0];
}

/** One fair face, 1 to 6. Bytes from 252 up are drawn again, so no face is favored. */
export function rollDie(nextByte = secureByte) {
  let byte = nextByte();
  while (byte >= 252) byte = nextByte();
  return (byte % 6) + 1;
}

export const total = (dice) => dice.reduce((sum, face) => sum + face, 0);

export const emptyDice = () => ({ count: DEFAULT_COUNT, rolls: [] });

/** Choosing how many dice keeps the recent rolls. */
export function setCount(state, count) {
  return isCount(count) ? { ...state, count } : state;
}

/** Rolls the chosen number of dice; `rolls` is newest first. Kept dice stay as they were. */
export function roll(state, nextByte, kept = []) {
  const last = state.rolls[0]?.length === state.count ? state.rolls[0] : [];
  const dice = Array.from({ length: state.count }, (_, index) => (kept[index] && last[index]) || rollDie(nextByte));
  return { ...state, rolls: [dice, ...state.rolls].slice(0, HISTORY_LIMIT) };
}

export const clearRolls = (state) => ({ ...state, rolls: [] });

/** Saved state, or the starting state for anything missing or damaged. */
export function parseDice(raw) {
  try {
    const value = JSON.parse(raw);
    return {
      count: isCount(value.count) ? value.count : DEFAULT_COUNT,
      rolls: Array.isArray(value.rolls) ? value.rolls.filter(isRoll).slice(0, HISTORY_LIMIT) : [],
    };
  } catch {
    return emptyDice();
  }
}
