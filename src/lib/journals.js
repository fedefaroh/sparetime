// What a journal is: its name, its cover, what's set into the cover, and its paper. What they look like is in journal-art.js.
// No React.

export const JOURNAL_NAME = 24; // letters at most, so a name always fits its label
export const COVERS = [
  ["cloth", "Cloth"], ["leather", "Leather"], ["kraft", "Brown paper"], ["speckled", "Speckled"], ["marbled", "Marbled"], ["ticking", "Ticking"],
  ["gingham", "Gingham"], ["scales", "Waves"], ["ferns", "Ferns"], ["rain", "Rain"], ["sky", "Night sky"], ["valley", "The valley"],
].map(([id, name]) => ({ id, name }));
/** What can be set into the cover. "drawing" is a copy of the person's own Pixel Draw picture, kept with the journal. */
export const THINGS = [
  ["none", "Nothing"], ["moon", "A moon"], ["star", "A star"], ["heart", "A heart"], ["leaf", "A leaf"], ["flower", "A flower"], ["mushroom", "A mushroom"], ["cat", "A cat"],
  ["moth", "A moth"], ["fish", "A fish"], ["boat", "A boat"], ["key", "A key"], ["cup", "A cup"], ["lamp", "A lamp"],
].map(([id, name]) => ({ id, name }));
export const PAPERS = [["lined", "Lined"], ["squared", "Squared"], ["dotted", "Dotted"], ["plain", "Plain"]].map(([id, name]) => ({ id, name }));
export const NEW_JOURNAL = { name: "", cover: "cloth", thing: "none", paper: "lined" };

const known = (list, id) => (list.some((one) => one.id === id) ? id : list[0].id);
export const isDrawing = (cells) => typeof cells === "string" && /^[01]{1024}$/.test(cells) && cells.includes("1");

/** A journal as it's kept, or null if it isn't one. A cover this version doesn't know becomes the first. */
export function cleanJournal(raw) {
  if (!raw || typeof raw.id !== "string" || !raw.id || typeof raw.name !== "string") return null;
  const name = [...raw.name.replace(/[\p{Cc}\s]+/gu, " ").trim()].slice(0, JOURNAL_NAME).join("").trim() || "Journal";
  const drawn = raw.thing === "drawing" && isDrawing(raw.drawing);
  const when = (value) => (Number.isFinite(value) ? value : 0);
  return {
    id: raw.id, name, cover: known(COVERS, raw.cover), thing: drawn ? "drawing" : known(THINGS, raw.thing), paper: known(PAPERS, raw.paper),
    ...(drawn ? { drawing: raw.drawing } : null), createdAt: when(raw.createdAt), updatedAt: when(raw.updatedAt),
  };
}

/** The journal a note is in, or null for a loose page. */
export const journalOf = (note, journals) => (note.journal && journals.some(({ id }) => id === note.journal) ? note.journal : null);

/** What a page is called in a list: its title, else its first words. */
export const pageName = ({ title, body }) => title.trim() || body.trim().split("\n")[0].slice(0, 80) || "Untitled";

/** Active notes holding every word that was typed, in their title or their text, the latest first. */
export function findPages(notes, typed) {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return notes.filter((note) => !note.deletedAt && words.every((word) => `${note.title}\n${note.body}`.toLowerCase().includes(word))).sort((a, b) => b.updatedAt - a.updatedAt);
}
