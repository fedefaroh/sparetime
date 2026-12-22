import { useEffect } from "react";
import { drawDitheredFrame } from "@/lib/camera-image";

/**
 * The live black-and-white viewfinder. The frame loop runs only while
 * `running`; every drawn frame is reported with the camera session it belongs
 * to, and leaving (unmount, stop, new session) clears frame readiness, so a
 * capture can only use a fresh frame from the current camera.
 */
export default function Viewfinder({ videoRef, canvasRef, running, mirrored, session, onFrame, onClear }) {
  useEffect(() => {
    if (!running) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let raf = 0;
    let last = 0;
    let cancelled = false;

    const tick = (now) => {
      if (cancelled) return;
      raf = requestAnimationFrame(tick);
      if (now - last < 66) return; // about 15 frames a second
      last = now;
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      if (drawDitheredFrame(video, canvas, ctx, mirrored)) {
        onFrame(session, { width: canvas.width, height: canvas.height });
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      onClear();
    };
  }, [running, mirrored, session, videoRef, canvasRef, onFrame, onClear]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Live camera view"
      className="block h-full w-full [image-rendering:pixelated]"
    />
  );
}