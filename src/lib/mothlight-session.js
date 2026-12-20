// The current Mothlight run, kept for this page session so closing and
// reopening the window returns to it (paused). A full refresh resets it.
let saved = null;

export const saveMothlightRun = (run) => {
  saved = { ...run, held: false };
};
export const peekMothlightRun = () => saved;