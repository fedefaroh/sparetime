import { useEffect, useState } from "react";
import Drive from "@/components/sparetime/nightdrive/Drive";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { createDrive } from "@/lib/night-drive";
import { NIGHT_DRIVE_KEY, addTime, drivesText, keepDrive, keptDrive, parseDrives } from "@/lib/night-drive-saved";
import { readStoredString, writeStoredString } from "@/lib/storage";

const readDrives = () => parseDrives(readStoredString(NIGHT_DRIVE_KEY));

/** Night Drive. Being built: so far, the hill road, one car, and the rain. */
export default function NightDriveProgram() {
  const closeProgram = useCloseProgram();
  const [drives, setDrives] = useState(readDrives);
  const [trip, setTrip] = useState(() => ({ drive: keptDrive() ?? createDrive(), resumed: Boolean(keptDrive()), number: 0 }));
  const { drive } = trip;

  // Closing the window keeps the car where it was.
  useEffect(() => {
    keepDrive(null);
    return () => keepDrive(drive);
  }, [drive]);

  // Another tab may have saved since this one opened.
  const save = (change) => {
    const before = readDrives();
    const next = change(before);
    setDrives(next);
    if (next !== before) writeStoredString(NIGHT_DRIVE_KEY, drivesText(next));
  };

  return (
    <ProgramWindow title="Night Drive" onClose={closeProgram}>
      <Drive
        key={trip.number}
        drive={drive}
        startPaused={trip.resumed}
        inside={drives.inside}
        best={drives.best[drive.road]}
        onView={() => save((now) => ({ ...now, inside: !drives.inside }))}
        onLap={(time) => save((now) => addTime(now, drive.road, time))}
        onAgain={() => setTrip(({ number }) => ({ drive: createDrive(), resumed: false, number: number + 1 }))}
      />
    </ProgramWindow>
  );
}
