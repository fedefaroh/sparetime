// A game left unfinished, kept in memory so closing and reopening the window
// returns to it, paused. A refresh starts fresh; records are saved separately.
let kept = null;

export const keepRun = (run) => {
  const underway = run && run.phase !== "over" && run.phase !== "complete" && (run.kicks.length > 0 || run.phase !== "aim");
  kept = underway ? { ...run, charging: false, charge: 0 } : null;
};
export const keptRun = () => kept;
