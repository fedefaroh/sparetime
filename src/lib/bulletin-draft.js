// The post someone is in the middle of, kept in this browser until it goes up or is put away.
// Another program can start one: it leaves something to share here and opens Bulletin. No React.
import { PAPER_IDS, cleanShare } from "./bulletin.js";
import { readStoredString, writeStoredString } from "./storage.js";

export const DRAFT_KEY = "sparetime.bulletin.draft";
export const EMPTY_DRAFT = Object.freeze({ text: "", share: null, paper: PAPER_IDS[0] });
let memory = null; // when this browser keeps nothing

export function parseDraft(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: an empty page.
  }
  if (saved?.version !== 1) return EMPTY_DRAFT;
  return { text: typeof saved.text === "string" ? saved.text.slice(0, 5000) : "", share: cleanShare(saved.share), paper: PAPER_IDS.includes(saved.paper) ? saved.paper : PAPER_IDS[0] };
}
export const isStarted = ({ text, share }) => Boolean(text.trim() || share);
export const readDraft = () => memory ?? parseDraft(readStoredString(DRAFT_KEY));
export function keepDraft(draft) {
  const kept = writeStoredString(DRAFT_KEY, isStarted(draft) ? JSON.stringify({ version: 1, ...draft }) : null);
  memory = kept ? null : draft;
}
export const dropDraft = () => keepDraft(EMPTY_DRAFT);
