// Validates the Internet place carried in a history origin before it is used:
// only known page ids, a bounded query and numeric scroll positions survive.
export function readInternetSnapshot(raw, pages) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.stack)) return null;
  const known = (id) => typeof id === "string" && Object.prototype.hasOwnProperty.call(pages, id);
  const stack = raw.stack.filter(known).slice(-20);
  const query = typeof raw.query === "string" ? raw.query.slice(0, 200) : "";
  const positions = {};
  if (raw.positions && typeof raw.positions === "object") {
    for (const [id, top] of Object.entries(raw.positions)) {
      if ((known(id) || id === "home") && Number.isFinite(top) && top >= 0) positions[id] = top;
    }
  }
  return { stack, query, positions };
}