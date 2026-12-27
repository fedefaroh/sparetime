// What Music Box keeps on this device: the strips a person has punched, and how they like them played.
import { BARS, NAME_LENGTH, PACES, TEETH, newStrip, stepsOf } from "./music-box.js";
import { LID } from "./music-box-tunes.js";

export const MUSIC_BOX_KEY = "sparetime.music-box";
export const MOST_STRIPS = 30;
export const emptyBox = () => ({ strips: [], pace: "steady", joined: false });

function parseStrip(value) {
  if (!value || typeof value !== "object" || typeof value.id !== "string" || !/^strip-\d+$/.test(value.id)) return null;
  const strip = { id: value.id, name: typeof value.name === "string" ? value.name.slice(0, NAME_LENGTH) : "", beats: value.beats === 3 ? 3 : 4, bars: 8, holes: [] };
  if (Number.isInteger(value.bars) && value.bars >= BARS.least && value.bars <= BARS.most) strip.bars = value.bars;
  const most = stepsOf(strip) * TEETH;
  if (Array.isArray(value.holes)) strip.holes = [...new Set(value.holes.filter((hole) => Number.isInteger(hole) && hole >= 0 && hole < most))].sort((a, b) => a - b);
  return strip;
}
export function parseBox(raw) {
  let value = null;
  try {
    value = JSON.parse(raw);
  } catch {
    // Starts with only what's in the lid.
  }
  const strips = [];
  for (const one of Array.isArray(value?.strips) ? value.strips : []) {
    const strip = parseStrip(one);
    if (strip && strips.length < MOST_STRIPS && !strips.some(({ id }) => id === strip.id)) strips.push(strip);
  }
  return { strips, pace: PACES.some(([id]) => id === value?.pace) ? value.pace : "steady", joined: value?.joined === true };
}

export const findStrip = (box, id) => box.strips.find((strip) => strip.id === id) ?? LID.find((strip) => strip.id === id) ?? null;
export const isLidStrip = (strip) => LID.some(({ id }) => id === strip.id);
export const titleOf = ({ name }) => name.trim() || "Strip without a name";
export const keepStrip = (box, strip) => ({ ...box, strips: box.strips.map((one) => (one.id === strip.id ? strip : one)) });
export const throwAway = (box, id) => ({ ...box, strips: box.strips.filter((strip) => strip.id !== id) });
const nextId = ({ strips }) => `strip-${Math.max(0, ...strips.map(({ id }) => Number(id.slice(6)))) + 1}`;
/** Adds a strip at the front: a clean one, or a copy of `from`. Returns { box, id }, or null when the drawer is full. */
export function addStrip(box, { beats = 4, from = null } = {}) {
  if (box.strips.length >= MOST_STRIPS) return null;
  const id = nextId(box);
  const strip = from ? { id, name: `${titleOf(from)}, copy`.slice(0, NAME_LENGTH), beats: from.beats, bars: from.bars, holes: from.holes } : newStrip(id, "", beats);
  return { box: { ...box, strips: [strip, ...box.strips] }, id };
}
