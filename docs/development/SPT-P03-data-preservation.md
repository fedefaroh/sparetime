# SPT-P03 — Data Preservation & Essential Programs
Status: **Implemented — Unverified**. No publish. SPT-P04, Workstation, cloud sync and AI not started.

## 1. Starting revision
`26df1957492c326de78c6e081c2ede76c93ed42a` (= checkpoint `SPT-P02-identity-access-foundation`, id `6b2986833ce96a4e9866c6a0`), clean working tree.

## 2. Storage inventory
All saved work and preferences are browser localStorage, device-local, shared by everyone using that browser profile, never keyed by account, never sent to the server. No IndexedDB. No program work is stored in entities (entities hold only accounts/ownership/credit/orders, SPT-P02).

| Feature | Key | Format | Write | Read / restore | Errors |
|---|---|---|---|---|---|
| Notes | `sparetime.notes.v1` (+ `sparetime.notes.backup.<ms>` on explicit fresh start) | JSON `{version:1, notes:[{id,title,body,updatedAt,deletedAt}], selectedId}` | synchronous on every change (no timer) | on open, once per page; validated; selection falls back to newest active | read blocked → memory only, "could not be saved"; invalid → recovery screen, raw kept |
| Pixel Draw | `sparetime.pixeldraw.v1` (+ `.backup.<ms>`) | 1024-char `0/1` string | stroke end, Undo, Clear, mid-stroke close | on open; validated | invalid → recovery screen; failure status shown |
| Pattern Maker | `sparetime.patternmaker.v1` (+ `.backup.<ms>`) | JSON `{v:1, mode, cells}` | stroke end, mode, Undo, Clear | on open; validated | as Pixel Draw |
| Cursor | `sparetime.cursor` | `hand`/`arrow`/`system` | on change | after mount; unknown → `hand` | write swallowed |
| Pointer trail | `sparetime.cursor-trail` | `1`/`0` | on change | after mount; else off | write swallowed |
| Reduce motion (Window Test only) | `sparetime.reduce-motion` | `1`/`0`, absent = follow system | on change | after mount | write swallowed |
| Entrance seen | `sparetime.entered` | `1` | on enter | after mount | swallowed |
| Dev test flag | `sparetime.testAccess` | `1` | dev only | dev only | grants nothing (SPT-P02) |
| Purchase return | sessionStorage | JSON scope | before checkout | once, removed | — |
Temporary only (memory, lost on refresh): Undo history, Clock timers' running display, Calculator, Tic-Tac-Toe, Camera/Photo Booth captures (download only, never stored), Last Kick/Mothlight sessions, navigation return context (history state, A03).

## 3. Confirmed defects (source trace)
- **D1 Notes cross-tab overwrite (data loss).** Every tab that had opened Notes rewrote its in-memory notebook on `pagehide` and on every tab hide, even when nothing changed. Sequence: tab A opens Notes; tab B edits notes; A is hidden or closed → A's older copy replaced B's edits.
- **D2 Read-failure overwrite (data loss, rare).** If reading storage threw but writing later worked, Notes, Pixel Draw and Pattern Maker started empty and their first save replaced the unread stored work.
- **D3 Newer format overwrite.** Notes ignored `version`; a future-format notebook would load and be rewritten as version 1, dropping unknown fields.
- **D4 Malformed motion value.** Any stored value other than `1` became an explicit "motion on" instead of following the system setting.
- **D5 Settings success text on failure.** "Saved in this browser only." showed even when the write failed.
Not defects: rapid edits (synchronous whole-notebook write, latest wins), close during save (no pending saves exist), switching notes (ids immutable, only the edited note changes), delete (soft delete with confirm, restore, permanent delete only from Recently Deleted, failed write changes nothing), corrupted notebook (recovery screen: Try again / Export saved data / Start new with backup; nothing auto-overwritten), Settings reset (clears only cursor and trail keys).

## 4. Changes
1. `notes-store.js`: page-hide only retries a write that failed (`dirty`); listens for `storage` events and adopts another tab's valid notebook unless this tab holds an unsaved edit; `readBlocked` stops all writes after a failed read; shared `parseNotebook` rejects `version` other than 1 or absent (opens the existing recovery screen, data untouched); a refused strict write does not mark the notebook dirty.
2. `pixel-draw-store.js`, `pattern-store.js`: `readBlocked` guard (no write after a failed read).
3. `storage.js`: `readStoredBool` returns null for anything but `1`/`0`; writes return true/false.
4. `PreferencesProvider.jsx`: refuses unknown cursor ids; tracks `saveFailed`; reset comment states its scope.
5. `SettingsProgram.jsx`: shows "Couldn't be saved in this browser. The change lasts until this page closes." only when a write failed; otherwise the existing text.

## 5. Files
`src/lib/notes-store.js` · `src/lib/pixel-draw-store.js` · `src/lib/pattern-store.js` · `src/lib/storage.js` · `src/components/sparetime/PreferencesProvider.jsx` · `src/components/sparetime/programs/SettingsProgram.jsx` · new `tests/spt-p03-data-preservation.test.js` · this document.

