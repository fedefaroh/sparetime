// Music Box's sounds. It's an app, so it follows Apps in Settings. The browser's audio clock does the timing.
import { pitchOf } from "./music-box.js";
import { soundTools } from "./system-sounds.js";

const { note, rustle, stroke } = soundTools("apps");
/** One tooth of the comb: a clear note that rings longer the lower it is, and a small bright edge as it lets go. */
export function pluckSound(tooth, after = 0) {
  const pitch = pitchOf(tooth);
  note(pitch, { after, length: 2.1 - tooth * 0.07, level: 0.05 });
  note(pitch * 4, { after, length: 0.18, level: 0.007 });
}
export const punchSound = () => rustle({ length: 0.03, pitch: 1300, sharp: 1.5, level: 0.16, fade: 5 });
/** A strip taken out of its place, or put back. */
export const paperSound = () => rustle({ length: 0.14, pitch: 1900, sharp: 0.8, level: 0.07, fade: 3 });
export const patchSound = () => stroke({ length: 0.08, pitch: 2400, to: 1900, level: 0.08, soft: true });
