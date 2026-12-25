// The account, in plain words. An account is an email and a password held by Base44's
// sign-in. The display name (person.js) is separate: it needs no account. No React.
export const ACCOUNT_PLACE = "/program/settings?section=you"; // where signing in and out comes back to

/** The email carried between Settings and the sign-in pages. It travels in history state, never in an address. */
export const carriedEmail = (state) => (typeof state?.accountEmail === "string" ? state.accountEmail.slice(0, 254) : "");
export const carryEmail = (email) => ({ accountEmail: email.trim().slice(0, 254) });

/** Whether what was typed is this account's email, as a check before deleting it. */
export const sameEmail = (typed, email) => Boolean(email) && String(typed).trim().toLowerCase() === String(email).trim().toLowerCase();

/** What the account section shows: "checking" | "error" | "guest" | "signed-in". */
export function accountState({ user, isLoadingAuth, authError }) {
  if (user) return "signed-in";
  if (isLoadingAuth) return "checking";
  return authError ? "error" : "guest";
}
