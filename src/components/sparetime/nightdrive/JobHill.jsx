import { middleOf } from "@/lib/night-drive-jobs";
import { SEG, findRoad } from "@/lib/night-drive-roads";

const [WIDE, TALL, FOOT, RISE, POINTS] = [600, 46, 38, 28, 120];

/** A job's way from the side, with a dot for each place on it. The list under it says the same in words. */
export default function JobHill({ job, Dot }) {
  const road = findRoad(job.road);
  const long = middleOf(job.calls.at(-1)) - job.from;
  const spread = Math.max(20, road.high - road.low);
  const y = (metres) => FOOT - ((road.height[Math.floor((metres % road.length) / SEG)] - road.low) / spread) * RISE;
  const line = Array.from({ length: POINTS + 1 }, (_, i) => `${((i / POINTS) * WIDE).toFixed(1)},${y(job.from + (long * i) / POINTS).toFixed(1)}`).join(" ");
  return (
    <div aria-hidden="true" className="st-night-hill">
      <svg viewBox={`0 0 ${WIDE} ${TALL}`} preserveAspectRatio="none">
        <polyline fill="none" stroke="var(--st-border-strong)" strokeWidth="2" vectorEffect="non-scaling-stroke" points={line} />
      </svg>
      {job.calls.map((call) => {
        const at = middleOf(call);
        return <Dot key={call.name} call={call} style={{ left: `${(((at - job.from) / long) * 100).toFixed(1)}%`, top: y(at) }} />;
      })}
    </div>
  );
}
