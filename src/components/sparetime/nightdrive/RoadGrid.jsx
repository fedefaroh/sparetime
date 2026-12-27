import ViewButton from "@/components/sparetime/nightdrive/View";
import { roadOf } from "@/lib/night-drive-maker";
import { ROADS } from "@/lib/night-drive-roads";
import { ownOf, sameOwn } from "@/lib/night-drive-table";
import { quickestOn, timeText } from "@/lib/night-drive-saved";

/** The six roads, each as it looks tonight, with `value` the one that's chosen. With `timed`, your best there too. */
export default function RoadGrid({ drives, car, timed = false, value = drives.road, onChange }) {
  const { time, weather } = drives;
  return (
    <div role="group" aria-label="Road" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {ROADS.map(({ id, name, kind, length }) => {
        const quickest = timed ? quickestOn(drives, id) : null;
        return <ViewButton key={id} view={{ road: id, time, weather, car }} name={name} lines={[kind, `${(length / 1609.3).toFixed(1)} miles${quickest ? `. Your best ${timeText(quickest.time)}` : ""}`]} pressed={id === value} onClick={() => onChange(id)} />;
      })}
    </div>
  );
}

/** Your own roads, the same way. `roads` are the saved ones and `value` the one Just Drive goes to, or null. */
export function OwnRoads({ roads, value, time, weather, car, onChange }) {
  return (
    <div role="group" aria-label="From your Road Maker" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {roads.map((one) => {
        const { id, length } = roadOf(one);
        return <ViewButton key={one.id} view={{ road: id, time, weather, car }} name={one.name} lines={[`${(length / 1609.3).toFixed(1)} miles`]} pressed={Boolean(value) && sameOwn(ownOf(one), value)} onClick={() => onChange(ownOf(one))} />;
      })}
    </div>
  );
}
