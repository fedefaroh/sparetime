/** Everything you can do. `rows` is [[key, what it does], …], and one with no key is a heading. */
export function Manual({ touching, rows }) {
  return (
    <dl className="st-sport-manual">
      {rows.map(([key, does]) => (key === null ? <div key={does} className="st-sport-part"><dt>{does}</dt></div> : (
        <div key={`${key}${does}`}><dt>{touching ? <b>{key}</b> : <kbd>{key}</kbd>}</dt><dd>{does}</dd></div>
      )))}
    </dl>
  );
}

/** The boards along the touchline, each with a key and what it does at this moment. */
export function KeyBar({ down, arrows = "Run", fast, pass, shoot, want = [], onPause }) {
  const running = ["up", "down", "left", "right"].some((way) => down.has(way));
  return (
    <ul aria-label="Keys" className="st-sport-keys">
      {[["arrows", "Arrows", arrows], ["fast", "Space", fast], ["pass", "A", pass], ["shoot", "S", shoot]].map(([id, key, does]) => (
        <li key={id} className={`${(id === "arrows" ? running : down.has(id)) ? "st-sport-down" : ""} ${want.includes(id) ? "st-sport-want" : ""}`}><kbd>{key}</kbd><span>{does}</span></li>
      ))}
      <li><button type="button" onClick={onPause} className="st-hand"><kbd>P</kbd><span>Pause</span></button></li>
    </ul>
  );
}

/** For a phone: a stick for the left thumb, and three buttons for the right. */
export function Thumbs({ hands, fast, pass, shoot, want = [], onPause }) {
  const { down, knob, stickProps, padProps } = hands;
  return (
    <>
      <div aria-hidden="true" {...stickProps} className={`st-sport-stick ${want.includes("arrows") ? "st-sport-want" : ""}`}><i ref={knob} /></div>
      <div className="st-sport-pads">
        {[["fast", fast], ["pass", pass], ["shoot", shoot]].map(([what, words]) => (
          <button key={what} type="button" tabIndex={-1} {...padProps(what)} className={`st-sport-pad st-sport-pad-${what} ${down.has(what) ? "st-sport-down" : ""} ${want.includes(what) ? "st-sport-want" : ""}`}>{words}</button>
        ))}
      </div>
      <button type="button" onClick={onPause} className="st-hand st-sport-pause">Pause</button>
    </>
  );
}
