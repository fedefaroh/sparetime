// The Missing Noon: Signal Room's first case, from the first turn of the dial to the report.
// Everything here is words and rules; the recordings are in signal-tapes.js.

export const CASE = {
  title: "The Missing Noon",
  job: "Alder Street went silent at noon. The transmitter never stopped, and nobody knows why. The tape from that day is still on the line. Find out what happened.",
};

/** The case in order. `clue` is written in the notebook when the step is done. */
export const STEPS = [
  {
    id: "tune",
    part: 1,
    title: "Find the signal",
    task: "Turn the dial and listen. You want the lost minutes from noon, not today's program.",
    clue: { id: "quiet", name: "A clean quiet", text: "The line was open the whole time. It isn't static. It's a quiet room." },
    done: "That's it. The static stops and leaves a clean quiet, like a room just after someone has stopped speaking.",
    hints: ["Two places on the dial have something loud on them. Neither is the one.", "Look for the place where even the static goes away. It's in the last third of the dial."],
  },
  {
    id: "clean",
    part: 2,
    title: "Clean it",
    task: "Something is under the quiet. Take out the hum, the hiss and the voices. Take out too much and it goes too.",
    clue: { id: "piano", name: "A piano", text: "Someone is playing in the building while listeners at home hear nothing." },
    done: "There it is. A piano, slow and a long way off, and one of its keys only clicks.",
    hints: ["Each control is best somewhere past the middle or near it, never at the end.", "Try the hum at 6, the hiss at 5 and the voices at 7."],
  },
  {
    id: "place",
    part: 3,
    title: "Place it",
    task: "Four rooms have a piano. Listen to what else is in the room, then compare it with each room's test tape.",
    clue: { id: "room", name: "Studio B", text: "The piano was in Studio B. The hall clock and a knocking pipe are on the tape." },
    done: "The same clock and the same knocking pipe. It was Studio B. The day sheet says that room was empty and locked.",
    hints: ["Listen past the piano. Two other sounds keep coming back.", "One is a large, slow clock. Only one room is next to it."],
  },
  {
    id: "cut",
    part: 4,
    title: "Time it: the cut",
    task: "This is the moment the program was lost. What do you hear just as the announcer stops?",
    clue: { id: "clicks", name: "Two clicks", text: "As the announcer stops: one cord pulled out, and one pushed in." },
    done: "Two clicks. A cord coming out of the board, and going back in somewhere else.",
    hints: ["Play it again and listen only to the second after his last word."],
  },
  {
    id: "time",
    part: 4,
    title: "Time it: the clock",
    task: "Keep listening after the clicks. The hall clock strikes soon after them. So when did the silence really begin?",
    clue: { id: "time", name: "11:56", text: "The silence began at 11:56. The station log says 12:00." },
    done: "11:56. The log is four minutes out, and the first caller rang two minutes before it says anything was wrong.",
    hints: ["Count the strikes. Then read the operator's card.", "It strikes twelve, but that clock runs four minutes fast."],
  },
  { id: "report", part: 5, title: "File your report", task: "Say what silenced the station, who did it, and the two things that prove it.", hints: ["Which of your clues is the sound of something being done?", "Pair the two clicks with the room, or with the rule on the operator's card."] },
];
export const PARTS = ["Find it", "Clean it", "Place it", "Time it", "Report it"];
export const SOLVED = STEPS.length; // the step number of a finished case
export const cluesAt = (step) => STEPS.slice(0, step).flatMap(({ clue }) => clue ?? []);

// ---- 1. The dial ----
export const DIAL = 100;
const REACH = 7; // how far either side a signal can be heard
export const SIGNALS = [
  { id: "today", at: 22, heard: "A man reading farm prices.", answer: "That's today's program. The lost minutes are somewhere else on the dial." },
  { id: "pips", at: 47, heard: "Three pips, over and over.", answer: "That's a time signal from another station. Keep turning." },
  { id: "quiet", at: 74, heard: "Nothing at all. Even the static has gone." },
];
/** How strongly each signal, and the static, comes in at a place on the dial, from 0 to 1. */
export function mixTune(place) {
  const mix = Object.fromEntries(SIGNALS.map(({ id, at }) => [id, Math.max(0, 1 - Math.abs(place - at) / REACH)]));
  return { ...mix, static: 1 - Math.min(1, Math.max(...Object.values(mix)) * 1.2) };
}
const nearest = (place) => SIGNALS.find(({ id }) => mixTune(place)[id] >= 0.55);
export const heardAt = (place) => nearest(place)?.heard ?? (mixTune(place).static < 1 ? "Something is coming through the static." : "Static.");
export function judgeTune(place) {
  const signal = nearest(place);
  if (!signal) return { right: false, text: mixTune(place).static < 1 ? "You're close to something. Turn a little further." : "That's only static. Listen for where it changes." };
  return signal.id === "quiet" ? { right: true } : { right: false, text: signal.answer };
}

