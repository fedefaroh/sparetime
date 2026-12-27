// The strips that come in Music Box's lid: old tunes anyone may play, and two written for Sparetime.
import { barSteps, holesFrom } from "./music-box.js";

const C = "c2 e2 g2 ";
const F = "c2 f2 a2 ";
const G = "d2 g2 b2 ";
const JACQUES = "C D E C C D E C E F G4 E F G4 G1 A1 G1 F1 E C G1 A1 G1 F1 E C C g C4 C g C4";
const CLAIR = "C C C D E4 D4 C E D D C8 ";
const CLAIR_LOW = "c4 e4 g4 g4 e4 g4 c8 ";
const JOY = "E E F G G F E D C C D E ";
export const WRITTEN = [
  { id: "windows", name: "Thirty Windows", by: "Written for Sparetime", beats: 3, voices: ["E4 G2 A4 G2 E4 D2 C6 D4 F2 A4 G2 E2 F2 D2 C6 E1 F1 G2 ^2 ^2 A4 G1 A1 G2 E2 F6 D1 E1 F2 A2 G2 E4 D2 C2 b2 C6", C + "c2 f2 c2 " + C + "a2 e2 c2 " + "d2 f2 a2 " + "c2 f2 c2 " + "d2 b2 g2 " + "c6 " + C + "f2 c2 a2 " + C + F + "d2 f2 a2 " + C + G + "c6"] },
  { id: "bus", name: "The Last Number Four", by: "Written for Sparetime", beats: 4, voices: ["A E C E B G4 E A1 B1 ^ B A G6 -2 F C a C E4 D C D b C D E8 A E C E B G4 E A1 B1 ^ B G A6 -2 F A G E F E D b C D b g a8", "e4 a4 e4 g4 f4 a4 d4 g4 c4 f4 c4 g4 g4 f4 e4 g4 e4 a4 e4 g4 f4 g4 d4 a4 c4 f4 c4 g4 f4 g4 c4 e4"] },
  { id: "twinkle", name: "Twinkle, Twinkle", by: "Traditional", beats: 4, voices: ["C C G G A A G4 F F E E D D C4 G G F F E E D4 G G F F E E D4 C C G G A A G4 F F E E D D C4", "c4 e4 f4 e4 d4 c4 g4 c4 e4 d4 c4 g4 e4 d4 c4 g4 c4 e4 f4 e4 d4 c4 g4 c4"] },
  { id: "jacques", name: "Frère Jacques, as a round", by: "Traditional", beats: 4, voices: [JACQUES, `-16 ${JACQUES.toLowerCase()}`] },
  { id: "clair", name: "Au clair de la lune", by: "Traditional", beats: 4, voices: [`${CLAIR}${CLAIR}D D D D a4 a4 D C b a g8 ${CLAIR}`, `${CLAIR_LOW}${CLAIR_LOW}g4 f4 d4 f4 f4 d4 d4 b4 ${CLAIR_LOW}`] },
  { id: "joy", name: "Ode to Joy", by: "Beethoven", beats: 4, voices: [`${JOY}E3 D1 D4 ${JOY}D3 C1 C4 D D E C D E1 F1 E C D E1 F1 E D C D g4 ${JOY}D3 C1 C4`, "c4 c4 g4 g4 c4 g4 c4 g4 c4 c4 g4 g4 c4 g4 g4 c4 g4 c4 g4 c4 g4 e4 a4 d4 c4 c4 g4 g4 c4 g4 g4 c4"] },
  { id: "lullaby", name: "Lullaby", by: "Brahms", beats: 3, voices: ["-4 E1 E1 G3 E1 E2 G4 E1 G1 ^2 B3 A1 A2 G2 D1 E1 F2 D2 D1 E1 F4 D1 F1 B1 A1 G2 B2 ^4 C1 C1 ^4 A1 F1 G4 E1 C1 F2 G2 A2 G4 C1 C1 ^4 A1 F1 G4 E1 C1 F2 E2 D2 C6 -6", `-6 ${C}${C}${C}${G}${G}${G}${G}${C}${F}${C}d2 g2 f2 ${C}${F}${C}${G}c6 -6`] },
];
/** Each as a strip, ready for the comb. They can be played but not punched: a copy can. */
export const LID = WRITTEN.map(({ id, name, by, beats, voices }) => {
  const { holes, steps } = holesFrom(voices);
  return { id: `lid-${id}`, name, by, beats, bars: Math.ceil(steps / barSteps({ beats })), holes };
});
