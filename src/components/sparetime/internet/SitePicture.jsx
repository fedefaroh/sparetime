import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Hour } from "@/components/sparetime/bulletin/Drawn";
import Instrument from "@/components/sparetime/clock/Instrument";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { ABOUT_PICTURE, OPEN, drawSite, thingsIn } from "@/lib/internet-draw";
import { isOpenAt } from "@/lib/internet-web";
import { keySound } from "@/lib/system-sounds";

const MOMENT = 300, OFTEN = 100; // ms: how long the drawing's moments are, and how often it's drawn

/**
 * The picture at the head of a site: it knows the hour, and whether anybody is in. The things in it can be touched, and
 * each does something of its own until the page is left. `size` is in drawn pixels; `hot` and `found` are the map's.
 */
export default function SitePicture({ id, now, size, hot, found, children }) {
  const part = useContext(Hour);
  const { reduceMotion } = useSparetime();
  const { w, h, scale } = size;
  const [touched, setTouched] = useState({});
  const began = useRef(0);
  useEffect(() => { began.current = Date.now(); }, []);
  const open = Boolean(now) && (!OPEN[id] || isOpenAt(OPEN[id], now));
  const draw = useCallback((moment) => drawSite(id, w, h, { part, open, touched, time: now, hot, found }, moment ? Math.max(0, (moment - began.current) / MOMENT) : 1000), [id, w, h, part, open, touched, now, hot, found]);
  const touch = (thing) => {
    keySound();
    setTouched((was) => ({ ...was, [thing]: { count: (was[thing]?.count ?? 0) + 1, n: reduceMotion ? 0 : (Date.now() - began.current) / MOMENT } }));
  };
  const things = thingsIn(id, w, h);
  return (
    <div className="st-site-picture" style={{ height: h * scale }}>
      <div role="img" aria-label={ABOUT_PICTURE[id]}><Instrument draw={draw} scale={scale} every={reduceMotion ? 0 : OFTEN} /></div>
      {things.length ? (
        <div role="group" aria-label="Things to touch">
          {things.map((thing) => <button key={thing.id} type="button" aria-label={thing.name} onClick={() => touch(thing.id)} className="st-hand st-site-thing" style={{ left: thing.x * scale, top: thing.y * scale, width: thing.w * scale, height: thing.h * scale }} />)}
        </div>
      ) : null}
      {children}
    </div>
  );
}
