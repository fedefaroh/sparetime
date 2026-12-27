import { useState } from "react";
import Choice from "@/components/sparetime/game/Choice";
import { CarBars, CarGrid } from "@/components/sparetime/nightdrive/CarGrid";
import Ready, { TrayTop } from "@/components/sparetime/nightdrive/Ready";
import RoadGrid from "@/components/sparetime/nightdrive/RoadGrid";
import { SkyChoices } from "@/components/sparetime/nightdrive/SkyChoices";
import { carOf } from "@/lib/night-drive";
import { PACERS } from "@/lib/night-drive-pace";
import { findRoad, milesRound } from "@/lib/night-drive-roads";
import { bestOf, timeText } from "@/lib/night-drive-saved";
import { skyName } from "@/lib/night-drive-sky";

/** Night Shift, which until its jobs arrive is once round against the clock, in one of the six. `company` is who's beside you. */
export default function NightShift({ drives, company, hasGhost, hasTimes, news, onChange, onTimes, onBack, onDrive }) {
  const { road: roadId, time, weather, car: carId } = drives;
  const [open, setOpen] = useState(null);
  const road = findRoad(roadId);
  const car = carOf(carId);
  const best = bestOf(drives, roadId, carId, weather);
  const pacer = PACERS.find(({ id }) => id === company);
  const cells = [
    ["car", "Car", car.name], ["road", "Road", road.name], ["sky", "Sky", skyName(time, weather)],
    ["beside", "Beside you", pacer?.name ?? (company === "best" ? "Your best" : "Nobody")],
  ];
  return (
    <Ready
      title="Night Shift"
      picture={{ car: carId, road: open === "car" ? null : roadId, time, weather }}
      cells={cells}
      open={open}
      onOpen={setOpen}
      news={news}
      right={hasTimes ? (
        <>
          {best ? <p className="st-night-aside text-[15px] tabular-nums text-[var(--st-ink-soft)]">Your best here, {timeText(best.time)}</p> : null}
          <button type="button" onClick={onTimes} className="st-hand st-button">Your times</button>
        </>
      ) : null}
      onBack={onBack}
      onDrive={onDrive}
    >
      {open === "car" ? (
        <>
          <TrayTop says={<><b className="font-semibold">{car.name}.</b> {car.kind}.</>}><CarBars car={car} /></TrayTop>
          <CarGrid label="Car" value={carId} onChange={(id) => onChange({ car: id })} />
        </>
      ) : null}
      {open === "road" ? (
        <>
          <TrayTop says={<><b className="font-semibold">{road.name}.</b> {road.kind}. {milesRound(road)} miles round.</>} />
          <RoadGrid drives={drives} car={carId} timed onChange={(id) => onChange({ road: id })} />
        </>
      ) : null}
      {open === "sky" ? <SkyChoices time={time} weather={weather} onChange={onChange} /> : null}
      {open === "beside" ? (
        <>
          <Choice label="Who’s out there with you" options={[...(hasGhost ? [["best", "Your best"]] : []), ...PACERS.map(({ id, name }) => [id, name]), ["nobody", "Nobody"]]} value={company} onChange={(id) => onChange({ beside: id })} />
          <p className="text-[15px] text-[var(--st-ink-soft)]">
            {pacer ? "They drive the same car as you, on the same road, in the same weather." : company === "best" ? `The drive that set ${timeText(best.time)}, exactly as you drove it.` : "Just you and the clock."} {company === "nobody" ? "" : "You can see through them, and drive through them too."}
          </p>
        </>
      ) : null}
    </Ready>
  );
}
