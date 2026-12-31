// Clearing everything Sparetime keeps in this browser. No React.
import { LATER_KEY } from "./age.js";

const isOurs = (key) => key.startsWith("sparetime.");
/** What clearing takes away. The one thing that stays is the note that an account was asked for too early, which goes by itself. */
export const clearable = (keys) => keys.filter((key) => isOurs(key) && key !== LATER_KEY);
/** Takes it all away. False if the browser wouldn't. Signing in is Base44's, and isn't touched. */
export function clearDevice(local, session) {
  try {
    for (const store of [local, session]) for (const key of clearable(Array.from({ length: store.length }, (_, i) => store.key(i)))) store.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
