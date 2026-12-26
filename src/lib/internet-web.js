// How Internet works: addresses, links in the words, search, and moving around. What is on it
// is in internet-pages.js. Everything here works on the small web it is given. No React.
import { HOME, PAGES, SITES } from "./internet-pages.js";

const BY_ADDRESS = new Map([[HOME.address, "home"], ...Object.values(PAGES).map(({ id, address }) => [address, id])]);
export const isPage = (id) => id === "home" || (typeof id === "string" && Object.hasOwn(PAGES, id));
/** A place is a page's id, or "?" and what was asked for: search results. */
export const isPlace = (place) => isPage(place) || (typeof place === "string" && place.length > 1 && place.length <= 101 && place[0] === "?");
export const askedFor = (place) => (place[0] === "?" ? place.slice(1) : "");
export const addressOf = (place) => (place === "home" ? HOME.address : PAGES[place]?.address ?? askedFor(place));

/** An address as it would be written here: no http, no www, no closing slash. */
export const cleanAddress = (text) => text.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
const looksLikeAddress = (text) => /^[^\s]+\.[^\s.]+/.test(text);
export const isAddress = (text) => looksLikeAddress(cleanAddress(text));
/** What was typed in the bar → the place it leads to, or null for nothing typed. */
export function placeFor(text) {
  const address = cleanAddress(text);
  if (!address) return null;
  return BY_ADDRESS.get(address) ?? `?${(looksLikeAddress(address) ? address : text.trim()).slice(0, 100)}`;
}

/** Words with links in them, "See [[wrenlane.valley|the shop]]." → [{ text } or { text, id }]. */
export function readWords(words) {
  return words.split(/\[\[(.+?)\]\]/).flatMap((part, index) => {
    if (index % 2 === 0) return part ? [{ text: part }] : [];
    const [address, text] = part.split("|");
    return [{ text: text ?? address, id: BY_ADDRESS.get(address) }];
  });
}
export const plainWords = (words) => readWords(words).map(({ text }) => text).join("");

/** The words always on a page, block by block: not those that come and go with the day or the hour. */
export const wordsOn = ({ body }) =>
  body.flatMap((block) => (typeof block === "string" ? [block] : [block.text, block.cite, ...(Array.isArray(block.rows) ? block.rows : []).flatMap((row) => row.filter((cell) => typeof cell === "string"))].filter(Boolean)));
/** The pages a page leads to, in its words and under them. */
export const linksFrom = (page) => [...new Set([...wordsOn(page).flatMap(readWords).map(({ id }) => id), ...(page.related ?? [])].filter(Boolean))];
/** The site a place is part of, or undefined for the directory and for searches. */
export const siteAt = (place) => SITES[PAGES[place]?.site.id];

// ---- Search ----
const plain = (text) => text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const INDEX = Object.values(PAGES).map((page) => ({
  id: page.id,
  title: plain(page.title),
  about: plain(`${page.site.name} ${page.address} ${page.words ?? ""}`),
  lines: wordsOn(page).map(plainWords),
}));
const SMALL = new Set(["a", "an", "and", "are", "at", "for", "in", "is", "it", "of", "on", "or", "the", "to", "what", "where", "who"]);
const triples = (text) => new Set([...` ${text} `].map((_, at, all) => all.slice(at, at + 3).join("")).filter((three) => three.length === 3));
const alike = (a, b) => {
  const [x, y] = [triples(a), triples(b)];
  return [...x].filter((three) => y.has(three)).length / Math.max(1, Math.min(x.size, y.size));
};

/**
 * { found, near }: the pages with every word asked for, the likeliest first, each with the line
 * it is in; or, when there are none, the three nearest, so a search always leads somewhere. A page the
 * directory leaves out is only found by someone who has `been` there.
 */
