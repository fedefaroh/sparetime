// Music Box: a paper strip with holes in it, and a comb of fifteen teeth. The strip moves along the
// comb, and each hole plucks the tooth it passes. Every step is half a beat. No React.
export const NOTES = ["C", "D", "E", "F", "G", "A", "B", "C", "D", "E", "F", "G", "A", "B", "C"];
const PITCHES = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.26, 698.46, 783.99, 880, 987.77, 1046.5];
export const TEETH = NOTES.length;
export const BARS = { least: 2, most: 20, by: 2 };
export const NAME_LENGTH = 40;
export const PACES = [["slow", "Slow", 2.7], ["steady", "Steady", 3.8], ["quick", "Quick", 5.2]]; // steps a second

export const pitchOf = (tooth) => PITCHES[tooth];
/** "low C", "middle E", "high C": how a tooth is said. */
export const toothName = (tooth) => `${tooth === TEETH - 1 ? "top" : tooth < 7 ? "low" : "high"} ${NOTES[tooth]}`;
export const barSteps = ({ beats }) => beats * 2;
export const stepsOf = (strip) => strip.bars * barSteps(strip);
export const holeAt = (step, tooth) => step * TEETH + tooth;
/** The teeth plucked at a step, lowest first. */
export const teethAt = ({ holes }, step) => holes.filter((hole) => Math.floor(hole / TEETH) === step).map((hole) => hole % TEETH);

const sorted = (holes) => [...new Set(holes)].sort((a, b) => a - b);
export const newStrip = (id, name, beats = 4) => ({ id, name, beats, bars: 8, holes: [] });
export const punch = (strip, hole) => ({ ...strip, holes: strip.holes.includes(hole) ? strip.holes.filter((one) => one !== hole) : sorted([...strip.holes, hole]) });

/** More paper on the end, or less. What was punched in the paper cut off goes with it. */
export function setBars(strip, bars) {
  const next = { ...strip, bars: Math.max(BARS.least, Math.min(BARS.most, bars)) };
  return { ...next, holes: strip.holes.filter((hole) => hole < stepsOf(next) * TEETH) };
}
/** One bar's holes, counted from the start of the bar. */
export function copyBar(strip, bar) {
  const [from, size] = [bar * barSteps(strip) * TEETH, barSteps(strip) * TEETH];
  return strip.holes.filter((hole) => hole >= from && hole < from + size).map((hole) => hole - from);
}
/** Puts holes in a bar in place of what was there. */
export function fillBar(strip, bar, holes) {
  const [from, size] = [bar * barSteps(strip) * TEETH, barSteps(strip) * TEETH];
  return { ...strip, holes: sorted([...strip.holes.filter((hole) => hole < from || hole >= from + size), ...holes.map((hole) => hole + from)]) };
}

/** The steps whose holes reach the comb as the strip goes from one place to another, forwards only. */
export function passed(from, to) {
  const steps = [];
  for (let step = Math.max(0, Math.floor(from) + 1); step <= to; step += 1) steps.push(step);
  return steps;
}

const LETTERS = "cdefgabCDEFGAB^";
/**
 * Holes from written voices. c to b are the low notes, C to B the high ones, ^ the top C and - a
 * rest. A number after one is how many steps it lasts; without one it's two, a whole beat.
 */
export function holesFrom(voices) {
  const holes = [];
  const lengths = voices.map((voice) => {
    let step = 0;
    for (const [, letter, long] of voice.matchAll(/([a-gA-G^-])(\d*)/g)) {
      if (letter !== "-") holes.push(holeAt(step, LETTERS.indexOf(letter)));
      step += long ? Number(long) : 2;
    }
    return step;
  });
  return { holes: sorted(holes), steps: Math.max(...lengths), lengths };
}
