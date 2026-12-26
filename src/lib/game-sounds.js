// The sounds inside the games, each made from what is happening in it. The ones that keep
// going are in game-beds.js. Everything they say is on the screen too. No React.
import { note, rustle, stroke } from "./system-sounds.js";

const count = (board) => board.filter(Boolean).length;

/** What there is to hear in the last move: { took, castled, check, over }, or null before one. */
export function chessMoment(positions, { check, over }) {
  if (positions.length < 2) return null;
  const [before, after] = positions.slice(-2).map(({ board }) => board);
  const changed = after.filter((piece, square) => piece !== before[square]).length;
  return { took: count(after) < count(before), castled: changed === 4, check, over };
}

/** A felt-bottomed wooden piece set down on a wooden board. */
function place(after = 0, firm = 1) {
  rustle({ after, length: 0.045, pitch: 520 + Math.random() * 90, sharp: 1.6, level: 0.3 * firm, fade: 5 });
  note(176 + Math.random() * 16, { after, length: 0.09, level: 0.06 * firm });
}

export function chessSound(moment) {
  if (!moment) return;
  const { took, castled, check, over } = moment;
  if (took) { // the two pieces touch, then one stands there
    rustle({ length: 0.035, pitch: 1250 + Math.random() * 150, sharp: 4, level: 0.22 });
    note(410, { length: 0.05, level: 0.02 });
  }
  place(took ? 0.09 : 0);
  if (castled) place(0.17, 0.8);
  if (over) [196, 146.8].forEach((pitch, index) => note(pitch, { after: 0.3 + index * 0.26, length: 0.9, level: 0.05 }));
  else if (check) note(196, { after: 0.16, length: 0.45, level: 0.045 });
}
/** A piece going back where it was. */
export const chessBackSound = () => place(0, 0.6);

/** A mark in pencil: two strokes for an X, one round one for an O. */
export function pencilSound(mark) {
  if (mark === "X") {
    stroke({ length: 0.13, pitch: 2300, to: 1700, level: 0.12 });
    stroke({ after: 0.19, length: 0.13, pitch: 2500, to: 1800, level: 0.12 });
  } else stroke({ length: 0.34, pitch: 1650, to: 2350, back: true, level: 0.11 });
}
/** One long firm stroke through three in a row. */
export const lineSound = () => stroke({ after: 0.5, length: 0.32, pitch: 1500, to: 2100, level: 0.15 });
/** The page wiped for another round. */
export const wipeSound = () => [0, 0.16, 0.32].forEach((after, index) => stroke({ after, length: 0.14, pitch: index % 2 ? 950 : 800, to: index % 2 ? 800 : 950, level: 0.09, soft: true }));

/** Falcon's wings, pushing down once. */
export function wingSound() {
  stroke({ length: 0.15, pitch: 760, to: 330, level: 0.24, soft: true });
}
/** The air closing behind Falcon after a gap. */
export const gapSound = () => stroke({ length: 0.3, pitch: 900, to: 1500, level: 0.05, soft: true });
/** Something solid, met in the air. `soft` for a moth. */
export function bumpSound(soft = false) {
  rustle({ length: soft ? 0.06 : 0.12, pitch: soft ? 700 : 330, sharp: 1.2, level: soft ? 0.12 : 0.34, fade: 3 });
  note(soft ? 220 : 98, { length: soft ? 0.12 : 0.24, level: soft ? 0.02 : 0.08 });
}
/** How the wind sounds at Falcon's speed: fuller and higher the faster it goes, and in a dive. */
export function windAt({ score, bird }) {
  const fast = Math.min(1, score / 60);
  const dive = Math.min(1, Math.max(0, bird.velocity) / 12);
  return { level: 0.07 + fast * 0.1 + dive * 0.05, pitch: 380 + fast * 420 + dive * 220 };
}

const LAMPS = [392, 440, 523.3, 587.3, 659.3, 784]; // no two of these ever clash
/** A light reached: each a step on from the last. In the middle, a second small bell rings above it. */
export function lampSound(number, bright) {
  const pitch = LAMPS[(number - 1) % LAMPS.length];
  note(pitch, { length: 0.9, level: 0.035 });
  if (bright) note(pitch * 2, { after: 0.09, length: 1.1, level: 0.016 });
}
/** Every light of a night reached. */
export const nightSound = () => [523.3, 659.3, 784].forEach((pitch, index) => note(pitch, { after: 0.35 + index * 0.2, length: 1.4, level: 0.028 }));
/** What the moth's wings and the air round it are doing: { wings, breeze }, ready for two air beds. */
export function mothAir(run) {
  const flying = run.phase === "flying";
  const breeze = flying ? run.route.breezes.find(({ x, w }) => run.x >= x && run.x <= x + w) : null;
  return {
    wings: { level: flying ? (run.held ? 0.16 : 0.05) : 0, smooth: 0.03 },
    breeze: { level: breeze ? 0.2 : 0, pitch: breeze && breeze.push > 0 ? 330 : 760 },
  };
}
