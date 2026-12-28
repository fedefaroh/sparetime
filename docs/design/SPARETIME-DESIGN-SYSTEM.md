# Sparetime Design System

**Status:** Authoritative. Established in Phase 1F (Visual Identity Consolidation); home, the entrance and the Program Library revised by Stage 1, "The window". Supersedes the visual decisions of Phases 1C–1E (category-colored tiles and title bars, heavy outlines, raised controls, casing). Every later phase and program follows this document.

**Source of truth in code:** `src/index.css` (tokens and shared components). Do not create a second token system.

---

## 1. Identity

Sparetime is a quiet, independent personal computing environment that exists inside the user's computer. It is software-first, sophisticated, personal and atmospheric, with a subtle vintage soul expressed through atmosphere (the window at home, the wordmark, the entrance) rather than retro decoration.

Sparetime is **not** a gaming console, game launcher, cartridge machine, copy of any existing operating system, generic SaaS dashboard or retro novelty.

**Governing principle:** *The system is monochromatic. The programs are selectively expressive.*

## 2. Palette

Core neutrals: Black `#0D0D0D` · Carbon `#171717` · Graphite `#242424` · Charcoal `#383838` · Slate `#666666` · Silver `#A3A3A3` · Cloud `#E5E5E5` · Paper `#F7F7F7`. Intermediate neutral grays are allowed; every system surface and text token is a pure neutral (R = G = B).

## 3. Semantic tokens

Use tokens, never raw values, in interface code. Light / Dark values:

| Role | Token | Light | Dark |
|---|---|---|---|
| Application background | `--st-app` | #E5E5E5 | #171717 |
| Navigation (header, library, status) | `--st-nav` | #EEEEEE | #202020 |
| Workspace / program surface | `--st-surface` | #F7F7F7 | #242424 |
| Secondary surface (title bars, panels) | `--st-surface-2` | #EFEFEF | #2A2A2A |
| Quiet fills inside programs | `--st-paper` / `--st-paper-deep` | #F2F2F2 / #E5E5E5 | #2A2A2A / #333333 |
| Input surface | `--st-field` | #FFFFFF | #1A1A1A |
| Menu / dialog | `--st-menu` / `--st-dialog` | #F7F7F7 | #2A2A2A |
| Atmospheric display | `--st-display` | #1F1F1F | #141414 |
| Pocket backdrop | `--st-backdrop` | #E9E9E9 | #1C1C1C |
| Primary text | `--st-ink` | #171717 | #F7F7F7 |
| Secondary text | `--st-ink-soft` | #666666 | #B3B3B3 |
| Muted text | `--st-ink-faint` | #6E6E6E | #8F8F8F |
| Disabled text | `--st-disabled` | #A3A3A3 | #666666 |
| Display text / soft | `--st-display-text` / `--st-display-soft` | #F7F7F7 / #A3A3A3 | same |
| Divider | `--st-line` | #D9D9D9 | #383838 |
| Control border | `--st-border-strong` | #A3A3A3 | #5C5C5C |
| Hover / pressed | `--st-hover` / `--st-pressed` | #E5E5E5 / #D5D5D5 | #303030 / #383838 |
| Selected / selected text | `--st-selected` / `--st-selected-text` | #D5D5D5 / #171717 | #383838 / #F7F7F7 |
| Focus | `--st-focus` | #171717 | #F7F7F7 |
| Primary action / text / hover | `--st-primary` / `--st-on-primary` / `--st-primary-hover` | #171717 / #F7F7F7 / #383838 | #E5E5E5 / #171717 / #F7F7F7 |
| Destructive / success feedback | `--st-danger` / `--st-success` | #A3261D / #2F6B45 | #FF8F84 / #8FD9AD |
| Overlay | `--st-overlay` | 40% black | 60% black |
| Wall below the window at home | `--st-view` | #161616 | same |

shadcn roles (`--background`, `--primary`, …) carry the same neutrals so dialogs, menus, toasts and account pages follow. `--st-cat-*` remain as program category metadata only; no system interface uses them.

## 4. Appearance

- Light, Dark and System. One attribute, `data-appearance` on `<html>`, set before first paint by the boot script and kept by `PreferencesProvider`. Key `sparetime.appearance`. System listens to `prefers-color-scheme` only while chosen.
- Dark is built from charcoal tokens, never an inversion filter. No light navigation surfaces inside Dark.
- The Settings previews use `.st-appearance-light` / `.st-appearance-dark`, the same palettes.

## 5. Selective color

