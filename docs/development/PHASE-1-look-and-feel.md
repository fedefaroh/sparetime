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

**Status: 1C Verified externally at d1b1652 (142 tests, lint), replaced by Phase 1D.** Starting revision `beb52d0`. Not published.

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

## 1D — The Personal Computing Environment (C01, G01, G02, G03, G04, G07, G08, G09, G13, G17)

**Status: The Personal Computing Environment — Implemented, Unverified.** Starting revision `d1b1652` (no intervening changes). Resulting revision: the next commit after `d1b1652` (not known to the building agent). Not published. Supersedes the 1C four-pane layout and the earlier "several programs at once" plan.

### Summary
- **One environment** for `/desktop` and every `/program/{id}`: `Desktop.jsx` (opening, switching, focus return, loading) renders `Machine.jsx` (layout only) with three regions: the Workspace (the one `main` landmark), the System Bar and the Program Library. Routes and route ids are unchanged.
- **Presentation metadata** in `src/lib/machine.js` (no React): order, category, internal layout (pocket, page, stage) and a one-line description per program. Names and icons still come from `programs.js` and the paid catalog; ids are those of `PROGRAM_COMPONENTS`. Paid programs appear by the existing desktop rule (owned, or development test access for the test-access programs). Window Test is hidden from the library and keeps its route.
- **Layouts** (CSS on `.st-machine[data-layout]`): Home (library `clamp(330px, 31vw, 460px)`, 3 columns, 60px System Bar under the Workspace), Pocket (Workspace up to 500px, height follows content, a dark time and date display beneath it; date only with Clock; library 3 columns, 6 at ≥1280px), Page (library `clamp(216px, 21vw, 320px)`, 2 columns), Stage (library 132px, 2 icon-only columns with names as accessible names and tooltips). Gaps 12px (8px below 900px), safe areas respected, no page scroll; Workspace and library scroll inside themselves. Layout changes are immediate (no transition), so reduced motion needs nothing extra.
- **Below 900px:** home shows the Workspace (38%), System Bar and a 3-column library that scrolls; with a program open the Workspace takes the screen above the System Bar, which carries a **Programs** button using the existing close action. With an on-screen keyboard the environment fits the visible area and shows the program alone.
- **Program Library:** tiles in category colors with ink labels, 8px corners and a 16px upper-right corner, 2px outline, 3px lower edge with a 2px pressed step. Empty slots complete the last group of six (12 → 12, 16 → 18, 17 → 18), are dashed, `aria-hidden` and not controls. The open program keeps its place as a quiet dashed tile (not a control), so nothing reorders. Selecting another program switches straight to it.
- **Home Workspace:** dark display, slow pixel rain at 20% (still with reduced motion), the mark, and a large preview (icon on its category color, name, one line) of the hovered or focused program, else the last program that opened successfully and is still visible, else Notes. New isolated key `sparetime.home-preview` (program id string); no other key changed. The entrance loading sequence plays on the library with "Loading N of M" using the visible count.
- **Program window:** a labelled region inside `main`, no longer a full-page modal: no `role="dialog"`, no page-level focus trap, no body scroll freeze. 48px title bar in the category color, program name in Anybody, Menu / Settings kept, a dark **Close**. Opening focuses the program title (never a text field) unless the program placed focus itself; closing returns focus to the program's tile. Escape closes only when not already used and no nested dialog is open; nested dialogs keep their Tab trap. `data-sparetime-program-window` kept.
- **History:** opening from home pushes one entry as before. Switching replaces the current entry and keeps its origin (`switchedState` in `program-history.js`), so Back returns home; a desktop origin now focuses the program switched to. A direct link stays unmarked, so Close still goes to `/desktop`.
- **Type:** Anybody (titles 700 at 115% width; large display 800 at 140%, -0.03em) and Atkinson Hyperlegible Next (400, 600, 700, italic) replace Pixelify Sans and Courier Prime, with system fallbacks. Inside the environment `text-xs` is 13px and `text-sm` 15px; body 16px.
- **Materials:** new tokens for casing, casing edge, tile body, dark display, display text, five category colors, radii, outline and edge. shadcn tokens moved to the warm palette and an 8px radius.
- **System-wide controls:** inside programs, bordered buttons get 8px corners, outlined ink buttons a 3px lower edge and a pressed step (replacing the 1B inversion), fields 6px corners, video and bordered images/canvases 6px corners, rounded scrollbars; panels rounded with a lower edge.
- **Programs:** Signal Room and More Programs up to 60rem (More Programs cards in two columns when wide); Pixel Draw canvas `min(72%, 100dvh - 11rem)` when wide; Pattern Maker squares up to `100dvh - 20rem`; Mothlight and Last Kick up to `(100dvh - 11rem) × 1.1`; Camera and Photo Booth previews larger; Video shelf 70rem, player 60rem. Stage content centers vertically. No program logic, data, assets or output changed.
- **Entrance:** casing, a large dark display with slow rain, the mark upper left `clamp(72px, 9vw, 140px)`, the wordmark at the bottom (10.6vw on phones, `min(11.2vw, 22dvh)` wider), then "A quiet little computer for spare moments." and a coral **Press to enter** below (stacked on phones). Blur, buffer, glitch and timing unchanged; the ring is light on the display.
- **System pages:** sign-in, registration, forgot and reset password, consent, access not granted, two-step verification, not-found and error pages use one centered 480px system surface (`SystemSurface.jsx`) with a Sparetime title bar. Visual only.

