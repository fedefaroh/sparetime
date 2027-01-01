import { useCallback, useEffect, useRef, useState } from "react";
import Cabinet from "@/components/sparetime/blackout/Cabinet";
import { Fuse, FuseRow } from "@/components/sparetime/blackout/FuseBoard";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useYard } from "@/components/sparetime/sportsground/useYard";
import { useSize } from "@/hooks/use-size";
import { boxOf, createArrival, gather, withYou } from "@/lib/blackout-arrive";
import { OTHERS, countOf } from "@/lib/blackout-everybody";
import { PEOPLE, WAYS } from "@/lib/blackout-saved";
import { TO } from "@/lib/blackout-teams";

const EACH = 1000 / 30; // they're only standing about, so it's drawn half as often as a night is

/**
 * You've got to a map, and so have they: everybody you'd be up against is standing about in it, and pressing one sends them home, or calls them back from
 * the cross they left. `way` is how it's played and `home` is who isn't coming. The picture's the same one you'll be playing in.
 */
export default function Arrive({ place, way, home, onWay, onHome, onBack, onGuns }) {
  const { tall, short } = useYard();
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const hostRef = useRef(null);
  const view = useRef(null);
  const world = useRef(null);
  const size = useSize(boxRef);
  const [W, H] = size ? [Math.round(size.width), Math.round(size.height)] : [0, 0];
  const [on, setOn] = useState(null); // who you're pointing at
  const [ready, setReady] = useState("no"); // "no", "yes", or "never" when the browser won't draw it
  const [round, setRound] = useState(0); // the picture's made again after the browser takes it away
  const [spots, setSpots] = useState([]); // { n, box } for everybody, furthest first
  const teams = way === "teams";

  useEffect(() => {
    let gone = false;
    let made = null;
    const canvas = document.createElement("canvas");
    const lost = (event) => {
      event.preventDefault();
      if (gone) return;
      setReady("no");
      setRound((now) => now + 1);
    };
    canvas.addEventListener("webglcontextlost", lost);
    hostRef.current.append(canvas);
    import("@/lib/blackout-view").then(async ({ createView }) => {
      if (gone) return;
      world.current = createArrival(place.id);
      made = createView(canvas, world.current);
      await made.prepare();
      if (gone) return;
      view.current = made;
      setReady("yes");
    }).catch(() => !gone && setReady("never"));
    return () => {
      gone = true;
      view.current = null;
      made?.dispose();
      canvas.remove();
    };
  }, [place.id, round]);

  const draw = useCallback((dt) => {
    const all = gather(world.current, { teams, home, on, tall, aspect: W / H, dt });
    view.current.draw(world.current, dt, reduceMotion);
    return all;
  }, [teams, home, on, tall, W, H, reduceMotion]);
  // Where each of them is to press, whenever that changes.
  useEffect(() => {
    if (!W || !H) return;
    const w = world.current ?? (world.current = createArrival(place.id));
    setSpots(gather(w, { teams, home, on: null, tall, aspect: W / H, dt: 0 }).map(({ n, spot }) => ({ n, far: spot[1], box: boxOf(spot, w, W, H) })).sort((a, b) => b.far - a.far));
  }, [teams, home, tall, W, H, place.id]);
  useEffect(() => {
    if (ready !== "yes" || !W || !H) return undefined;
    if (reduceMotion) {
      draw(0);
      return undefined;
    }
    let frame = null;
    let before = null;
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (before !== null && now - before < EACH - 2) return;
      draw(Math.min(0.1, before === null ? 0 : (now - before) / 1000));
      before = now;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, draw, W, H, reduceMotion]);

  const many = PEOPLE - home.length;
  const press = (n) => onHome(home.includes(n) ? home.filter((one) => one !== n) : many > 1 ? [...home, n] : home);
  const fewer = () => many > 1 && onHome([...home, OTHERS.findLastIndex((_, n) => !home.includes(n))]);
  const more = () => many < PEOPLE && onHome(home.filter((one) => one !== Math.min(...home)));
  const one = on === null ? null : OTHERS[on];
  const gone = one && !teams && home.includes(on);
  const usual = teams ? `You and four others, in white armbands, against five. When you go down you’re back in a moment, and the first side to ${TO} wins.` : many > 1 ? `You against ${countOf(many).toLowerCase()}, and all of them against each other. Press one to send them home.` : "Just you and one other. Press a cross to call somebody back.";
  const brief = teams ? `You and four in white armbands, against five. First side to ${TO} wins.` : usual; // where there's only room for the one line
  const about = !one ? null : teams ? `${one.does} ${withYou(on) ? "With you." : "Against you."}` : gone ? "Gone home. Press to call them back." : `${one.does}${many > 1 ? " Press to send them home." : ""}`;
  return (
    <>
      <div ref={boxRef} className="st-dark-picture st-arrive">
        <div ref={hostRef} className="st-blackout-picture" />
        {ready === "no" ? <p className="st-blackout-wait">One moment…</p> : ready === "never" ? <p className="st-blackout-wait">This browser won’t draw it, so Blackout can’t be played here.</p> : null}
        <div role="group" aria-label={teams ? "The two sides" : "Who’s there"} hidden={ready !== "yes"}>
          {spots.map(({ n, box: [l, t, r, b] }) => {
            const out = !teams && home.includes(n);
            const { name, does } = OTHERS[n];
            const shared = { "data-gone": out ? "true" : undefined, "data-on": on === n ? "true" : undefined, onPointerEnter: () => setOn(n), onPointerLeave: () => setOn(null), className: "st-hand st-arrive-one", style: { left: l, top: out ? b - (r - l) * 0.55 : t, width: r - l, height: out ? (r - l) * 0.6 : b - t } };
            return teams ? <div key={n} role="img" aria-label={`${name}, ${withYou(n) ? "with you" : "against you"}. ${does}`} {...shared} /> : <button key={n} type="button" aria-pressed={!out} aria-label={name} onFocus={() => setOn(n)} onBlur={() => setOn(null)} onClick={() => press(n)} {...shared}>{out ? <i /> : null}</button>;
          })}
        </div>
      </div>
      <Cabinet className="st-dark-bar st-arrive-bar">
        <div className="st-dark-bar-ways"><Fuse label="Back" onClick={onBack} /></div>
        <FuseRow label="How to play it" quiet options={WAYS} value={way} onChange={onWay} />
        <div className="st-well st-dark-line">
          <div role="status">{short ? <p>{one ? <b>{one.name}</b> : null}{about ?? brief}</p> : <><p><b>{one?.name ?? place.name}</b></p><p>{about ?? usual}</p></>}</div>
        </div>
        {teams || short ? null : <div role="group" aria-label="How many" className="st-arrive-many"><Fuse label="Fewer" onClick={fewer} disabled={many === 1} /><output>{many}</output><Fuse label="More" onClick={more} disabled={many === PEOPLE} /></div>}
        <Fuse label="Get your guns" main onClick={onGuns} />
      </Cabinet>
    </>
  );
}