## 6. Storage formats and migration
No key renamed, cleared or migrated; no format changed. Notes written before `version` existed, and notes without `deletedAt`, still open. A `version` other than 1 is now treated as unreadable (non-destructive). Existing records on users' devices cannot be inspected by the agent (browser-local).

## 7. Notes verification
Supported: create, edit title/body (200-char title cap), list sorted by last edit, select, rename via title, export .txt, delete to Recently Deleted, restore, permanent delete, recovery screen, save-status line. No manual save (autosave on every keystroke). Empty notes are kept as "Untitled". No version history (not required).

## 8. Settings verification
| Setting | Default | Effect | Persistence | Scope |
|---|---|---|---|---|
| Cursor (Pixel Hand / Pixel Arrow / System) | Pixel Hand | `--st-cursor` + `data-st-cursor` on `<html>`, so entrance, desktop, windows and menus follow | localStorage, restored after mount | device-local |
| Pointer trail | off | trail on mouse/trackpad; hidden with reduced motion and on touch | localStorage | device-local |
| Restore defaults | — | clears the two keys above only | — | — |
Reduce motion exists only in the dev Window Test settings panel; not part of Settings. Cross-tab: a preference change in one tab reaches other tabs on their next load (not live).

## 9. Account boundaries
Local work is per browser profile, not per account: guests and every account using the same browser see the same notes and drawings; sign-in and sign-out neither hide nor move them. No cross-account privacy is claimed for local data. This is the existing design; changing it belongs to the future Workstation sync package. No privacy defect beyond this documented scope was found; SPT-P02 access code untouched.

## 10. Tests, lint, build
Added 11 tests (legacy restore, malformed/invalid/newer-version kept, read failure never writes, write failure reported and recovered, rapid edits + reload, stale tab, delete/restore/purge scope, draft read-failure guard, preference validation and write results, reset scope, account boundary). No existing test changed. Inventory 114 + 11 = 125. Execution by the building agent: NOT RUN (no permitted command runner). Run `node --test tests/*.test.js`, `npm run lint`, `npm run build`.

## 11. Browser verification
NOT performed by the building agent (Testing Agent is owner-operated). TA01–TA10 outstanding.

## 12. Visual preservation
No layout, style or copy change except the Settings failure line, which appears only when saving fails.

## 13. Limitations
Simultaneous typing in the same note in two tabs: last keystroke wins per save (each tab now syncs from the other). A tab with an unsaved (failed) edit ignores other tabs until it saves. Preferences are not live-synced across tabs. Local data is lost if the browser clears site data. Restored drafts after a refresh have no Undo history (by design).

## 14. Acceptance
AC01 PASS · AC02 PASS by source + tests (not run) · AC03 PASS by source + tests (not run) · AC04 PASS by source + tests (not run) · AC05–AC08 PASS by source; runtime NOT VERIFIED · AC09 PASS by source + tests (not run) · AC10 PASS · AC11 PASS by source; runtime NOT VERIFIED · AC12 PASS by source; runtime NOT VERIFIED · AC13 PASS by source + test (not run) · AC14 PASS by source + test (not run) · AC15 PASS (documented device-local) · AC16 PASS by source (no navigation code changed); runtime NOT VERIFIED · AC17 PASS by source (no access code changed) · AC18 NOT VERIFIED · AC19 NOT VERIFIED · AC20 NOT VERIFIED · AC21 PASS by source; screenshots not compared · AC22 PASS · AC23 pending owner checkpoint `SPT-P03-data-preservation`.

# 15. Independent connected verification — December 21, 2026

**Independent command execution against revision `5667da8ddeabd82187c6a578433ccad1727e5fa3`:** `node --test tests/*.test.js` **125/125 PASS** (114 existing, 11 new), `npm run lint` PASS, `npm run build` PASS; exit code 0. The builder's prior NOT RUN statements are superseded by executed results. New tests include simulated storage failures, stale-tab closing, format validation, draft read-block protection and preference behavior. Simulated events do not prove live multi-tab concurrent editing.

**Browser Testing Agent observations (same source revision):**
- **P03-TA02** `6b2989a7e17f866fd2fb99b5`: `goal_accomplished`. A disposable note P03-REFRESH-TEST with body 'refresh evidence' was created; after two F5 attempts, the note appeared with correct content on reopening. The agent could not conclusively prove a true full-document reload; **full-refresh persistence remains partially verified**. The agent deleted the disposable note to Recently Deleted, with no other active notes shown.
- **P03-TA03** `6b2989a8b652faba1b6d2ff4`: `goal_accomplished`. Pixel Arrow choice survived Settings close/reopen and an F5 refresh; reset manually to Pixel Hand afterward. The agent inferred rather than independently recorded the original cursor setting; the post-reset value was shown, but not re-opened to confirm.
- **P03-TA01** `6b2989a5ee23aaf265670853`: `goal_accomplished`. Created disposable note P03-VERIFY-DEC21 with body 'Sparetime persistence verification'; closed and reopened Notes, observed the same title/body and 'Saved on this device'. Screenshots lagged, so exact close timing was not unequivocal. Optional deletion was **not completed**: the agent opened the delete confirmation but did not confirm, so this disposable note remains in the test browser's Notes storage. No existing notes were changed.

