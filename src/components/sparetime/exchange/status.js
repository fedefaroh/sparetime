const time = (at, short) => { const said = new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); return short ? said.replace(":00", "") : said; };
/** "Open till 4:00 PM", or "Opens Fri 9:30 AM": always in the reader's own time. */
export function whenNext({ open, until, lunch }, now, short = false) {
  if (until === null) return open ? "Always open" : "Closed";
  if (open) return short ? `Till ${time(until, true)}` : `Open till ${time(until)}`;
  const soon = until - now < 20 * 3600000;
  const at = soon ? time(until, short) : short ? new Date(until).toLocaleDateString("en-US", { weekday: "short" }) : `${new Date(until).toLocaleDateString("en-US", { weekday: "short" })} ${time(until)}`;
  return lunch ? (short ? `Back ${at}` : `At lunch till ${at}`) : `${short ? "From" : "Opens"} ${at}`;
}
