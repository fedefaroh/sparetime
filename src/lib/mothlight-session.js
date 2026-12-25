// A flight left unfinished, kept in memory so closing and reopening the window
// returns to it, paused. A refresh starts fresh; records are saved separately.
let kept = null;

export const keepRun = (run) => {
  kept = run?.started && (run.phase === "flying" || run.phase === "perched") ? { ...run, held: false } : null;
};
export const keptRun = () => kept;
