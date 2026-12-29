import { useEffect, useRef, useState } from "react";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useMinute } from "@/hooks/useMinute";
import { closedNote } from "@/lib/availability";
import { dayPart } from "@/lib/day-part";
import { SHOP_FRAME_MS, SHOP_HIGH, createShop, shopSize, windowApps } from "@/lib/shop-front";

const WELCOME = { morning: "Morning. Come in and look round. Everything’s free.", day: "Come in and look round. Everything’s free.", evening: "Come in out of the rain. Everything’s free.", night: "Still open. Come in out of the rain. Everything’s free." };
const RINGING = 26; // frames

/**
 * The App Store's shop front. A few apps stand in its window, different ones each day, and
 * pressing one opens its page. `rang` goes up each time an app is downloaded, and the bell rings.
 */
export default function StoreWindow({ programs, rang, onShow }) {
  const { reduceMotion } = useSparetime();
  const { ready, isInstalled } = useInstalledPrograms();
  const now = useMinute();
  const part = now ? dayPart(now) : null;
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const live = useRef({ frame: 0, look: null, bell: 0, paint: null });
  const [size, setSize] = useState(null);
  const [apps, setApps] = useState([]); // chosen once, so nothing leaves the window while it's being looked at
  const [over, setOver] = useState(null);

  useEffect(() => {
    const box = boxRef.current;
    const fit = () => box.clientWidth && setSize((before) => (before?.box === box.clientWidth ? before : { ...shopSize(box.clientWidth), box: box.clientWidth }));
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    fit();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (ready) setApps(windowApps(programs.filter(({ id }) => !closedNote(id)), isInstalled, new Date(), 7));
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (rang) live.current.bell = RINGING;
  }, [rang]);

  useEffect(() => {
    const context = part && size ? canvasRef.current.getContext("2d") : null;
    if (!context) return undefined;
    const shop = createShop(size, part);
    canvasRef.current.width = shop.width;
    canvasRef.current.height = shop.height;
    const image = context.createImageData(shop.width, shop.height);
    const target = new Uint32Array(image.data.buffer);
    const state = live.current;
    const paint = () => {
      shop.frame(target, state.frame, { still: reduceMotion, look: state.look, bell: state.bell });
      context.putImageData(image, 0, 0);
    };
    state.paint = paint;
    paint();
    if (reduceMotion) return undefined;
    let seen = true; // nothing is drawn once it's scrolled away
    const watcher = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
    watcher.observe(canvasRef.current);
    const timer = setInterval(() => {
      if (document.hidden || !seen) return;
      state.frame += 1;
      state.bell = Math.max(0, state.bell - 1);
      paint();
    }, SHOP_FRAME_MS);
    return () => {
      clearInterval(timer);
      watcher.disconnect();
    };
  }, [part, size, reduceMotion]);

  const look = (event) => {
    if (!size || event.pointerType !== "mouse") return;
    const box = boxRef.current.getBoundingClientRect();
    live.current.look = { x: (event.clientX - box.left) / size.scale, y: (event.clientY - box.top) / size.scale };
  };
  const shown = size ? apps.slice(0, size.spots.length) : [];
  const about = shown.find(({ id }) => id === over);
  return (
    <section aria-label="In the window">
      <div ref={boxRef} className="st-shop" style={{ height: `${SHOP_HIGH * (size?.scale ?? 3)}px` }} onPointerMove={look} onPointerLeave={() => { live.current.look = null; }}>
        <canvas ref={canvasRef} aria-hidden="true" style={size ? { width: `${size.width * size.scale}px`, height: `${SHOP_HIGH * size.scale}px` } : undefined} />
        <p aria-hidden="true" className="st-shop-sign" style={{ height: `${18 * (size?.scale ?? 3)}px` }}>App Store</p>
        {shown.map((program, index) => {
          const { x, y, size: side } = size.spots[index];
          return (
            <button
              key={program.id}
              type="button"
              id={`window-${program.id}`}
              aria-label={`${program.name}. ${program.blurb}`}
              onClick={() => onShow(program.id, `window-${program.id}`)}
              onPointerEnter={() => setOver(program.id)}
              onPointerLeave={() => setOver(null)}
              onFocus={() => setOver(program.id)}
              onBlur={() => setOver(null)}
              className="st-hand st-shop-item"
              style={{ left: `${x * size.scale}px`, top: `${y * size.scale}px`, width: `${side * size.scale}px`, height: `${side * size.scale}px` }}
            >
              <img src={program.icon} alt="" width={side} height={side} draggable={false} />
            </button>
          );
        })}
      </div>
      <p aria-hidden="true" className="st-shop-says">{about ? <><b>{about.name}.</b> {about.blurb}</> : part ? WELCOME[part] : " "}</p>
    </section>
  );
}