**Final acceptance update:** AC18 PASS (125/125 executed); AC19 PASS (lint/build executed); AC20 PARTIAL (Notes and Settings observed, true browser reload not fully proven, cross-tab real browser, failure injection, deletion restore and mobile not all exercised). AC07 PARTIAL browser + unit. AC12 PASS for tested Settings reopen, partial refresh proof. AC23 checkpoint pending. Preserve high-priority open boundaries: local browser data not account-private, site-data clearing erases it, and multi-tab simultaneous editing is last-keystroke-wins. No implementation source changes by independent verifier.

# 16. Continuation & final verification — December 21, 2026

1. **Starting revision:** `cf0ac10` (= `5667da8` code + record updates; checkpoint `SPT-P03-data-preservation`). Clean tree.
2. **Confirmed existing (source review, unchanged):** Notes safe writes, cross-tab adoption, read-block guard, version check, recovery; Pixel Draw and Pattern Maker read-block guard, invalid-draft recovery with backup, mid-stroke close save; Settings validation, failure notice, reset scope; entrance (`sparetime.entered`) and reduce-motion read through the validated `storage.js` helpers, so damaged values fall back safely; purchase return (sessionStorage) read once and removed. SPT-P01 navigation and SPT-P02 access files untouched since their checkpoints.
3. **Defect found (source trace):** D6, Pixel Draw and Pattern Maker had no cross-tab protection. Sequence: tab A opens Pixel Draw; tab B draws and saves; A draws one stroke → A saves its older drawing plus the stroke, silently erasing B's work. Same for Pattern Maker. An idle tab closing was already harmless (saves only after a stroke).
4. **Correction:** both stores listen for `storage` events and, between strokes only, adopt another tab's valid saved draft (invalid or removed values ignored; never while reads are blocked) and clear Undo history that belonged to the old copy. No key, format or UI change. One test added (`Drafts: an older … tab adopts newer saved work`). Inventory 126.
5. **Tests executed by the building agent:** none. This environment has no permitted command runner or browser runner for the builder. The 126-test suite, lint and build must be re-run externally against the final revision; last executed result is 125/125, lint and build PASS on `5667da8`.
6. **Remaining limitations:** true full-document reload, real two-tab editing, touch input, Pixel Draw / Pattern Maker browser interaction and export, and failure injection in a real browser are not browser-verified. Simultaneous strokes in two tabs: last completed stroke wins. Local data is device-local, not account-private.
7. **Final status:** Implemented — Partially Verified. Checkpoint `SPT-P03-data-preservation-essential-programs` **not** established: mandatory verification (re-run of tests/lint/build on the final revision, AC20 browser checks) is outstanding.

# 17. Final verification request — December 21, 2026

**Revision under verification:** `912cb73` (cross-tab protection for Pixel Draw and Pattern Maker). No source change in this step.

**Accepted architectural limitation:** when two tabs draw at the same moment in Pixel Draw or Pattern Maker, the stroke that finishes last is saved over the other (last write wins). Between strokes, an older tab now adopts newer saved work, so idle or stale tabs no longer erase it. Real-time collaboration and stroke merging are out of scope; no further synchronization will be added. Notes follow the same rule per keystroke save.

**Building-agent execution:** none. The builder has no permitted command runner, and the Testing Agent is operated by the owner. No result below is claimed as passed.

**Outstanding commands (external, revision `912cb73`):** `node --test tests/*.test.js` (expect 126/126), `npm run lint`, `npm run build`.

**Outstanding Testing Agent goals:**
- TA-N: "Open Notes, create a note titled P03-FINAL with body 'final check', close Notes, reload the whole page, reopen Notes and confirm the note and body are unchanged."
- TA-PD: "Open Pixel Draw, draw a short line, close and reopen it, reload the page, confirm the line is still there, then press Export PNG and confirm a file downloads."
- TA-PM: "Open Pattern Maker, fill a few tile cells, switch to Mirror, close and reopen it, reload the page, confirm the tile and mode remain, then export and confirm a file downloads."
- TA-XT: "Open Pixel Draw in two tabs. Draw in tab 2, then switch to tab 1, draw a different mark, reload tab 2 and confirm both marks are present."
- TA-T (mobile viewport): "On a phone-sized screen, open Pixel Draw and draw with touch, then open Notes and type a note; confirm both work and save."
- TA-S: "Change the cursor to Pixel Arrow and turn on the pointer trail in Settings, reload the page, confirm both stayed and the entrance does not reappear, then press Restore defaults."
- Storage failure: not reproducible by the Testing Agent; covered only by simulated unit tests (read and write failure). A real-browser check requires manually blocking site storage and confirming the 'could not be saved' notices appear without losing on-screen work.

**Status:** Implemented — Partially Verified. Checkpoint `SPT-P03-data-preservation-essential-programs` pending all of the above passing; then record the verified revision and mark Complete — Verified.

**Update:** outstanding browser checks passed externally at `23afba3` on a local copy; touch and storage failure were simulated.

