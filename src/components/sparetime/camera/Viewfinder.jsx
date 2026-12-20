import { useEffect, useRef } from "react";
import { drawDitheredFrame } from "@/lib/camera-image";

/**
 * The live black-and-white viewfinder. The frame loop only runs while `running`
 * is true, so it stops the moment a captured photo is on screen or the view goes.
 */
export default function Viewfinder({ videoRef, canvasRef, running, mirrored, onSize }) {
  const sizeKey = useRef("");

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
        const key = `${canvas.width}x${canvas.height}`;
        if (key !== sizeKey.current) {
          sizeKey.current = key;
          onSize({ width: canvas.width, height: canvas.height });
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [running, mirrored, videoRef, canvasRef, onSize]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Live camera view"
      className="block h-full w-full [image-rendering:pixelated]"
    />
  );
}