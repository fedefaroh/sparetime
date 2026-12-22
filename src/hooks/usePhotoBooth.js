import { useCallback, useEffect, useRef, useState } from "react";
import { snapshotCanvas } from "@/lib/camera-image";
import { composeStrip } from "@/lib/photo-strip";
import { BOOTH_COUNTDOWN, SHOTS, createBoothSequence, createSequencer } from "@/lib/capture-sequence";

export { SHOTS };

const ABORT_TEXT = {
  cancelled: "Strip cancelled. No photos were kept.",
  interrupted: "The strip stopped because the camera was interrupted. No photos were kept.",
  orientation: "The camera changed shape partway through, so the strip stopped. Hold the device steady and start again.",
  hidden: "The strip stopped because Sparetime was hidden. Turn the camera on to start again.",
};

/**
 * The booth: four timed exposures from the shared camera, composed into one
 * strip (sequence rules in capture-sequence.js). It is cancelled when the
 * camera stops, the page hides or the program unmounts; an unfinished
 * sequence is never shown as a strip. When the strip is done the camera is
 * released and the strip stays on screen.
 */
export function usePhotoBooth({ camera, canvasRef }) {
  const [seq, setSeq] = useState(null); // { shot, count, confirm }
  const [thumbs, setThumbs] = useState([]);
  const [strip, setStrip] = useState(null); // { canvas, url }
  const [notice, setNotice] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const boothRef = useRef(null);
  const { canCapture, stop, start: startCamera, status, reason, frameReady, deviceId } = camera;

  useEffect(() => {
    const booth = createBoothSequence({
      seq: createSequencer(),
      grab: () => (canCapture() && canvasRef.current?.width ? snapshotCanvas(canvasRef.current) : null),
      onUpdate: (next) => {
        setSeq(next);
        if (next.confirm) setAnnouncement(`Shot ${next.shot} of ${SHOTS} captured.`);
        else if (next.count === BOOTH_COUNTDOWN) setAnnouncement(`Shot ${next.shot} of ${SHOTS}. Get ready.`);
      },
      onShot: (frame, index) =>
        setThumbs((list) => {
          const next = list.slice();
          next[index] = frame.toDataURL("image/png");
          return next;
        }),
      onComplete: (frames) => {
        setSeq(null);
        setThumbs([]);
        try {
          const canvas = composeStrip(frames);
          setStrip({ canvas, url: canvas.toDataURL("image/png") });
          setNotice("");
          setAnnouncement("Strip complete.");
        } catch {
          setNotice("The strip could not be put together. Start again when you're ready.");
        }
        stop("complete");
      },
      onAbort: (why) => {
        setSeq(null);
        setThumbs([]);
        setNotice(ABORT_TEXT[why] ?? "");
        setAnnouncement(ABORT_TEXT[why] ?? "");
      },
    });
    boothRef.current = booth;
    return () => booth.dispose();
  }, [canCapture, canvasRef, stop]);

  // The camera stopped, failed, switched or the page hid mid-sequence.
  useEffect(() => {
    if (status !== "live" && boothRef.current?.isRunning()) {
      boothRef.current.cancel(reason === "hidden" ? "hidden" : "interrupted");
    }
  }, [status, reason]);

  const start = () => {
    if (!frameReady || !canCapture()) return;
    setNotice("");
    setStrip(null);
    boothRef.current?.start();
  };

  const cancel = useCallback(() => boothRef.current?.cancel("cancelled"), []);

  const retake = () => {
    setStrip(null);
    setNotice("");
    setAnnouncement("");
    startCamera(deviceId);
  };

  return { seq, thumbs, strip, notice, announcement, start, cancel, retake };
}