import { useCallback, useEffect, useRef, useState } from "react";
import { snapshotCanvas } from "@/lib/camera-image";
import { composeStrip } from "@/lib/photo-strip";

export const SHOTS = 4;
const COUNTDOWN = 3;
const CONFIRM_MS = 700;

/**
 * The booth sequence. Every start gets a token; each timer checks it before it
 * acts, and cancel bumps it and clears the timer, so no exposure can fire late
 * or twice. The sequence is cancelled when the tab hides, the camera stops, or
 * the program unmounts.
 */
export function usePhotoBooth({ camera, canvasRef, ready }) {
  const [seq, setSeq] = useState(null); // { shot, count, confirm }
  const [thumbs, setThumbs] = useState([]);
  const [strip, setStrip] = useState(null); // { canvas, url }
  const token = useRef(0);
  const timer = useRef(null);
  const frames = useRef([]);
  const active = useRef(false);
  const stopCamera = camera.stop;

  const cancel = useCallback(() => {
    token.current += 1;
    clearTimeout(timer.current);
    timer.current = null;
    active.current = false;
    frames.current = [];
    setThumbs([]);
    setSeq(null);
  }, []);

  const later = (id, ms, fn) => {
    timer.current = setTimeout(() => {
      if (id === token.current) fn();
    }, ms);
  };

  const finish = () => {
    const canvas = composeStrip(frames.current);
    active.current = false;
    frames.current = [];
    setThumbs([]);
    setSeq(null);
    setStrip({ canvas, url: canvas.toDataURL("image/png") });
    stopCamera(); // done with the camera: release it
  };

  const capture = (id, shot) => {
    const source = canvasRef.current;
    if (!source || !source.width) {
      cancel();
      return;
    }
    const frame = snapshotCanvas(source);
    frames.current.push(frame);
    setThumbs((list) => [...list, frame.toDataURL("image/png")]);
    if (shot >= SHOTS) {
      finish();
      return;
    }
    setSeq({ shot, count: 0, confirm: true });
    later(id, CONFIRM_MS, () => countdown(id, shot + 1, COUNTDOWN));
  };

  const countdown = (id, shot, count) => {
    setSeq({ shot, count, confirm: false });
    later(id, 1000, () => (count > 1 ? countdown(id, shot, count - 1) : capture(id, shot)));
  };

  const start = () => {
    if (active.current || !ready) return;
    active.current = true;
    token.current += 1;
    frames.current = [];
    setThumbs([]);
    setStrip(null);
    countdown(token.current, 1, COUNTDOWN);
  };

  const retake = () => {
    setStrip(null);
    camera.start();
  };

  // Hidden tab, or the camera no longer live: cancel; a fresh Start is required.
  useEffect(() => {
    const onVisibility = () => document.hidden && cancel();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [cancel]);

  useEffect(() => {
    if (active.current && camera.status !== "live") cancel();
  }, [camera.status, cancel]);

  useEffect(() => cancel, [cancel]);

  return { seq, thumbs, strip, start, cancel, retake };
}