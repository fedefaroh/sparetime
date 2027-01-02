import { useEffect, useRef, useState } from "react";
import Cabinet from "@/components/sparetime/blackout/Cabinet";
import { Fuse, FuseRow, Unkept } from "@/components/sparetime/blackout/FuseBoard";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { useYard } from "@/components/sparetime/sportsground/useYard";
import { GUNS, fitted } from "@/lib/blackout-rules";
import { WALL, fitsFor } from "@/lib/blackout-saved";
import { FITTED_WORDS, GUN_WORDS, gunFacts } from "@/lib/blackout-words";

const SIDES = ["In your hands", "On your belt"];

/**
 * The shed: the guns on the wall, and on the bench the one for your hands and the one for your belt, with something fitted to each. The slate has what the
 * one you're looking at does. `place` is where you're going, and `go` what the main switch says.
 * `onTry` goes out to the yard with them, and `back` is what the way out says.
 */
export default function GunWall({ kit, place, go, back = "Back", onKit, onGo, onTry, onBack }) {
  const { w, h, tall, short } = useYard();
  const roomRef = useRef(null);
  const canvasRef = useRef(null);
  const bench = useRef(null);
  const [ready, setReady] = useState(false);
  const [side, setSide] = useState(0); // which of the two you're choosing
  const { mainRef, keyProps } = useFreshKeys("guns");
  const { kind, fit } = kit[side];
  const other = kit[1 - side];
  const [gone, setGone] = useState(null); // which switch you've thrown, until you're out of the door
  const leave = (by, does) => { if (!gone) { setGone(by); does(); } };
  const take = (i, id) => {
    setSide(i);
    if (kit[i].kind !== id) onKit(kit.map((one, k) => (k === i ? { kind: id, fit: fitsFor(id).some(([f]) => f === one.fit) ? one.fit : "plain" } : one)));
  };
  useEffect(() => {
    let gone = false;
    import("@/lib/blackout-bench").then(({ createBench }) => {
      if (gone) return;
      bench.current = createBench(canvasRef.current);
      setReady(true);
    }).catch(() => {}); // with no picture there are still the names
    return () => {
      gone = true;
      bench.current?.dispose();
      bench.current = null;
    };
  }, []);
  useEffect(() => {
    if (!ready) return undefined;
    const room = roomRef.current;
    const draw = () => {
      const box = room.getBoundingClientRect();
      const inside = (one, foot = 0) => {
        const { left, top, width, height } = one.getBoundingClientRect();
        return { x: left - box.left + width / 2, y: top - box.top + (height - foot) / 2, w: width, h: height - foot };
      };
      const hung = [...room.querySelectorAll("[data-gun]")].map((button) => {
        const id = button.dataset.gun;
        const i = WALL[0].includes(id) ? 0 : 1;
        return { id, kind: id, row: i, on: kit[i].kind === id, ...inside(button, 22) };
      });
      const down = [...room.querySelectorAll("[data-down]")].map((one) => {
        const i = Number(one.dataset.down);
        return { ...kit[i], main: i === side, ...inside(one, i === side ? 0 : 20) };
      });
      const main = inside(room.querySelector(".st-shed-main"));
      const top = Math.round(main.y + main.h / 2);
      const [l, r] = [main.x - main.w / 2, main.x + main.w / 2];
      const things = box.width > 900 ? [["bottles", l + 44], ["torch", l + 150], ["box", r - 74], ["mug", box.width - 34]] : box.width > 560 ? [["bottles", l + 26], ["tin", r - 20]] : [];
      // There's room on the wall for a shelf when the bench is well below the guns.
      const walls = Math.max(...hung.map((one) => one.y + one.h / 2 + 22));
      const shelf = main.w > 520 && top - walls > 300 ? { x: Math.round(l), y: Math.round(walls + (top - walls) * 0.36), w: Math.round(main.w) } : null;
      bench.current?.draw(box.width, box.height, { hung, down, top, room: things.map(([thing, x]) => ({ thing, x: Math.round(x) })), shelf });
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(room);
    return () => observer.disconnect();
  }, [ready, kit, side, w, h, short]);
  const say = `${fit === "plain" ? GUN_WORDS[kind] : FITTED_WORDS[fit]}`;
  return (
    <section aria-label="Your guns" {...keyProps} className="st-shed">
      <div ref={roomRef} className="st-shed-room">
        <canvas ref={canvasRef} aria-hidden="true" />
        {WALL.map((guns, i) => (
          <div key={SIDES[i]} role="group" aria-label={SIDES[i]} className="st-shed-wall">
            <h2>{SIDES[i]}</h2>
            <div>
              {guns.map((id) => <button key={id} type="button" data-gun={id} aria-pressed={kit[i].kind === id} onClick={() => take(i, id)} className="st-hand"><span>{GUNS[id].name}</span></button>)}
            </div>
          </div>
        ))}
        <div className="st-shed-bench">
          <div className="st-shed-main" data-down={side} />
          <div className="st-shed-slate">
            <h3>{GUNS[kind].name}</h3>
            <p>{say}</p>
            <dl>{gunFacts(fitted(kind, fit), GUNS[kind]).map(([name, value, changed]) => <div key={name} data-changed={changed || undefined}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
          </div>
          <button type="button" data-down={1 - side} onClick={() => setSide(1 - side)} aria-label={`Look at the ${GUNS[other.kind].name.toLowerCase()} ${side ? "in your hands" : "on your belt"}`} className="st-hand"><span>{GUNS[other.kind].name}</span></button>
        </div>
      </div>
      <Cabinet className="st-dark-bar st-shed-bar">
        <div className="st-dark-bar-ways"><Fuse label={back} onClick={onBack} />{onTry ? <Fuse label="Practice" on={gone === "yard"} onClick={() => leave("yard", onTry)} /> : null}</div>
        <div className="st-shed-fits">
          <FuseRow label={`Fitted to the ${GUNS[kind].name.toLowerCase()}`} quiet={short} options={fitsFor(kind)} value={fit} onChange={(id) => onKit(kit.map((one, i) => (i === side ? { ...one, fit: id } : one)))} />
        </div>
        {place && !tall && !short ? <div className="st-well st-dark-line"><p><b>{place}</b></p><p>is where you’re going.</p><Unkept /></div> : null}
        <Fuse label={go} main mainRef={mainRef} onClick={() => leave("out", onGo)} />
      </Cabinet>
    </section>
  );
}