export function search(asked, been = []) {
  const all = plain(asked).split(" ").filter(Boolean);
  const words = all.filter((word) => !SMALL.has(word)).length ? all.filter((word) => !SMALL.has(word)) : all;
  const open = INDEX.filter(({ id }) => !PAGES[id].unlisted || been.includes(id));
  const has = (text, word) => ` ${text}`.includes(` ${word}`);
  const score = ({ title, about, lines }) => {
    const body = plain(lines.join(" "));
    let sum = 0;
    for (const word of words) {
      const worth = has(title, word) ? 6 : has(about, word) ? 3 : has(body, word) ? 1 : 0;
      if (!worth) return 0;
      sum += worth;
    }
    return sum;
  };
  const line = ({ lines }) => lines.find((text) => words.some((word) => has(plain(text), word))) ?? lines[0];
  const show = (entry) => ({ id: entry.id, line: line(entry) });
  const found = words.length ? open.map((entry) => ({ entry, sum: score(entry) })).filter(({ sum }) => sum).sort((a, b) => b.sum - a.sum).map(({ entry }) => show(entry)) : [];
  if (found.length) return { found, near: [] };
  const text = words.join(" ");
  const near = open.map((entry) => ({ entry, close: Math.max(...`${entry.title} ${entry.about}`.split(" ").map((word) => alike(text, word)), alike(text, entry.title)) }));
  return { found, near: near.sort((a, b) => b.close - a.close).slice(0, 3).map(({ entry }) => show(entry)) };
}

// ---- Moving around ---- `past` ends with the place shown; `ahead` is what Forward leads to, nearest first.
export const START = { past: ["home"], ahead: [] };
const KEEP = 20;
/** Where someone is, small enough to travel in the browser's history: the oldest steps go first. */
export function packed({ past, ahead }, positions) {
  const all = { stack: [...past], ahead: [...ahead], positions: {} };
  for (;;) {
    all.positions = Object.fromEntries([...new Set([...all.stack, ...all.ahead])].filter((place) => positions[place] > 0).map((place) => [place, Math.round(positions[place])]));
    if (JSON.stringify(all).length <= 3600 || all.stack.length + all.ahead.length <= 1) return all;
    if (all.ahead.length) all.ahead.pop();
    else all.stack.shift();
  }
}
export const placeOf = ({ past }) => past.at(-1);
export const visit = (state, place) => (place === placeOf(state) ? state : { past: [...state.past, place].slice(-KEEP), ahead: [] });
export const goBack = (state) => (state.past.length > 1 ? { past: state.past.slice(0, -1), ahead: [placeOf(state), ...state.ahead].slice(0, KEEP) } : state);
export const goForward = (state) => (state.ahead.length ? { past: [...state.past, state.ahead[0]].slice(-KEEP), ahead: state.ahead.slice(1) } : state);

/** Somewhere to go for no reason: a page not read yet if there is one, never the one shown. */
export function somewhere(been, place, chance = Math.random()) {
  const all = Object.values(PAGES).filter((page) => !page.unlisted && page.id !== place && page.id !== "about").map(({ id }) => id);
  const fresh = all.filter((id) => !been.includes(id));
  const from = fresh.length ? fresh : all;
  return from[Math.floor(chance * from.length)];
}

// ---- What changes with the day and the hour ---- `now` is a Date on this device.
const within = (hour, from, to) => (from < to ? hour >= from && hour < to : hour >= from || hour < to);
export const isOpenAt = ({ from, to }, now) => within(now.getHours(), from, to);
/** The row of a schedule ([from, to, name, about]) that is on now, or -1. */
export const onNow = (rows, now) => rows.findIndex(([from, to]) => within(now.getHours(), from, to));
/** One of `days` for today: a list as long as a week starts on Sunday. */
export const forToday = (days, now) => days[now.getDay() % days.length];
export const hourText = (hour) => (hour % 24 === 0 ? "Midnight" : hour === 12 ? "Noon" : `${hour % 12} ${hour < 12 ? "AM" : "PM"}`);
