import { useCallback, useEffect, useRef, useState } from "react";
import { INITIAL_CAMERA, createCameraSession } from "@/lib/camera-session";

const RUNNING = ["requesting", "starting", "live", "switching"];

/**
 * The shared camera service for Camera and Photo Booth (rules in
 * camera-session.js). The camera only starts from a press (start), asks for
 * video only, and releases every track when stopped, when the page is hidden
 * and when the program unmounts. A hidden page needs an explicit restart.
 */
export function useCamera({ facing = "environment" } = {}) {
  const videoRef = useRef(null);
  const sessionRef = useRef(null);
  const [state, setState] = useState(INITIAL_CAMERA);

  useEffect(() => {
    const session = createCameraSession({
      media: navigator.mediaDevices,
      video: () => videoRef.current,
      facing,
      isHidden: () => document.hidden,
      onChange: setState,
    });
    sessionRef.current = session;
    const onVisibility = () => {
      if (document.hidden && RUNNING.includes(session.getState().status)) session.stop("hidden");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      session.dispose();
      if (sessionRef.current === session) sessionRef.current = null;
    };
  }, [facing]);

  const start = useCallback((deviceId) => sessionRef.current?.start(deviceId ?? null), []);
  const stop = useCallback((reason) => sessionRef.current?.stop(reason), []);
  const selectDevice = useCallback((id) => sessionRef.current?.selectDevice(id), []);
  const switchCamera = useCallback(() => sessionRef.current?.switchCamera(), []);
  const markFrame = useCallback((session, size) => sessionRef.current?.markFrame(session, size), []);
  const clearFrame = useCallback(() => sessionRef.current?.clearFrame(), []);
  const canCapture = useCallback(() => Boolean(sessionRef.current?.canCapture()), []);

  return {
    ...state,
    videoRef,
    canSwitch: state.devices.length > 1,
    start,
    stop,
    selectDevice,
    switchCamera,
    markFrame,
    clearFrame,
    canCapture,
  };
}