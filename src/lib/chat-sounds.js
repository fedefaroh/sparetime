// Sparetime Chat's sounds: soft, and few. It's an app, so it follows Apps in Settings.
import { soundTools } from "./system-sounds.js";

const { note, rustle } = soundTools("apps"), run = (pitches, gap, length, level) => pitches.forEach((pitch, i) => note(pitch, { after: i * gap, length, level }));
/** The paper moving up as they start to answer. */
export const answerSound = () => { rustle({ length: 0.12, pitch: 1700, sharp: 0.7, level: 0.05, fade: 3 }); note(392, { length: 0.5, level: 0.018 }); };
export const sentSound = () => rustle({ length: 0.06, pitch: 1300, sharp: 0.8, level: 0.05, fade: 4 });
const tap = (pitch) => rustle({ length: 0.05, pitch, sharp: 1.4, level: 0.07, fade: 4 });
// What each thing in the room sounds like when it's pressed.
const THINGS = {
  lamp: () => tap(2100), sky: () => rustle({ length: 0.5, pitch: 700, sharp: 0.5, level: 0.03, fade: 1.5 }), chime: () => run([784, 988, 1175, 880, 1319], 0.17, 1.5, 0.02), jar: () => { tap(1500); run([1175, 1319], 0.2, 0.7, 0.01); }, gull: () => rustle({ length: 0.35, pitch: 900, sharp: 0.8, level: 0.05, fade: 2 }), ship: () => { note(147, { length: 1.1, level: 0.05 }); note(147, { after: 1.3, length: 0.7, level: 0.04 }); },
  straps: () => [0, 0.3, 0.6].forEach((after) => rustle({ after, length: 0.07, pitch: 520, sharp: 1.6, level: 0.06 })), passing: () => [0, 0.16, 0.5, 0.66, 1, 1.16, 1.5, 1.66].forEach((after) => rustle({ after, length: 0.09, pitch: 260, sharp: 1, level: 0.08 })), kettle: () => { rustle({ length: 1.4, pitch: 1800, sharp: 0.6, level: 0.025, fade: 1 }); note(1568, { after: 0.7, length: 1, level: 0.01 }); }, jars: () => [0, 0.12, 0.24, 0.36].forEach((after) => tap(1100 + after * 900)), passer: () => [0, 0.5, 1, 1.5].forEach((after) => rustle({ after, length: 0.05, pitch: 420, sharp: 1.2, level: 0.05 })), cake: () => note(1760, { length: 0.8, level: 0.016 }),
  blooms: () => run([523, 659, 784], 0.14, 0.9, 0.018), butterfly: () => run([1047, 1319], 0.12, 0.5, 0.01), windows: () => run([440, 554, 659, 880], 0.1, 0.5, 0.014), rocket: () => { rustle({ length: 0.7, pitch: 1400, sharp: 0.7, level: 0.04, fade: 1 }); rustle({ after: 0.85, length: 0.6, pitch: 320, sharp: 0.5, level: 0.1, fade: 3 }); }, fire: () => [0, 0.09, 0.2, 0.34, 0.5].forEach((after) => tap(900 + after * 1500)), cuckoo: () => { for (const after of [0, 1.3, 2.6]) { note(659, { after, length: 0.3, level: 0.03 }); note(523, { after: after + 0.32, length: 0.45, level: 0.03 }); } },
  face: () => run([523, 659], 0.08, 0.3, 0.018), five: () => rustle({ length: 0.07, pitch: 1000, sharp: 0.6, level: 0.13, fade: 4 }), pet: () => run([880, 1047], 0.07, 0.2, 0.014), harp: () => run([523, 659, 784, 659], 0.22, 0.5, 0.022), use: () => tap(760),
};
export const thingSound = (id) => THINGS[id]?.();
