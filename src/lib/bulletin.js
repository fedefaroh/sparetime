// Bulletin's rules, shared by its screens and its server. No React.
import { PICTURE_IDS } from "./bulletin-pictures.js";
import { cleanName } from "./person.js";
import { findStation } from "./radio-stations.js";

export const BULLETIN_PLACE = "/program/bulletin";
export const HANDLE_MIN = 3;
export const HANDLE_MAX = 20;
export const POST_LENGTH = 300;
export const ABOUT_LENGTH = 160;
export const AWAY_LENGTH = 60;
export const PAGE = 20;
export const HOURLY_POSTS = 10;
export const VISIT_GAP = 30 * 60_000; // ms: coming back sooner is still the same visit

// Names that could pass for Sparetime itself or someone who runs it.
const RESERVED = new Set(["sparetime", "bulletin", "admin", "administrator", "moderator", "mod", "owner", "staff", "team", "support", "help", "official", "system", "root", "base44", "everyone", "alder_street"]);

/** { handle } as it is kept, or { problem } in plain words. */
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
export const cleanPicture = (id) => (PICTURE_IDS.includes(id) ? id : PICTURE_IDS[0]);

/** What a post shares, if it is something Sparetime knows; else null. */
export const cleanShare = (share) => (share?.kind === "radio" && findStation(share.id) ? { kind: "radio", id: share.id } : null);

/** { text, share } ready to keep, or { problem }. */
export function readPost({ text, share }) {
  const words = cleanPost(text);
  const shared = cleanShare(share);
  if (!words && !shared) return { problem: "Write something, or share something." };
  if (lengthOf(words) > POST_LENGTH) return { problem: `Posts can be up to ${POST_LENGTH} characters.` };
  return { text: words, share: shared };
}

export const readDetails = ({ name, about, away, picture }) => ({
  name: cleanName(String(name ?? "").replace(INVISIBLE, " ")),
  about: cleanLine(about, ABOUT_LENGTH),
  away: cleanLine(away, AWAY_LENGTH),
  picture: cleanPicture(picture),
});

// ---- Times, in the reader's own day ----
const startOfDay = (at) => new Date(at).setHours(0, 0, 0, 0);
const daysAgo = (at, now) => Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000);
const clock = (at) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const date = (at, now) => new Date(at).toLocaleDateString("en-US", { month: "long", day: "numeric", ...(new Date(at).getFullYear() === new Date(now).getFullYear() ? {} : { year: "numeric" }) });

/** "today", "yesterday", "Friday" within the week, else "December 3". */
export function dayOf(at, now) {
  const days = daysAgo(at, now);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return days < 7 ? new Date(at).toLocaleDateString("en-US", { weekday: "long" }) : date(at, now);
}
export function postedWhen(at, now) {
  if (now - at < 60_000) return "Just now";
  const day = dayOf(at, now);
  return day === "today" ? clock(at) : `${day[0].toUpperCase()}${day.slice(1)}, ${clock(at)}`;
}

/** How many of `posts` (newest first) are new since `lastVisit`. 0 on a first visit, when nothing is marked. */
export const newSince = (posts, lastVisit) => (lastVisit ? posts.filter(({ postedAt, mine }) => postedAt > lastVisit && !mine).length : 0);
/** Where the "you were here" line goes: the index of the first post already seen, or -1 for no line. */
export const seenFrom = (posts, lastVisit) => (newSince(posts, lastVisit) ? posts.findIndex(({ postedAt }) => postedAt <= lastVisit) : -1);