### Files
Created: `src/lib/machine.js` · `src/components/sparetime/Machine.jsx` · `src/components/sparetime/SystemBar.jsx` · `src/components/sparetime/ProgramLibrary.jsx` · `src/components/sparetime/HomeWorkspace.jsx` · `src/components/sparetime/PocketInfo.jsx` · `src/components/sparetime/SystemSurface.jsx` · `src/hooks/useKeyboardInset.js` · `src/hooks/useHomePreview.js` · `tests/phase-1d-environment.test.js`.

Modified: `src/components/sparetime/Desktop.jsx` · `ProgramWindow.jsx` · `ProgramIcon.jsx` · `Rain.jsx` · `Entrance.jsx` · `RadioDock.jsx` · `src/routes/program.$programId.jsx` · `src/routes/index.jsx` · `src/routes/__root.jsx` · `src/index.css` · `src/lib/program-history.js` (`switchedState`) · `src/lib/clock-format.js` (`shortDate`) · `src/hooks/useDesktopLoading.js` (restarts if the visible count changes while loading, never replays) · `src/components/auth/AuthLayout.jsx` · `src/components/auth/MfaParts.jsx` (styles only) · `src/components/NotFound.jsx` · `src/components/DefaultCatchBoundary.jsx` · sizing only: `programs/MoreProgramsProgram.jsx`, `programs/SignalRoomProgram.jsx`, `programs/CameraProgram.jsx`, `photobooth/PhotoBooth.jsx`, `photobooth/Stage.jsx`, `video/ClipShelf.jsx`, `video/ClipPlayer.jsx`, `mothlight/MothlightGame.jsx`, `lastkick/LastKick.jsx`, `pixeldraw/PixelCanvas.jsx`, `pattern/PatternMaker.jsx`.

Removed: `src/components/sparetime/HomePane.jsx` · `TodayPane.jsx` · `Sill.jsx` · `src/lib/home-window.js` · `tests/phase-1c-system.test.js` · the 1C home styles, the title bar rain and the old entrance button styles. `Rain.jsx` kept and reused. Window geometry and resize files and their tests untouched.

### Tests
`tests/phase-1d-environment.test.js` (new, 17 tests) replaces the 3 tests of `tests/phase-1c-system.test.js`. Expected total 156. **Not executed.**

### Known limitations and deviations
- Moving between `/desktop` and a program remounts the environment (separate routes, kept to preserve route files and tests); switching between programs does not. Radio keeps playing because playback lives in `src/lib/playback.js`, not in the environment.
- No layout transition was added (the directive allows up to 240ms; none keeps programs usable at once).
- The home preview updates on hover and focus and does not announce itself to screen readers; tiles carry the names.
- Programs' own inner text uses `text-sm` (now 15px) rather than 16px everywhere; only the shared overrides were applied, not a per-program rewrite.
- Escape with focus in the Program Library does not close the program; it does inside the program.
- Program interiors were aligned through shared styles and shared components, not redesigned one by one; some programs may still need individual visual review.

