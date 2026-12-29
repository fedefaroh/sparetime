import { isStop, middleOf } from "@/lib/night-drive-jobs";
import { SEG, findRoad } from "@/lib/night-drive-roads";

const [WIDE, TALL, FOOT, RISE, POINTS] = [600, 42, 34, 26, 120];

/** A job's way from the side, drawn on its slip, with a number for each place on it. The list under it says the same in words. */
export default function JobHill({ job }) {
  const road = findRoad(job.road);
  const long = middleOf(job.calls.at(-1)) - job.from;
  const spread = Math.max(20, road.high - road.low);
  const y = (metres) => FOOT - ((road.height[Math.floor((metres % road.length) / SEG)] - road.low) / spread) * RISE;
  const line = Array.from({ length: POINTS + 1 }, (_, i) => `${((i / POINTS) * WIDE).toFixed(1)},${y(job.from + (long * i) / POINTS).toFixed(1)}`).join(" ");
  return (
    <div aria-hidden="true" className="st-night-hill">
      <svg viewBox={`0 0 ${WIDE} ${TALL}`} preserveAspectRatio="none">
        <polyline fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" points={line} />
      </svg>
      {job.calls.map((call, i) => {
        const at = middleOf(call);
        return <span key={call.name} className={`st-night-dot ${isStop(call) ? "st-night-dot-stop" : ""}`} style={{ left: `${(((at - job.from) / long) * 100).toFixed(1)}%`, top: y(at) }}>{i + 1}</span>;
      })}
    </div>
  );
}
