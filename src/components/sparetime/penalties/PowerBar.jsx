/** The charge. The shaded part reaches the goal, and rises higher the further along it you let go. */
export default function PowerBar({ power, lo, hi }) {
  return (
    <div>
      <div role="progressbar" aria-label="Kick power" aria-valuemin={0} aria-valuemax={100} aria-valuenow={power} className="st-sport-power">
        <i aria-hidden="true" style={{ left: `${lo * 100}%`, right: `${100 - hi * 100}%` }} />
        <b aria-hidden="true" style={{ width: `${power}%` }} />
      </div>
      <div aria-hidden="true" className="st-sport-marks">
        <span style={{ left: 0 }}>Short</span>
        <span style={{ left: `${lo * 100}%` }}>Low</span>
        <span style={{ right: `${100 - hi * 100}%` }}>High</span>
      </div>
    </div>
  );
}
