import Cabinet from "@/components/sparetime/blackout/Cabinet";
import { useYard } from "@/components/sparetime/sportsground/useYard";

const PADS = [["KeyF", "Torch"], ["KeyE", "Use"], ["KeyR", "Reload"], ["KeyQ", "Swap"], ["KeyC", "Down"], ["aim", "Aim"], ["Space", "Jump"], ["shoot", "Shoot"]];

/** For a phone: a stick for the left thumb, and everything else for the right. Looking round is a drag on the picture. */
export default function Thumbs({ hands, crouch, throws }) {
  const Board = useYard().tall ? Cabinet : "div"; // under the picture it's the fuse board, and over it there's nothing behind
  const { aiming, knob, stickProps, padProps } = hands;
  const on = { aim: aiming, KeyC: crouch };
  return (
    <Board className="st-blackout-thumbs">
      <div className="st-blackout-left">
        {throws ? <button type="button" tabIndex={-1} {...padProps("KeyG")} className="st-pad">Throw</button> : null}
        <div aria-hidden="true" {...stickProps} className="st-blackout-stick"><i ref={knob} /></div>
      </div>
      <div className="st-blackout-pads">
        {PADS.map(([what, words]) => <button key={what} type="button" tabIndex={-1} {...padProps(what)} className="st-pad" data-pad={what} data-on={on[what] ? "true" : undefined}>{words}</button>)}
      </div>
    </Board>
  );
}
