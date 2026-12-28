const PADS = [["shoot", "Shoot"], ["aim", "Aim"], ["Space", "Jump"], ["KeyC", "Down"], ["KeyQ", "Swap"], ["KeyR", "Reload"], ["KeyE", "Use"], ["KeyF", "Torch"]];

/** For a phone: a stick for the left thumb, and everything else for the right. Looking round is a drag on the picture. */
export default function Thumbs({ hands, crouch }) {
  const { aiming, knob, stickProps, padProps } = hands;
  const on = { aim: aiming, KeyC: crouch };
  return (
    <>
      <div aria-hidden="true" {...stickProps} className="st-blackout-stick"><i ref={knob} /></div>
      <div className="st-blackout-pads">
        {PADS.map(([what, words]) => (
          <button key={what} type="button" tabIndex={-1} {...padProps(what)} className={`st-button ${what === "shoot" ? "st-button-primary" : ""} ${on[what] ? "st-on" : ""}`}>{words}</button>
        ))}
      </div>
    </>
  );
}
