// Wardrobe persistence: clothes, and outfits made from them. A change shows only
// once it is saved, and stored data that could not be read is never written over.
import { useSyncExternalStore } from "react";

export const WARDROBE_KEY = "sparetime.wardrobe.v1";
const BACKUP_PREFIX = "sparetime.wardrobe.backup.";

export const NAME_LIMIT = 60;
export const TYPES = [
  { id: "top", name: "Tops" },
  { id: "bottom", name: "Bottoms" },
  { id: "dress", name: "Dresses and suits" },
  { id: "outerwear", name: "Coats and jackets" },
  { id: "shoes", name: "Shoes" },
  { id: "accessory", name: "Accessories" },
];
export const COLORS = ["Black", "White", "Gray", "Beige", "Brown", "Red", "Orange", "Yellow", "Green", "Blue", "Purple", "Pink", "Mixed"];

const EMPTY = { items: [], outfits: [] };
const INITIAL = {
  phase: "idle", // idle | ready | blocked (storage is off) | unreadable
  ...EMPTY,
  raw: null, // unreadable stored text, kept untouched until the person decides
};

let state = INITIAL;
let bound = false;
const listeners = new Set();

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const wardrobeState = () => state;
export function useWardrobe() {
  return useSyncExternalStore(subscribe, wardrobeState, () => INITIAL);
}

export const cleanName = (name) => (typeof name === "string" ? name.trim().replace(/\s+/g, " ").slice(0, NAME_LIMIT).trim() : "");

const isId = (id) => typeof id === "string" && id !== "";
const isItem = (item) =>
  isId(item?.id) && cleanName(item.name) !== "" && TYPES.some(({ id }) => id === item.type) && COLORS.includes(item.color);
const isOutfit = (outfit) => isId(outfit?.id) && cleanName(outfit.name) !== "" && Array.isArray(outfit.items) && outfit.items.every(isId);
const uniqueIds = (list) => new Set(list.map(({ id }) => id)).size === list.length;

/** Stored text → { items, outfits }, or null when it is not a wardrobe this version can safely read. */
export function parseWardrobe(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (data?.version !== 1 || !Array.isArray(data.items) || !Array.isArray(data.outfits)) return null;
  if (!data.items.every(isItem) || !data.outfits.every(isOutfit) || !uniqueIds(data.items) || !uniqueIds(data.outfits)) return null;
  return { items: data.items, outfits: data.outfits };
}

// Another tab saved the wardrobe: take its copy, so this tab never saves over it with an old one.
function onStorage(event) {
  if (event.key !== WARDROBE_KEY || state.phase !== "ready") return;
  const data = event.newValue === null ? EMPTY : parseWardrobe(event.newValue);
  set(data ?? { phase: "unreadable", raw: event.newValue });
}

export function loadWardrobe() {
  if (state.phase !== "idle") return;
  if (!bound) {
    bound = true;
    window.addEventListener("storage", onStorage);
  }
  let raw;
  try {
    raw = window.localStorage.getItem(WARDROBE_KEY);
  } catch {
    set({ phase: "blocked" });
    return;
  }
  const data = raw === null ? EMPTY : parseWardrobe(raw);
  set(data ? { phase: "ready", ...data } : { phase: "unreadable", raw });
}

export function retryWardrobe() {
  if (state.phase !== "unreadable" && state.phase !== "blocked") return;
  state = INITIAL;
  loadWardrobe();
}

/** Saves the change, then shows it. False means nothing was changed. */
function commit(items, outfits) {
  if (state.phase !== "ready") return false;
  try {
    window.localStorage.setItem(WARDROBE_KEY, JSON.stringify({ version: 1, items, outfits }));
  } catch {
    return false;
  }
  set({ items, outfits });
  return true;
}

const makeId = () => globalThis.crypto?.randomUUID?.() ?? `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const put = (list, entry) => (list.some(({ id }) => id === entry.id) ? list.map((old) => (old.id === entry.id ? entry : old)) : [...list, entry]);

/** Adds a piece of clothing, or changes the one with this id. */
export function saveItem({ id = makeId(), name, type, color }) {
  const item = { id, name: cleanName(name), type, color };
  return isItem(item) && commit(put(state.items, item), state.outfits);
}

/** Deletes a piece of clothing and takes it out of every outfit. The outfits stay. */
export function deleteItem(id) {
  return commit(
    state.items.filter((item) => item.id !== id),
    state.outfits.map((outfit) => (outfit.items.includes(id) ? { ...outfit, items: outfit.items.filter((itemId) => itemId !== id) } : outfit)),
  );
}

/** Adds an outfit, or changes the one with this id. It needs a name and at least one piece. */
export function saveOutfit({ id = makeId(), name, items }) {
  const owned = state.items.filter((item) => items.includes(item.id)).map((item) => item.id);
  const outfit = { id, name: cleanName(name), items: owned };
  return isOutfit(outfit) && owned.length > 0 && commit(state.items, put(state.outfits, outfit));
}

export const deleteOutfit = (id) => commit(state.items, state.outfits.filter((outfit) => outfit.id !== id));

/** Explicit recovery: keep the unreadable text as a backup, then start empty. */
export function startNewWardrobe() {
  if (state.phase !== "unreadable") return false;
  try {
    window.localStorage.setItem(BACKUP_PREFIX + Date.now(), state.raw);
    window.localStorage.setItem(WARDROBE_KEY, JSON.stringify({ version: 1, ...EMPTY }));
  } catch {
    return false;
  }
  set({ phase: "ready", ...EMPTY, raw: null });
  return true;
}
