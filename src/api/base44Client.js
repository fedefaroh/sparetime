import { createClient } from "@base44/sdk";
import { getAppParams } from "@/lib/app-params";

const { appId, token, functionsVersion, appBaseUrl } = getAppParams();

// Sparetime doesn't count its visitors or follow them round: no heartbeat, no session id, no page views.
export const base44 = createClient({ appId, token: token ?? undefined, functionsVersion, serverUrl: "", appBaseUrl, analytics: { enabled: false } });
if (typeof window !== "undefined") {
  try {
    window.localStorage.removeItem("base44_analytics_session_id"); // left by versions that did
  } catch {
    // Storage is blocked, so there's nothing in it.
  }
}
