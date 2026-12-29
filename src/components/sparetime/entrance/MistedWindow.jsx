import { useCallback, useEffect, useRef } from "react";
import { useMistedGlass } from "@/hooks/useMistedGlass";
import { WEATHER_MS, createEntranceWindow } from "@/lib/entrance-scene";

const GUIDE_AT = 1100;
const GUIDE_MS = 2200;

/**
 * Sparetime's window, misted over, in the light of the hour. The mouse, or a finger, clears a trail
 * that slowly mists over again. If nobody has touched it, a line draws itself under the name once.
 * With reduced motion nothing moves by itself, and what is wiped stays clear.
 * `size` is { width, height, small } in drawn pixels, `part` the time of day, and `sceneRef` is given the scene. Someone
 * stepping back out of home finds it `clear`, and it mists over again.
 * Decoration only: the name is on the page as a heading too.
 */
export default function MistedWindow({ moving, size, part, clear = false, sceneRef }) {
  const { width, height, small } = size;
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const cleared = useRef(!clear);
  const touched = useRef(false);
  const movingRef = useRef(moving); // read as it goes, so pressing Come in never draws the glass afresh
  const guided = useRef(0); // how far the line under the name has got, from 0 to 1

  useEffect(() => {
    movingRef.current = moving;
  }, [moving]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const scene = createEntranceWindow({ width, height, small }, part);
    if (!cleared.current) scene.glass.wipe(0, height / 2, width, height / 2, { size: height });
    cleared.current = true;
    canvas.width = width;
    canvas.height = height;
    const image = ctx.createImageData(width, height);
    const target = new Uint32Array(image.data.buffer);
    const paint = () => {
      scene.glass.paint(target);
      ctx.putImageData(image, 0, 0);
    };
    sceneRef.current = { ...scene, canvas, dirty: false };
    paint();

    let frame = 0;
    let began = null;
    let last = 0;
    let weather = 0;
    let moment = 0;
    const tick = (time) => {
      frame = requestAnimationFrame(tick);
      const now = sceneRef.current;
      if (!now) return;
      began ??= time;
      const passed = Math.min(50, time - (last || time));
      last = time;
      let draw = now.dirty;
      now.dirty = false;
      if (movingRef.current) {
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
    seen.observe(box);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      sceneRef.current = null;
    };
  }, [part, width, height, small, sceneRef]);

  const current = useCallback(() => sceneRef.current, [sceneRef]);
  const onWipe = useCallback(() => {
    touched.current = true;
    if (sceneRef.current) sceneRef.current.dirty = true;
  }, [sceneRef]);
  const wiping = useMistedGlass(current, { drip: moving, onWipe });

  return (
    <div ref={boxRef} aria-hidden="true" className="st-entrance-window" {...wiping}>
      <canvas ref={canvasRef} />
    </div>
  );
}
