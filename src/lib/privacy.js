// What Sparetime keeps, in plain words. These say what the code does: when the code changes, they change with it.
// Only Sparetime is named here: not what it's built on, and not who runs it. No React.
export const AGREEMENT = "2026-12-31"; // goes up when accountKeeps says something new

export const PROMISES = [
  ["What you make stays here", "Your notes, drawings, games and settings are kept in this browser, on this device. Sparetime doesn’t send them anywhere."],
  ["Nobody’s watching", "No ads, no trackers, and nothing about you is sold. Sparetime never asks for your camera, your microphone or where you are."],
];
/** `bulletin` is whether Bulletin is open to them: nothing is said about it before it is. */
export const accountKeeps = (bulletin) => [
  ["Your email and password", "They’re there to let you in, and for nothing else. Nobody using Sparetime sees your email."],
  ["That you passed the age question", "Only that you did, and when. Your birthday is checked on this device, then forgotten."],
  ...(bulletin ? [["What you put on Bulletin", "Your page, pins and answers, which everyone there can read, and your pocket, blocks and reports, which they can’t."]] : []),
  ["If you change your mind", "Delete your account whenever you like, in Settings under You. Everything on this list goes with it."],
];
