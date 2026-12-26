// The App Store catalog. Installation is a local presentation state; program
// code remains shipped with Sparetime so every feature can be hidden, restored,
// or enabled later without deleting its implementation.
import { appRelease } from "./app-releases.js";
import { getProgramAvailability } from "./availability.js";
import { findPaidProgram } from "./paid-catalog.js";
import { RESERVED_PROGRAMS } from "./programs.js";

// Names, icons and captions of paid-catalog programs come from that catalog, so
// the two can never drift.
function fromPaidCatalog(id) {
  const { name, icon, blurb } = findPaidProgram(id);
  return { id, name, icon, blurb };
}

// Apps that come with Sparetime. They start installed, and can be uninstalled
// and installed again like any other. The App Store and Settings are not listed:
// without them there would be no way to get an app back.
function fromDesktop(id) {
  const { name, icon } = RESERVED_PROGRAMS.find((program) => program.id === id);
  return { id, name, icon, builtIn: true, note: "Comes with Sparetime" };
}

const ENTRIES = [
  {
    id: "falcon",
    name: "Falcon",
    icon: "/icons/falcon.svg",
    category: "play",
    blurb: "An endless flight through an ever-tightening sky.",
    note: "Free",
    details: [
      "Tap, click or press Space to keep Falcon in the air and slip through each gap. The gaps narrow as your score climbs.",
      "Pause whenever you like. Your best score is kept on this device.",
    ],
  },
  {
    id: "hangman",
    name: "Hangman",
    icon: "/icons/hangman.svg",
    category: "play",
    blurb: "Find the word before the scarecrow is finished.",
    note: "Free",
    details: [
      "Guess a letter at a time, on screen or with your keyboard. Every letter you find brings a crow to the fence. Every miss puts up another piece of the scarecrow, and there are only six.",
      "The words come in eight boxes, from the kitchen to the valley itself, each with a clue if you ask. You can also set a word for someone sitting next to you.",
      "The word you’re on and the words you’ve found are kept on this device.",
    ],
  },
  {
    id: "dice",
    name: "Dice",
    icon: "/icons/dice.svg",
    category: "play",
    blurb: "Roll up to six dice and see the total.",
    note: "Free",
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
    blurb: "Play the computer or a friend.",
    note: "Free",
    details: [
      "Play the computer at Easy, Medium or Hard, as White or Black, or take turns with a friend on the same screen. Choose a piece to see everywhere it can go.",
      "Every rule is included, and check, checkmate and draws are called for you. Undo takes back a move, and the move list lets you look back through the whole game.",
      "Your game, and your wins, losses and draws against each level, are saved on this device.",
    ],
  },
  {
    id: "roundhouse",
    name: "Roundhouse",
    icon: "/icons/roundhouse.svg",
    category: "play",
    blurb: "Six fighters, one ring, best of three rounds.",
    note: "Free",
    details: [
      "Pick from six fighters, each with their own special. Strikes beat throws, throws beat blocks, and blocks beat strikes.",
      "Fight the computer at Easy, Medium or Hard, take on the other five in a row, or play a friend on the same keyboard. Each fighter's record is kept on this device.",
    ],
  },
  {
    id: "exchange",
    name: "Sparetime Exchange",
    icon: "/icons/exchange.svg",
    category: "everyday",
    blurb: "A small trading floor, with play money and a morning paper.",
    note: "Free",
    details: [
      "Start with $10,000 of play money and ten invented companies. Read the morning paper, decide who to believe, buy or sell, and ring the bell when you’re ready for tomorrow. Nothing moves until you do.",
      "Everything is fictional. No real money or real companies are involved.",
    ],
  },
  {
    id: "bulletin",
    name: "Bulletin",
    icon: "/icons/bulletin.svg",
    category: "together",
    blurb: "Leave a note, and see what others left.",
    note: "Free",
    details: [
      "A noticeboard on the hill below Alder Street. Short pins, newest first, with a line where you left off, and an end.",
      "Write on the paper you like, or share something from the apps you have: a station, a note, a drawing, an article, a good game. Make a page of your own with a picture, wallpaper, a signature and a station.",
      "Follow people, answer them, and meet the residents: eight characters with their own hours and a story that unfolds over four weeks. Search for people and pins, and keep the ones you love in your pocket.",
      "There are house rules, in plain words. Anything can be reported, and you can block someone so that neither of you sees the other.",
      "It opens without signing in. Your pins then stay on this device, and only you can see them. When you’re signed in to an account, you pin things up online under your own handle, where others on Bulletin can read it.",
    ],
  },
  {
    ...fromPaidCatalog("mothlight"),
    category: "play",
    note: "Free",
    details: [
      "Hold to climb and let go to come down. Guide the moth from light to light across six nights, each with something new: longer flights, breezes, bats, swaying lanterns and a storm.",
      "Finish the first night to open Until morning, where the lights never end. Land in the middle of a light to make it bright.",
      "Your best flight on each night is saved on this device.",
    ],
  },
  {
    ...fromPaidCatalog("last-kick"),
    category: "play",
    note: "Free",
    details: [
      "Aim, hold to charge, and let go to kick. Follow one player from the back yard to the last kick of the last game, through rain, wind and snow.",
      "Each place has something new to learn: a defender to wait for, a wall to bend the ball round, a keeper to fool. Then keep scoring in extra time.",
      "Your progress and best results are saved on this device.",
    ],
  },
  {
    ...fromPaidCatalog("signal-room"),
    category: "play",
    note: "Free",
    details: [
      "The Missing Noon: a radio station went silent for eleven minutes, and nobody knows why. Sit at the operator's desk with the tape from that day and find out. It takes about ten minutes.",
      "Tune in the signal, clear the noise away, work out which room it came from and when, then file your report.",
      "It is best with sound. Sounds can also be described in words, there are hints if you want them, and your place is saved on this device.",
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
  {
    ...fromDesktop("notes"),
    category: "everyday",
    blurb: "Write, list and keep what matters.",
    details: [
      "Write notes and lists, each with its own title. Export any note as a file.",
      "Notes save as you type and stay on this device. Deleted notes wait in Recently Deleted until you remove them for good.",
    ],
  },
  {
    ...fromDesktop("calendar"),
    category: "everyday",
    blurb: "Any day, and what you wrote on it.",
    details: [
      "Choose any day, past or future, and write on it. As many notes as you like, saved as you type. A small square marks the days that have something on them.",
      "Go straight to any month of any year, find a note by a word in it, and see what you wrote on this day in earlier years.",
      "It doesn’t remind you or count anything. What you write stays on this device, and goes into your backup.",
    ],
  },
  {
    ...fromDesktop("clock"),
    category: "everyday",
    blurb: "The time here and anywhere, with alarms and timers.",
    details: [
      "Keep the time of other cities beside your own, and see whether it is day or night there. Try another time to see what it would be in each of them.",
      "Set alarms, run several timers at once, and time something with laps. They carry on while you use other apps, and after a refresh.",
      "Alarms and timers ring only while Sparetime is open in a tab and this device is awake.",
    ],
  },
  {
    ...fromDesktop("calculator"),
    category: "everyday",
    blurb: "Quick sums, nothing more.",
    details: [
      "Add, subtract, multiply and divide, on screen or with your keyboard.",
    ],
  },
  {
    ...fromDesktop("internet"),
    category: "everyday",
    blurb: "A small web of its own, to wander through.",
    details: [
      "Start at the directory and follow the links: a radio station on a hill, a reading room that's open late, and a shop full of clocks. Type an address, search, go back, and keep the pages you like. Every place is invented, and it doesn't reach the real internet.",
    ],
  },
  {
    ...fromDesktop("camera"),
    category: "make",
    blurb: "Take a photo and keep it.",
    details: [
      "Take one black-and-white, pixel-dithered photo at a time, with a self-timer if you want one.",
      "Photos are made on this device. Nothing is kept unless you download it.",
    ],
  },
  {
    ...fromDesktop("pixel-draw"),
    category: "make",
    blurb: "Draw small pictures one pixel at a time.",
    details: [
      "Draw on a 32 by 32 grid with a pencil and an eraser. Undo mistakes, and export your picture as a PNG.",
      "Your drawing is saved on this device.",
    ],
  },
  {
    ...fromDesktop("tic-tac-toe"),
    category: "play",
    blurb: "Noughts and crosses, with the score kept.",
    details: [
      "Play the computer at Easy, Medium or Hard, or a friend on the same screen. Hard never loses, so a draw is a good result.",
      "Your round is saved, with a separate score for each opponent.",
    ],
  },
  {
    ...fromDesktop("radio"),
    category: "listen",
    blurb: "Ten quiet stations to leave on.",
    details: [
      "Turn the dial through ten stations: rain and a piano, a night train, waves, a café, a fire, a summer field and more. Each is made live as it plays, so nothing loops.",
      "It keeps playing when you close the window, with a pause button at the bottom of the screen. A sleep timer fades it out.",
      "Your last station and volume are remembered on this device.",
    ],
  },
  {
    ...fromDesktop("video"),
    category: "listen",
    blurb: "Short clips to watch.",
    details: [
      "Pick a clip from a small shelf and watch it. Radio pauses while a clip plays.",
    ],
  },
];

export const APP_STORE_PROGRAMS = ENTRIES.map((program) => ({
  ...program,
  cover: `/covers/${program.id}.png`,
  screenshot: `/store/${program.id}.jpg`,
  ...appRelease(program.id),
  availability: getProgramAvailability(program.id),
}));

export const APP_STORE_IDS = APP_STORE_PROGRAMS.map((program) => program.id);
export const APP_STORE_ID_SET = new Set(APP_STORE_IDS);
export const BUILT_IN_ID_SET = new Set(APP_STORE_PROGRAMS.filter((program) => program.builtIn).map((program) => program.id));

/** The App Store's front page, by what someone feels like doing. Every app sits on one shelf. */
export const SHELVES = [
  { id: "five", name: "Five minutes", line: "Quick to start, easy to leave.", apps: ["falcon", "dice", "mothlight", "last-kick"] },
  { id: "friend", name: "With a friend", line: "Pull up a chair. They’re good alone, too.", apps: ["chess", "tic-tac-toe", "roundhouse", "hangman"] },
  { id: "settle", name: "Settle in", line: "Something to stay with.", apps: ["signal-room", "exchange", "internet", "radio", "video"] },
  { id: "make", name: "Make something", line: "Small things, made by you.", apps: ["pixel-draw", "pattern-maker", "photo-booth", "camera"] },
  { id: "everyday", name: "Everyday", line: "For keeping track of things.", apps: ["notes", "calendar", "clock", "calculator"] },
  { id: "together", name: "Together", line: "Other people, at an easy pace.", apps: ["bulletin"] },
];

// Today's pick goes round these, a day each.
const PICKS = ["mothlight", "chess", "signal-room", "last-kick", "pixel-draw", "hangman", "radio", "exchange", "roundhouse", "internet", "pattern-maker", "tic-tac-toe", "clock"];

/** The app put forward on a day, by the visitor's own calendar, among the ones that can be opened. */
export function pickFor(date, programs) {
  const choices = PICKS.map((id) => programs.find((program) => program.id === id)).filter(Boolean);
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return choices[((day % choices.length) + choices.length) % choices.length] ?? null;
}

/** What an app's button says. */
export const appVerb = ({ id, category }) => (category === "play" || id === "exchange" ? "Play" : "Open");

/** Store sections, in shelf order. Labels come from CATEGORIES in machine.js. */
export const APP_STORE_SECTIONS = ["everyday", "make", "play", "listen", "together"];

export function isAppStoreProgram(id) {
  return APP_STORE_ID_SET.has(id);
}

export function findAppStoreProgram(id) {
  return APP_STORE_PROGRAMS.find((program) => program.id === id) ?? null;
}
