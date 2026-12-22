# Phase 2 — Programs

> **Design governance.** Every Phase 2 program (including 2B — Listening & Viewing) inherits the shared visual and interaction system in [`docs/design/SPARETIME-DESIGN-SYSTEM.md`](../design/SPARETIME-DESIGN-SYSTEM.md). Since Phase 1F, Camera and Photo Booth use the monochrome primary action instead of the Make-category yellow; their capture, processing and export are unchanged.

## 2A — Photography & Capture (A07)

**Status: Photography & Capture — Implemented, Unverified.** Starting revision `6811914` (Phase 1E present; Phase 1D at `002e00b` beneath it). Resulting revision: the next commit after `6811914` (not known to the building agent). Not published. Phases 1D and 1E remain Implemented, Unverified.

### A07.01 — Shared camera service
- `src/lib/camera-session.js` (new, no React, browser pieces injected) holds the rules; `useCamera` is now a thin React wrapper used by both programs. Camera prefers the environment camera and Photo Booth the user camera (`facingMode: { ideal }`, so any camera is used when that one is missing). Video only, never audio. Starts only from a press.
- States: `idle` (inactive), `requesting` (permission), `starting` (stream granted, playback starting), `live`, `switching`, `stopped` (with a reason: `user`, `hidden`, `review`, `complete`) and `error` (`denied`, `none`, `busy`, `failed`, `lost`, `unavailable` (new: the chosen camera is gone), `unsupported`). Reviewing a capture is the program's state with the camera stopped.
- **Live is not frame-ready.** `frameReady` turns on only when the viewfinder reports a drawn frame carrying the current session number; it resets on start, switch, stop, failure and when the viewfinder unmounts. `canCapture()` needs live, frame-ready, a frame from the last 1.5 s, an unended track, and a visible page.
- Request tokens: every start, stop, switch and disposal bumps the request number; a stream that arrives afterwards is stopped at once and changes nothing. After disposal the service never asks again and never reports state.
- Handled safely: a stream without a usable video track, a track that ends (disconnect), failed `play()`, missing `getUserMedia`, `enumerateDevices` failing, `devicechange` (list refreshed while live), a pending permission request when the program closes.
- **Camera off** in both programs. Every track is released on Camera off, on close or switching away (unmount), on device switch, when the page is hidden (`stopped`, reason `hidden`, explicit restart required) and after a capture (Camera) or a completed strip (Photo Booth).
- Browser permission settings are never changed.

### Device controls
- A **Camera** menu appears when more than one camera is available. Labels are the browser's own; unlabeled cameras are "Camera 1", "Camera 2" (never called front or rear). Device ids stay in memory only. A vanished device gives the `unavailable` message; Try again uses the default camera.
- Deviation: the previous "Switch camera" button is replaced by this menu (the same ability, clearer with three or more cameras). `switchCamera()` remains in the service.

### A07.02 — Processing (unchanged output)
- Bayer 4×4 ordered dither, contrast `(l − 0.5) × 1.25 + 0.5`, threshold scale 0.7, 240×320 / 320×240 frames, cover crop, 3× nearest-neighbor export and the strip layout are unchanged. The dither loop moved into `ditherImageData` (pure) and is still used by `drawDitheredFrame` for both programs. No CSS filters.
- Preview and capture come from the same processed canvas, so mirroring is identical (mirrored unless the camera reports `environment`, as before). Review shows exactly the captured canvas, and the export is that canvas scaled.
- Everything stays on the device: no uploads, analytics, AI or storage of photos.

### Export
- `savePhotoPng` now resolves `{ ok }` or `{ ok: false, reason: "encode" | "download" }`, handles a missing 2D context, a null blob, a throwing `toBlob` and a blocked click, and always releases the object URL (immediately on failure, after 2 s on success).
- Messages: "Download started. Check your browser's downloads to keep it." (never "saved"); failures say the PNG or download failed and that the photo or strip is still there.
- `usePhotoExport` (new) allows one export at a time; the Save button reads "Preparing…" and is disabled meanwhile.
- Filenames: `Sparetime photo YYYY-MM-DD HHMMSS.png` (unchanged) and now `Sparetime photo strip YYYY-MM-DD HHMMSS.png` (was a fixed `sparetime-photo-strip.png`).

### A07.03 — Camera
- One photographic view in Stage: a dark viewfinder frame sized from the real program body (`useStageSpace` + `fitFrame`, ResizeObserver on the body and the controls beneath, with a 160px minimum that scrolls on very short screens), at the processed image's ratio.
- Before activation: an inactive viewfinder (inner frame, "Camera off", one line, **Enable camera**, privacy note). No fake picture. Waiting, starting, switching and "Getting a picture…" are shown in the frame; errors show their message and Try again (none for unsupported).
- Live: **Take photo** in Make yellow (disabled until a fresh frame), **Self-timer** Off / 3 s / 10 s (radio group, not stored), Camera menu, **Camera off**.
- Self-timer: cancellable countdown (`startCountdown` in `src/lib/capture-sequence.js`); a large count is laid over the viewfinder (never drawn into the photo); **Cancel timer** replaces Take photo. Announced once ("Photo in 10 seconds.", "Photo taken.", "Self-timer cancelled."), not every second. Cancelled when the camera leaves live (Camera off, hidden page, device switch, loss) and on close. One capture at a time; a stale timer can't fire twice; a capture without a fresh frame takes nothing and says so.
- After capture: the camera is released, the photo fills the frame with **Save photo** (yellow) and **Retake**. Retake restarts the same camera and cannot capture until the new stream draws a frame. The photo stays if the camera fails, because the camera is already off.

