// Sparetime Chat's sounds: soft, and few. It's an app, so it follows Apps in Settings.
import { soundTools } from "./system-sounds.js";

const { note, rustle } = soundTools("apps");
/** The paper moving up as they start to answer. */
export const answerSound = () => { rustle({ length: 0.12, pitch: 1700, sharp: 0.7, level: 0.05, fade: 3 }); note(392, { length: 0.5, level: 0.018 }); };
export const sentSound = () => rustle({ length: 0.06, pitch: 1300, sharp: 0.8, level: 0.05, fade: 4 });
