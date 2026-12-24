// The App Store catalog. Installation is a local presentation state; program
// code remains shipped with Sparetime so every feature can be hidden, restored,
// or enabled later without deleting its implementation.
import { getProgramAvailability } from "./availability.js";
import { findPaidProgram } from "./paid-catalog.js";

// Names, icons and captions of paid-catalog programs come from that catalog, so
// the two can never drift.
function fromPaidCatalog(id) {
  const { name, icon, blurb } = findPaidProgram(id);
  return { id, name, icon, blurb };
}

const ENTRIES = [
  {
    id: "falcon",
    name: "Falcon",
    icon: "/icons/falcon.svg",
    category: "play",
    blurb: "An endless flight through an ever-tightening sky.",
    note: "Private preview",
    details: [
      "Tap, click or press Space to keep Falcon in the air and slip through each gap. The gaps narrow as your score climbs.",
      "Your best score is kept on this device.",
    ],
  },
  {
    id: "hangman",
    name: "Hangman",
    icon: "/icons/hangman.svg",
    category: "play",
    blurb: "Find the word before the last line is drawn.",
    note: "Private preview",
    details: [
      "Choose Easy, Medium or Hard, then guess one letter at a time on screen or with your keyboard.",
      "Wins, losses and your best streak are kept on this device.",
    ],
  },
  {
    id: "dice",
    name: "Dice",
    icon: "/icons/dice.svg",
    category: "play",
    blurb: "Roll up to six dice and see the total.",
    note: "Private preview",
    details: [
      "Choose from one to six dice and roll. Each roll shows its faces and total, with your last ten rolls listed below.",
      "Your number of dice and recent rolls are kept on this device.",
    ],
  },
  {
    id: "chess",
    name: "Chess",
    icon: "/icons/chess.svg",
    category: "play",
    blurb: "A full game for two on one screen.",
    note: "Private preview",
    details: [
      "Take turns on the same screen. Choose a piece to see everywhere it can go; castling, en passant and promotion are all included.",
      "Check, checkmate and draws are called for you. Undo takes back a move, and your game is saved on this device.",
    ],
  },
  {
    id: "journal",
    name: "Sparetime Journal",
    icon: "/icons/journal.svg",
    category: "everyday",
    blurb: "One page a day, kept on this device.",
    note: "Private preview",
    details: [
      "Opens on today's page, ready to write. Go back to any earlier day to read it, change it, or fill in one you missed.",
      "Everything saves as you type and stays on this device. You can export any page as a text file.",
    ],
  },
  {
    id: "wardrobe",
    name: "Wardrobe",
    icon: "/icons/wardrobe.svg",
    category: "everyday",
    blurb: "Your clothes, and outfits made from them.",
    note: "Private preview",
    details: [
      "Add what you own with a name, type and color, then put pieces together into outfits you can come back to.",
      "Everything is saved on this device, and you can change or delete any of it later.",
    ],
  },
  {
    id: "fieldhouse",
    name: "Fieldhouse",
    icon: "/icons/fieldhouse.svg",
    category: "everyday",
    blurb: "A log of your workouts and games.",
    note: "Private preview",
    details: [
      "Write down what you did, when, for how long, and anything worth remembering. Look back month by month.",
      "Everything is saved on this device, and you can change or delete any entry later.",
    ],
  },
  {
    id: "roundhouse",
    name: "Roundhouse",
    icon: "/icons/roundhouse.svg",
    category: "everyday",
    blurb: "A round timer with rests between.",
    note: "Private preview",
    details: [
      "Set the number of rounds, how long each one lasts and the rest between them. A sound marks every change, so you don't have to watch the screen.",
      "The timer keeps going while you use other programs. Your settings are saved on this device.",
    ],
  },
  {
    id: "exchange",
    name: "Sparetime Exchange",
    icon: "/icons/exchange.svg",
    category: "everyday",
    blurb: "Watch a fictional market and make simulated decisions.",
    note: "Private preview",
    details: [
      "Follow ten invented companies, keep a watchlist, and buy or sell shares with simulated cash. Advance the market a day at a time and see what the news does to prices.",
      "Everything is fictional. No real money or real companies are involved.",
    ],
  },
  {
    ...fromPaidCatalog("mothlight"),
    category: "play",
    note: "Free",
    details: ["Hold to climb and release to land. Guide the moth from porch light to porch light until the route is complete."],
  },
  {
    ...fromPaidCatalog("last-kick"),
    category: "play",
    note: "Free",
    details: ["Aim left or right, hold to charge, and release to kick. Play through each scene to reach the final penalty."],
  },
  {
    ...fromPaidCatalog("signal-room"),
    category: "play",
    note: "First transmission free",
    details: [
      "Sit at the operator's desk, listen across the channels and follow the transcript as a broadcast goes wrong.",
      "The first transmission is free. The full investigation needs preview access on your account.",
    ],
  },
  {
    ...fromPaidCatalog("photo-booth"),
    category: "make",
    note: "Free",
    details: ["Four timed black-and-white photos, stacked in one strip you can save. It uses your camera, and your photos stay on this device."],
  },
  {
    ...fromPaidCatalog("pattern-maker"),
    category: "make",
    note: "Free",
    details: ["Draw on a small 8 by 8 tile and watch it repeat, mirror or rotate into a full pattern as you work."],
  },
];

export const APP_STORE_PROGRAMS = ENTRIES.map((program) => ({
  ...program,
  screenshot: `/store/${program.id}.jpg`,
  availability: getProgramAvailability(program.id),
}));

export const APP_STORE_IDS = APP_STORE_PROGRAMS.map((program) => program.id);
export const APP_STORE_ID_SET = new Set(APP_STORE_IDS);

/** Store sections, in shelf order. Labels come from CATEGORIES in machine.js. */
export const APP_STORE_SECTIONS = ["play", "make", "everyday"];

export function isAppStoreProgram(id) {
  return APP_STORE_ID_SET.has(id);
}

export function findAppStoreProgram(id) {
  return APP_STORE_PROGRAMS.find((program) => program.id === id) ?? null;
}
