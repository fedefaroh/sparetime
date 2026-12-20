import { useCallback, useRef, useState } from "react";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import Viewfinder from "@/components/sparetime/camera/Viewfinder";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useCamera } from "@/hooks/useCamera";
import { savePhotoPng, snapshotCanvas } from "@/lib/camera-image";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-5 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50";

const ERRORS = {
  denied:
    "Camera access was blocked. Allow the camera for this site in your browser settings, then try again.",
  none: "No camera was found on this device.",
  busy: "The camera could not start. Another app may be using it.",
  failed: "The camera could not start.",
  lost: "The camera stopped working or was disconnected.",
  unsupported: "This browser can't open the camera here. Camera needs a secure (https) page.",
};

/**
 * Camera: monochrome dithered photos, processed only on this device. Nothing is
 * kept unless the visitor presses Save photo, and leaving the window (Close,
 * Back, or any route change) unmounts this and releases the camera. Reopening
 * always starts at Enable camera.
 */
export default function CameraProgram() {
  const closeProgram = useCloseProgram();
  const camera = useCamera();
  const canvasRef = useRef(null);
  const [size, setSize] = useState(null);
  const [photo, setPhoto] = useState(null); // { canvas, url }
  const [saved, setSaved] = useState("");

  const onSize = useCallback((next) => setSize(next), []);

  const enable = () => {
    setSize(null);
    setPhoto(null);
    setSaved("");
    camera.start();
  };
  const switchCamera = () => {
    setSize(null);
    setPhoto(null);
    setSaved("");
    camera.switchCamera();
  };

  const shutter = () => {
    if (!canvasRef.current || !size) return;
    const canvas = snapshotCanvas(canvasRef.current);
    setSaved("");
    setPhoto({ canvas, url: canvas.toDataURL("image/png") });
  };

  const save = async () => {
    const ok = await savePhotoPng(photo.canvas);
    setSaved(ok ? "PNG download started." : "The photo could not be saved.");
  };

  const { status } = camera;
  const ratio = size ? size.width / size.height : 4 / 3;
  const stageStyle = {
    aspectRatio: `${size?.width ?? 4} / ${size?.height ?? 3}`,
    width: `min(100%, calc(52dvh * ${ratio}))`,
  };

  return (
    <ProgramWindow title="Camera" onClose={closeProgram}>
      <div className="mx-auto flex w-full max-w-[34rem] flex-col items-center gap-4">
        {/* Always mounted so a stream can attach; never shown directly. */}
        <video ref={camera.videoRef} playsInline muted className="pointer-events-none absolute h-px w-px opacity-0" />

        {status === "idle" ? (
          <div className="w-full space-y-4 text-center text-sm leading-relaxed">
            <p>
              Take a black-and-white, pixel-dithered photo. The picture is made on this device and
              nothing is saved until you press Save photo.
            </p>
            <button type="button" onClick={enable} className={BUTTON}>
              Enable camera
            </button>
          </div>
        ) : null}

        {status === "requesting" ? (
          <p role="status" className="py-10 text-sm text-[var(--st-ink-soft)]">
            Waiting for the camera. Allow access if your browser asks.
          </p>
        ) : null}

        {status === "error" ? (
          <div role="alert" className="w-full space-y-4 py-6 text-center text-sm leading-relaxed">
            <p>{ERRORS[camera.error] ?? ERRORS.failed}</p>
            {camera.error !== "unsupported" ? (
              <button type="button" onClick={enable} className={BUTTON}>
                Try again
              </button>
            ) : null}
          </div>
        ) : null}

        {status === "live" ? (
          <>
            <div style={stageStyle} className="border border-[var(--st-ink)] bg-[var(--st-ink)]">
              {photo ? (
                <img
                  src={photo.url}
                  alt="Captured photo"
                  className="block h-full w-full [image-rendering:pixelated]"
                />
              ) : (
                <Viewfinder
                  videoRef={camera.videoRef}
                  canvasRef={canvasRef}
                  running
                  mirrored={camera.mirrored}
                  onSize={onSize}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {photo ? (
                <>
                  <button type="button" onClick={() => { setPhoto(null); setSaved(""); }} className={BUTTON}>
                    Retake
                  </button>
                  <button type="button" onClick={save} className={BUTTON}>
                    Save photo
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={shutter} disabled={!size} className={BUTTON}>
                    Take photo
                  </button>
                  {camera.canSwitch ? (
                    <button type="button" onClick={switchCamera} className={BUTTON}>
                      Switch camera
                    </button>
                  ) : null}
                </>
              )}
            </div>
            {saved ? (
              <p role="status" className="text-xs text-[var(--st-ink-soft)]">
                {saved}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </ProgramWindow>
  );
}