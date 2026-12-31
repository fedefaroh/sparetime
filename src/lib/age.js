// How old somebody has to be for an account, and asking them. The birthday is looked at here, in the browser, and then it's
// gone: it's never saved and never sent. What the server is told is only that it passed. No React.
export const ADULT = 18;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const LATER_KEY = "sparetime.account.later"; // when the answer was too young: only the moment, not the birthday
const PASSED_KEY = "sparetime.account.passed"; // this tab only, until there's an account to put it on
const WAIT = 30 * 86_400_000;

/** What was typed, as { year, month, day }, or null if there was never such a day or it hasn't come yet. */
export function readBirthday({ year, month, day }, today) {
  const [y, m, d] = [year, month, day].map((text) => (/^\d{1,4}$/.test(String(text).trim()) ? Number(text) : NaN));
  const on = new Date(2000, 0, 1);
  on.setFullYear(y, m - 1, d);
  if (on.getFullYear() !== y || on.getMonth() !== m - 1 || on.getDate() !== d) return null;
  return y < today.getFullYear() - 120 || on > today ? null : { year: y, month: m, day: d };
}
/** Whole years, by the calendar where they are. */
export function yearsOld({ year, month, day }, today) {
  const had = today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  return today.getFullYear() - year - (had ? 0 : 1);
}
export const isAdult = (birthday, today) => yearsOld(birthday, today) >= ADULT;
export const birthdayWords = ({ year, month, day }) => `${MONTHS[month - 1]} ${day}, ${year}`;

/** Too young is remembered for a month, so going back and trying another year doesn't get round it. */
export function wasTooYoung(read, now) {
  const at = Number(read(LATER_KEY));
  return at > 0 && at <= now && now - at < WAIT;
}
export const rememberTooYoung = (write, now) => write(LATER_KEY, String(now));

/** Passing is carried to the account it's for, through the code in the email or Google's page. */
export function carryPassed(passed) {
  try {
    if (passed) window.sessionStorage.setItem(PASSED_KEY, "1");
    else window.sessionStorage.removeItem(PASSED_KEY);
  } catch {
    // Without it the question is asked once more, signed in.
  }
}
export function isCarried() {
  try {
    return window.sessionStorage.getItem(PASSED_KEY) === "1";
  } catch {
    return false;
  }
}
