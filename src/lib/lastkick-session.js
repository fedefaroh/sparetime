// The current Last Kick run, kept for this page session so closing and
// reopening the window returns to it, paused. A full refresh starts a new run.
import { cloneRun } from "@/lib/lastkick-engine";

let saved = null;

export const saveKickRun = (run) => {
  saved = cloneRun(run);
};
export const peekKickRun = () => saved;