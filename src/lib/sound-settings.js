// What a person has chosen to hear. One switch for everything is saved by itself
// (sparetime.system-sounds); this is what it covers, and how loud. No React.
export const SOUND_KEY = "sparetime.sound-choices";
export const SOUND_KINDS = [
  { id: "system", label: "Sparetime", detail: "Soft notes when you arrive, and as things open and close." },
  { id: "games", label: "Games", detail: "The pieces, the cards, the dice, the ball and the bell." },
  { id: "apps", label: "Apps", detail: "Music Box’s tunes, and small clicks like Calculator’s keys." },
  { id: "alarms", label: "Alarms and timers", detail: "Clock ringing when it’s time." },
];
export const VOLUMES = { quiet: { label: "Quiet", gain: 0.5 }, normal: { label: "Normal", gain: 1 }, full: { label: "Full", gain: 1.8 } };
export const ALL_SOUNDS = Object.freeze({ system: true, games: true, apps: true, alarms: true, volume: "normal" });

export function parseSounds(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Starts with everything on.
  }
  const kinds = SOUND_KINDS.map(({ id }) => [id, saved?.[id] !== false]);
  return { ...Object.fromEntries(kinds), volume: Object.hasOwn(VOLUMES, saved?.volume ?? "") ? saved.volume : ALL_SOUNDS.volume };
}
