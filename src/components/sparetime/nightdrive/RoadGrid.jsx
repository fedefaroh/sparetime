import ViewButton from "@/components/sparetime/nightdrive/View";
import { ROADS } from "@/lib/night-drive-roads";
import { quickestOn, timeText } from "@/lib/night-drive-saved";

/** The six roads, each as it looks tonight. With `timed`, your best there too. */
export default function RoadGrid({ drives, car, timed = false, onChange }) {
  const { road, time, weather } = drives;
  return (
    <div role="group" aria-label="Road" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {ROADS.map(({ id, name, kind, length }) => {
        const quickest = timed ? quickestOn(drives, id) : null;
        return <ViewButton key={id} view={{ road: id, time, weather, car }} name={name} lines={[kind, `${(length / 1609.3).toFixed(1)} miles${quickest ? `. Your best ${timeText(quickest.time)}` : ""}`]} pressed={id === road} onClick={() => onChange(id)} />;
      })}
    </div>
  );
}
