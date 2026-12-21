# SPT-P04 Wave I — Targeted Corrections

**Starting revision:** `15c9b78` (no newer revision at start). **Status:** Implemented, Unverified.

## Changes

1. **Pixel Draw / Pattern Maker, lost stroke:** `beginStroke()` does nothing while a stroke is open, so a second finger can no longer restart the stroke and drop unsaved marks. Pixel Draw's canvas ignores `pointerdown` while a stroke is in progress, matching Pattern Maker's tile editor.
2. **Mothlight, result screen:** the overlay button ignores repeats and the release of any key that was already held when the overlay appeared. A new Space or Enter press still activates it.
3. **Camera, captured photo:** if the camera fails while a captured photo is shown, the photo stays with Save photo and Retake. The camera error appears only when no photo is shown.
4. **Signal Room, error message:** a signed-in visitor whose investigation fails to load sees "The investigation could not be loaded." with Try again (refetch). Signed-out visitors keep the ownership message. Server checks unchanged.
5. **Tic-Tac-Toe, score:** one line shows X wins, O wins and Draws. The finishing move counts each round once. "New game" is now "New round" and keeps the score; "Reset score" leaves the board alone. Board and score live in module memory: they survive Close and reopen and reset on refresh. No storage key.

## Files

- `src/lib/pixel-draw-store.js`, `src/lib/pattern-store.js`, `src/components/sparetime/pixeldraw/PixelCanvas.jsx`
- `src/components/sparetime/mothlight/Overlay.jsx`
- `src/components/sparetime/programs/CameraProgram.jsx`
- `src/components/sparetime/signalroom/Investigation.jsx`
- `src/lib/ttt-logic.js` (adds `newRound`, `resetScore`, `getTicTacToe`; `newGame` removed), `src/components/sparetime/programs/TicTacToeProgram.jsx`
- `tests/spt-p04-media-interactive.test.js` (2 tests, inventory 128)

## Verification

Not executed by the building agent. Required externally: `node --test tests/*.test.js` (expect 128), `npm run lint`, `npm run build`, plus browser checks for two-finger drawing, held Space at a Mothlight result, camera disconnect with a photo on screen, Signal Room load failure, and the Tic-Tac-Toe score.