Color is allowed only where it carries meaning: user content (drawings, patterns, photos, strips), media artwork, game artwork, creative tool palettes, and functional success/warning/error feedback. Not allowed: category-colored title bars or navigation, saturated control fills, colored system panels, neon accents, decorative gradients.

## 6. Typography

- **Anybody** (identity): the wordmark (`.st-wordmark`, `.st-display-xl`, 800, 140% width), entrance and home display, and selected editorial or display information (`.font-display`, 600, normal width): clock and calculator readouts, article headings, game overlays. Ligatures off.
- **Atkinson Hyperlegible Next** (function): everything else: program names, navigation, title bars (`.st-title`, 600), body, menus, buttons, inputs, settings, dates, status.
- Sizes: metadata ≥ 13px (`text-xs` is 13px inside the environment); secondary 14px (`text-sm`); body and navigation 15–16px; program titles 16–17px; program headings about 22–28px; display sizes follow the available space (container units on home).

## 7. Geometry

- Borders 1px. Dividers `--st-line`; control borders `--st-border-strong`.
- Radii: `--st-radius-sm` 4px (media), `--st-radius` 6px (controls, fields), `--st-radius-lg` 8px (panels, dialogs, pocket frame).
- Spacing scale 4 / 8 / 12 / 16 / 24 (`--st-space-*`). Header 46px (48px on phones), status bar 32px, library rows 34px (44px on touch), touch target 44px, workspace padding 24px.
- No raised lower edges, no press displacement, no blurred shadows, no glass.

## 8. Shared components

- `.st-button` (outlined, neutral), `.st-button-primary` (filled primary), `.st-button-quiet` / `.st-button-chrome` (borderless, for bars), `.st-button-display` (on the dark display). Hover `--st-hover`, pressed `--st-pressed`, disabled at 45% opacity.
- `.st-on`: selected or toggled-on controls inside programs: selected surface, full-strength outline, semibold text. State never depends on tone alone; pair with `aria-pressed` / `aria-checked` / `aria-current`.
- `.st-panel` (program Menu/Settings), `.st-viewfinder`, `.st-system-surface`, `.st-program-frame` / `.st-program-titlebar`.
- Shared components live in `@layer components` so utilities can refine them.
- Focus: a visible 2px `--st-focus` outline everywhere.

## 9. System composition

One environment (`Machine.jsx`, driven by `Desktop.jsx`) for `/desktop` and every `/program/{id}`:

1. **System Header**: Sparetime (returns home through the existing close action when a program is open), date and time; on small screens the Programs button.
2. **The shelf** (`HomeShelf.jsx`, home only): every program stands on a ledge under the window, on the same dark wall in Light and Dark. Buttons below choose all of them or one group; the choice is kept in this browser. The App Store and Settings are always at hand. Two rows on a computer (one on a short screen), with the next one showing if there is more, then it scrolls. Three across on a phone.
   **Program Library** (with a program open): icon + name rows in six groups (Everyday, Make, Play, Listen, Together, System). A person's own order (`useLibraryPrograms`) arranges programs inside their group. Groups fold under their heading, which shows how many are inside; the open program's row always stays. Play starts folded. System (App Store, Settings) stays at the bottom and never folds. The open program is the selected row (`aria-current="page"`); selecting it does nothing. No empty slots, no category colors.
3. **Workspace**: the one `main` landmark. Home shows the window (below), the wordmark, and one quiet line. With a program open it shows the program window: neutral 44px title bar, Menu / Settings / Close, a body that scrolls inside itself.
4. **Status Bar**: Radio while in use, except at home; the program under the pointer or, at rest, whether this browser keeps your work.

**The window** (`home-scene.js`, `valley-view.js`, `HomeView.jsx`): Sparetime's four-pane mark as a real window over a valley with the Alder Street mast. It is drawn in code from a fixed seed, so it is always the same place, in the light of the hour: morning, day, evening or night. It is artwork: pure grays, the same in Light and Dark. Rain falls in hard steps, outdoors only. With reduced motion everything in it stands still. The radio on the sill is Radio itself (`HomeRadio.jsx`): press it to play or pause. Its dial lights and its speaker moves with the sound. Once used, its controls stand on the sill beside it, from the radio to the middle of the window, or in a row over the wordmark where the window is small.

**The quiet line** (`home-waiting.js`): a greeting and at most one thing of the person's that is really saved and unfinished, with a way back to it. Never a count of days, a score, a streak, news or a suggestion. With nothing waiting it says what Sparetime is.

