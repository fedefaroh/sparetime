// Development test access, shared by every gated feature (the full Signal Room
// investigation and Mothlight). It exists only in the development server or a
// designated test environment (VITE_SPARETIME_TEST_ENV=1 at build time). In any
// public build the ?testaccess switch and any saved flag are ignored and the
// saved flag is cleared. Public unlocks come in a later group.
const KEY = "sparetime.testAccess";

export const TEST_ACCESS_ALLOWED =
  Boolean(import.meta.env?.DEV) || import.meta.env?.VITE_SPARETIME_TEST_ENV === "1";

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