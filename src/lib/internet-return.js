// Where Internet was when the reader followed a link out to another program
// (today: Signal Room). Held in memory only, so Back can return to the same
// article at the same reading position.
let saved = null;

export const saveInternetReturn = (state) => {
  saved = state;
};
export const peekInternetReturn = () => saved;
export const clearInternetReturn = () => {
  saved = null;
};