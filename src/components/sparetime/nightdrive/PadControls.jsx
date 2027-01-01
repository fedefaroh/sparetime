import { useEffect, useRef } from "react";
import { usePadKind } from "@/components/sparetime/nightdrive/usePad";
import { padInHand, printedOn, readPad } from "@/lib/gamepad";

/** How to drive with a controller: the stick and the two triggers, which move as yours do, and what each button's for. `extras` are [key, what it does, button]. */
export default function PadControls({ extras }) {
  const kind = usePadKind();
  const [stick, brake, go] = [useRef(null), useRef(null), useRef(null)];
  useEffect(() => {
    let frame = null;
    const show = () => {
      frame = requestAnimationFrame(show);
      const pad = padInHand();
      if (!pad) return;
      const hands = readPad(pad);
      stick.current.style.transform = `translateX(${Math.round(hands.steer * 16)}px)`;
      brake.current.style.transform = `scaleY(${hands.brake})`;
      go.current.style.transform = `scaleY(${hands.gas})`;
    };
    show();
    return () => cancelAnimationFrame(frame);
  }, [stick, brake, go]);
  const name = (button) => printedOn(kind, button);
  return (
    <div className="st-night-pad">
      <dl className="st-night-pad-main">
        <div><dt><span aria-hidden="true" className="st-pad-trigger"><i ref={brake} /></span>{name("lt")}</dt><dd>Brake</dd></div>
        <div><dt><span aria-hidden="true" className="st-pad-stick"><i ref={stick} /></span>Left stick</dt><dd>Steer</dd></div>
        <div><dt><span aria-hidden="true" className="st-pad-trigger"><i ref={go} /></span>{name("rt")}</dt><dd>Go</dd></div>
      </dl>
      <dl className="st-night-keys-more">
        {[["", "Handbrake, for sharp bends", "a"], ...extras].map(([, what, button]) => <div key={button}><dt>{name(button)}</dt><dd>{what}</dd></div>)}
      </dl>
    </div>
  );
}
