import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Cabinet from "@/components/sparetime/blackout/Cabinet";
import { Fuse, FuseCount, FuseRow } from "@/components/sparetime/blackout/FuseBoard";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useYard } from "@/components/sparetime/sportsground/useYard";
import { useSize } from "@/hooks/use-size";
import { SORTS, boxOf, createArrival, gather, withYou } from "@/lib/blackout-arrive";
import { OTHERS, countOf } from "@/lib/blackout-everybody";
import { FIRST_TO, LEVELS, LIGHTS, MOST_EACH, PEOPLE, WAYS } from "@/lib/blackout-saved";
import { sidesOf, teamsLine } from "@/lib/blackout-teams";

const EACH = 1000 / 30; // they're only standing about, so it's drawn half as often as a night is

/**
 * You've got to a map, and so have they: everybody you'd be up against is standing about in it, and pressing one sends them home, or calls them back from
 * the cross they left. How it's played is all set here: which way, how hard, how many, and whether the lights are on, which you can see. `dead` is Dead Hours,
 * where it's them who are waiting. The picture's the same one you'll be playing in.
 */
export default function Arrive({ place, dead = false, all, onSet, onBack, onGuns }) {
  const { way, home, hard, each, to, lights } = all;
  const { w: wide, tall, short } = useYard();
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
  const [options, setOptions] = useState(false); // where there isn't room for everything, what else there is to choose
  const teams = !dead && way === "teams";
  const lit = !dead && lights;
  const out = useMemo(() => sidesOf(each).flat(), [each]);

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
      world.current = createArrival(place.id, dead);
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
  }, [place.id, dead, round]);

  const draw = useCallback((dt) => {
    const w = world.current;
    if (Boolean(w.power) !== lit) { // as it'll be when you get out there
      w.power = lit ? w.time - 20 : 0;
      view.current.took({ type: "power" }, w, reduceMotion);
    }
    gather(w, { teams, home, out, on, tall, aspect: W / H, dt });
    view.current.draw(w, dt, reduceMotion);
  }, [teams, home, out, lit, on, tall, W, H, reduceMotion]);
  // Where each of them is to press, whenever that changes.
  useEffect(() => {
    if (!W || !H) return;
    const w = world.current ?? (world.current = createArrival(place.id, dead));
    setSpots(gather(w, { teams, home, out, on: null, tall, aspect: W / H, dt: 0 }).filter(({ n }) => !teams || out.includes(n)).map(({ n, kind, spot }) => ({ n, kind, far: spot[1], box: boxOf(spot, w, W, H) })).sort((a, b) => b.far - a.far));
  }, [teams, home, out, dead, tall, W, H, place.id]);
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
  const setHome = (next) => onSet({ home: next });
  const press = (n) => setHome(home.includes(n) ? home.filter((one) => one !== n) : many > 1 ? [...home, n] : home);
  const fewer = () => many > 1 && setHome([...home, OTHERS.findLastIndex((_, n) => !home.includes(n))]);
  const more = () => many < PEOPLE && setHome(home.filter((one) => one !== Math.min(...home)));
  const sort = dead && on !== null ? SORTS[spots.find(({ n }) => n === on)?.kind] : null;
  const one = on === null || dead ? null : OTHERS[on];
  const gone = one && !teams && home.includes(on);
  const name = sort?.[0] ?? one?.name ?? place.name;
  const usual = dead && short ? "Zombies, every time the clock strikes. Last until six." : dead ? "They come out of the doorways every time the clock strikes, and more each time. Find rounds, and last until six." : teams ? `${teamsLine(each, to)} When you go down you’re back in a moment.` : many > 1 ? `You against ${countOf(many).toLowerCase()}, and all of them against each other. Press one to send them home.` : "Just you and one other. Press a cross to call somebody back.";
  const line = sort ? sort[1] : !one ? usual : teams ? `${one.does} ${withYou(on) ? "With you." : "Against you."}` : gone ? "Gone home. Press to call them back." : `${one.does}${many > 1 ? " Press to send them home." : ""}`;
  const roomy = wide >= 1180 && !short;
  const rest = dead ? null : (
    <>
      {teams ? <FuseCount label="Each side" value={each} least={1} most={MOST_EACH} onLess={() => onSet({ each: each - 1 })} onMore={() => onSet({ each: each + 1 })} /> : <FuseCount label="Against you" value={many} least={1} most={PEOPLE} onLess={fewer} onMore={more} />}
      {teams ? <FuseRow label="First to" options={FIRST_TO} value={to} onChange={(next) => onSet({ to: next })} /> : null}
      <FuseRow label="Lights" options={LIGHTS} value={lights} onChange={(next) => onSet({ lights: next })} />
    </>
  );
  return (
    <>
      <div ref={boxRef} className="st-dark-picture st-arrive">
        <div ref={hostRef} className="st-blackout-picture" />
        {ready === "no" ? <p className="st-blackout-wait">One moment…</p> : ready === "never" ? <p className="st-blackout-wait">This browser won’t draw it, so Blackout can’t be played here.</p> : null}
        <div role="group" aria-label={dead ? "What comes out" : teams ? "The two sides" : "Who’s there"} hidden={ready !== "yes"}>
          {spots.map(({ n, kind, box: [l, t, r, b] }) => {
            const away = !dead && !teams && home.includes(n);
            const [name, does] = dead ? SORTS[kind] : [OTHERS[n].name, OTHERS[n].does];
            const shared = { "data-gone": away ? "true" : undefined, "data-on": on === n ? "true" : undefined, onPointerEnter: () => setOn(n), onPointerLeave: () => setOn(null), className: "st-hand st-arrive-one", style: { left: l, top: away ? b - (r - l) * 0.55 : t, width: r - l, height: away ? (r - l) * 0.6 : b - t } };
            return teams || dead ? <div key={n} role="img" aria-label={dead ? `${name}. ${does}` : `${name}, ${withYou(n) ? "with you" : "against you"}. ${does}`} {...shared} /> : <button key={n} type="button" aria-pressed={!away} aria-label={name} onFocus={() => setOn(n)} onBlur={() => setOn(null)} onClick={() => press(n)} {...shared}>{away ? <i /> : null}</button>;
          })}
        </div>
      </div>
      <Cabinet className="st-dark-bar st-arrive-bar" data-dead={dead || undefined}>
        <div className="st-arrive-set">
          {dead ? null : <FuseRow label="How to play it" quiet={!roomy} options={WAYS} value={way} onChange={(next) => onSet({ way: next })} />}
          <FuseRow label="Difficulty" quiet={!roomy || dead} options={LEVELS} value={hard} onChange={(next) => onSet({ hard: next })} />
          {roomy ? rest : null}
          {rest && !roomy ? <Fuse label="Options" on={options} aria-expanded={options} onClick={() => setOptions(!options)} /> : null}
        </div>
        <div className="st-dark-bar-ways"><Fuse label="Back" onClick={onBack} /></div>
        {rest && options && !roomy ? <div className="st-arrive-rest">{rest}</div> : <div className="st-well st-dark-line"><div role="status"><p><b>{name}</b></p><p>{line}</p></div></div>}
        <Fuse label="Get your guns" main onClick={onGuns} />
      </Cabinet>
    </>
  );
}
