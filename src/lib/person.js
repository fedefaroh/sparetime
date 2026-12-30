// What Sparetime calls the person. Kept in this browser only and never sent
// anywhere; it is a greeting, not an account. No React.
import { GREETINGS } from "./day-part.js";

export const NAME_KEY = "sparetime.name";
export const NAME_LENGTH = 24;

/** The name as it is kept: one line, single spaces, at most NAME_LENGTH characters. */
export function cleanName(raw) {
  if (typeof raw !== "string") return "";
  const line = raw.replace(/[\p{Cc}\s]+/gu, " ").trim();
  return [...line].slice(0, NAME_LENGTH).join("").trim();
}

/** A name before the full stop or question mark. */
export const withName = (text, name) => (name ? `${text.slice(0, -1)}, ${name}${text.at(-1)}` : text);

/** "Good evening." or "Good evening, Ada." */
export const greeting = (part, name) => withName(GREETINGS[part], name);
export const welcomeBack = (name) => withName("Welcome back.", name);
