import { useRef, useState } from "react";
import Cut from "@/components/sparetime/home/Cut";
import Crank from "@/components/sparetime/music-box/Crank";
import Paper from "@/components/sparetime/music-box/Paper";
import { useComb } from "@/components/sparetime/music-box/useComb";
import { useSweep } from "@/components/sparetime/music-box/useSweep";
import { BARS, NAME_LENGTH, NOTES, PACES, TEETH, barSteps, copyBar, fillBar, punch, setBars, stepsOf, toothName } from "@/lib/music-box";
import { isLidStrip } from "@/lib/music-box-saved";
import { patchSound, pluckSound, punchSound } from "@/lib/music-box-sounds";
import { isHeard } from "@/lib/system-sounds";

const HIGH_FIRST = Array.from({ length: TEETH }, (_, row) => TEETH - 1 - row);
const FAR = 5; // how far, in CSS pixels, a mouse moves before it's pulling the paper

/** One strip in the box: the comb, the paper, the crank, and the tools for the paper. `turning` is what the lid shows of it. */
export default function Works({ plan, place, strip, pace, joined, still, full, turning, onStrip, onPace, onJoined, onCopy, onThrow }) {
  const { play: at, scale, wide } = plan, locked = isLidStrip(strip), size = barSteps(strip);
  const combRef = useRef(null), dragged = useRef(false);
  const [bar, setBar] = useState(null);
  const [held, setHeld] = useState(null); // a copied bar
  const [before, setBefore] = useState([]); // for Undo
  const [stop, setStop] = useState(7);
  const [asking, setAsking] = useState(false);
  const [said, setSaid] = useState(null);
  const flick = (tooth, after = 0) => {
    turning.ring(tooth, performance.now() / 1000, after);
    if (still) return;
    combRef.current?.querySelector(`[data-tooth="${tooth}"]`)?.animate([{ transform: "scaleX(0.84)", background: "#f7f7f7" }, { transform: "none" }], { duration: 260, delay: after * 1000, easing: "ease-out" });
  };
  const comb = useComb({ strip, pace, joined, still, stepWidth: at.step * scale, onPluck: flick, onGo: (steps) => turning.go(steps), onPlace: (to) => turning.moveTo(to) });
  const sweep = useSweep((tooth, after) => { pluckSound(tooth, after); flick(tooth, after); });
  const off = (yes) => (yes ? true : undefined);

  const change = (next) => {
    if (next === strip) return;
    setBefore([...before.slice(-99), strip]);
    onStrip(next);
  };
  const choose = (next) => { setBar(next); setSaid(null); setAsking(false); };
  const press = (event) => {
    const one = event.target.closest("[data-hole]");
    if (!one || dragged.current) return;
    const hole = Number(one.dataset.hole);
    setStop(hole);
    setSaid(null);
    if (locked) {
      pluckSound(hole % TEETH);
      flick(hole % TEETH);
      setSaid("This one came with the box. Copy it, and the copy’s yours to punch.");
      return;
    }
    if (strip.holes.includes(hole)) patchSound();
    else {
      punchSound();
      if (!comb.playing) { pluckSound(hole % TEETH, 0.03); flick(hole % TEETH, 0.03); }
    }
    change(punch(strip, hole));
  };
  const steer = (event) => {
    const by = { ArrowLeft: -TEETH, ArrowRight: TEETH, ArrowUp: 1, ArrowDown: -1 }[event.key];
    const from = event.target.dataset?.hole;
    if (!by || from === undefined) return;
    event.preventDefault();
    const to = Number(from) + by;
    if (to < 0 || to >= stepsOf(strip) * TEETH || (Math.abs(by) === 1 && Math.floor(to / TEETH) !== Math.floor(from / TEETH))) return;
    comb.stop();
    setStop(to);
    event.currentTarget.querySelector(`[data-hole="${to}"]`).focus();
  };
  /** A mouse pulls the paper along. A finger does already. */
  const pull = (event) => {
    dragged.current = false;
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const run = event.currentTarget, x = event.clientX, from = run.scrollLeft;
    const follow = (e) => {
      if (!dragged.current && Math.abs(e.clientX - x) < FAR) return;
      if (!dragged.current) comb.stop();
      dragged.current = true;
      run.scrollLeft = from - (e.clientX - x);
    };
    const drop = () => {
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
    };
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
  };
  const undo = () => {
    if (!before.length) return;
    const last = before[before.length - 1];
    setBefore(before.slice(0, -1));
    setSaid(null);
    onStrip({ ...last, name: strip.name });
    if (bar !== null && bar >= last.bars) setBar(null);
  };
  const paper = (by) => {
    const next = setBars(strip, strip.bars + by);
    if (next.bars === strip.bars) return;
    comb.back();
    if (bar >= next.bars) setBar(null);
    if (Math.floor(stop / TEETH) >= stepsOf(next)) setStop(7);
    setSaid(`${next.bars} bars now.`);
    change(next);
  };
  const copied = () => { setHeld({ bar, holes: copyBar(strip, bar) }); setSaid(`Bar ${bar + 1} is copied. Press another bar’s number, then Paste.`); };

  const words = asking ? "Throw this strip away? It can’t be brought back."
    : said ?? (bar !== null ? `Bar ${bar + 1}. ${locked ? "Play from it, or press its number again to let it go." : "Copy it, clear it, or play from it."}`
      : !isHeard("apps") ? "Sound for apps is off in Settings, so the box turns without playing."
        : locked ? `${strip.by}. Turn the crank, or press Play.`
          : strip.holes.length ? "Turn the crank, or press Play. A bar’s number lets you copy it." : "Press the paper to punch a hole. High notes are at the top.");
  const key = (label, press_, more = {}) => <button key={label} type="button" onClick={press_} {...more} className="st-hand st-button">{label}</button>;
  const run = at.run;

  return (
    <div className="st-works" style={{ "--step": `${at.step * scale}px`, "--row": `${at.row * scale}px`, "--bar": `${at.bar * scale}px` }}>
      <div ref={combRef} role="group" aria-label="The comb" className="st-comb" style={place(at.teeth)} {...sweep}>
        {HIGH_FIRST.map((tooth) => <button key={tooth} type="button" data-tooth={tooth} aria-label={`Hear ${toothName(tooth)}`} className="st-hand st-tooth" style={{ marginRight: `${((TEETH - 1 - tooth) / TEETH) * at.comb * scale * 0.3}px` }}>{NOTES[tooth]}</button>)}
      </div>
      <div ref={comb.paperRef} role="group" aria-label={`The paper, ${strip.bars} bars`} className="st-paper-run" style={place(run)} onScroll={comb.pulled} onPointerDown={pull} onWheel={(event) => (event.deltaX ? comb.stop() : null)} onTouchMove={comb.stop} onClickCapture={(event) => { if (dragged.current) event.stopPropagation(); }} onClick={press} onKeyDown={steer}>
        <div className="st-paper-strip">
          <Paper strip={strip} bar={bar} onBar={choose} stop={stop} locked={locked} />
          <div style={{ flex: "none", width: run.w * scale }} />
        </div>
      </div>
      <div className="st-works-says" style={place(at.says)}>
        {locked ? <h2><Cut room={plan.shape === "low" ? undefined : at.says.w * scale - 4}>{strip.name}</Cut></h2> : <input aria-label="Name" value={strip.name} maxLength={NAME_LENGTH} placeholder="Give it a name" onChange={(event) => onStrip({ ...strip, name: event.target.value })} />}
        <p role="status">{words}</p>
      </div>
      <Crank crankRef={comb.crankRef} size={at.crank.w} scale={scale} steps={size} onTurn={comb.turn} style={place(at.crank)} />
      <div className="st-bench-keys" data-fill style={place(at.lines[0])}>
        {key(comb.playing ? "Stop" : "Play", () => { setSaid(null); if (comb.playing) comb.stop(); else comb.play(); }, { "data-ready": "" })}
        {key("To the start", () => { setSaid(null); comb.back(); })}
        {key(wide ? "Join the ends" : "Join ends", () => onJoined(!joined), { "aria-pressed": joined })}
      </div>
      {bar === null ? (
        <div role="group" aria-label="How fast Play turns" className="st-bench-keys" data-fill style={place(at.lines[1])}>
          {PACES.map(([id, label]) => key(label, () => onPace(id), { "aria-pressed": pace === id }))}
        </div>
      ) : (
        <div role="group" aria-label={`Bar ${bar + 1}`} className="st-bench-keys" data-fill style={place(at.lines[1])}>
          {key("From here", () => comb.play(bar * size - 0.5))}
          {locked ? null : key("Copy", copied)}
          {locked ? null : key(held ? `Paste ${held.bar + 1}` : "Paste", () => { if (held) { change(fillBar(strip, bar, held.holes)); setSaid(`Bar ${held.bar + 1} is on bar ${bar + 1} now.`); } }, { "aria-disabled": off(!held) })}
          {locked ? null : key("Clear", () => { if (copyBar(strip, bar).length) { change(fillBar(strip, bar, [])); setSaid(`Bar ${bar + 1} is clear.`); } }, { "aria-disabled": off(!copyBar(strip, bar).length) })}
        </div>
      )}
      <div className="st-bench-keys" data-fill style={place(at.lines[2])}>
        {locked ? key(full ? "Your drawer’s full" : "Copy it to punch", () => !full && onCopy(), { "aria-disabled": off(full) }) : asking ? (
          <>
            {key("Throw it away", onThrow)}
            {key("Keep it", () => setAsking(false), { autoFocus: true, "data-ready": "" })}
          </>
        ) : (
          <>
            {key("Undo", undo, { "aria-disabled": off(!before.length) })}
            {key(wide ? "Cut 2 bars" : "Cut 2", () => paper(-BARS.by), { "aria-label": "Cut two bars", "aria-disabled": off(strip.bars <= BARS.least) })}
            {key(wide ? "Add 2 bars" : "Add 2", () => paper(BARS.by), { "aria-label": "Add two bars", "aria-disabled": off(strip.bars >= BARS.most) })}
            {key(wide ? "Throw away" : "Bin it", () => { setAsking(true); setBar(null); }, { "aria-label": "Throw away" })}
          </>
        )}
      </div>
      <p className="sr-only">On a keyboard, the arrow keys move about the paper and Space punches.</p>
    </div>
  );
}
