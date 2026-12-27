// Photographing a car from the Garage: where it stands, how it's lit, and where the camera is. See night-drive-develop.js for the picture itself. No React.
import { isTime, isWeather } from "./night-drive-sky.js";

// The Garage, a roll of paper hung in it, or a place on one of the six roads: `at` is how far along, `out` how far across, and `look` which way the camera faces.
export const PLACES = Object.freeze([
  { id: "garage", name: "The Garage" },
  { id: "light", name: "Pale paper", paper: "light" },
  { id: "dark", name: "Dark paper", paper: "dark" },
  { id: "hill", name: "Over the valley", road: "hill", at: 840, out: -1.5, look: -0.45 },
  { id: "town", name: "The square", road: "town", at: 60, out: -1, look: -0.6 },
  { id: "coast", name: "Lighthouse point", road: "coast", at: 930, out: 2, look: 0.35 },
  { id: "forest", name: "The old oaks", road: "forest", at: 930, out: 1.5, look: 0 },
  { id: "airfield", name: "The runway", road: "airfield", at: 120, out: 1, look: 0.35 },
  { id: "mast", name: "The observatory", road: "mast", at: 1990, out: 1, look: 0.4 },
]);
export const LIGHTS = Object.freeze([["soft", "Both lamps", "Even, and shows everything."], ["one", "One lamp", "From the left. Darker on the far side."], ["own", "Its own lights", "The headlights, and not much else."]]);
export const FRAMES = Object.freeze([["wide", "Wide", 640, 360], ["square", "Square", 440, 440], ["tall", "Tall", 400, 500]]); // and how large the photograph is
/** What the camera can do: [from, to, a step]. */
export const REACHES = Object.freeze({ up: [0.4, 3, 0.05], near: [0.75, 2, 0.05], aside: [-0.3, 0.3, 0.02] });
export const FIRST_SHOT = Object.freeze({ place: "garage", light: "soft", time: "night", weather: "clear", up: 1.2, near: 1.1, aside: 0, frame: "wide", turn: 2.4 });

export const placeOf = (id) => PLACES.find((place) => place.id === id);
export const frameOf = (id) => FRAMES.find(([frame]) => frame === id);
export const within = (part, value) => Math.max(REACHES[part][0], Math.min(REACHES[part][1], value));
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
/** How a photograph was set up, with anything missing or damaged put right. */
export function parseShot(saved) {
  const known = { place: placeOf, light: (id) => LIGHTS.some(([light]) => light === id), time: isTime, weather: isWeather, frame: frameOf, turn: isNumber };
  return Object.fromEntries(Object.entries(FIRST_SHOT).map(([part, usual]) => {
    const value = saved?.[part];
    if (REACHES[part]) return [part, isNumber(value) ? within(part, value) : usual];
    return [part, known[part](value) ? value : usual];
  }));
}
