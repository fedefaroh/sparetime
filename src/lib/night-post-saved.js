// What Night Post keeps on this device: where each night's letters are, and which nights are done.
import { NIGHTS } from "./night-post-letters.js";
import { comesBack, findNight, holesOf } from "./night-post.js";

export const NIGHT_POST_KEY = "sparetime.night-post";
/** A night: `placed` holds each letter's hole, `back` the holes it came back from, `sent` the letters delivered. */
export const newNight = () => ({ placed: {}, back: {}, sent: [], done: false });
export const emptyPost = () => ({ at: null, nights: {} });
export const nightOf = (post, id) => post.nights[id] ?? newNight();
export const isSorted = (night, { sent }) => sent.length === night.letters.length;
export const isStarted = ({ placed, back }) => Object.keys(placed).length + Object.keys(back).length > 0;
export const doneCount = (post) => NIGHTS.filter(({ id }) => nightOf(post, id).done).length;
export const nextNight = (post) => NIGHTS.find(({ id }) => !nightOf(post, id).done) ?? null;
export const keepNight = (post, id, night) => ({ at: id, nights: { ...post.nights, [id]: night } });

/** Puts a letter in a hole, or back on the desk when `hole` is null. */
export function putLetter(night, letter, hole) {
  const placed = { ...night.placed };
  if (hole) placed[letter] = hole;
  else delete placed[letter];
  return { ...night, placed };
}
/** Sends the round: what's right is delivered, and the rest comes back to the desk with a note of where it isn't for. */
export function sendRound(night, saved) {
  const wrong = comesBack(night, saved.placed);
  const placed = { ...saved.placed };
  const back = { ...saved.back };
  for (const letter of wrong) {
    back[letter] = [...new Set([...(back[letter] ?? []), placed[letter]])];
    delete placed[letter];
  }
  const sent = night.letters.map((_, index) => index).filter((index) => !wrong.includes(index));
  return { wrong, night: { placed, back, sent, done: saved.done || !wrong.length } };
}

export function parsePost(raw) {
  let value = null;
  try {
    value = JSON.parse(raw);
  } catch {
    // Starts with a full sack.
  }
  const post = { at: findNight(value?.at)?.id ?? null, nights: {} };
  for (const night of NIGHTS) {
    const saved = value?.nights?.[night.id];
    if (!saved || typeof saved !== "object") continue;
    const holes = holesOf(night).map(({ id }) => id);
    const kept = { ...newNight(), done: saved.done === true };
    night.letters.forEach(({ to }, index) => {
      const hole = saved.placed?.[index];
      if (holes.includes(hole) && !Object.values(kept.placed).includes(hole)) kept.placed[index] = hole;
      const back = Array.isArray(saved.back?.[index]) ? holes.filter((id) => id !== to && saved.back[index].includes(id)) : [];
      if (back.length) kept.back[index] = back;
    });
    if (Array.isArray(saved.sent)) kept.sent = night.letters.map((_, index) => index).filter((index) => saved.sent.includes(index) && kept.placed[index] === night.letters[index].to);
    if (kept.done || isStarted(kept)) post.nights[night.id] = kept;
  }
  return post;
}
