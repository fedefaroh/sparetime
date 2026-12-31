// What Sparetime Chat keeps on this device: the person you made, what they know about you, and your talks. No React.
import { GAMES } from "./chat-games.js";
import { CHOICES, SHADED } from "./chat-person.js";
import { PLACES, WEATHERS } from "./chat-places.js";
import { TOPICS } from "./chat-topics.js";

export const CHAT_KEY = "sparetime.chat";
export const MOST = { talks: 20, lines: 120, said: 300, facts: 24, name: 16 };
export const MANNERS = [["easy", "Easygoing"], ["dry", "Dry"], ["bright", "Cheerful"], ["quiet", "Quiet"], ["cheeky", "Cheeky"], ["gentle", "Gentle"], ["curious", "Curious"], ["teller", "Storyteller"]];
export const FIRST = { name: "Wren", who: "medium", figure: "woman", mark: "own", hair: "bob", hairShade: 1, eyes: "calm", face: "freckles", wear: "jumper", wearShade: 2, hat: "none", hatShade: 1, glasses: "round", neck: "none", ears: "none", hold: "mug", pet: "none", place: "porch", manner: "easy" };
const ALL = { ...CHOICES, place: PLACES, manner: MANNERS };

/** One line of plain words, no longer than `most`. */
export const line = (value, most) => (typeof value === "string" ? [...value.replace(/[\p{Cc}\s]+/gu, " ").trim()].slice(0, most).join("").trim() : "");
export function parsePerson(value) {
  const person = { ...FIRST, name: line(value?.name, MOST.name) || FIRST.name };
  for (const [kind, list] of Object.entries(ALL)) if (list.some(([id]) => id === value?.[kind])) person[kind] = value[kind];
  for (const [kind, many] of Object.entries(SHADED)) { const shade = value?.[`${kind}Shade`]; if (Number.isInteger(shade) && shade >= 0 && shade < many) person[`${kind}Shade`] = shade; }
  if (value && typeof value === "object" && !value.figure && value.who) person.figure = "between"; // made before there was a choice: they stay as they were
  return person;
}
const chipsOf = (value) => { const chips = Array.isArray(value) ? value.slice(0, 3).map((one) => line(one, 40)).filter(Boolean) : []; return chips.length ? chips : null; };
function parseLine(value) {
  const text = line(value?.text, MOST.said);
  if (!text || (value.who !== "me" && value.who !== "them")) return null;
  const slip = value.who === "them" && line(value.slip?.title, 60) && Array.isArray(value.slip.lines) ? { title: line(value.slip.title, 60), lines: value.slip.lines.slice(0, 12).map((one) => line(one, 120)).filter(Boolean), ...(value.slip.kept === true ? { kept: true } : null) } : null;
  return { who: value.who, text, ...(slip ? { slip } : null), ...(value.who === "them" && typeof value.open === "string" && /^[a-z-]{2,30}$/.test(value.open) ? { open: value.open } : null), ...(value.who === "them" && chipsOf(value.chips) ? { chips: chipsOf(value.chips) } : null) };
}
const parseGame = (value) => (value && [...GAMES.map(([id]) => id), "topic"].includes(value.id) && (value.id !== "topic" || TOPICS[value.at]?.facts[value.left]) && ["at", "left"].every((key) => Number.isInteger(value[key]) && value[key] >= 0 && value[key] < 100) ? { id: value.id, at: value.at, left: value.left, ...(Number.isInteger(value.seen) && value.seen >= 0 && value.seen < 1024 ? { seen: value.seen } : null) } : null);

export const emptyChat = () => ({ met: false, person: { ...FIRST }, me: "", facts: [], talks: [], game: null, weather: "clear" });
export function parseChat(raw) {
  let value = null;
  try { value = JSON.parse(raw); } catch { /* A clean start. */ }
  if (!value || typeof value !== "object") return emptyChat();
  const facts = [], talks = [];
  for (const one of Array.isArray(value.facts) ? value.facts : []) { const text = line(one?.text, 90), kind = line(one?.kind, 16); if (text && facts.length < MOST.facts) facts.push({ id: facts.length + 1, kind, text }); }
  for (const one of Array.isArray(value.talks) ? value.talks : []) { const lines = (Array.isArray(one?.lines) ? one.lines : []).map(parseLine).filter(Boolean).slice(-MOST.lines); if (lines.length && Number.isFinite(one.at) && talks.length < MOST.talks) talks.push({ at: one.at, lines }); }
  return { met: value.met === true, person: parsePerson(value.person), me: line(value.me, MOST.name), facts, talks, game: talks.length ? parseGame(value.game) : null, weather: WEATHERS.some(([id]) => id === value.weather) ? value.weather : "clear" };
}

/** The talk that's open is the first one. Adds `said` to it. */
export function say(chat, said, now) {
  const [open, ...rest] = chat.talks, talk = open ?? { at: now, lines: [] };
  return { ...chat, talks: [{ at: talk.lines.length ? talk.at : now, lines: [...talk.lines, said].slice(-MOST.lines) }, ...rest] };
}
/** Marks the slip on one line of the open talk as kept in Notes. */
export const keepSlip = (chat, i) => ({ ...chat, talks: chat.talks.map((talk, n) => (n ? talk : { ...talk, lines: talk.lines.map((one, k) => (k === i && one.slip ? { ...one, slip: { ...one.slip, kept: true } } : one)) })) });
/** Puts the open talk away and starts a clean one. */
export const freshTalk = (chat, now) => ({ ...chat, game: null, talks: chat.talks[0]?.lines.length ? [{ at: now, lines: [] }, ...chat.talks].slice(0, MOST.talks) : chat.talks });
export const tearUp = (chat, index) => ({ ...chat, game: index ? chat.game : null, talks: chat.talks.filter((_, i) => i !== index) });
export const forget = (chat, id) => { const gone = chat.facts.find((one) => one.id === id); return { ...chat, me: gone?.kind === "name" ? "" : chat.me, facts: chat.facts.filter((one) => one !== gone) }; };
/** Writes a fact in the book. One of a kind there can only be one of takes the last one's place. */
export function learn(chat, { kind, text }) {
  const rest = chat.facts.filter((one) => one.text !== text && !(kind && one.kind === kind)), id = Math.max(0, ...chat.facts.map((one) => one.id)) + 1;
  return { ...chat, facts: [{ id, kind, text: line(text, 90) }, ...rest].slice(0, MOST.facts) };
}
