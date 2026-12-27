// A drive remembered: where the car was five times a second, so your best time can drive beside you. No React.
const EVERY = 12; // steps between notes
const SECONDS = EVERY / 60;
const MOST = 3000; // ten minutes; nobody wants to race anything longer

export const createRecorder = () => ({ steps: 0, notes: [] });

/** Call once a step while the clock runs. */
export function record(recorder, { at, across, facing }) {
  if (recorder.steps % EVERY === 0 && recorder.notes.length <= MOST) recorder.notes.push([at, across, facing]);
  recorder.steps += 1;
}

/** As short text: tenths of a metre on from the last note, tenths across, hundredths of a turn. Null if it ran too long. */
export function packDrive({ notes }) {
  if (!notes.length || notes.length > MOST) return null;
  let last = 0;
  return notes.map(([at, across, facing]) => {
    const now = Math.round(at * 10);
    const on = now - last;
    last = now;
    return `${on},${Math.round(across * 10)},${Math.round(facing * 100)}`;
  }).join(" ");
}

/** The text back as a drive that can be asked about, or null if it's damaged. */
export function unpackDrive(text) {
  if (typeof text !== "string" || text.length > MOST * 16) return null;
  let last = 0;
  const notes = [];
  for (const note of text.split(" ")) {
    const parts = note.split(",").map(Number);
    if (parts.length !== 3 || !parts.every(Number.isSafeInteger)) return null;
    last += parts[0];
    notes.push([last / 10, parts[1] / 10, parts[2] / 100]);
  }
  return notes.length > 1 ? notes : null;
}

/** Where it was after so many seconds, or null once it had finished. */
export function ghostAt(notes, seconds) {
  const place = seconds / SECONDS;
  const from = Math.floor(place);
  if (from >= notes.length - 1) return null;
  const [a, b, share] = [notes[from], notes[from + 1], place - from];
  const [at, across, facing] = a.map((value, i) => value + (b[i] - value) * share);
  return { at, across, facing };
}

/** How many seconds it took to get this far, or null if it never did. */
export function secondsTo(notes, metres) {
  let [low, high] = [0, notes.length - 1];
  if (metres > notes[high][0]) return null;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (notes[middle][0] < metres) low = middle;
    else high = middle;
  }
  const long = notes[high][0] - notes[low][0];
  return (low + (long > 0 ? Math.max(0, Math.min(1, (metres - notes[low][0]) / long)) : 0)) * SECONDS;
}
