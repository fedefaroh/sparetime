import { useCallback, useEffect, useRef, useState } from "react";

function classify(error) {
  const name = error?.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") {
    return "denied";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return "none";
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") {
    return "busy";
  }
  return "failed";
}

/**
 * Owns the camera stream. Every start gets a request number; a result that
 * arrives after a newer start, a switch, or the window closing is released
 * instead of shown. Tracks are stopped on switch, on loss, and on unmount.
 */
export function useCamera({ facing = "environment" } = {}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const requestRef = useRef(0);
  const currentDeviceRef = useRef(null);
  const [status, setStatus] = useState("idle"); // idle | requesting | live | error
  const [error, setError] = useState(null); // denied | none | busy | failed | unsupported | lost
  const [mirrored, setMirrored] = useState(true);
  const [devices, setDevices] = useState([]);

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(
    () => () => {
      requestRef.current += 1; // anything still pending is released on arrival
      release();
    },
    [release],
  );

  const fail = useCallback(
    (id, kind) => {
      if (id !== requestRef.current) return;
      release();
      setError(kind);
      setStatus("error");
    },
    [release],
  );

  const start = useCallback(
    async (deviceId) => {
      const id = ++requestRef.current;
      release();
      if (!navigator.mediaDevices?.getUserMedia) {
        fail(id, "unsupported");
        return;
      }
      setStatus("requesting");
      setError(null);

      const constraint = deviceId
        ? { deviceId: { exact: deviceId } }
        : { facingMode: { ideal: facing } };
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: constraint, audio: false });
      } catch (caught) {
        fail(id, classify(caught));
        return;
      }
      if (id !== requestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      track.addEventListener("ended", () => {
        if (streamRef.current === stream) fail(requestRef.current, "lost");
      });
      const settings = track.getSettings?.() ?? {};
      currentDeviceRef.current = settings.deviceId ?? null;
      setMirrored(settings.facingMode !== "environment");

      const video = videoRef.current;
      if (!video) {
        fail(id, "failed");
        return;
      }
      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        fail(id, "failed");
        return;
      }
      if (id !== requestRef.current) return;

      try {
        const all = await navigator.mediaDevices.enumerateDevices();
        if (id !== requestRef.current) return;
        setDevices(all.filter((d) => d.kind === "videoinput" && d.deviceId).map((d) => d.deviceId));
      } catch {
        setDevices([]);
      }
      if (id !== requestRef.current) return;
      setStatus("live");
    },
    [release, fail, facing],
  );

  // Release the stream and go back to idle (a pending request is released on arrival).
  const stop = useCallback(() => {
    requestRef.current += 1;
    release();
    setError(null);
    setStatus("idle");
  }, [release]);

  const switchCamera = useCallback(() => {
    if (devices.length < 2) return;
    const index = devices.indexOf(currentDeviceRef.current);
    start(devices[(index + 1) % devices.length]);
  }, [devices, start]);

  return { videoRef, status, error, mirrored, canSwitch: devices.length > 1, start, stop, switchCamera };
}