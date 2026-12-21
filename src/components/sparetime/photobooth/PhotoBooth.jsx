import { useCallback, useRef, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import Stage from "@/components/sparetime/photobooth/Stage";
import { useCamera } from "@/hooks/useCamera";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { usePhotoBooth } from "@/hooks/usePhotoBooth";
import { savePhotoPng } from "@/lib/camera-image";
import { CAMERA_ERRORS } from "@/lib/camera-errors";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-5 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50";
const ROW = "flex flex-wrap items-center justify-center gap-3";

/**
 * Photo Booth: four timed exposures become one vertical strip. Images live in
 * memory only; leaving the program discards them and releases the camera.
 */
export default function PhotoBooth() {
  const closeProgram = useCloseProgram();
  const camera = useCamera({ facing: "user" });
  const canvasRef = useRef(null);
  const [size, setSize] = useState(null);
  const [saved, setSaved] = useState("");
  const onSize = useCallback((next) => setSize(next), []);
  const booth = usePhotoBooth({ camera, canvasRef, ready: camera.status === "live" && Boolean(size) });
  const { seq, strip } = booth;

  const enable = () => {
    setSize(null);
    setSaved("");
    camera.start();
  };
  const switchCamera = () => {
    setSize(null);
    camera.switchCamera();
  };
  const retake = () => {
    setSize(null);
    setSaved("");
    booth.retake();
  };
  const save = async () => {
    const ok = await savePhotoPng(strip.canvas, "sparetime-photo-strip.png");
    setSaved(ok ? "PNG download started." : "The strip could not be saved.");
  };

  const { status } = camera;
  return (
    <ProgramWindow title="Photo Booth" onClose={closeProgram}>
      <div className="mx-auto flex w-full max-w-[60rem] flex-col items-center gap-4 window-wide:flex-row window-wide:items-start window-wide:justify-center">
        {/* Always mounted so a stream can attach; never shown directly. */}
        <video ref={camera.videoRef} playsInline muted className="pointer-events-none absolute h-px w-px opacity-0" />

        {strip ? (
          <>
            <img
              src={strip.url}
              alt="Your photo strip"
              style={{ maxHeight: "calc(100dvh - 12rem)" }}
              className="block h-auto w-auto max-w-full border border-[var(--st-ink)] [image-rendering:pixelated]"
            />
            <div className="flex flex-col items-center gap-3">
              <div className={ROW}>
                <button type="button" onClick={save} className={BUTTON}>
                  Save strip
                </button>
                <button type="button" onClick={retake} className={BUTTON}>
                  Retake
                </button>
              </div>
              {saved ? (
                <p role="status" className="text-xs text-[var(--st-ink-soft)]">
                  {saved}
                </p>
              ) : null}
            </div>
          </>
        ) : null}

        {!strip && status === "idle" ? (
          <div className="w-full space-y-4 text-center text-sm leading-relaxed">
            <p>Four timed black-and-white photos, stacked in one strip. Nothing is saved until you press Save strip.</p>
            <button type="button" onClick={enable} className={BUTTON}>
              Enable camera
            </button>
          </div>
        ) : null}

        {!strip && status === "requesting" ? (
          <p role="status" className="py-10 text-sm text-[var(--st-ink-soft)]">
            Waiting for the camera. Allow access if your browser asks.
          </p>
        ) : null}

        {!strip && status === "error" ? (
          <div role="alert" className="w-full space-y-4 py-6 text-center text-sm leading-relaxed">
            <p>{CAMERA_ERRORS[camera.error] ?? CAMERA_ERRORS.failed}</p>
            <button type="button" onClick={camera.error === "unsupported" ? closeProgram : enable} className={BUTTON}>
              {camera.error === "unsupported" ? "Close" : "Try again"}
            </button>
          </div>
        ) : null}

        {!strip && status === "live" ? (
          <>
            <Stage camera={camera} canvasRef={canvasRef} size={size} onSize={onSize} seq={seq} thumbs={booth.thumbs} />
            <div className={`${ROW} window-wide:flex-col`}>
              {seq ? (
                <button type="button" onClick={booth.cancel} className={BUTTON}>
                  Cancel
                </button>
              ) : (
                <>
                  <button type="button" onClick={booth.start} disabled={!size} className={BUTTON}>
                    Start strip
                  </button>
                  {camera.canSwitch ? (
                    <button type="button" onClick={switchCamera} className={BUTTON}>
                      Switch camera
                    </button>
                  ) : null}
                </>
              )}
            </div>
          </>
        ) : null}
      </div>
    </ProgramWindow>
  );
}