**The entrance** (`Entrance.jsx`, `entrance-scene.js`, `misted-glass.js`): the same window from outside, misted over, with the name written in the mist. The mouse, or a finger, clears a trail with a pressed-in edge; the valley shows through, now and then a drop runs down, and in about ten seconds it mists over again. Close to the name the mist stays, so it can always be read. If nobody touches it, a line draws itself under the name once. One button on the wall goes in. Further down, a few apps under the same mist lead to their App Store pages, then three promises, which must stay true. With reduced motion nothing moves by itself and what is wiped stays clear. It makes no sound. Mist belongs here only, not over anything a person is using.

**The mouse** (`cursors.js`, drawn in `scripts/art/cursors.mjs`): a hand in a knitted cuff, an arrow, a paper plane, a pencil and a feather, or the device's own. Each has one clear tip and a dark edge, so it can be found on any background.

**Coming in** (`entrance-transition.js`, `PaneReveal.jsx`): the entrance goes dark and the four panes of the window clear one at a time, faster for someone returning. Any press finishes it. The ring shows only when the desktop is slow to load.

**Sound** (`system-sounds.js`, `sound-settings.js`): four soft notes on arriving, a quiet pair on opening or closing a program, and the small sounds of games and apps. What is heard is chosen once, in Settings: everything, then Sparetime, Games, Apps, and Alarms and timers, with one volume. No program shows a sound button of its own, except Radio and Signal Room, where listening is the program. A new sound takes its tools from `soundTools(kind)`.

**Game sounds** (`game-sounds.js`, `game-beds.js`): short, quiet, one for each thing that happens, at the moment it is seen. Wood for Chess and Dice, paper for Cards, a small switch for Lamplight, paper and a rubber stamp for Night Post, pencil for Tic-Tac-Toe, wings, bells and crickets for Mothlight, the ball, post and net for Last Kick and The Sports Ground, the bounce in time with the dribble, the rim and a chain net on its court, two people meeting on the football field, a wooden click and leaves on the golf course, your own feet and breath and a handbell on the track, with a small whistle, gloves, canvas and a bell for Roundhouse, a small engine, wet tyres and rain for Night Drive. Falcon is silent. No music, no fanfare, nothing that asks for another go. A sound that keeps going stops the moment the game pauses, and games drop under Radio.

**Settings** (`SettingsProgram.jsx`, `settings/`): the control room, in six sections: You, Appearance, Sound and motion, Programs, Your work, About. The list stays beside the open section where there is room (560px of window) and takes turns with it where there is not, each row saying how things stand now. The window keeps one size. The open section is in the address (`?section=`), so a refresh and coming back from a program land on it. Every change applies and saves at once. A new setting belongs in one of these sections.

**The name** (`person.js`): optional, kept in this browser, used only to greet. It is not an account.

**Your work** (`saved-work.js`): what is really saved here, in plain words, including work whose program was removed. A program that starts saving something adds its line there and in `saved-data.js`.

**Backup** (`backup.js`): one plain file with everything saved here. Restoring shows what is in the file next to what is here, program by program, before anything changes. Notes are added together; anything else is replaced only after asking. All of it is written or none of it. A new saved key must be added to `saved-data.js` or `SETTINGS_KEYS`; a test fails until it is.

**Radio** (`radio-stations.js`, `radio-sounds.js`, `radio-kit.js`, `radio-player.js`, `radio-draw.js`): ten stations made live from noise and simple waves, on one dial with static between. A station is steady sound plus layers; a layer with a `line` is a small moment, shown in words as it is heard. `LEVELS` keeps stations equally loud on a small speaker: render, measure above 250 Hz, then change it. The sleep timer names a time and never counts down. `playback.js` still decides when Radio may play.

**Signal Room** (`signal-case.js`, `signal-tapes.js`, `signal-player.js`, `signal-log.js`): Radio is for leaving on, Signal Room is for leaning in. One complete case, solved by listening, with no account, timer or score. `signal-case.js` holds the words and the judging, and a wrong answer always says why. Every tape has a description for anyone who can't hear it. A clue has to be audible above 250 Hz, on a small speaker, and nothing in the picture may give an answer early.

**Account** (`account.js`, `account.server.js`, `AccountSettings.jsx`): Settings > You holds the display name, then the account under it. The name can be anything and needs no account. The account is an email and a password in Base44's sign-in, and Sparetime never stores the password. An email never goes into an address. Deleting takes the account from the session, never from the browser, and leaves everything saved on the device. Nothing that works without an account may start to need one.