### Outstanding external verification
`node --test tests/*.test.js` (expect 156), `npm run lint`, `npm run build`; browser checks of every layout at desktop, tablet, phone portrait and landscape, short viewports and zoom; switching, Back/Forward, refresh and direct links; Close and Programs; keyboard focus and Escape; on-screen keyboard in Notes; Radio continuity; entrance timing; account pages; reduced motion.

### Next
Phase 1E, authorized by the founder before independent 1D verification (see below). 1D remains Implemented, Unverified.

## 1E — Appearance & Program Library Personalization

**Status: Appearance & Program Library Personalization — Implemented, Unverified.** Starting revision `002e00b` (Phase 1D present; no uncommitted changes). Resulting revision: the next commit after `002e00b` (not known to the building agent). Not published. Phase 1D has not been independently verified; this record does not change that.

### Appearance architecture
- **One preference, one resolved state.** `PreferencesProvider` (existing preference owner) holds the preference (`light`, `dark`, `system`) through `useAppearanceState`; the resolved appearance (`light`/`dark`) is applied once on `<html>` as `data-appearance` plus `color-scheme`. No other component reads or writes it. Rules live in `src/lib/appearance.js` (no React).
- **No flash, no hydration mismatch:** a small inline script in `__root.jsx` `<head>` applies the saved appearance before the first paint, using the same key and rules; `<html>` carries `suppressHydrationWarning` for that attribute only. The provider applies nothing until storage has been read. The server always renders Light.
- **System** reads `(prefers-color-scheme: dark)` and listens for changes only while System is chosen; the listener is removed when another choice is made. Light and Dark ignore the system. No time-based switching.
- **Immediate:** a change re-renders nothing but the attribute's CSS; the route, the open program and Radio playback are untouched.

### Tokens
- The Phase 1D color tokens moved, unchanged, into `:root, .st-appearance-light`; the dark palette is `:root[data-appearance="dark"], .st-appearance-dark`. Founder values: casing `#25262a`, casing edge `#38393d`, display `#111216`, tile body `#303136`, program surface `#1e1f23`, primary text `#eae7df`. Supplementary dark values: paper `#26272b`, paper deep / hover `#34353a`, ink soft `#b4b0a7`, ink faint `#8a877f`, line `#3d3e43`, field `#17181b`, strong border `#8a877f`, menu and dialog `#26272b`, scroll thumb `#4a4b50`, disabled `#6c6a65`, danger `#ff8f84`, success `#8fd9ad`. Category colors identical in both.
- **New semantic tokens (both appearances):** `--st-on-color` (ink on category colors, always `#12110f`), `--st-outline-color` (hardware outlines and lower edges), `--st-border-strong`, `--st-field`, `--st-hover`, `--st-selected`, `--st-selected-text`, `--st-disabled`, `--st-focus`, `--st-menu`, `--st-dialog`, `--st-scroll-thumb`, `--st-danger`, `--st-success`, `--st-overlay`. Light values equal the previous light rendering.
- shadcn roles get graphite values under the dark attribute, so dialogs, menus, toasts and account pages follow.
- Shared chrome uses the roles: tiles and title bars use `--st-on-color`; outlines and edges `--st-outline-color`; focus `--st-focus`; panels `--st-menu`; scrollbars `--st-scroll-thumb`; Close uses `--st-on-color`. Inside programs and system pages, ink borders soften to `--st-border-strong` in Dark; white fields in Notes, Internet search, the timer and Window Test use `--st-field`.
- **Content is never recolored:** Pixel Draw and Pattern Maker canvases stay white with their own colors, exports are unchanged, camera, photos and video untouched. Mothlight and Last Kick read a fixed artwork palette (`readPalette` returns the approved light values instead of the live tokens), so gameplay looks the same in both appearances. No inversion filter.

### Program Library order
- `src/lib/program-order.js` (no React): `parseOrder` validates stored JSON (known library ids only, duplicates, unknown, obsolete and malformed entries dropped; nothing usable is the default), `orderPrograms` arranges the visible programs (from the unchanged `libraryPrograms` access rule) by the saved order and appends the rest in default order, `mergeOrder` saves an edited order while keeping the places of saved programs that are not visible now, `reconcileDraft` keeps a draft valid if visibility changes mid-edit.
- Never-saved programs are not stored, so a program that becomes available later joins the end without rearranging the rest. Window Test is never part of the order.
- `useLibraryPrograms` is the one derivation used by the environment (`Desktop.jsx`) and Settings. Home, Pocket, Page and Stage, every screen size, the open-program tile, empty slots (from the visible count), switching, Close and history work as in 1D. The library itself has no editing controls.

