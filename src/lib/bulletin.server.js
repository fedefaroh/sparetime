// Server-only: the online Bulletin, for signed-in accounts. What it does is in
// bulletin-core.js; whose account it is always comes from the session.
import { isProgramLaunchable } from "./availability.js";

export * from "./bulletin-core.js";

/** Not released means not reachable, whatever a browser sends. */
export function assertOpen(open = isProgramLaunchable("bulletin")) {
  if (!open) throw Object.assign(new Error("Not found"), { status: 404 });
}
