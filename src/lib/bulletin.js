// Bulletin's rules, shared by its screens and its server. No React.
import { FIRST_PICTURE, PICTURE_IDS } from "./bulletin-pictures.js";
import { FRAMES, KEEPSAKES, LIGHTS, PLATES, SHELF_ROOM } from "./bulletin-wall.js";
import { PAGES, LISTED } from "./internet-pages.js";
import { cleanName } from "./person.js";
import { RESIDENT_HANDLES } from "./bulletin-residents.js";
import { findStation } from "./radio-stations.js";

export const HANDLE_MIN = 3;
export const HANDLE_MAX = 20;
export const POST_LENGTH = 300;
export const ABOUT_LENGTH = 160;
export const AWAY_LENGTH = 60;
export const SIGNATURE_LENGTH = 60;
export const FACT_LENGTH = 48;
export const SHARED_TITLE = 100;
export const SHARED_TEXT = 1200; // a shared note, longer than a post because it was already written
export const PAGE = 20;
export const HOURLY_POSTS = 10;
export const HOURLY_ANSWERS = 30;
export const MOST_FOLLOWS = 300;
export const FIND_WITHIN = 500; // the newest pins, and people, that are looked through
export const MOST_POCKET = 200;
export const MOST_BLOCKS = 300;
export const DAILY_REPORTS = 20;
export const ENOUGH_REPORTS = 3; // different people, before something waits out of sight for the owner
export const NOTE_LENGTH = 300;
export const FOR_GOOD = -1; // a pause with no end
export const VISIT_GAP = 30 * 60_000; // ms: coming back sooner is still the same visit

// Names that could pass for Sparetime itself or someone who runs it.
const RESERVED = new Set(["sparetime", "bulletin", "admin", "administrator", "moderator", "mod", "owner", "staff", "team", "support", "help", "official", "system", "root", "base44", "everyone", ...RESIDENT_HANDLES]);

/** A handle as typed, with or without its @, if it could be anyone's; else "". */
export function asHandle(raw) {
  const handle = String(raw ?? "").trim().replace(/^@/, "").toLowerCase();
  return /^[a-z0-9_]{1,20}$/.test(handle) ? handle : "";
}

/** { handle } for someone choosing one, or { problem } in plain words. */
export function readHandle(raw) {
  const handle = String(raw ?? "").trim().replace(/^@/, "").toLowerCase();
  if (handle.length < HANDLE_MIN) return { problem: `At least ${HANDLE_MIN} characters.` };
  if (handle.length > HANDLE_MAX) return { problem: `At most ${HANDLE_MAX} characters.` };
  if (!/^[a-z0-9_]+$/.test(handle)) return { problem: "Only letters, numbers and underscores." };
  if (!/[a-z]/.test(handle)) return { problem: "Use at least one letter." };
  if (RESERVED.has(handle.replace(/^_+|_+$/g, ""))) return { problem: "That one is kept for Sparetime." };
  return { handle };
}

export const lengthOf = (text) => [...text].length;
const INVISIBLE = /[\p{Cc}\p{Cf}]/gu;
const cut = (text, most) => [...text].slice(0, most).join("").trim();

