import { useEffect, useState } from "react";
import CarChoice from "@/components/sparetime/nightdrive/CarChoice";
import Drive from "@/components/sparetime/nightdrive/Drive";
import Front from "@/components/sparetime/nightdrive/Front";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { packDrive } from "@/lib/night-drive-ghost";
import { NIGHT_DRIVE_GHOSTS_KEY, NIGHT_DRIVE_KEY, addGhost, addTime, drivesText, findGhost, keepDrive, keptDrive, parseDrives } from "@/lib/night-drive-saved";
import { createTrip } from "@/lib/night-drive-trip";
import { readStoredString, writeStoredString } from "@/lib/storage";

const ROAD = "hill";
const readDrives = () => parseDrives(readStoredString(NIGHT_DRIVE_KEY));
const ghostOf = (drives, car) => {
  const best = drives.best[ROAD][car];
  return best ? findGhost(readStoredString(NIGHT_DRIVE_GHOSTS_KEY), ROAD, car, best.time) : null;
};

/** Night Drive. Being built: against the clock and Just Drive work, on the hill road, in any of six cars. */
export default function NightDriveProgram() {
  const closeProgram = useCloseProgram();
  const [drives, setDrives] = useState(readDrives);
  // The front, choosing a car (with a mode), or out on the road (with a trip).
  const [at, setAt] = useState(() => (keptDrive() ? { screen: "drive", mode: keptDrive().mode, trip: keptDrive(), resumed: true, number: 0 } : { screen: "front" }));
  const { screen, mode, trip } = at;

  // Closing the window keeps the car where it was.
  useEffect(() => {
    keepDrive(null);
    return () => keepDrive(trip?.time === null ? trip : null);
  }, [trip]);

  // Another tab may have saved since this one opened.
  const save = (change) => {
    const before = readDrives();
    const next = change(before);
    setDrives(next);
    if (next !== before) writeStoredString(NIGHT_DRIVE_KEY, drivesText(next));
    return next !== before;
  };

  const setOff = ({ car, alone, at: from }) => {
    save((now) => ({ ...now, car, alone }));
    const now = readDrives();
    const made = createTrip({ mode, road: ROAD, car, at: from, best: now.best[ROAD][car], ghost: alone ? null : ghostOf(now, car) });
    setAt((before) => ({ screen: "drive", mode, trip: made, from, resumed: false, number: (before.number ?? 0) + 1 }));
  };
  const finish = () => {
    const { drive, time, splits, recorder } = trip;
    if (!save((now) => addTime(now, ROAD, drive.car, time, splits))) return;
    const drove = packDrive(recorder);
    if (drove) writeStoredString(NIGHT_DRIVE_GHOSTS_KEY, addGhost(readStoredString(NIGHT_DRIVE_GHOSTS_KEY), ROAD, drive.car, time, drove));
  };

  return (
    <ProgramWindow title="Night Drive" onClose={closeProgram}>
      {screen === "front" ? <Front drives={drives} onChoose={(chosen) => setAt({ screen: "cars", mode: chosen })} /> : null}
      {screen === "cars" ? (
        <CarChoice mode={mode} drives={drives} hasGhost={(car) => Boolean(ghostOf(drives, car))} onBack={() => setAt({ screen: "front" })} onDrive={setOff} />
      ) : null}
      {screen === "drive" ? (
        <Drive
          key={at.number}
          trip={trip}
          startPaused={at.resumed}
          inside={drives.inside}
          onView={() => save((now) => ({ ...now, inside: !drives.inside }))}
          onFinish={finish}
          onAgain={() => setOff({ car: trip.drive.car, alone: drives.alone, at: at.from ?? 0 })}
          onCars={() => setAt({ screen: "cars", mode })}
          onFront={() => setAt({ screen: "front" })}
        />
      ) : null}
    </ProgramWindow>
  );
}
