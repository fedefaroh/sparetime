import { createElement, use } from "react";

/** Said plainly to the visitor, wherever the code couldn't be fetched. */
export class ProgramFetchError extends Error {
  constructor(options) {
    super("This program couldn’t be fetched. Check your connection, then try again. Your saved work is safe on this device.", options);
    this.name = "ProgramFetchError";
  }
}

/**
 * A program whose code is fetched when it is first needed. `load()` fetches it once and can be
 * called early, so that by the time the program is shown there is nothing to wait for; shown
 * sooner than that, it suspends. A failed fetch is forgotten, so the next try is a real one.
 */
export function lazyProgram(fetchCode) {
  let Loaded = null;
  let loading = null;
  let shown = null; // what the window is waiting for: kept if it fails, so React sees one failure, not endless new tries
  const load = () => {
    loading ??= fetchCode().then(
      (code) => {
        Loaded = code.default;
      },
      (error) => {
        loading = null;
        throw new ProgramFetchError({ cause: error });
      },
    );
    return loading;
  };
  function Program(props) {
    if (!Loaded) use((shown ??= load()));
    return createElement(Loaded, props);
  }
  Program.load = load;
  return Program;
}

const RELOADED = "sparetime.reloaded-for";

/**
 * Fetches a program's code on the way to its window. Sparetime may have been updated since this
 * page was opened, and the old file gone, so the first failure loads the page afresh, once. After
 * that, or offline, it says so plainly, with a way to try again.
 */
export async function fetchForWindow(programId, load, { online, memory, reload }) {
  try {
    await load(programId);
    memory.removeItem(RELOADED);
  } catch (error) {
    if (online && memory.getItem(RELOADED) !== programId) {
      memory.setItem(RELOADED, programId);
      reload();
      return new Promise(() => {}); // the page is on its way out
    }
    throw error;
  }
}