**Bulletin** (`bulletin.js`, `bulletin.server.js`, `bulletin-fns.js`, `bulletin-pictures.js`): a 90s message board, not a feed. Newest first, a line where you left off, and an end. No likes, ranking or endless scrolling, and nothing refreshes by itself. The display name is free; the handle is unique, lowercase and permanent. A post is plain words, something from Sparetime, or both, on one of five papers, looked over before it goes up, never edited. Only things Sparetime itself makes can be shared, never an upload: stations, copies of notes, results, drawings and patterns (32 by 32, one bit, never an image file), and articles anyone can come across (`bulletin-shares.js`). Results are told, not proved, so nothing ranks them. `ShareToBulletin` lets another program start a post.
Pictures, the noticeboard and wallpapers (`bulletin-art.js`) are drawn in the fixed artwork palette. A released picture id is never renamed or removed. Art moves only where it is the one thing to look at (the board, a page's own picture), five times a second, never off screen or with reduced motion. A page station waits to be played.
A post is called a pin, and "Keep at the top" is the word for holding one there. A page shows Pins, Following and Followers as plain links, never as a score. Following is a cord on the exchange. Answers hang under a pin, one level deep.
**Residents** (`bulletin-residents.js`, `bulletin-world.js`): eight written characters, always marked Resident and explained on People. Every word of theirs is written by hand, begins the week before the reader arrives, runs four weeks and ends. They are put in on the reader's side; the server only knows their handles. They never answer a person, because that would pretend someone is there.
**Search** (`Line.jsx`, `bulletin-line.js`, `Found.jsx`): the dark strip at the top. What is typed is looked for in two sections: People, by name and handle, and Pins, by what they say or share, newest or oldest first. It also takes a few commands, listed under "?", and each of those must have a button too.
**Warm paper**: inside Bulletin the `--st-*` tokens are swapped for warm ones, light and dark (`.st-window-body:has(.st-bulletin)`), so every control follows. A wallpaper covers a whole page, and anything written straight on it sits on a date stamp (`st-datestamp`) so it can be read.
**Pocket**: pins kept for oneself. Private, uncounted, and never told to anyone.
It opens straight onto the board: no sign-in screen and no log-on step. Signed in, that is the online board. Without an account it is a board kept in this browser alone (`bulletin-guest.js`), with the same rules (`bulletin-core.js`), and it says so in one line.

**Looking after one another** (`Care.jsx`, `Desk.jsx`, `bulletin-rules.js`): every pin, answer and page that isn't yours has **More**, which opens in place, never over the page. A block works both ways and is silent; a resident is only hidden. The person reported and the owner's desk are never told who reported; the server leaves it out. Three different people hold a pin or answer back until the owner looks. Its writer always sees that it is waiting or was taken down. A pause stops writing, never reading, and says when it ends. The house rules and "What Bulletin keeps" describe what the code does, so changing one means changing both. No strikes or counts are shown outside the desk.
Online, everything goes through the server functions, which take the account from the session, check the release state (`assertOpen`) and never send an account id or email back. The records are closed to direct reading and writing. Before anyone else is invited it needs reporting, blocking, the owner's controls, and rules and privacy pages.

**Covers and icons** (`scripts/art/`): every app has a pair, drawn in code. A cover (160 by 120 pixels, the kit's nine grays) is a scene or a moment in the valley outside Sparetime's window, with no title on it, and the Alder Street mast is somewhere in every one. An icon (24 by 24) is an object, in three strengths of one ink so it reads on light and dark; show it at 24, 48 or 72. A new app gets both. Change the art there and run `node scripts/art/build.mjs`; never edit the files in `public/covers` or `public/icons`.

**Insides** (`scripts/art/insides.mjs`): on its App Store page an app shows a simple drawing of itself, never a screenshot. Every one is the same small Sparetime window, with the app's name on its bar, in front of the app's own cover, softened, so it always goes with the cover that led there. Keep the view to a few plain shapes a person would recognize from the app. A new app gets one too.

**How to and goes well with** (`src/lib/app-guides.js`): every app's page has two or three steps in the words on its own buttons, and one or two other apps with a real reason for each. About says what the app is; the steps say how. Neither repeats the other. Change them together with the app.

**Dice** (`src/lib/dice-table.js`, `dice-games.js`): what a throw shows is decided, fairly, and saved as it leaves the hand; the tumbling only brings it to rest that way up, and nothing on screen gives it away before then. Every throw by hand can also be made with a button, and with reduced motion the dice simply land. A new dice game uses the same table, setup and ending. The Point (`dice-point.js`) keeps the real rules of 7, 11 and point, told with boats, a lighthouse and fog. Nothing in Sparetime is staked, won or lost as money or chips, or looks like a casino.

**Cards** (`scripts/art/deck.mjs`, `solitaire.js`, `cards-layout.js`): one drawn deck on one table for every card game. Solid suits are the black ones and hollow suits the red ones, so color is never needed. A solitaire is kept as its deck and the moves made, and the table is worked out from them. Klondike and Golf only deal games that the computer has won once. A card can always be moved by dragging, or by pressing it and then its place, or with the keyboard. A new card game brings only its rules and a layout.

**Lamplight** (`lamplight.js`, `lamplight-houses.js`, `scripts/lamplight/make.mjs`): thirty houses, made once and kept in the code, never endless. Each has one answer that the solver reaches by reasoning alone, and the tests count the answers a second way. A hint always gives its reason. A house keeps its own grays in light and dark, since the dark is the puzzle. What is finished shows as lit windows in one picture of the valley; nothing is locked, timed or scored.

**Night Post** (`night-post-people.js`, `night-post-letters.js`, `night-post.js`): ten written nights, never endless, for the same thirty houses as Lamplight. Everything needed is on the letter or under a pigeonhole. What is smudged is in square brackets in the letters file and never reaches the page. The tests try every way of sorting each night and find one. A wrong letter comes back; nothing is scored. An envelope keeps its own paper in light and dark.

**Music Box** (`music-box.js`, `music-box-tunes.js`, `useComb.js`): a strip of paper, fifteen white-key teeth and a crank. One place on the strip drives the paper, the crank and the sound, and notes go to the audio clock a tenth of a second early so they land as the hole does. It follows Apps in Settings and says so when that’s off. With reduced motion the paper moves a step at a time. Strips in the lid are old tunes or written here, and are copied before they’re punched.

**Night Drive** (`night-drive.js`, `night-drive-roads.js`, `night-drive-draw.js`, `night-drive-body.js`, `night-drive-dash.js`, `night-drive-places.js`, `night-drive-parked.js`, `night-drive-trip.js`, `night-drive-ghost.js`, `night-drive-sky.js`, `night-drive-pace.js`, `night-drive-traffic.js`, `night-drive-friends.js`, `night-drive-far.js`, `night-drive-house.js`, `night-drive-scenery.js`, `night-drive-town.js`, `night-drive-valley.js`, `night-drive-forest.js`, `night-drive-airfield.js`, `night-drive-mountain.js`, `night-drive-attempts.js`, `night-drive-back.js`, `night-drive-nights.js`, `night-drive-covers.js`, `night-drive-maker.js`, `night-drive-things.js`, `night-drive-laid.js`, `night-drive-map.js`, `night-drive-drafts.js`, `night-drive-table.js`): it opens on two pictures, one for each way to drive (`night-drive-covers.js`): the canal in town for Night Shift and the coast at dusk for Just Drive, still, with the car you last chose in them, and over them one line that goes back to a drive you left. There are only ever these two: what else there is to do belongs inside one of them, where it's needed. Then one screen (`Ready.jsx`, shared by both) is mostly a picture of what you'll get, with a few buttons under it that each say what they're set to, and Drive. Pressing one opens its tray, one at a time, and the picture gives up the room, so on a computer nothing scrolls. A tray shows one half at a time: the six or yours, the nights you kept or how it drives. Something new goes in a tray, never as another button on that screen. Six roads, four times of day and five kinds of weather, for every way to drive: the weather changes how the road holds as well as how it looks, the hour only how it looks. Best times are kept for each road, car and weather. Six cars, all there from the start, that differ in how they drive and not just how they look. Night Shift is twelve jobs (`night-drive-jobs.js`), two on each road, each with places to reach or stop at and a time that somebody careful can always meet; your own best drives with you as a car you can see through, and obeys the same rules as you. Each road has three named parts with a best time each, kept from any drive that counts, and pausing or leaving on the way means a drive doesn't count, though it can be finished. The last hundred times round are listed apart from the best ones, so an old drive dropping off never loses a best. With Friends, two to four people taking turns on one device, is put away (`WITH_FRIENDS` in `night-drive-friends.js`): nothing leads to it, but it still works and a match that was under way is still saved. Roads are chosen from small still pictures of them, drawn for what's already chosen, and skies in words, because the large picture shows the answer; only the large picture moves. Just Drive opens as you last had it, so Drive is all there is to press. Its roads go either way round (`night-drive-back.js`): one road seen from its other end, with every building, tree and village where it was. Up to twelve nights, a road, sky and car together, can be kept and named; a full list never pushes one out, and letting one go can be undone. A drive you leave waits where you were, even after Sparetime is closed. Neither is shown until there is one. Just Drive has no clock, and the hour and weather change while you're out; the traffic, grip and gravity do too, but going to change them stops the car first. There are three places to see from in every way of driving: behind the car, over its own bonnet (with its paint, stripes and engine), and inside. Just Drive can show everything, just the speed, or nothing on the screen; the buttons stay, because there always has to be a way to stop, and so does news that needs you, like a broken headlight. If you let the time go by, dusk becomes first light over about twelve minutes of driving, the sun going down and coming up behind the hills, and then it stays light: nothing starts again and nothing ends. The hour you chose before setting off is still the one you chose. The Garage (`night-drive-garage.js`, `night-drive-bench.js`, `night-drive-fittings.js`, `night-drive-workshop.js`) is part of Just Drive and nowhere else: a car made from parts, all there from the start, where every part shows on the car. The working parts change how it drives; paint, tail lights, the aerial and what hangs from the mirror are only for looks. A new kind of part starts out changing nothing, so a car built before it is the same car. It's one screen: the car in the middle of a room, and under it a line saying what the last part did (measured by trying both cars out), the part you're on, and a small picture of your own car wearing each thing that would fit. Pressing a part of the car opens that part; what's on the bench is a draft, one for each car, and it waits there with its Undo and Redo even after Sparetime is closed. Nothing reaches the saved car until Save, and how it was before is kept, so it can go back. Take it out tries the car as it stands, saved or not, and comes back to the same place on the bench; a try never replaces the drive you left. Built cars never get times, friends or company, so the six stay fair. Everything is drawn as light, so the headlamps really fall on the road, the walls and the trees, and a broken one shows less. You can always see where the road goes: the paint throws light back from further off than the road does, street lamps stand where people live and at the sharp bends, and no hour is so dark that the edges are lost. A key leans the car across the road and letting go straightens it, and part of a bend is felt for you; braking, and slides you start with the handbrake, stay yours. Steering away from an edge always brings the car round: a key asks for as much as the tyres will give, and in the last few metres going wide the engine eases and the tyres hold a little better. That help is gone for a car that's far too fast, and there is none for one that isn't steering, so the edge is still there to be hit. Every road drives this way, made ones too. Nothing on a road ever shows where to drive: no lanes, tracks or worn paths. The town is planned building by building, and each named part is its own: a square that opens out, shops with their names up, a timbered narrows, a station, a canal with houses over the water, a mill, an arcade and a terrace. The hill has a real valley under it, worked out from where the road runs, so the fields, the farms and the village stay where they are while you climb round them. The forest is several woods, each with its own trees, and branches may meet over the road but never cover it. The airfield has runways and aprons with their own paint, kept off the course, and rope, tyres or drums wherever the car would be stopped; where a runway crosses, its own pale surface and lines go straight over the road, with bars and a numbered board before it. The mast stands on its summit in its true direction from anywhere on its road, over the same kind of valley as the hill's. Plants, stone and houses are drawn once in detail and used at any size, and the picture uses fewer pixels by itself on a slower machine. The land banks and falls away, and every part of the road has a name and something to know it by. The hill's own outline shows how far round you are, on the same line as the speed. The car obeys weight and grip; it slides, and always comes back. Nothing ends a drive, nothing is unlocked, and no message presses for another go. Radio sits on the dashboard and works there. Reduced motion takes away the rain, the snow, the lightning, the leaning and the shaking, never the driving. The Road Maker, also only in Just Drive, makes a road from pieces that join on to each other. A piece is so long, turns so far and climbs so much, with something on each side of it, which is how the six roads are written too, so any of them can be copied exactly and changed while the road itself stays as it is. The map from above is the work: press a piece to pick it, drag the ring at its end, and everything else is done with buttons and sliders, so nothing needs dragging. A road can only be saved or driven once its ends meet, level and in line; until then it waits as a draft and says what is in the way, and Join it up finds the way home and keeps finding it as you change things. A made road is known by exactly what it is, so nights you kept and a drive you left are still on the road as it was. Cars and roads being made share one kind of draft (`night-drive-drafts.js`): undo, redo, Save, earlier versions, and everything still there after closing. Tar, cobbles, gravel and dirt hold, roll, shake and sound differently, and their edges are always drawn paler than the ground so the way ahead is easy to see. Photographs are only taken here (`night-drive-shoot.js`, `night-drive-develop.js`, `night-drive-prints.js`): the car in the Garage, on paper or at one of six places on the roads, with four things to choose (place, light, sky, camera) and nothing to earn. The Garage keeps twenty-four, each the picture itself as its grays, so it never changes with the car, and how it was set up beside it. A car standing close is drawn finer (`night-drive-close.js`) than the same car on the road, and there's nobody in it. While a photograph is set up the picture is quick and rough, and once nothing has moved for a moment it is exactly the photograph you'd get. On a phone held sideways the Garage puts the car on the left and everything you do to it beside it, so the car is never out of sight.

**The Sports Ground** (`sports-ground-map.js`, `sports-ground-soccer.js`, `sports-ground-practice.js`, `sports-ground-radio.js`, `sports-ground-game.js`, `sports-ground-match.js`, `sports-ground-athletes.js`, `sports-ground-people.js`, `sports-ground-saved.js`, and for basketball `sports-ground-basketball.js`, `sports-ground-court.js`, `sports-ground-court-practice.js`, `sports-ground-court-radio.js`, and for football `sports-ground-football.js`, `sports-ground-field.js`, `sports-ground-airfield.js`, `sports-ground-field-practice.js`, `sports-ground-field-radio.js`, and for golf `sports-ground-golf.js`, `sports-ground-course.js`, `sports-ground-links.js`, `sports-ground-course-practice.js`, `sports-ground-course-radio.js`, and for track `sports-ground-track.js`, `sports-ground-oval.js`, `sports-ground-track-practice.js`, `sports-ground-track-radio.js`; `sportsground/`): one floodlit ground at the edge of the valley, and the picture of it is the menu. Pressing the pitch opens soccer, the court opens basketball, the football field opens football, the golf course opens golf, the running track opens track and the goal opens penalties; the buttons under it do the same. Each match is the same window (`sportsground/Match.jsx`) with its sport described in `sportsground/sports.js`; a new sport adds its rules to `sports-ground-game.js` and its entry there. A place stays dark, and does nothing, until its sport can be played. Every sport uses the same hands: arrows run, Space sprints, A passes or switches player, S shoots or steals (in basketball it jumps, to shoot or to block), P pauses, and on a phone a stick and three buttons. What A and S do at that moment is always written under the picture. The scoreboard is drawn in the picture. The people playing live in the valley, and what they are like there is how they play. The weather changes only the look. Basketball has no power bar: the jump is what you read, and Town bend their knees before they shoot. Everything on the wall goes still while a shot is in the air. Football chooses a play first, from chalk drawings on a slate along the foot of the picture (`Slate.jsx`), with the same play drawn on the grass; the clock waits while you choose. There is no meter for holding the ball too long, because people arriving is the meter. Once a match the mail plane comes over, and with reduced motion it is only heard and spoken of. Golf is turns, so there is no clock: the arrows aim, holding S runs a light out along the grass and letting go sends the ball there, A changes who is hitting, and Space looks ahead or hurries the others. There are no clubs to choose. Each hole is painted a little darker than the last, with a lantern on its flag, and the next is painted while everybody walks to it. The owl and the fox change nothing. Pausing puts the club down. Track is three races, and everybody runs by themselves: Space runs harder and spends breath, which is seen in the cold air and heard, and has no meter. The arrows change lane, S jumps or leans, A hands over the baton, and before a race it changes who you are. Each race waits until you say you’re ready, and what happened is on a card over the picture. Nobody falls and nobody is out. The grey cat changes nothing. Closing the window keeps a match in each sport, paused, until the page is refreshed. Penalties are Last Kick’s own places (`lastkick/Places.jsx`) and share its saved progress, so resetting Last Kick clears both. With reduced motion goals aren’t shown again and the crowd and weather keep still. It is private while its sports are being built.

**Windowsill** (`windowsill.js`, `windowsill-plants.js`, `windowsill-draw.js`): five pots that grow with real time on the water they have, then wait. Nothing wilts, dies or goes backwards by itself, there are no reminders, and coming back late is never remarked on. The window shows the visitor’s own hour and a weather fixed for each date. By day the plants stand dark against the light, and after dark the lamp picks them out. It sounds with Games in Settings, and with reduced motion the window holds still.

**App Store** (`MoreProgramsProgram.jsx`, `more/`): a wall of pictures. Shelves go by what someone feels like doing and are listed in `SHELVES` (`app-catalog.js`); every app sits on exactly one, and a new app must be given one. One press on an app's picture or button opens it, adding it to the person's programs first if it isn't there; its name opens its page. Games say Play, everything else says Open, and nothing says Install. Today's pick changes with the visitor's calendar day. No ratings, counts, countdowns or "popular".

**Release states** (`src/lib/availability.js`): public, preview, private, disabled, hidden, changed in that one file. A closed program shows a plain label where its button was ("Not open yet", "Switched off") and its App Store page says why. Saved work always stays listed in Your work, even for a hidden program. Private and preview programs open only in the development preview and in Base44’s preview, which `src/lib/test-access.js` knows by its address. That address only decides what is shown: online, a private Bulletin answers no account but the owner’s.

**Reset** (`ProgramReset.jsx`, `ResetQuestion.jsx`): one program at a time, from its own Menu or from Your work. Programs holding what a person made (Notes, Pixel Draw, Pattern Maker) reset only from Your work. It always asks, names what is saved, offers a backup and focuses "Keep it". Opening a program's Menu pauses a running game.

One program at a time. No hardware casing, cartridges or console imagery.

## 10. Workspace classifications

Defined per program in `src/lib/machine.js`:

- **Home**: the window, with persistent navigation.
- **Pocket** (Calendar, Clock, Calculator, Tic-Tac-Toe, Radio, Settings): a surface up to 520px wide (Settings, Calendar and Clock 720px; Calendar and Clock take a phone's full height) with a fine border, floating over the window from home at every size.
- **Page** (Notes, Internet, Signal Room, App Store): spacious content up to 60rem.
- **Stage** (Camera, Photo Booth, Pixel Draw, Pattern Maker, Mothlight, Last Kick, The Sports Ground, Video): the largest workspace; from 900 to 1279px wide the library becomes icon-only with every group open (names kept as accessible names and tooltips).

## 11. Responsive standards

- ≥ 900px: header across, library left (`clamp(212px, 16vw, 236px)`), workspace right, status bar across.
- < 900px: home stacks header, the window (46%, 52% on tablets) and the programs as a grid of icons under their group names, all open (side by side on a phone held sideways); the status bar appears at home only for Radio; with a program open the workspace takes the screen and the Programs button opens a modal drawer (focus trap, Escape, focus return; choosing a program switches without closing anything else; Radio keeps playing).
- On-screen keyboard: the active program alone, fitted to the visible area.
- Respect safe areas and dynamic viewport units; no horizontal page overflow; scroll inside regions.

## 12. Accessibility

WCAG AA contrast for functional text and controls in both appearances (checked in `tests/phase-1f-identity.test.js`). Visible focus, accessible names, landmarks (`header`, `nav`, `main`, `footer`), logical tab order (header, library, workspace, status), focus transfer to the opened program title and back to its library row, nested dialog protections, reduced motion (rain still, no panes or draw-in). No focus trap in the persistent workspace or desktop library; only genuine modals trap focus.

## 13. Program expressive freedom and content preservation

Programs may keep their own character inside the shared frame: game artwork, creative palettes, media and editorial typography. Never recolor drawings, Pattern Maker output, photos, photo strips, video, game artwork or user content to fit the system palette, and never change processing, export, gameplay or playback to implement monochrome.

## 14. Visual acceptance criteria

- No console, cartridge or hardware appearance; no dominant saturated category color; no raised arcade controls.
- No mixed Light and Dark surfaces within one appearance.
- No program with a disconnected interface language.
- No clipped text, inaccessible controls or text below 13px in the environment.
- Content unchanged.
- One outline on every page: Sparetime (`h1`), the program's title (`h2`), then its parts (`h3`). One `main`. The tab says "Chess · Sparetime".
- Everything works by keyboard, with a visible outline. Nothing answers only to a mouse.
- With a finger, controls are 44px tall (title bar and quiet buttons 40px). A name or link that reads as plain words uses `st-tap`; a row of them uses `st-tap-row`.
- Soft text on a selected surface uses `--st-selected-soft`; `st-on` does it by itself. A locked choice that says how to open it uses `st-locked`, so it can be read.
- Check at 1920×1080, 1440×900, 1280×720, 1024×768, 768×1024, 390×844, 360×640 and phone landscape, in Light and Dark.

## 15. Prohibited patterns

Category-colored title bars or rows; tile grids for navigation (the phone home's plain icons are not tiles: no boxes, fills or colors); empty slot placeholders; 2–4px black outlines; raised lower edges and translate-on-press; casing frames; colored system backgrounds; warm beige foundations; neon; gradients; glassmorphism; blurred shadows; inversion filters; per-program token systems; new fonts.

## 16. Future programs

**Future programs must inherit this design system** rather than introduce disconnected visual systems. This applies to Phase 2B (Listening & Viewing) and all later work, including future media tools, App Store functionality, Falcon, Bulletin, artificial intelligence and commercial interfaces. A new program: registers presentation metadata (category, layout) in `machine.js`; renders inside `ProgramWindow`; uses the semantic tokens and shared components above; keeps its own expressive content where it carries meaning; and is reviewed against section 14 in Light and Dark at the listed sizes.
