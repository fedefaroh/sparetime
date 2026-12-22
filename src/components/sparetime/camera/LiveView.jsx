import Viewfinder from "@/components/sparetime/camera/Viewfinder";
import CountdownOverlay from "@/components/sparetime/camera/CountdownOverlay";
import { CAMERA_STATUS_TEXT } from "@/lib/camera-errors";

/** The live viewfinder with its "getting a picture" note and any countdown overlay. */
export default function LiveView({ camera, canvasRef, count = null, caption = "" }) {
  return (
    <>
      <Viewfinder
        videoRef={camera.videoRef}
        canvasRef={canvasRef}
        running
        mirrored={camera.mirrored}
        session={camera.session}
        onFrame={camera.markFrame}
        onClear={camera.clearFrame}
      />
      {camera.frameReady ? null : (
        <p role="status" className="absolute inset-0 flex items-center justify-center bg-[var(--st-display)] text-sm text-[var(--st-display-text)]">
          {CAMERA_STATUS_TEXT.waiting}
        </p>
      )}
      {count || caption ? <CountdownOverlay count={count} caption={caption} /> : null}
    </>
  );
}