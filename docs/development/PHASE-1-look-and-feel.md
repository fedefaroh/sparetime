# Phase 1 — Look and Feel

## 1A — Entrance and loading (G02, G04, G05, G06, G13)

**Status: 1A Implemented, Unverified.** Starting revision `23afba3`. Not published. 1B not started.

### Changes
- **Sequence (about 3.5 s):** pressing "Press to enter" (click, tap, Enter or Space) blurs the whole entrance in place to 10px over 400 ms (ease-out). The blurred layer extends 32px past the screen; 32 is a multiple of the 8px stipple, so the pattern does not shift. From 400 ms to 3400 ms a sharp 48px ring of 8 square ink dots with a fading tail steps one dot per 90 ms: 8 steps, hold 380 ms, 5 steps, hold 550 ms, 10 steps. The ring is hidden from screen readers; "Loading" is announced once. `/desktop` preloads from the press. If it isn't ready at 3400 ms the pattern repeats, and a failed preload still enters.
- **Entry:** at the end of the buffer, `rememberEntry()`, `enter()` and one navigation run once. Repeated presses are ignored, so there is one sequence and one history entry. Leaving mid-sequence cancels it, and Back shows the sharp entrance.
- **Glitch (150 ms, once):** the desktop shows three hard 50 ms frames (header and main offsets with clip-path cuts) using transform and clip-path only, with `overflow-x: clip` to stop a horizontal scrollbar. It plays only when `isFreshEntry()` (pending return id `null`) is true on mount. Refresh and program close keep the existing fade.
- **Reduced motion:** goes straight to the desktop with no blur, ring or glitch.
- **Tic-Tac-Toe:** the side column is `window-wide:w-48` and the buttons use `whitespace-nowrap px-3`, so both labels fit on one line.

### Files
`src/lib/entrance-transition.js` (new) · `src/components/sparetime/BufferRing.jsx` (new) · `src/components/sparetime/Entrance.jsx` · `src/routes/index.jsx` · `src/components/sparetime/SparetimeProvider.jsx` · `src/components/sparetime/Desktop.jsx` · `src/index.css` · `src/components/sparetime/programs/TicTacToeProgram.jsx` · `tests/phase-1a-entrance.test.js` (new, 6 tests).

### Verification
Not executed by the building agent. Run `node --test tests/*.test.js`, `npm run lint`, `npm run build`, then the browser checks.
