// What Signal Room remembers on this device: the lines heard on the three channels,
// the evidence gone through, and the answers entered in the log. It holds ids only.
// Answers open nothing by themselves: the server checks them, and the account, each time.
import { LINES } from "./signal-room-script.js";

export const SIGNAL_LOG_KEY = "sparetime.signalroom.log";
export const EMPTY_LOG = { lines: [], heard: [], answers: {} };

const isId = (value) => typeof value === "string" && /^[a-z0-9-]{1,20}$/.test(value);
const idList = (value) => (Array.isArray(value) ? [...new Set(value.filter(isId))].slice(0, 40) : []);

/** The saved log, with anything missing or damaged left out. */
export function parseLog(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start fresh below.
  }
  if (saved?.version !== 1) return EMPTY_LOG;
  const answers = Object.entries(saved.answers ?? {})
    .filter(([page, answer]) => isId(page) && isId(answer?.id) && idList(answer.proof).length === 2)
    .slice(0, 10)
    .map(([page, { id, proof }]) => [page, { id, proof: idList(proof) }]);
  return {
    lines: idList(saved.lines).filter((id) => Object.hasOwn(LINES, id)),
    heard: idList(saved.heard),
    answers: Object.fromEntries(answers),
  };
}

export const logText = (log) => JSON.stringify({ version: 1, ...log });

const added = (log, field, id) => (log[field].includes(id) ? log : { ...log, [field]: [...log[field], id] });

/** Each returns the same log when there is nothing new. Lines of the investigation are never kept. */
export const withLine = (log, id) => (Object.hasOwn(LINES, id) ? added(log, "lines", id) : log);
export const withHeard = (log, id) => added(log, "heard", id);
export const withAnswer = (log, page, id, proof) => ({ ...log, answers: { ...log.answers, [page]: { id, proof } } });
export const withoutCase = (log) => ({ ...log, heard: [], answers: {} });
