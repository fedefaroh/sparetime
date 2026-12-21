# Phase 1 — Look and Feel

## 1A — Entrance and loading (G02, G04, G05, G06, G13)

**Status: 1A Verified externally at f52758e (134 tests, lint, build, browser on a local copy).** Starting revision `23afba3`. Not published.

### Changes
- **Sequence (about 3.5 s):** pressing "Press to enter" (click, tap, Enter or Space) blurs the whole entrance in place to 10px over 400 ms (ease-out). The blurred layer extends 32px past the screen; 32 is a multiple of the 8px stipple, so the pattern does not shift. From 400 ms to 3400 ms a sharp 48px ring of 8 square ink dots with a fading tail steps one dot per 90 ms: 8 steps, hold 380 ms, 5 steps, hold 550 ms, 10 steps. The ring is hidden from screen readers; "Loading" is announced once. `/desktop` preloads from the press. If it isn't ready at 3400 ms the pattern repeats, and a failed preload still enters.
- **Entry:** at the end of the buffer, `rememberEntry()`, `enter()` and one navigation run once. Repeated presses are ignored, so there is one sequence and one history entry. Leaving mid-sequence cancels it, and Back shows the sharp entrance.
- **Glitch (150 ms, once):** the desktop shows three hard 50 ms frames (header and main offsets with clip-path cuts) using transform and clip-path only, with `overflow-x: clip` to stop a horizontal scrollbar. It plays only when `isFreshEntry()` (pending return id `null`) is true on mount. Refresh and program close keep the existing fade.
- **Reduced motion:** goes straight to the desktop with no blur, ring or glitch.
- **Tic-Tac-Toe:** the side column is `window-wide:w-48` and the buttons use `whitespace-nowrap px-3`, so both labels fit on one line.

### Files
`src/lib/entrance-transition.js` (new) · `src/components/sparetime/BufferRing.jsx` (new) · `src/components/sparetime/Entrance.jsx` · `src/routes/index.jsx` · `src/components/sparetime/SparetimeProvider.jsx` · `src/components/sparetime/Desktop.jsx` · `src/index.css` · `src/components/sparetime/programs/TicTacToeProgram.jsx` · `tests/phase-1a-entrance.test.js` (new, 6 tests).

### Verification
Verified externally at f52758e (134 tests, lint, build, browser on a local copy).

## 1B — Vintage desktop and windows (G01, G03, G07, G08, G09)

**Status: 1B Verified externally at beb52d0 (139 tests, lint, build, browser on a local copy), except the click fixed in 1C.** Starting revision `f52758e`. Not published.

### Changes
- **Desktop loads in (from the entrance only):** after the 150 ms glitch the header and status line are there and the icon area is empty. The 12 icons appear in their usual places in groups of 3, 2, 3, 2, 2 after waits of 300, 500, 550, 450, 550 ms; extra icons follow in 2s every 500 ms. Each icon shows its label and an empty 1px `--st-line` frame, the picture draws in over 320 ms (empty, top left, top right, bottom left, bottom right), then the frame hides. Icons not yet shown are `visibility: hidden` (space kept, not clickable or focusable). "Your programs" and the development row appear when loading ends. Any key press, click or tap finishes at once; a click on a visible icon still opens it. Refresh and program close show the whole desktop at once (the desktop fade was removed). Plan and timings live in `src/lib/desktop-loading.js`.
- **Status line:** sticky at the bottom, 12px, `--st-ink-soft`, `--st-line` top border, safe-area padding, `aria-hidden`. "Loading N of 12", "Open <name>" on hover or focus, else "Ready".
- **Icons:** 48px pictures; labels 13px (12px on phones). Hover, keyboard focus and press invert the label (`--st-ink` / `--st-paper`). Hover box and press shift removed; focus outline kept.
- **Program windows (ProgramWindow):** frame and title bar appear at once (fade removed); the body draws in over 320 ms by quarters while mounted and usable. Title 16px, Menu/Settings/Close 13px. A repeating rain pattern from the mark (CSS mask over `--st-ink`, `pointer-events: none`) fills the title bar gap. Outlined (`border-[var(--st-ink)]`) enabled buttons inside programs get a 2px `--st-line` inner edge right and bottom, and turn solid ink with paper text while pressed. Window scrollbars are square, 14px, `--st-paper-deep` track, outlined thumb, on fine pointers only.
- **Internet:** back button and heading show at once; the text below comes in top-down in uneven hard steps over 700 ms, once per page (a page restored after visiting another program counts as seen).
- **Text and ring:** every `text-[10px]` / `text-[11px]` in `src/components/sparetime` is now `text-xs`. BufferRing shows all 8 dots with TAIL `[1, 0.85, 0.7, 0.55, 0.42, 0.3, 0.2, 0.12]`.
- **Reduced motion:** no loading, draw-in or article effect (the desktop skips loading; CSS disables the animations for the system setting and the saved setting).

