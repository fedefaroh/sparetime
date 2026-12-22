// Phase 1E. Program Library order: a presentation preference only. It stores
// stable program ids and never decides which programs exist or may open; the
// visible programs always come from libraryPrograms() (machine.js), which
// applies the existing access rules. No React.
import { PROGRAM_META } from "./machine.js";

export const PROGRAM_ORDER_KEY = "sparetime.program-order";

/** The approved default order of every library program (Window Test excluded). */
export const DEFAULT_ORDER = PROGRAM_META.filter((meta) => !meta.hidden).map((meta) => meta.id);
const KNOWN = new Set(DEFAULT_ORDER);

/**
 * Stored JSON → known, unique program ids in their saved order. Unknown,
 * obsolete, duplicate or malformed entries are dropped; nothing usable → null
 * (the default order).
 */
export function parseOrder(raw) {
  if (typeof raw !== "string" || !raw) return null;
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(value)) return null;
  const seen = new Set();
  const ids = [];
  for (const id of value) {
    if (typeof id !== "string" || !KNOWN.has(id) || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids.length ? ids : null;
}

/** Visible programs arranged by the saved order; any not in it follow in default order. */
export function orderPrograms(programs, order) {
  if (!order?.length) return programs;
  const rank = new Map(order.map((id, index) => [id, index]));
  const placed = programs.filter((p) => rank.has(p.id)).sort((a, b) => rank.get(a.id) - rank.get(b.id));
  return [...placed, ...programs.filter((p) => !rank.has(p.id))];
}

/**
 * The order to save after editing the visible programs. A program saved
 * earlier but not shown now (no longer owned, test access off) keeps its
 * place, unseen. A program never saved is not stored, so when it becomes
 * available it joins the end of the library.
 */
export function mergeOrder(order, visibleIds) {
  const queue = visibleIds.filter((id) => KNOWN.has(id));
  const visible = new Set(queue);
  const saved = order ?? [];
  const base = [...saved, ...queue.filter((id) => !saved.includes(id))];
  return base.map((id) => (visible.has(id) ? queue.shift() : id));
}

/** A draft kept valid while editing: vanished programs drop out, newly visible ones join the end. */
export function reconcileDraft(draft, visibleIds) {
  const visible = new Set(visibleIds);
  const kept = draft.filter((id) => visible.has(id));
  return [...kept, ...visibleIds.filter((id) => !kept.includes(id))];
}

/** The given ids in the approved default order. */
export const defaultArrangement = (ids) =>
  [...ids].sort((a, b) => DEFAULT_ORDER.indexOf(a) - DEFAULT_ORDER.indexOf(b));

/** Moves one item to a new index; out-of-range moves return the list unchanged. */
export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
