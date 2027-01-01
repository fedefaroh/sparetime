import ViewButton from "@/components/sparetime/nightdrive/View";
import { roadOf } from "@/lib/night-drive-maker";
import { ROADS } from "@/lib/night-drive-roads";
import { ownOf, sameOwn } from "@/lib/night-drive-table";
import { quickestOn, timeText } from "@/lib/night-drive-saved";

const shortly = (name) => name.replace(/^The (.)/, (_, letter) => letter.toUpperCase());

/** The seven roads, each as it looks tonight and the straight one twice as wide, with `value` the one that's chosen. With `timed`, your best there too. */
export default function RoadGrid({ drives, car, timed = false, value = drives.road, onChange }) {
  const { time, weather } = drives;
  return (
    <div role="group" aria-label="Road" className="st-night-row">
      {ROADS.map(({ id, name, endless }) => {
        const quickest = timed ? quickestOn(drives, id) : null;
        return <ViewButton key={id} view={{ road: id, time, weather, car, across: endless }} name={shortly(name)} lines={[quickest && `Your best ${timeText(quickest.time)}`]} pressed={id === value} onClick={() => onChange(id)} />;
      })}
    </div>
  );
}

/** Your own roads, the same way. `roads` are the saved ones and `value` the one Just Drive goes to, or null. */
export function OwnRoads({ roads, value, time, weather, car, onChange }) {
  return (
    <div role="group" aria-label="From your Road Maker" className="st-night-row">
      {roads.map((one) => {
        const { id } = roadOf(one);
        return <ViewButton key={one.id} view={{ road: id, time, weather, car }} name={one.name} pressed={Boolean(value) && sameOwn(ownOf(one), value)} onClick={() => onChange(ownOf(one))} />;
      })}
    </div>
  );
}