### Files
`src/lib/desktop-loading.js` (new) · `src/hooks/useDesktopLoading.js` (new) · `src/components/sparetime/DesktopStatus.jsx` (new) · `src/components/sparetime/Desktop.jsx` · `src/components/sparetime/ProgramIcon.jsx` · `src/components/sparetime/ProgramWindow.jsx` · `src/components/sparetime/BufferRing.jsx` · `src/components/sparetime/internet/ArticlePage.jsx` · `src/components/sparetime/programs/InternetProgram.jsx` · `src/index.css` · text size only: `RadioDock`, `calendar/MonthGrid`, `clock/TimerView`, `clock/ViewSwitch`, `internet/SearchHome`, `notes/NotesList`, `notes/RecentlyDeleted`, `programs/RadioProgram`, `programs/WindowTestProgram`, `radio/TrackList`, `signalroom/CompletedLog`, `signalroom/DeskPanel`, `signalroom/EvidenceList`, `signalroom/StationLog`, `signalroom/Transcript`, `video/ClipPlayer`, `video/ClipShelf` · `tests/phase-1b-desktop.test.js` (new, 5 tests).

### Verification
Verified externally at beb52d0 (139 tests, lint, build, browser on a local copy), except the click fixed in 1C.

## 1C — Sparetime's own system (C01, G01, G02, G03, G07, G09, G13)

**Status: 1C Implemented, Unverified.** Starting revision `beb52d0`. Not published.

### Changes
- **Type:** Pixelify Sans (ligatures and contextual alternates off) for headings, pane and program titles, the Sill and large times; `--font-heading` is Pixelify Sans. Courier Prime (400, 700, italic) loads in the same Google Fonts link and is `--font-body` for everything else. Icon labels 14px, 13px on phones.
- **Home window (/desktop):** at 640px and wider, two by two `--st-paper` panes divided and framed by 6px `--st-ink` lines, filling the screen with no page scroll. Top left "Shelf" (the 12 main icons in order; 4 columns, 6 at ≥1200px wide and ≤860px tall), top right "Today" (time in pixel letters, weekday and date; updates on each minute, rendered after mount), bottom left "Your programs" (owned plus development programs with test access; rain when there are none), bottom right rain. Pane titles 44px with the title bar rain. Panes scroll inside themselves; at ≤760px tall the top row fits its content. Below 640px: 4px lines, one column (Today, Shelf, Your programs if any, a strip of rain), page scrolls.
- **Rain:** sparse 2px drops in `--st-line` (CSS mask), still when ready. While icons load in after the entrance the bottom right pane falls in hard steps, then stops. Reduced motion: always still. Hidden from screen readers.
- **Sill** (`Sill.jsx`): 44px strip along the bottom, bottom safe area respected. Replaces the top header and the 1B status line (`DesktopStatus.jsx` removed). "Sparetime" left; radio control, status text (hidden on phones) and the time right.
- **Programs (ProgramWindow):** an open program fills the whole window inside a 6px (4px on phones) ink frame. Its Sill sits inside the dialog with a "Shelf" button that calls the same close action as Close; it is hidden while the on-screen keyboard is open, and the radio control is hidden while Radio is open. Title, rain, Menu, Settings and Close unchanged. Ordinary programs center their content at the previous width (`desktopWidth` minus padding), and the width breakpoints are measured on that content width; Notes uses the full width. Dragging and resizing removed from the frame; `window-geometry.js`, `window-resize.js`, `useWindowMovement.js`, `WindowResizeHandles.jsx`, their tests and saved sizes are untouched. Escape, focus trap, focus return, Back/Forward, refresh and the draw-in kept.
- **1B fix:** the icon Picture wrapper is `pointer-events-none`, so clicking an icon while its picture draws opens it.

### Files
`src/components/sparetime/Sill.jsx` (new) · `src/components/sparetime/HomePane.jsx` (new) · `src/components/sparetime/TodayPane.jsx` (new) · `src/components/sparetime/Rain.jsx` (new) · `src/hooks/useMinute.js` (new) · `src/lib/home-window.js` (new) · `src/components/sparetime/Desktop.jsx` · `src/components/sparetime/ProgramWindow.jsx` · `src/components/sparetime/ProgramIcon.jsx` · `src/lib/clock-format.js` · `src/routes/__root.jsx` · `src/index.css` · `src/components/sparetime/DesktopStatus.jsx` (removed) · `tests/phase-1c-system.test.js` (new, 3 tests).

### Verification
Not executed by the building agent. Run `node --test tests/*.test.js` (expect 142), `npm run lint`, `npm run build`, then the browser checks.

### Next
1D is several programs open at once. 1E is dark appearance and icon order.
