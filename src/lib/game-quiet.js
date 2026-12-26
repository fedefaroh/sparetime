// Which games a person has turned the sound off in. It's a choice about Sparetime, not a game's
// saved work, so deleting a game's saved data leaves it alone. No React.
import { readStoredString, writeStoredString } from "./storage.js";

export const QUIET_KEY = "sparetime.quiet-games";
const listeners = new Set();
let text; // what is saved, or what would be if this device kept it

export function parseQuiet(raw) {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === "string"))] : [];
  } catch {
    return [];
  }
}
const now = () => (text ??= readStoredString(QUIET_KEY) ?? "[]");
export const isQuiet = (id) => parseQuiet(now()).includes(id);

export function setQuiet(id, quiet) {
  const rest = parseQuiet(now()).filter((other) => other !== id);
  text = JSON.stringify(quiet ? [...rest, id] : rest);
  writeStoredString(QUIET_KEY, text);
  listeners.forEach((listener) => listener());
}

export function watchQuiet(listener) {
  const onStorage = (event) => {
    if (event.key !== QUIET_KEY && event.key !== null) return;
    text = event.newValue ?? "[]";
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
