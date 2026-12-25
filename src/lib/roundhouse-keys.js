// Which key does what. Keys are matched by position, so they stay under the
// same fingers on every keyboard layout.
const map = (left, right, up, down, strike, grab, special) => ({ [left]: "left", [right]: "right", [up]: "up", [down]: "down", [strike]: "strike", [grab]: "throw", [special]: "special" });

const ARROWS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
export const SOLO_KEYS = map(...ARROWS, "KeyA", "KeyS", "KeyD");
export const FIRST_KEYS = map("KeyA", "KeyD", "KeyW", "KeyS", "KeyF", "KeyG", "KeyH");
export const SECOND_KEYS = map(...ARROWS, "KeyI", "KeyO", "KeyP");

export const KEY_HELP = [
  ["Move", "Left and Right", "A and D", "Left and Right"],
  ["Jump", "Up", "W", "Up"],
  ["Block", "Hold Down", "Hold S", "Hold Down"],
  ["Strike", "A", "F", "I"],
  ["Throw", "S", "G", "O"],
  ["Special", "D", "H", "P"],
];