### Settings
Sections: **Appearance** (Light, Dark, System as labelled radio cards with small previews drawn from the real token palettes, "Selected" text, and "Showing Dark/Light to match this device" for System), **Program Library** (numbered list with icons, names and categories; Edit order; while editing, Move earlier / Move later buttons for each program, drag on mouse and trackpad, a polite live announcement of each move, focus kept on the moved program's button; Done saves, Cancel discards; Restore default order with an inline confirmation, clearing only the order key), then **Cursor** and **Pointer trail** unchanged with Restore defaults (still cursor and trail only) and the save status line. Settings stays in Pocket and scrolls inside its window.

### Keys
- `sparetime.appearance`: `light` | `dark` | `system`; anything else is Light.
- `sparetime.program-order`: JSON array of program ids; validated on read.
- No other key changed or cleared; `sparetime.cursor`, `sparetime.cursor-trail`, `sparetime.entered`, `sparetime.reduce-motion`, `sparetime.home-preview` and all saved work untouched. Local only, no account sync.

### Files
Created: `src/lib/appearance.js` · `src/lib/program-order.js` · `src/hooks/useAppearanceState.js` · `src/hooks/useProgramOrderState.js` · `src/hooks/useLibraryPrograms.js` · `src/hooks/useOrderEditor.js` · `src/components/sparetime/settings/AppearanceSettings.jsx` · `AppearancePreview.jsx` · `ProgramOrderSettings.jsx` · `OrderRow.jsx` · `PointerSettings.jsx` (existing cursor and trail controls, moved) · `tests/phase-1e-personalization.test.js`.

Modified: `src/index.css` · `src/routes/__root.jsx` · `src/components/sparetime/PreferencesProvider.jsx` · `src/components/sparetime/programs/SettingsProgram.jsx` · `src/components/sparetime/Desktop.jsx` · `src/components/sparetime/HomeWorkspace.jsx` · `src/lib/machine.js` (Settings description only) · `src/lib/mothlight-draw.js` (fixed artwork palette) · `src/components/auth/AuthLayout.jsx`, `src/components/auth/MfaParts.jsx` (badge ink token only) · field token only: `notes/NoteEditor.jsx`, `internet/SearchHome.jsx`, `clock/TimerView.jsx`, `programs/WindowTestProgram.jsx`.

Removed: none.

### Tests
`tests/phase-1e-personalization.test.js` (new, 18 tests): appearance defaults, fallback, explicit and System resolution, boot script behaviour, root application, single owner and listener cleanup, palette preservation and dark values, content not following appearance; order default, validation, custom order, access filtering, new programs at the end, kept places, draft and slots, single derivation, Done/Cancel/Restore, accessible non-opening rows; preference preservation. No existing test removed. Expected total 174 (156 reported for 1D plus 18). **Not executed.**

### Known limitations and deviations
- Program interiors follow Dark through shared tokens and shared rules (ink borders soften, fields use `--st-field`), not a per-program redesign; individual programs may still need visual review in Dark.
- The sonner toaster keeps its own system theme setting; its colors come from the shadcn roles, which follow the appearance.
- Drag and drop uses native browser dragging (mouse and trackpad); touch and keyboard use the Move buttons. No keyboard shortcut beyond the buttons.
- Changing the order in one browser tab is not pushed to other open tabs until they reload.
- Restore defaults keeps its earlier meaning (cursor and trail only); appearance and order have their own controls.

### Outstanding external verification
`node --test tests/*.test.js` (expect 174), `npm run lint`, `npm run build`; browser checks of Light, Dark and System (including an OS change while open), refresh without flash, every program and system page in Dark, order editing by drag, buttons, keyboard and touch, Done, Cancel, Restore, persistence after refresh, order across Home, Pocket, Page and Stage at desktop, tablet and phone sizes, short viewports, zoom and reduced motion.
