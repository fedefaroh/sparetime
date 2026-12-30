import { useEffect, useRef, useState } from "react";
import Cabinet from "@/components/sparetime/blackout/Cabinet";
import Dark from "@/components/sparetime/blackout/Dark";
import { Fuse, Unkept } from "@/components/sparetime/blackout/FuseBoard";
import { useFreshKeys } from "@/components/sparetime/game/useFreshKeys";
import { useEscape } from "@/components/sparetime/sportsground/useYard";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useSize } from "@/hooks/use-size";
import { useFalcon } from "@/hooks/useFalcon";
import { DOT, drawStrap } from "@/lib/falcon-sky";
import { readStoredString, writeStoredString } from "@/lib/storage";

const HIGH_SCORE_KEY = "sparetime.falcon.high-score";
function readBest() {
  const value = Number.parseInt(readStoredString(HIGH_SCORE_KEY) ?? "0", 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

const gaps = (n) => (n === 1 ? "1 gap" : `${n} gaps`);

/** The valley, and the strap under it. The strap never changes shape: the way out on the left, what's happening in the middle, and the one thing to do on the right. */
function Flight({ best, onBest, onLeave }) {
  const { reduceMotion } = useSparetime();
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const size = useSize(boxRef);
  const [w, h] = size ? [Math.ceil(size.width / DOT), Math.ceil(size.height / DOT)] : [0, 0];
  const { phase, score, result, start, press, pause, carryOn, back, light } = useFalcon({ w, h, canvasRef, still: reduceMotion, best, onBest });
  const flying = phase === "playing" || phase === "waiting";
  const busy = flying || phase === "launch" || phase === "fallen";
  const { mainRef, keyProps } = useFreshKeys(busy ? "flying" : phase);
  const [down, setDown] = useState(false);
  useEscape(phase === "perch" ? onLeave : phase === "paused" ? back : pause);

  // In the air, Space and Up beat its wings wherever the focus is.
  useEffect(() => {
    if (!busy) return undefined;
    const mine = (event) => (event.code === "Space" || event.key === "ArrowUp") && !event.metaKey && !event.ctrlKey && !event.altKey;
    const onKeyDown = (event) => {
      if (!mine(event)) return;
      event.preventDefault();
      if (event.repeat) return;
      setDown(true);
      press();
    };
    const onKeyUp = (event) => {
      setDown(false);
      if (mine(event)) event.preventDefault(); // or some browsers would press the button as it lifts
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      setDown(false);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [busy, press]);

  const [title, line] =
    phase === "perch" ? (result ? [gaps(result.score), result.isBest ? "Your best flight yet." : "It’s come back to you."] : ["Let it go", "Each press beats its wings. Fly it through the gaps."])
    : phase === "paused" ? ["Stopped", `${gaps(score)} so far.`]
    : [score, phase === "waiting" ? "Flap when you’re ready" : score === 1 ? "gap" : "gaps"];
  const leave = phase === "perch" ? ["Home", onLeave] : phase === "paused" ? ["Back", back] : ["Stop", pause];
  return (
    <section aria-label="Falcon" className="st-hall" onPointerDown={light} onKeyDown={light} {...(busy ? {} : keyProps)}>
      <div ref={boxRef} className="st-hall-picture st-falcon-picture" onPointerDown={(event) => { event.preventDefault(); if (event.button === 0) (phase === "perch" ? start : press)(); }}>
        {w && h ? <canvas ref={canvasRef} width={w} height={h} style={{ width: w * DOT, height: h * DOT }} aria-hidden="true" /> : null}
      </div>
      <Cabinet paint={drawStrap} className="st-girder st-strap">
        <Fuse label={leave[0]} onClick={leave[1]} disabled={phase === "fallen"} />
        <div className="st-well st-strap-words" data-count={busy ? "true" : undefined}>
          <p role={busy ? undefined : "status"}><b>{title}</b> <span>{line}</span></p>
          {best ? <p className="st-strap-best"><span>Best</span> <b>{best}</b></p> : null}
          <Unkept />
        </div>
        {busy ? (
          <button
            ref={mainRef} type="button" className="st-hand st-fuse st-fuse-main st-strap-flap" data-down={down ? "true" : undefined}
            onPointerDown={(event) => { event.preventDefault(); if (event.button === 0) press(); }} onClick={(event) => event.detail === 0 && press()} onContextMenu={(event) => event.preventDefault()}
          >
            <span>Flap</span><kbd className="st-cap">Space</kbd>
          </button>
        ) : <Fuse main mainRef={mainRef} label={phase === "paused" ? "Carry on" : result ? "Fly again" : "Fly"} onClick={phase === "paused" ? carryOn : start} />}
      </Cabinet>
    </section>
  );
}

/** Falcon: it wakes on your glove, you let it go, and it flies down the valley for as long as you can keep it off the rocks. */
export default function FalconProgram() {
  const closeProgram = useCloseProgram();
  const [best, setBest] = useState(readBest);
  const [saved, setSaved] = useState(true);
  const keep = (score) => {
    setBest(score);
    setSaved(writeStoredString(HIGH_SCORE_KEY, String(score)));
  };
  return <Dark name="Falcon" unkept={!saved}><Flight best={best} onBest={keep} onLeave={closeProgram} /></Dark>;
}
