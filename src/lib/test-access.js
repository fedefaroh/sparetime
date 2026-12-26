// Development test access, shared by every gated feature (such as Mothlight). It exists only in the development server or a
// designated test environment (VITE_SPARETIME_TEST_ENV=1 at build time). In any
// public build the ?testaccess switch and any saved flag are ignored and the
// saved flag is cleared. Public unlocks come in a later group.
const KEY = "sparetime.testAccess";

export const TEST_ACCESS_ALLOWED =
  Boolean(import.meta.env?.DEV) || import.meta.env?.VITE_SPARETIME_TEST_ENV === "1";

// Base44 shows its preview at an address of its own, which only people who can edit the app may open.
// The preview is built like the live site, so the address is all that tells them apart.
export const isPreviewAddress = (hostname) => /^preview-[a-z0-9-]+\.base44\.app$/.test(hostname);

let building = TEST_ACCESS_ALLOWED;

/** Whether this is whoever is building Sparetime, who also sees private programs. Never true on the live site. */
export const isBuilding = () => building;

/** Called once the page has loaded, so its first render still matches the server's. Returns isBuilding(). */
export function checkAddress(hostname) {
  building ||= isPreviewAddress(hostname);
  return building;
}

export function readTestAccess() {
  try {
    if (!TEST_ACCESS_ALLOWED) {
      window.localStorage.removeItem(KEY);
      return false;
    }
    const flag = new URLSearchParams(window.location.search).get("testaccess");
    if (flag === "1") window.localStorage.setItem(KEY, "1");
    if (flag === "0") window.localStorage.removeItem(KEY);
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return TEST_ACCESS_ALLOWED && new URLSearchParams(window.location.search).get("testaccess") === "1";
  }
}