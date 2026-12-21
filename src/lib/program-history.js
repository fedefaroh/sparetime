// How a program's history entry records that Sparetime itself opened it.
// The mark lives in that entry's history state, so it follows Back, Forward and
// refresh exactly. Close steps back only from a marked entry (the previous
// entry is in-app); an unmarked entry (direct URL) goes to the desktop instead,
// so Close can never leave the site.
export const OPENED_IN_APP = { sparetimeOpenedInApp: true };

export function wasOpenedInApp(historyState) {
  return historyState?.sparetimeOpenedInApp === true;
}