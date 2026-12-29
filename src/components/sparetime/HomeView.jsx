import { useEffect, useRef } from "react";
import { useMinute } from "@/hooks/useMinute";
import { dayPart } from "@/lib/day-part";
import { FRAME_MS, createHome, nameIn, radioAt, sceneSize } from "@/lib/home-scene";
import { radioLevel, useRadio } from "@/lib/playback";
import { STATIONS, stationIndex } from "@/lib/radio-stations";

// The last view drawn, and how far its rain has fallen. Opening a small program over
// the view, or coming home, carries on with the same rain instead of starting again.
let kept = { key: "", home: null, frame: 0 };

function homeFor(size, part) {
  const key = [part, size.width, size.height, size.sill, size.small].join();
  if (kept.key !== key) kept = { key, home: createHome(size, part), frame: kept.frame };
  return kept.home;
}

/**
 * The window at home in the light of the hour, filling its box. Nothing is drawn until
 * the clock is known. Still with reduced motion, and while the page is
 * hidden. The radio on the sill shows whether Radio is on. Only a picture, hidden from
 * screen readers: HomeRadio puts the controls on it, where `onFit` says the radio stands.
 */
export default function HomeView({ moving, row = false, onFit }) {
  const now = useMinute();
  const part = now ? dayPart(now) : null;
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const paintRef = useRef(null);
  const { playing, stationId } = useRadio();
  const radio = useRef(null);
  useEffect(() => {
    radio.current = { on: playing, place: stationIndex(stationId) / (STATIONS.length - 1) };
    paintRef.current?.();
  }, [playing, stationId]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = part ? canvas.getContext("2d") : null;
    if (!ctx) return undefined;
    let paint = null;
    const fit = () => {
      if (!box.clientWidth || !box.clientHeight) return;
      const size = sceneSize(box.clientWidth, box.clientHeight, row);
      onFit?.({ small: size.small, scale: size.scale, sill: size.sill * size.scale, radio: radioAt(size) * size.scale, middle: box.clientWidth / 2, over: size.lip * size.scale, room: nameIn(size).room });
      const home = homeFor(size, part);
      canvas.width = home.width;
      canvas.height = home.height;
      canvas.style.width = `${home.width * size.scale}px`;
      canvas.style.height = `${home.height * size.scale}px`;
      const image = ctx.createImageData(home.width, home.height);
      const target = new Uint32Array(image.data.buffer);
      paint = () => {
        home.frame(target, kept.frame, !moving, { ...radio.current, level: moving ? Math.min(1, radioLevel()) : 0.3 });
        ctx.putImageData(image, 0, 0);
      };
      paintRef.current = paint;
      paint();
    };
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    fit();
    const timer = moving
      ? setInterval(() => {
          if (document.hidden || !paint) return;
          kept.frame += 1;
          paint();
        }, FRAME_MS)
      : null;
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [part, moving, row, onFit]);

  return (
    <div ref={boxRef} aria-hidden="true" className="st-home-view">
      <canvas ref={canvasRef} />
    </div>
  );
}
