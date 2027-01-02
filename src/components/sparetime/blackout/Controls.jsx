import { useEffect, useRef } from "react";
import Cabinet from "@/components/sparetime/blackout/Cabinet";
import { Fuse, FuseRow, Unkept } from "@/components/sparetime/blackout/FuseBoard";
import { usePadInHand } from "@/components/sparetime/game/usePad";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { padInHand, printedOn, readPad } from "@/lib/gamepad";
import { teamsLine } from "@/lib/blackout-teams";
import { PLACES } from "@/lib/blackout-valley";
import { AIM_BY, AIM_SPEEDS, SPEEDS } from "@/lib/blackout-saved";
import { BOARD, DEAD_WORTH, NO_MOUSE, PAD, THUMBS, WORTH, YARD_WORTH, worthOn } from "@/lib/blackout-words";

/** How quick something is, from half to twice as you'd hear it: even steps to the hand. */
function Dial({ label, value, limits, onChange }) {
  return (
    <label className="st-dial">
      <span>{label}</span>
      <b aria-hidden="true">{Math.round(value * 100)}%</b>
      <input type="range" min={Math.log2(limits.least)} max={Math.log2(limits.most)} step="any" value={Math.log2(value)} onChange={(event) => onChange(2 ** Number(event.target.value))} aria-valuetext={`${Math.round(value * 100)}%`} />
    </label>
  );
}

/** The controller in your hands, every button where it is. Press one and it lights. */
function PadKeys({ kind, yard }) {
  const boxRef = useRef(null);
  useEffect(() => {
    let frame = null;
    const keys = [...boxRef.current.children];
    const show = () => {
      frame = requestAnimationFrame(show);
      const pad = padInHand();
      if (!pad) return;
      const { down, stick, look } = readPad(pad);
      const on = { ls: Math.hypot(...stick) > 0.3, rs: Math.hypot(...look) > 0.3, st: down.has("start") };
      for (const key of keys) key.toggleAttribute("data-held", on[key.dataset.at] ?? down.has(key.dataset.at));
    };
    show();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div ref={boxRef} role="list" aria-label="Controller" className="st-pad-keys">
      {PAD.map(([button, does, at]) => <p key={at} role="listitem" className="st-key" data-does="true" data-at={at} style={{ gridArea: at }}><kbd>{printedOn(kind, button)}</kbd><span>{yard && at === "up" ? "Up for the guns" : does}</span></p>)}
    </div>
  );
}

/** What's worth knowing where it isn't the usual, and the line under it. */
const APART = {
  dead: [DEAD_WORTH, "Find rounds, keep them off you, and last until six."],
  yard: [YARD_WORTH, "Shoot at whatever you like. Nothing’s being counted."],
  everybody: [null, "Everybody’s after everybody. Be the last one up."],
};
const EITHER = [WORTH, "Play it as Last One Up, where nobody’s with anybody, or in Teams."];
const USUAL = [WORTH, "Find the way to the switch, keep out of the light, and put the power back on."];

/** The inside of the lid: every key where it is, the mouse beside it, how you like them, and what's worth knowing. `mode` is what you're about to play, or the place you were looking at, `place` is where you're playing it, and `over` is laid over a stopped night. */
export default function Controls({ all, mode, place, over = false, onSet, onBack }) {
  const { mainRef, keyProps } = useFreshKeys("controls");
  const pad = usePadInHand();
  const touching = !pad && window.matchMedia("(pointer: coarse)").matches;
  const [usual, line] = mode === "teams" ? [null, teamsLine(all.each, all.to)] : APART[mode] ?? (PLACES.some((one) => one.ways && one.id === mode) ? EITHER : USUAL);
  const worth = usual ?? worthOn(mode, place);
  const tips = touching || pad ? worth : [...worth, `Without a mouse: ${NO_MOUSE.map(([key, does]) => `${key} to ${does}`).join(", ")}.`];
  return (
    <section aria-label="How to Play" {...keyProps} className={`st-lid ${over ? "st-lid-over" : ""}`}>
      <div className="st-lid-scroll">
        <Cabinet edge={false} className="st-lid-in">
          <h2>How to Play</h2>
          {pad ? <PadKeys kind={pad} yard={mode === "yard"} /> : touching ? (
            <dl className="st-well st-thumb-keys">{THUMBS.map(([key, does]) => <div key={key}><dt>{key}</dt><dd>{does}</dd></div>)}</dl>
          ) : (
            <div className="st-desk">
              <div role="list" aria-label="Keys" className="st-keyboard">
                {BOARD.map((row, i) => (
                  <div key={i} role="presentation">
                    {row.map(([key, does, wide]) => <p key={key} role="listitem" className="st-key" data-does={does ? "true" : undefined} aria-hidden={does ? undefined : "true"} style={wide ? { flexGrow: wide } : undefined}><kbd>{key}</kbd><span>{does}</span></p>)}
                  </div>
                ))}
              </div>
              <div role="list" aria-label="Mouse" className="st-mouse">
                {[["Click", "Shoot"], ["Wheel", "Guns"], ["Right", "Aim"], ["Move", "Look round"]].map(([key, does]) => <p key={key} role="listitem" className="st-key" data-does="true" data-mouse="true"><kbd>{key}</kbd><span>{does}</span></p>)}
              </div>
            </div>
          )}
          <div className="st-dials">
            <Dial label={touching || pad ? "Turning" : "Mouse speed"} value={all.speed} limits={SPEEDS} onChange={(speed) => onSet({ speed })} />
            <Dial label="While aiming" value={all.aim} limits={AIM_SPEEDS} onChange={(aim) => onSet({ aim })} />
            {touching ? null : <FuseRow label={pad ? "Aiming" : "Right button"} options={AIM_BY} value={all.by} onChange={(by) => onSet({ by })} />}
          </div>
          <ul className="st-well st-worth">{tips.map((line) => <li key={line}>{line}</li>)}</ul>
        </Cabinet>
      </div>
      <Cabinet className="st-dark-bar st-lid-bar">
        <div className="st-dark-bar-ways"><Fuse label="Back" mainRef={mainRef} onClick={onBack} /></div>
        <div className="st-well st-dark-line"><p>{line}</p><Unkept /></div>
      </Cabinet>
    </section>
  );
}