// ---- 2. The filters ---- each is right from `low` to `high`, and takes the tape with it above that.
export const MOST = 10;
export const FILTERS = [
  { id: "hum", name: "Hum", low: 5, high: 7, covering: "The hum is still covering something.", gone: "You've taken out so much hum that the low sounds went with it." },
  { id: "hiss", name: "Hiss", low: 4, high: 6, covering: "There's still too much hiss.", gone: "You've taken out so much hiss that the clicks and ticks went with it." },
  { id: "voices", name: "Voices", low: 6, high: 8, covering: "Voices from the next line are still in the way.", gone: "You've taken out the voices, and the music with them." },
];
export const UNTOUCHED = { hum: 0, hiss: 0, voices: 0 };
const KEPT = { hum: "low", hiss: "high", voices: "piano" }; // the part of the tape each filter can take away
export function mixClean(taken) {
  return Object.fromEntries(FILTERS.flatMap(({ id, low, high }) => {
    const value = taken[id];
    return [[id, Math.max(0, 1 - value / low)], [KEPT[id], value > high ? (MOST - value) / (MOST - high) / 2 : 1]];
  }));
}
export function judgeClean(taken) {
  const wrong = FILTERS.map((filter) => ({ ...filter, value: taken[filter.id] })).find(({ value, low, high }) => value < low || value > high);
  return wrong ? { right: false, text: wrong.value < wrong.low ? wrong.covering : wrong.gone } : { right: true };
}

// ---- 3. The rooms ----
export const ROOMS = [
  { id: "studio-a", name: "Studio A", about: "A grand piano. The window is over the tram stop.", heard: "A tram grinding past, and the buzz of a lamp.", answer: "There's no tram on the tape, and the announcer was in Studio A." },
  { id: "studio-b", name: "Studio B", about: "An upright. The hall clock hangs on the other side of the wall.", heard: "A large, slow clock, and a pipe that knocks three times." },
  { id: "canteen", name: "Canteen", about: "An old upright. The kitchen is next door.", heard: "Cups on saucers, and a kettle coming to the boil.", answer: "There's no kitchen on the tape. Listen for something steady." },
  { id: "rehearsal", name: "Rehearsal room", about: "An upright. The boiler is under the floor.", heard: "The boiler, thumping quickly under the floor.", answer: "The boiler thumps much faster than anything on the tape. What you heard was a clock." },
];
export const judgeRoom = (id) => (id === "studio-b" ? { right: true } : { right: false, text: ROOMS.find((room) => room.id === id)?.answer });

// ---- 4. The cut, and the time ----
export const CUTS = [
  { id: "door", label: "A door closing", answer: "A door is one heavy sound. This is lighter, and there is more than one." },
  { id: "clicks", label: "Two clicks, close together" },
  { id: "switch", label: "One switch, thrown once", answer: "Close, but listen again. It happens twice." },
  { id: "nothing", label: "Nothing at all", answer: "There is something there. Listen to the second right after his last word." },
];
export const TIMES = [
  { id: "11:41", label: "11:41", answer: "At a quarter to twelve that clock would strike once. Count the strikes again." },
  { id: "11:56", label: "11:56" },
  { id: "12:00", label: "12:00", answer: "That's what the log says, and what the hall clock says. Read what the operator's card says about that clock." },
  { id: "12:04", label: "12:04", answer: "That's the wrong way round. A fast clock strikes before the hour has really come." },
];
const judgeChoice = (choices, id) => {
  const choice = choices.find((one) => one.id === id);
  return { right: Boolean(choice) && !choice.answer, text: choice?.answer };
};
export const judgeCut = (id) => judgeChoice(CUTS, id);
export const judgeTime = (id) => judgeChoice(TIMES, id);

