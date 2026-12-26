// Server-only: the online Bulletin, for signed-in accounts. What it does is in
// bulletin-core.js; whose account it is always comes from the session.
import { isProgramLaunchable } from "./availability.js";

export * from "./bulletin-core.js";

/** Until it is released only the owner's account reaches it, whatever a browser sends. */
export function assertOpen(user, open = isProgramLaunchable("bulletin")) {
  if (!open && user?.role !== "admin") throw Object.assign(new Error("Not found"), { status: 404 });
}
