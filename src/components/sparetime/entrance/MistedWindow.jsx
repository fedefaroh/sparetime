import { useCallback, useEffect, useRef } from "react";
import { useMinute } from "@/hooks/useMinute";
import { useMistedGlass } from "@/hooks/useMistedGlass";
import { dayPart } from "@/lib/day-part";
import { WEATHER_MS, createEntranceWindow, entranceSize } from "@/lib/entrance-scene";

const GUIDE_AT = 1100;
const GUIDE_MS = 2200;

/**
 * Sparetime's window, misted over, in the light of the hour. The mouse, or a finger, clears a trail
 * that slowly mists over again. If nobody has touched it, a line draws itself under the name once.
 * With reduced motion nothing moves by itself, and what is wiped stays clear.
 * Decoration only: the name is on the page as a heading too.
 */
export default function MistedWindow({ moving, canvasRef: given }) {
  const now = useMinute();
  const part = now ? dayPart(now) : null;
  const boxRef = useRef(null);
  const own = useRef(null);
  const canvasRef = given ?? own;
  const sceneRef = useRef(null);
  const touched = useRef(false);
  const guided = useRef(0); // how far the line under the name has got, from 0 to 1

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = part ? canvas.getContext("2d") : null;
    if (!ctx) return undefined;
    let fitted = "";
    let paint = () => {};
    const fit = () => {
      if (!box.clientWidth || !box.clientHeight) return;
      const size = entranceSize(box.clientWidth, box.clientHeight);
      const key = [size.scale, size.width, size.height, size.small].join();
      if (key === fitted) return;
      fitted = key;
      const scene = createEntranceWindow(size, part);
      canvas.width = size.width;
      canvas.height = size.height;
      canvas.style.width = `${size.width * size.scale}px`;
      canvas.style.height = `${size.height * size.scale}px`;
      const image = ctx.createImageData(size.width, size.height);
      const target = new Uint32Array(image.data.buffer);
      paint = () => {
        scene.glass.paint(target);
        ctx.putImageData(image, 0, 0);
      };
      sceneRef.current = { ...scene, canvas, dirty: false };
      paint();
    };

    let frame = 0;
    let began = null;
    let last = 0;
    let weather = 0;
    let moment = 0;
    const tick = (time) => {
      frame = requestAnimationFrame(tick);
      const scene = sceneRef.current;
      if (!scene) return;
      began ??= time;
      const passed = Math.min(50, time - (last || time));
      last = time;
      let draw = scene.dirty;
      scene.dirty = false;
      if (moving) {
        if (!touched.current && guided.current < 1 && time - began > GUIDE_AT) {
          const next = Math.min(1, guided.current + passed / GUIDE_MS);
          scene.underline(guided.current, next);
          guided.current = next;
        }
        weather += passed;
        if (weather >= WEATHER_MS) {
          weather = 0;
          moment += 1;
          scene.weather(moment);
          draw = true;
        }
        draw = scene.glass.step(passed / 1000) || draw;
      }
      if (draw) paint();
    };
    // Nothing is drawn while the window is scrolled out of sight.
    const seen = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (isIntersecting) frame = requestAnimationFrame(tick);
    });
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    seen.observe(box);
    fit();
    return () => {
      observer.disconnect();
      seen.disconnect();
      cancelAnimationFrame(frame);
      sceneRef.current = null;
    };
  }, [part, moving, canvasRef]);

  const current = useCallback(() => sceneRef.current, []);
  const onWipe = useCallback(() => {
    touched.current = true;
    if (sceneRef.current) sceneRef.current.dirty = true;
  }, []);
  const wiping = useMistedGlass(current, { drip: moving, onWipe });

  return (
    <div ref={boxRef} aria-hidden="true" className="st-entrance-window" {...wiping}>
      <canvas ref={canvasRef} />
    </div>
  );
}