### A07.04 — Photo Booth
- Four exposures, 3-second countdown, 700 ms confirmation, user-camera preference, strip margins (16), gaps (10), outlines and processing unchanged.
- **Preparation:** viewfinder plus an empty four-position strip preview. **Sequence:** "Shot N of 4" and the count over the viewfinder; the matching strip position fills after each valid exposure; announcements only at each shot's start, after each capture and at completion. **Completed:** the camera is released, the full strip with **Save strip** (yellow) and **Retake** (a new camera session).
- Sequence logic moved to `createBoothSequence` (pure) on the same token sequencer: no duplicate start, cancel and close clear the pending timer, and every exposure needs a valid frame from the current session. It is cancelled when the camera leaves live (Camera off is hidden during the sequence; device menu hidden too), when the page hides, and on close.
- The first exposure fixes the frame size; a later different size (device turned) stops the sequence with an explanation. An interrupted or failed sequence is never shown as a strip; strip composition rejects mismatched frames.
- Layout: from 640px of program width the strip preview sits beside the viewfinder as a column the viewfinder's height; narrower, it is a row beneath it, and the body scrolls if needed.

### A07.05 — Integration
- Both programs stay Stage, with the same names, icons, routes, category and access (Photo Booth still requires sign-in and ownership through the unchanged AccessGate).
- Interface colors use the semantic tokens and follow Light, Dark and System; the viewfinder frame is the dark display in both. Photos, strips and exports use fixed colors.
- No keyboard shortcuts were added. Program Library, System Bar, Close, history, switching and Radio are untouched.

### Files
Created: `src/lib/camera-session.js` · `src/lib/capture-sequence.js` · `src/lib/camera-layout.js` · `src/hooks/useCameraCapture.js` · `src/hooks/usePhotoExport.js` · `src/hooks/useStageSpace.js` · `src/components/sparetime/camera/ViewfinderBox.jsx` · `InactiveView.jsx` · `LiveView.jsx` · `CameraControls.jsx` · `ReviewControls.jsx` · `SelfTimerControl.jsx` · `DeviceSelect.jsx` · `CountdownOverlay.jsx` · `src/components/sparetime/photobooth/StripPreview.jsx` · `BoothControls.jsx` · `tests/phase-2a-capture.test.js` · this record.

Modified: `src/hooks/useCamera.js` · `src/hooks/usePhotoBooth.js` · `src/lib/camera-image.js` · `src/lib/camera-errors.js` · `src/lib/photo-strip.js` · `src/components/sparetime/camera/Viewfinder.jsx` · `src/components/sparetime/programs/CameraProgram.jsx` · `src/components/sparetime/photobooth/PhotoBooth.jsx` · `src/components/sparetime/photobooth/Stage.jsx` · `src/index.css` (`.st-button-make`, `.st-button:disabled`, `.st-viewfinder`).

Unchanged: `PhotoBoothProgram.jsx`, access, ownership, purchases, routes, library order, preference keys, entrance, cursor, icons, other programs.

### Tests
`tests/phase-2a-capture.test.js` (new, 15 tests, deterministic stand-ins, no hardware): request invalidation and track release; requests resolving after close or stop; fresh-frame readiness after start, switch and retake, stale frames; capture blocked when hidden, lost, on failed playback and without camera APIs; error classification and neutral device labels, nothing stored; self-timer countdown, cancel, replacement, no double fire; capture guards and photo retention (source checks); four-exposure completion and order; cancel and close stopping delayed exposures; interruption and frame-size change aborting; strip order, margins, gaps, dimensions and fixed colors; export size, nearest-neighbor, filenames, object URL release and failure reasons; dither output independent of appearance, no network or theme use in capture code; viewfinder fitting; preserved layouts, names, icons and access. No existing test removed. Expected total 189 (174 reported for 1E plus 15). **Not executed.** Mocked tests are not physical-camera verification.

### Known limitations and deviations
- "Switch camera" became a Camera menu (see above).
- Hiding the page while the camera is on turns it off; the visitor presses Turn camera on to continue (as the directive allows).
- A sequence interrupted by a turned device is cancelled rather than normalized.
- Self-timer choice resets when the program closes (no new storage key, by design).
- Device labels appear only after permission, as browsers provide them.
- Frame freshness is judged by draw time; a camera whose video freezes while still reporting frames is not detected as frozen.
- Previews are sized from the program body; the completed strip is capped to the measured height and may scroll on very short screens.

### Outstanding browser and hardware verification
`node --test tests/*.test.js` (expect 189), `npm run lint`, `npm run build`; on real devices over HTTPS: permission allow, deny, dismiss and pending-then-close; front, rear and USB cameras, labels, unplugging during live view, review and a booth sequence; another app holding the camera; hidden tab during live view, countdown and sequence; rotation mid-sequence; self-timer 3 s and 10 s with cancel; downloads on desktop, iOS and Android (including blocked downloads); exported dimensions; Light, Dark and System; desktop, tablet, narrow and landscape phones, short viewports, zoom and reduced motion; screen reader announcements; Radio continuity and Close/Back with the camera on.
