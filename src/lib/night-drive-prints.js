// The photographs kept in the Garage. Each is the picture itself, so it never changes whatever happens to the car, and
// beside it how it was set up. No React.
import { LONGEST_CAR_NAME, parsePlan, tidyCarName } from "./night-drive-garage.js";
import { MOST_TONES } from "./night-drive-light.js";
import { frameOf, parseShot, placeOf } from "./night-drive-shoot.js";
import { skyName } from "./night-drive-sky.js";

export const NIGHT_DRIVE_PRINTS_KEY = "sparetime.night-drive.photographs";
export const MOST_PRINTS = 24;

// Every pixel is one of a few grays, so it packs small: about 30 kilobytes.
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const toText = (bytes) => {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
};
export const pack = async (tones) => toText(await through(tones, new CompressionStream("deflate-raw")));
/** The grays of a kept photograph: { width, height, tones }. Throws if it's damaged. */
export async function unpack({ picture, shot }) {
  const [, , width, height] = frameOf(shot.frame);
  const tones = await through(Uint8Array.from(atob(picture), (letter) => letter.charCodeAt(0)), new DecompressionStream("deflate-raw"));
  if (tones.length !== width * height || tones.some((tone) => tone >= MOST_TONES)) throw new Error("Not a photograph");
  return { width, height, tones };
}

const isWhen = (value) => Number.isSafeInteger(value) && value > 0;
/** The latest first, with anything damaged left out. */
export function parsePrints(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // unreadable: none
  }
  const seen = new Set();
  return (saved?.version === 1 && Array.isArray(saved.photographs) ? saved.photographs : []).flatMap((one) => {
    if (!isWhen(one?.id) || !isWhen(one.at) || seen.has(one.id) || typeof one.picture !== "string" || !one.picture) return [];
    seen.add(one.id);
    return [{ id: one.id, at: one.at, name: tidyCarName(one.name) || "A car", plan: parsePlan(one.plan), shot: parseShot(one.shot), picture: one.picture }];
  }).sort((a, b) => b.at - a.at).slice(0, MOST_PRINTS);
}
export const printsText = (prints) => JSON.stringify({ version: 1, photographs: prints });
export const addPrint = (prints, print) => (prints.length >= MOST_PRINTS || prints.some(({ id }) => id === print.id) ? prints : [...prints, print].sort((a, b) => b.at - a.at));

/** Where it was and what the sky was doing: "Lighthouse point. Dusk, clear." There's no sky on paper. */
export function printWords({ shot }) {
  const place = placeOf(shot.place);
  return `${place.name}.${place.paper ? "" : ` ${skyName(shot.time, shot.weather)}.`}`;
}
/** What it's called as a file. */
export const printFile = ({ name }) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, LONGEST_CAR_NAME) || "night-drive"}.png`;
