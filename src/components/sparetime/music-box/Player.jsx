import { useRef, useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import Crank from "@/components/sparetime/music-box/Crank";
import Paper from "@/components/sparetime/music-box/Paper";
import { useComb } from "@/components/sparetime/music-box/useComb";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { BARS, NAME_LENGTH, NOTES, PACES, TEETH, barSteps, copyBar, fillBar, punch, setBars, stepsOf, toothName } from "@/lib/music-box";
import { isLidStrip, titleOf } from "@/lib/music-box-saved";
import { patchSound, pluckSound, punchSound } from "@/lib/music-box-sounds";
import { isHeard } from "@/lib/system-sounds";

const HIGH_FIRST = Array.from({ length: TEETH }, (_, row) => TEETH - 1 - row);
const RULES = ["The paper goes along under the comb from right to left. When a hole reaches the comb, that tooth sounds.", "Press the paper to punch a hole, and press a hole to patch it. High notes are at the top. Press a tooth to hear it.", "Turn the crank as fast or as slow as you like: one turn is one bar. Or press Play and it turns by itself.", "Press a bar’s number to copy it, clear it, or play from there.", "On a keyboard, the arrow keys move about the paper and Space punches."];

/** One strip in the box: the comb, the paper, the crank, and the tools for the paper. */
export default function Player({ strip, pace, joined, onStrip, onPace, onJoined, onCopy, onThrow, onBack }) {
  const { reduceMotion } = useSparetime();
  const locked = isLidStrip(strip);
  const combRef = useRef(null);
  const [bar, setBar] = useState(null);
  const [held, setHeld] = useState(null); // a copied bar
  const [before, setBefore] = useState([]); // for Undo
  const [stop, setStop] = useState(7);
  const [asking, setAsking] = useState(false);
  const flick = (tooth, after) => {
    if (reduceMotion) return;
    const one = combRef.current?.querySelector(`[data-tooth="${tooth}"]`);
    one?.animate([{ transform: "scaleX(0.86)", background: "#f3f3f3" }, { transform: "none" }], { duration: 260, delay: after * 1000, easing: "ease-out" });
  };
  const comb = useComb({ strip, pace, joined, still: reduceMotion, onPluck: flick });
  const size = barSteps(strip);
  const off = (yes) => (yes ? true : undefined);

  const change = (next) => {
    if (next === strip) return;
    setBefore([...before.slice(-99), strip]);
    onStrip(next);
  };
  const press = (event) => {
    const one = event.target.closest("[data-hole]");
    if (!one) return;
    const hole = Number(one.dataset.hole);
    setStop(hole);
    if (locked) {
      pluckSound(hole % TEETH);
      return;
    }
    if (strip.holes.includes(hole)) patchSound();
    else {
      punchSound();
      if (!comb.playing) pluckSound(hole % TEETH, 0.03);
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
  const undo = () => {
    if (!before.length) return;
    setBefore(before.slice(0, -1));
    onStrip({ ...before[before.length - 1], name: strip.name });
    if (bar !== null && bar >= before[before.length - 1].bars) setBar(null);
  };
  const paper = (by) => {
    const next = setBars(strip, strip.bars + by);
    if (next.bars === strip.bars) return;
    comb.back();
    if (bar >= next.bars) setBar(null);
    if (Math.floor(stop / TEETH) >= stepsOf(next)) setStop(7);
    change(next);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <button type="button" onClick={onBack} className="st-hand st-button st-button-quiet -ml-2.5">← The strips</button>
        {locked ? (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-[1.375rem] leading-tight">{strip.name}</h3>
              <p className="text-[15px] text-[var(--st-ink-soft)]">{`${strip.by}.`}</p>
            </div>
            <button type="button" onClick={onCopy} className="st-hand st-button">Copy it to punch</button>
          </div>
        ) : (
          <label className="block max-w-[26rem] text-[15px]">
            <span className="font-semibold">Name</span>
            <input value={strip.name} maxLength={NAME_LENGTH} placeholder="Strip without a name" onChange={(event) => onStrip({ ...strip, name: event.target.value })} className="mt-1 block min-h-[var(--st-touch)] w-full border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-3 text-[16px]" />
          </label>
        )}
      </div>
      {isHeard("apps") ? null : <p role="status" className="text-[15px]">Sound for apps is off in Settings, so the box turns without playing.</p>}
      <div className="st-music">
        <div ref={combRef} role="group" aria-label="The comb" className="st-comb">
          <span />
          {HIGH_FIRST.map((tooth) => (
            <button key={tooth} type="button" data-tooth={tooth} aria-label={`Hear ${toothName(tooth)}`} onClick={() => { pluckSound(tooth); flick(tooth, 0); }} className="st-hand st-tooth" style={{ marginRight: `${(TEETH - 1 - tooth) * 1.2}px` }}>{NOTES[tooth]}</button>
          ))}
        </div>
        <div ref={comb.paperRef} role="group" aria-label={`The paper, ${strip.bars} bars`} className="st-paper-run" onScroll={comb.pulled} onPointerDown={(event) => event.target === event.currentTarget && comb.stop()} onWheel={(event) => (event.deltaX ? comb.stop() : null)} onTouchMove={comb.stop} onClick={press} onKeyDown={steer}>
          <div className="st-paper-strip">
            <Paper strip={strip} bar={bar} onBar={setBar} stop={stop} locked={locked} />
            <div className="st-paper-end" />
          </div>
        </div>
      </div>
      {bar === null ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-1 text-[15px] font-semibold">{`Bar ${bar + 1}`}</p>
          <button type="button" onClick={() => comb.play(bar * size - 0.5)} className="st-hand st-button">Play from here</button>
          {locked ? null : (
            <>
              <button type="button" onClick={() => setHeld({ bar, holes: copyBar(strip, bar) })} className="st-hand st-button">Copy</button>
              <button type="button" aria-disabled={off(!held)} onClick={() => held && change(fillBar(strip, bar, held.holes))} className="st-hand st-button">{held ? `Paste bar ${held.bar + 1}` : "Paste"}</button>
              <button type="button" aria-disabled={off(!copyBar(strip, bar).length)} onClick={() => copyBar(strip, bar).length && change(fillBar(strip, bar, []))} className="st-hand st-button">Clear</button>
            </>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <Crank crankRef={comb.crankRef} steps={size} onTurn={comb.turn} />
        <div className="min-w-0 flex-1 basis-[17rem] space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => (comb.playing ? comb.stop() : comb.play())} className="st-hand st-button st-button-primary min-w-[5.5rem]">{comb.playing ? "Stop" : "Play"}</button>
            <button type="button" onClick={comb.back} className="st-hand st-button">Back to the start</button>
            <button type="button" aria-pressed={joined} onClick={() => onJoined(!joined)} className={`st-hand st-button ${joined ? "st-on" : ""}`}>Join the ends</button>
          </div>
          <Choice label="How fast Play turns" options={PACES.map(([id, label]) => [id, label])} value={pace} onChange={onPace} />
        </div>
      </div>
      {locked ? null : (
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--st-line)] pt-4">
          <button type="button" aria-disabled={off(!before.length)} onClick={undo} className="st-hand st-button">Undo</button>
          <button type="button" aria-disabled={off(strip.bars <= BARS.least)} onClick={() => paper(-BARS.by)} className="st-hand st-button">Cut two bars</button>
          <button type="button" aria-disabled={off(strip.bars >= BARS.most)} onClick={() => paper(BARS.by)} className="st-hand st-button">Add two bars</button>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {asking ? (
              <>
                <p role="status" className="text-[15px]">{`Throw away ${strip.name.trim() ? titleOf(strip) : "this strip"}? It can’t be brought back.`}</p>
                <button type="button" onClick={onThrow} className="st-hand st-button">Throw it away</button>
                <button type="button" autoFocus onClick={() => setAsking(false)} className="st-hand st-button st-button-primary">Keep it</button>
              </>
            ) : <button type="button" onClick={() => setAsking(true)} className="st-hand st-button st-button-quiet">Throw away</button>}
          </div>
        </div>
      )}
      <details className="text-[15px]">
        <summary className="st-hand flex min-h-[var(--st-touch)] w-fit cursor-pointer items-center font-semibold underline underline-offset-4">How it works</summary>
        <div className="space-y-2 pb-2">{RULES.map((text) => <p key={text}>{text}</p>)}</div>
      </details>
    </div>
  );
}
