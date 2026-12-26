import { useEffect } from "react";
import { loadProgram } from "@/lib/program-registry";

const SETTLE_MS = 2500;
const ready = (id) => loadProgram(id).catch(() => {}); // opening it will try again, and say so if it can't

/** Pointing at a program, or reaching it with the keyboard, is reason enough to fetch it. */
export const getReady = (program) => {
  if (program) ready(program.id);
};

/**
 * Once home has settled, quietly fetches the programs standing there, one at a time, so they open
 * at once and keep working if the connection drops. Not for someone saving data.
 */
export function useReadyPrograms(programs, atHome) {
  const ids = programs.map(({ id }) => id).join();
  useEffect(() => {
    if (!atHome || navigator.connection?.saveData) return undefined;
    let stopped = false;
    const timer = setTimeout(async () => {
      for (const id of ids.split(",")) {
        if (stopped) return;
        await ready(id);
      }
    }, SETTLE_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [ids, atHome]);
}
