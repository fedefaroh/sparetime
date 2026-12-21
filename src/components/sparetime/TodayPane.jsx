import HomePane from "@/components/sparetime/HomePane";
import { useMinute } from "@/hooks/useMinute";
import { shortTime, weekdayDate } from "@/lib/clock-format";

/** Today: the time large in pixel letters, the weekday and date under it. Rendered only after mount. */
export default function TodayPane() {
  const now = useMinute();
  return (
    <HomePane title="Today" className="st-area-today" bodyClassName="px-3 py-4 sm:px-4">
      {now ? (
        <>
          <p className="font-display text-5xl leading-none tabular-nums sm:text-6xl">{shortTime(now)}</p>
          <p className="mt-3 text-sm">{weekdayDate(now)}</p>
        </>
      ) : null}
    </HomePane>
  );
}