// ---- 5. The report ----
export const PAPERS = [
  {
    id: "log",
    name: "Station log",
    rows: [["11:30", "Farm prices and weather, read from Studio A."], ["12:00", "Sound lost. Transmitter at full power."], ["12:11", "Sound back. No fault found."], ["Kept by", "The operator."]],
    misfit: "The station log can't prove this. It's the paper that's wrong.",
  },
  {
    id: "calls",
    name: "Switchboard",
    rows: [["11:58", "\"Your station has gone quiet.\""], ["12:01", "The same."], ["12:03", "\"Is the piano still playing where you are?\" Did not answer it."], ["12:07", "\"Are you off the air?\""]],
    misfit: "The calls show that people noticed. They don't show what was done.",
  },
  {
    id: "sheet",
    name: "Day sheet",
    rows: [["11:35", "Noon piano interlude cancelled. One key in Studio B only clicks. Pianist sent home."], ["11:40", "Studio B empty and locked. Key on the operator's hook."], ["11:45", "Engineer up at the mast until half past twelve."], ["All day", "Announcer in Studio A. Operator at the switchboard."]],
    misfit: "The day sheet says where people were. It doesn't show what was done.",
  },
  {
    id: "card",
    name: "Operator's card",
    rows: [["The board", "Four cords, all in use, and no spares. To listen in on a room, a cord has to come out of something else."], ["Who", "Only the operator touches the board."], ["Hall clock", "Four minutes fast. It strikes the hours in full, and once at each quarter."], ["In pencil", "Listen with the speaker off."]],
  },
];
export const CAUSES = [
  { id: "transmitter", label: "The transmitter failed.", answer: "The transmitter was at full power, and the quiet you found was a working line." },
  { id: "announcer", label: "The announcer stopped reading.", answer: "He was cut off in the middle of a sentence, and came back in the middle of another." },
  { id: "cord", label: "The program's cord was moved, to listen to Studio B." },
  { id: "drowned", label: "The piano went out over the program.", answer: "Listeners at home never heard a piano. They heard nothing." },
];
export const PEOPLE = [
  { id: "announcer", label: "The announcer", answer: "The announcer was in Studio A, still reading." },
  { id: "engineer", label: "The engineer", answer: "The engineer was up at the mast until half past twelve." },
  { id: "pianist", label: "The pianist", answer: "The pianist had been sent home before any of it began." },
  { id: "operator", label: "The operator" },
];
const MISFITS = {
  quiet: "The clean quiet shows the line was working. It doesn't show what was done to it.",
  piano: "The piano is what they were listening to. It doesn't show what was done.",
  time: "The time shows that the log is wrong. It doesn't show how the sound was lost.",
};
const PROOFS = [["clicks", "room"], ["clicks", "card"]];
export const evidence = () => [...cluesAt(SOLVED), ...PAPERS].map(({ id, name }) => ({ id, name }));

/** Judges { cause, person, proof: [two ids] }. A wrong report says which part doesn't fit. */
export function judgeReport({ cause, person, proof }) {
  for (const verdict of [judgeChoice(CAUSES, cause), judgeChoice(PEOPLE, person)]) if (!verdict.right) return verdict;
  if (new Set(proof).size === 2 && PROOFS.some((pair) => pair.every((id) => proof.includes(id)))) return { right: true };
  const misfit = proof.map((id) => MISFITS[id] ?? PAPERS.find((paper) => paper.id === id)?.misfit).find(Boolean);
  return { right: false, text: misfit ? `You have what happened, but not the proof. ${misfit}` : "Those are both true, but neither is from the moment it happened. Use what you heard as the announcer stopped." };
}

export const ENDING = {
  entry: [["11:56", "Operator took the program's cord to listen to Studio B."], ["12:00", "Operator wrote \"sound lost\" in the log."], ["12:11", "Cord put back. The station had been silent for fifteen minutes, not eleven."]],
  card: "THE CORD WAS MINE. THE PIANO WAS NOT.",
  after: "Studio B was locked, and its key was on the hook. Everyone in the building was somewhere else. That part of the report stays blank.",
};
