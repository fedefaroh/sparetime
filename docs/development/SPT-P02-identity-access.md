# SPT-P02 — Identity, Access & Permission Foundation
Status: **Implemented — Partially Verified**. No publish. SPT-P03, purchases, Workstation, Bulletin and AI not started.

## 1. Starting revision
`a9aa505f547985f924c784b946e3babc2f5b0ca9` (= checkpoint `SPT-P01-A03-navigation-completion`, id `6b2982e077a0fac3f5f20cda`), clean working tree. No user changes after the checkpoint.

## 2. Existing authentication (reused, unchanged)
One identity system: Base44 platform auth (email/password with emailed code, Google; seeded auth pages `/login`, `/register`, `/forgot-password`, `/reset-password`, `/mfa`). Guests need no account. Client identity: `AuthContext` (`authQuery`, resolved once per page load in the browser; 401/403 = guest; outages are errors, never cached as signed out). Server identity: `authMiddleware` forwards the session token to every server function; `requireUser` resolves `auth.me()` and rejects anonymous callers with 401; handlers use `context.user.id` only. No custom profile/identity entity, no duplicate user table, no password storage. Sign-in and sign-out are hard reloads (all in-memory caches reset). Session expiry: server functions answer 401; the ownership query then errors and protected programs lock. No legacy test account has special permissions. Developer preview (`PreviewAccess`) is a separate server record, not ownership.

## 3. Account and entitlement entities
`ProgramOwnership` (permanent per-program ownership, source test/purchase), `PreviewAccess` (private free preview per account), `CreditAccount`, `LedgerEntry`, `SparetimeOrder`. All five: RLS admin-only for read/create/update/delete; reached only by server code via the service role with the session's account id. `User`: built-in, roles `admin`/`user`. Live counts (read-only): 1 registered account (admin), 2 ownership rows, 1 enabled preview record. Program content (Notes, Pixel Draw, Pattern Maker, Clock, preferences) is device-local browser storage, not account data.

## 4. Program access inventory (18)
| Id | Class | Guest | Pocket | Full needs | Client check | Server check |
|---|---|---|---|---|---|---|
| notes, camera, internet, calculator, clock, calendar, pixel-draw, radio, video, tic-tac-toe, more-programs, settings | free | yes | yes | — | resolver (identity) | none needed |
| signal-room | preview-enabled | free transmission | free transmission | ownership or preview | resolver opens free part; investigation `canOpen` | `getInvestigation`/`answerFinding`: `requireUser` + `canOpenProgram` (signed private audio) |
| mothlight, photo-booth, pattern-maker, last-kick | restricted | no | no | ownership or preview | resolver → AccessGate → More Programs `?locked=` | none: game code runs in the browser (see §10) |
| window-test | development | yes (direct URL; desktop icon dev-only) | yes | — | resolver | none needed (no data) |
Administrative operation: `setTestOwnership` (server, admin role check). No administrative program.

## 5. Requirement mapping and confirmed gaps
- A04: classification existed only implicitly (paid catalog + a Signal Room exception set in the resolver hook), and client and server each wrote their own entitlement rule. GAP: no shared classified contract.
- B01: guest behavior correct (free programs, storefront browsing, Signal Room free transmission; protected server functions 401). No gap.
- B02: identity reliable and single. No gap.
- B03: Pocket undefined as a concept; behavior was already "registered grants no paid program". GAP (definition only).
- B07: server enforcement present for Signal Room investigation, ownership, credit, orders, checkout. GAP 1: in the dev/preview build, a browser-storage flag (`?testaccess=1` → localStorage) granted client access to the four restricted programs to anyone, including guests (public builds already ignored it). GAP 2 (not fixable in this package): restricted games run fully in the browser, so their code is downloadable; the gate is presentation-level.
- B08: all account entities admin-only RLS; server functions use the session id; `getOrder` checks `account_id`. Caches keyed by account id with `gcTime: 0`. No gap found.
- B12: unknown/malformed ids recover; history origins never grant access. GAP: same as B07 GAP 1. Also: an ownership verification error showed "This account doesn't have access yet" (inaccurate, no retry).
- Signal Room label: card showed "Preview access required" next to a working "Play free transmission". Behavior intentional (free part open to guests; investigation server-gated). Messaging inconsistent.

## 6. Changes
1. New `src/lib/access-policy.js`: pure shared contract. Program classes (free / restricted / preview-enabled / development), account classes (unknown / guest / pocket / admin; classification only), outcomes (allowed, preview-permitted, denied, authentication-required, entitlement-required, pending, verification-error, program-unavailable) and `decideAccess({ programId, operation: list|launch|full|admin, account, isKnownProgram })`. Entitlement = server ownership or server preview record only; role never grants ownership; loading/error/guest never grant.
2. `useProgramAccess`: decides through the contract from server-derived ownership only. The dev test-access flag no longer grants program access (it still only reveals the dev desktop row). `PreviewAccess` is the supported way to preview everything.
3. `useProgramResolver`: restricted set read from the contract's classes (replaces the local Signal Room exception).
4. `ownership.server.js` `canOpenProgram`: the same contract on the server.
5. Storefront: Signal Room card reads "Full investigation: preview access required" beside "Play free transmission"; the locked notice for Signal Room names its full investigation; a verification error says access couldn't be checked, with Try again.
No entity, RLS, payment, price, route, window or navigation change.

## 7. Files
`src/lib/access-policy.js` (new) · `src/hooks/useProgramAccess.js` · `src/hooks/useProgramResolver.js` · `src/lib/ownership.server.js` · `src/components/sparetime/more/CatalogEntry.jsx` · `src/components/sparetime/programs/MoreProgramsProgram.jsx` · `tests/spt-p02-access.test.js` (new) · this document. Entities/security policies: none changed. Data migration: none.

