// Validates the Internet place carried in a history origin before it is used:
// only known page ids, searches of a bounded length and numeric scroll positions survive.
export function readInternetSnapshot(raw, pages) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.stack)) return null;
  const known = (id) => typeof id === "string" && (id === "home" || Object.prototype.hasOwnProperty.call(pages, id));
  const place = (id) => known(id) || (typeof id === "string" && id.length > 1 && id.length <= 101 && id[0] === "?");
  const stack = raw.stack.filter(place).slice(-20);
  const ahead = Array.isArray(raw.ahead) ? raw.ahead.filter(place).slice(0, 20) : [];
  const positions = {};
  if (raw.positions && typeof raw.positions === "object") {
    for (const [id, top] of Object.entries(raw.positions)) {
      if (place(id) && Number.isFinite(top) && top >= 0) positions[id] = top;
    }
  }
  return { stack, ahead, positions };
}
