// Development test access for the full Signal Room investigation.
// Open any Sparetime page with ?testaccess=1 to turn it on (remembered in this
// browser) and ?testaccess=0 to turn it off. Public unlocks come in a later group.
const KEY = "sparetime.signalRoom.testAccess";

export function readTestAccess() {
  const flag = new URLSearchParams(window.location.search).get("testaccess");
  try {
    if (flag === "1") window.localStorage.setItem(KEY, "1");
    if (flag === "0") window.localStorage.removeItem(KEY);
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return flag === "1";
  }
}