## 8. Evidence
Server authorization: source review + source-invariant tests (every account-scoped server function has `requireUser`, no client-supplied account id, admin check on `setTestOwnership`, order ownership check, investigation ownership check). Runtime RLS probe: anonymous entity requests returned 403, but because the app is unpublished ("not yet available"), not as RLS evidence: INCONCLUSIVE. Cross-account: only one registered account exists, so two-account isolation is NOT VERIFIED.

## 9. Tests, lint, build
Added 15 tests (classification of all 18, guest, Pocket, owner/non-owner, preview vs full, unknown/malformed, pending/error, admin boundary, forged claims, direct URL + forged origin, client grant sources, server function invariants, RLS admin-only, account-switch caches, future inheritance). No existing test changed. Inventory 99 + 15 = 114. Execution by the building agent: NOT RUN. Run `node --test tests/*.test.js`, `npm run lint`, `npm run build` externally. Unit tests do not prove server enforcement.

## 10. Remaining limitations
Restricted game code is client-side (downloadable even when the window is locked); real protection needs server-delivered content in a later package. Cross-account and account-switch runtime checks need a second account. Testing Agent runs, touch, Forward and the GitHub Actions blocker are unchanged. Session expiry mid-program keeps the open client game running until the next server check.

## 11. Future compatibility
Ownership (`ProgramOwnership`), preview (`PreviewAccess`) and account class are separate inputs to one decision, so a Pocket account with one owned program and no membership is representable. Workstation, Bulletin and AI can add their own server-side facts (membership, invitation, allowance) as further inputs without a second identity system; none is implemented.

## 12. Acceptance
AC01 PASS (source) · AC02 PASS by source; runtime NOT VERIFIED · AC03 PASS by source · AC04 PASS by source + tests (not run) · AC05 PASS (documented; test) · AC06 PASS by source + tests · AC07 PASS by source; not visible to the preview account (it has preview access, so the card shows Open), runtime NOT VERIFIED · AC08 PARTIAL (server functions enforced; restricted games client-only) · AC09 NOT VERIFIED at runtime (RLS admin-only by schema) · AC10 PASS by source; runtime NOT VERIFIED · AC11 PASS by source (presentation gate; see AC08) · AC12 PASS by source + tests · AC13 PASS by source + tests · AC14 PASS by source (error message + retry; Close unchanged) · AC15 PASS by source · AC16 PASS by source/screenshot · AC17 NOT VERIFIED (not run) · AC18 NOT VERIFIED (not run) · AC19 NOT VERIFIED · AC20 PASS by design review · AC21 PASS · AC22 pending owner checkpoint `SPT-P02-identity-access-foundation`.

# 13. Independent connected verification — December 21, 2026

**Source baseline:** `d0ae65387b3f4d4786f04ac0714518357d2d4a80` (clean before verification). **All 114 automated tests PASS**, `npm run lint` PASS, `npm run build` PASS, exit code 0. The builder's prior NOT RUN status is superseded by this independent execution. These tests include code-level inspection of RLS configuration and backend source invariants, not live two-account authorization proof.

**Four Testing Agent scenarios (source revision d0ae653):**
- P02-TA01 `6b2986170bac6fe2bc8717c5`: Notes and Signal Room free transmission opened and closed, Mothlight blocked at access gate with no play control. Agent indicated the session was already signed in, so this is **not a confirmed guest-session test**.
- P02-TA02 `6b29861878b9b5cdc4bfefea`: storefront displayed “Full investigation: preview access required” with working “Play free transmission”; free Channel One played with transcript; full investigation linked to access-required messaging. Agent observed guest banner. No purchase.
- P02-TA03 `6b298619b9f3315147ebb028`: direct Mothlight and Photo Booth routes showed locked access screens for tested non-owner context, Close and subsequent free Notes routing worked. Photo Booth observation weaker due laggy snapshots.
- P02-TA04 `6b29861c7d1e3187bcd9b3e3`: sign-in prompt/cancel and desktop return operated, desktop-width labels readable; **requested 390×844 viewport could not be set by the agent, so mobile layout and touch remain NOT VERIFIED**. Not all storefront rows inspected.

**Actual limitations and security risks:**
1. Four restricted client-only programs are included in browser-delivered code despite UI locking. This does not protect the proprietary code from retrieval; do not claim real paid content confidentiality based on frontend gating. Before commercial sales, evaluate moving protected gameplay/assets/logic to an entitlement-controlled delivery/remote architecture, or explicitly accept that browser code is inspectable.
2. Two-account authenticated RLS isolation and account-switch runtime tests **NOT VERIFIED**. Code-level policies are not equivalent to cross-account integration tests.
3. The shared policy defaults any newly registered but unclassified program to **FREE**; future program registration must explicitly classify before exposure. Prefer fail-closed program classification as a separately reviewed hardening step, not an accidental free-program default.
4. A development-only Window Test program is currently classified as allowed for guest direct URL; it is reported to contain no protected data, but should be checked for public-release exposure.
5. Browser Forward, complete reload proof, touch, true mobile viewport and GitHub CI remain open from preceding packages.

**Updated acceptance verdict:** AC17 PASS (114/114 executed), AC18 PASS (lint and build executed), AC07 PASS for observed non-owner/guest-facing Signal Room distinction, AC11 PASS for tested locked routes at UI level, AC19 PARTIAL (four browser scenarios; guest state/mobile/cross-account incomplete). AC08 and AC09 retain PARTIAL/NOT VERIFIED respectively for client-only games and live two-account proof; AC10 likewise NOT VERIFIED at runtime. AC22 checkpoint to be created after recording this evidence. **Package remains Implemented — Partially Verified, not security-complete.** No application source changes were made by the independent verifier.