/** A post's words: plain text, with no invisible characters and at most one empty line in a row. */
export const cleanPost = (raw) =>
  String(raw ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(INVISIBLE, (c) => (c === "\n" || c === "\u200d" ? c : "")).replace(/[^\S\n]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
export const cleanLine = (raw, most) => cut(String(raw ?? "").replace(/\s+/g, " ").replace(INVISIBLE, (c) => (c === "\u200d" ? c : "")), most);
/** One of the pictures, or a drawing of someone's own: "drawing:" and its 256 hex digits. */
export const cleanPicture = (id) => (PICTURE_IDS.includes(id) || drawnPicture(id) ? id : FIRST_PICTURE);
export const drawnPicture = (id) => { const cells = /^drawing:([0-9a-f]{256})$/.exec(id ?? "")?.[1]; return cells && /[^0]/.test(cells) ? cells : null; };

// What a post is written on, and what a page is papered with. The first of each is the plain one.
export const PAPERS = [{ id: "plain", name: "Plain" }, { id: "lined", name: "Lined" }, { id: "squared", name: "Squared" }, { id: "typed", name: "Typed" }, { id: "night", name: "Night" }];
export const PAPER_IDS = PAPERS.map(({ id }) => id);
export const WALLPAPERS = [
  ["none", "None"], ["dots", "Dots"], ["stars", "Stars"], ["waves", "Waves"], ["bricks", "Bricks"], ["leaves", "Leaves"], ["plaid", "Plaid"], ["diamonds", "Diamonds"], ["roses", "Roses"], ["teacups", "Teacups"], ["letters", "Letters"], ["clouds", "Clouds"],
  ["midnight", "Midnight"], ["rainfall", "Rain"], ["rooftops", "Rooftops"], ["piano", "Piano"], ["mothwing", "Moths"], ["cords", "Cords"], ["tide", "Night tide"], ["tartan", "Tartan"], ["static", "Static"],
].map(([id, name]) => ({ id, name }));
const oneOf = (list, id) => (list.some((one) => one.id === id) ? id : list[0].id);
export const cleanPaper = (id) => oneOf(PAPERS, id);
export const cleanWallpaper = (id) => oneOf(WALLPAPERS, id);

// The rest of someone's page (bulletin-wall.js draws it): its frame, plate, lights, what's on the shelf, what holds up their pins, and a few things about them.
export const HOLDS = [["tack", "Tack"], ["tape", "Tape"], ["nail", "Nail"], ["staples", "Staples"], ["clip", "Clip"], ["thread", "Thread"]].map(([id, name]) => ({ id, name }));
export const FACTS = [["reading", "Reading"], ["listening", "Listening to"], ["lately", "Up to lately"], ["collects", "Collects"], ["goodat", "Good at"], ["always", "Always"], ["never", "Never"], ["ask", "Ask me about"], ["sound", "Favorite sound"], ["hour", "Best hour"], ["wishing", "Wishing for"], ["fixing", "Trying to fix"]].map(([id, name]) => ({ id, name }));
export const FACTS_KEPT = 4;
const FIRST_SHELF = ["books", "mug"]; // what's there until they put something else
export const cleanKeeps = (raw) => (raw === undefined || raw === null ? FIRST_SHELF : [...new Set(Array.isArray(raw) ? raw : String(raw).split(","))].filter((id) => KEEPSAKES.some((one) => one.id === id)).slice(0, SHELF_ROOM));
export function cleanFacts(raw) {
  let facts = raw;
  if (typeof raw === "string") {
    try {
      facts = JSON.parse(raw);
    } catch {
      facts = [];
    }
  }
  if (!Array.isArray(facts)) return [];
  return facts.map((one) => ({ about: one?.about, text: cleanLine(one?.text, FACT_LENGTH) })).filter(({ about, text }, i, all) => text && FACTS.some(({ id }) => id === about) && all.findIndex((other) => other.about === about && other.text) === i).slice(0, FACTS_KEPT);
}
/** How a page looks, from what was kept of it. A page from before any of this existed gets the first of each. */
export const pageOf = ({ frame, plate, light, hold, keeps, facts }) => ({ frame: oneOf(FRAMES, frame), plate: oneOf(PLATES, plate), light: oneOf(LIGHTS, light), hold: oneOf(HOLDS, hold), keeps: cleanKeeps(keeps), facts: cleanFacts(facts) });
/** The same, ready to be kept: lists as words. */
const pageKept = (details) => { const page = pageOf(details); return { ...page, keeps: page.keeps.join(","), facts: page.facts.length ? JSON.stringify(page.facts) : "" }; };

// The games whose results can be shared. Results live on each person's device, so they are
// told, not proved: nothing on Bulletin ranks them.
const GAMES = new Set(["falcon", "hangman", "chess", "tic-tac-toe", "roundhouse", "mothlight", "sports-ground", "signal-room", "dice", "cards", "lamplight", "night-post", "exchange"]);
// Things made here: 32 by 32, one bit each, as 256 hex digits. Never an image from outside.
const MADE = new Set(["pixel-draw", "pattern-maker"]);
const isMade = (text) => /^[0-9a-f]{256}$/.test(text ?? "") && /[^0]/.test(text);
/** Whether an article can be shared: only those anyone can come across for themselves. */
const isArticle = (id) => LISTED.includes(id);
/** What a post shares, if it is something Sparetime knows; else null. */
export function cleanShare(share) {
  const { kind } = share ?? {};
  const id = share?.id === "last-kick" ? "sports-ground" : share?.id; // penalties had an app of their own once
  const title = cleanLine(share?.title, SHARED_TITLE);
  if (kind === "radio" && findStation(id)) return { kind, id, title: "", text: "" };
  if (kind === "result" && GAMES.has(id) && title) return { kind, id, title, text: "" };
  if (kind === "drawing" && MADE.has(id) && isMade(share.text)) return { kind, id, title: "", text: share.text };
  if (kind === "article" && isArticle(id)) return { kind, id, title: "", text: "" };
  if (kind !== "note") return null;
  const text = cut(cleanPost(share.text), SHARED_TEXT);
  return title || text ? { kind, id: "note", title, text } : null;
}

/** { text, share, paper } ready to keep, or { problem }. */
export function readPost({ text, share, paper }) {
  const words = cleanPost(text);
  const shared = cleanShare(share);
  if (!words && !shared) return { problem: "Write something, or share something." };
  if (lengthOf(words) > POST_LENGTH) return { problem: `Up to ${POST_LENGTH} characters.` };
  return { text: words, share: shared, paper: cleanPaper(paper) };
}

/** { text } of an answer, or { problem }. */
export function readAnswer(raw) {
  const text = cleanPost(raw);
  if (!text) return { problem: "Write something first." };
  return lengthOf(text) > POST_LENGTH ? { problem: `Up to ${POST_LENGTH} characters.` } : { text };
}

/** Whether every one of `words` is somewhere in someone's handle or name. */
export const matchesPerson = ({ handle, name }, words) => words.every((word) => `${handle} ${name}`.toLowerCase().includes(word));
/** People found, the nearest first: a handle or name that begins with what was asked, then the rest. */
export const nearestFirst = (people, words) => people.map((person, at) => ({ person, at, near: [person.handle, ...person.name.toLowerCase().split(" ")].some((part) => part.startsWith(words[0])) ? 0 : 1 })).sort((a, b) => a.near - b.near || a.at - b.at).map(({ person }) => person);

/** Whether every one of `words` is somewhere in a pin or what it shares. Who wrote it is a matter for matchesPerson. */
export function matches({ text, share }, words) {
  const all = [text, share?.title, share?.kind === "note" ? share.text : "", share?.kind === "article" ? PAGES[share.id]?.title : "", share?.kind === "radio" ? findStation(share.id)?.name : ""].join(" ").toLowerCase();
  return words.every((word) => all.includes(word));
}
export const wordsOf = (raw) => cleanLine(raw, 100).toLowerCase().split(" ").map((word) => word.replace(/^@/, "")).filter(Boolean);
/** `text` cut into { text, hit } pieces, for marking what was looked for. */
export function markWords(text, words) {
  if (!words.length) return [{ text, hit: false }];
  const safe = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text.split(new RegExp(`(${safe.join("|")})`, "gi")).filter(Boolean).map((part) => ({ text: part, hit: words.includes(part.toLowerCase()) }));
}

export const readDetails = ({ name, about, away, picture, signature, station, wallpaper, ...page }) => ({
  name: cleanName(String(name ?? "").replace(INVISIBLE, " ")),
  about: cleanLine(about, ABOUT_LENGTH),
  away: cleanLine(away, AWAY_LENGTH),
  picture: cleanPicture(picture),
  signature: cleanLine(signature, SIGNATURE_LENGTH),
  station: findStation(station) ? station : "",
  wallpaper: cleanWallpaper(wallpaper),
  ...pageKept(page),
});

// ---- Times, in the reader's own day ----
const startOfDay = (at) => new Date(at).setHours(0, 0, 0, 0);
const daysAgo = (at, now) => Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000);
const clock = (at) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const date = (at, now) => new Date(at).toLocaleDateString("en-US", { month: "long", day: "numeric", ...(new Date(at).getFullYear() === new Date(now).getFullYear() ? {} : { year: "numeric" }) });

/** "today", "yesterday", "Friday" within the week, else "December 3". */
export function dayOf(at, now, ahead = false) {
  if (ahead) return new Date(at).toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const days = daysAgo(at, now);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return days < 7 ? new Date(at).toLocaleDateString("en-US", { weekday: "long" }) : date(at, now);
}
const capital = (text) => `${text[0].toUpperCase()}${text.slice(1)}`;
/** The heading over a day's posts: "Today", "Yesterday", "Friday, December 18". */
export function dayHeading(at, now) {
  const day = capital(dayOf(at, now));
  return daysAgo(at, now) > 1 && daysAgo(at, now) < 7 ? `${day}, ${date(at, now)}` : day;
}
export const postedTime = (at, now) => (now - at < 60_000 ? "Just now" : clock(at));
/** When, all in one: "Just now", "9:05 AM", "Yesterday, 10:05 PM". */
export const postedWhen = (at, now) => (dayOf(at, now) === "today" ? postedTime(at, now) : `${dayHeading(at, now)}, ${clock(at)}`);
/** Whether the post at `index` is the first of its day in the list. */
export const startsDay = (posts, index) => index === 0 || startOfDay(posts[index].postedAt) !== startOfDay(posts[index - 1].postedAt);

/** How many of `posts` (newest first) are new since `lastVisit`. 0 on a first visit, when nothing is marked. */
export const newSince = (posts, lastVisit) => (lastVisit ? posts.filter(({ postedAt, mine }) => postedAt > lastVisit && !mine).length : 0);
/** Where the "you were here" line goes: the index of the first post already seen, or -1 for no line. */
export const seenFrom = (posts, lastVisit) => (newSince(posts, lastVisit) ? posts.findIndex(({ postedAt }) => postedAt <= lastVisit) : -1);
