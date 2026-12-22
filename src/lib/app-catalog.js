// The private App Store catalog. Installation is a local presentation state;
// program code remains shipped with Sparetime so every feature can be hidden,
// restored, or enabled later without deleting its implementation.
import { getProgramAvailability } from "./availability.js";

export const APP_STORE_PROGRAMS = [
  {
    id: "falcon",
    name: "Falcon",
    icon: "/icons/falcon.svg",
    category: "play",
    blurb: "An endless flight through an ever-tightening sky.",
    note: "Private preview",
    availability: getProgramAvailability("falcon"),
  },
  {
    id: "hangman",
    name: "Hangman",
    icon: "/icons/hangman.svg",
    category: "play",
    blurb: "Find the word before the last line is drawn.",
    note: "Private preview",
    availability: getProgramAvailability("hangman"),
  },
  {
    id: "exchange",
    name: "Sparetime Exchange",
    icon: "/icons/exchange.svg",
    category: "everyday",
    blurb: "Watch a fictional market and make simulated decisions.",
    note: "Private preview",
    availability: getProgramAvailability("exchange"),
  },
];

export const APP_STORE_IDS = APP_STORE_PROGRAMS.map((program) => program.id);
export const APP_STORE_ID_SET = new Set(APP_STORE_IDS);

export function isAppStoreProgram(id) {
  return APP_STORE_ID_SET.has(id);
}

export function findAppStoreProgram(id) {
  return APP_STORE_PROGRAMS.find((program) => program.id === id) ?? null;
}
