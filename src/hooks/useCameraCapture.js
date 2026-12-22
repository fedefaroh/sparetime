import { useCallback, useEffect, useRef, useState } from "react";
import { snapshotCanvas } from "@/lib/camera-image";
import { createSequencer, startCountdown } from "@/lib/capture-sequence";

/**
 * Camera's single-photo capture with an optional self-timer (Off, 3 s, 10 s).
 * One capture at a time; the timer is cancelled when the camera stops, the
 * page hides (the camera stops), the camera is switched or the program closes.
 * A capture needs a fresh frame from the current camera session. After a
 * capture the camera is released while the photo is reviewed.
 */
export function useCameraCapture({ camera, canvasRef }) {
  const seqRef = useRef(null);
  if (!seqRef.current) seqRef.current = createSequencer();
  const busy = useRef(false);
  const [timer, setTimer] = useState(0);
  const [count, setCount] = useState(null); // seconds left while the self-timer runs
  const [photo, setPhoto] = useState(null); // { canvas, url }
  const [notice, setNotice] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const { canCapture, stop, start, status, deviceId } = camera;

  const fire = useCallback(() => {
    setCount(null);
    if (!canCapture() || !canvasRef.current) {
      busy.current = false;
      setNotice("The camera wasn't ready, so no photo was taken.");
      return;
    }
    let canvas;
    try {
      canvas = snapshotCanvas(canvasRef.current);
      setPhoto({ canvas, url: canvas.toDataURL("image/png") });
    } catch {
      busy.current = false;
      setNotice("The photo could not be processed. Try again.");
      return;
    }
    setNotice("");
    setAnnouncement("Photo taken.");
    stop("review");
  }, [canCapture, canvasRef, stop]);

  const take = () => {
    if (busy.current || !canCapture()) return;
    busy.current = true;
    setNotice("");
    if (timer > 0) setAnnouncement(`Photo in ${timer} seconds.`);
    startCountdown(seqRef.current, timer, { onTick: setCount, onDone: fire });
  };

  const cancelTimer = useCallback((text = "Self-timer cancelled.") => {
    seqRef.current.cancel();
    busy.current = false;
    setCount(null);
    setAnnouncement(text);
  }, []);

  // The camera left "live" during a countdown: no delayed photo.
  useEffect(() => {
    if (status !== "live" && count !== null) cancelTimer("Self-timer stopped because the camera turned off.");
  }, [status, count, cancelTimer]);

  useEffect(() => () => seqRef.current.cancel(), []);

  const retake = () => {
    setPhoto(null);
    setNotice("");
    setAnnouncement("");
    busy.current = false;
    start(deviceId);
  };

  return { timer, setTimer, count, photo, notice, announcement, take, cancelTimer, retake };
}