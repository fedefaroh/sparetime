import { useEffect, useMemo, useState } from "react";
import Drive from "@/components/sparetime/nightdrive/Drive";
import Front from "@/components/sparetime/nightdrive/Front";
import Garage from "@/components/sparetime/nightdrive/Garage";
import Setup from "@/components/sparetime/nightdrive/Setup";
import Times from "@/components/sparetime/nightdrive/Times";
import Turns from "@/components/sparetime/nightdrive/Turns";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { NIGHT_DRIVE_ATTEMPTS_KEY, addAttempt, attemptsText, parseAttempts } from "@/lib/night-drive-attempts";
import { addTurn, createMatch, nextTurn, rivalsIn } from "@/lib/night-drive-friends";
import { NIGHT_DRIVE_GARAGE_KEY, buildCar, garageText, parseGarage, rememberCar } from "@/lib/night-drive-garage";
import { packDrive } from "@/lib/night-drive-ghost";
import { PACERS, paceRound } from "@/lib/night-drive-pace";
import {
  NIGHT_DRIVE_GHOSTS_KEY, NIGHT_DRIVE_KEY, NIGHT_DRIVE_MATCH_KEY, addGhost, addRound, bestOf, bestParts, drivesText, findGhost, hasTime, keepDrive, keptDrive,
  matchText, parseDrives, parseMatch, roundName,
} from "@/lib/night-drive-saved";
import { worldOf } from "@/lib/night-drive-sky";
import { createTrip } from "@/lib/night-drive-trip";
import { readStoredString, writeStoredString } from "@/lib/storage";

const readDrives = () => parseDrives(readStoredString(NIGHT_DRIVE_KEY));
const readGarage = () => parseGarage(readStoredString(NIGHT_DRIVE_GARAGE_KEY));
const readAttempts = () => parseAttempts(readStoredString(NIGHT_DRIVE_ATTEMPTS_KEY));
const readMatch = () => parseMatch(readStoredString(NIGHT_DRIVE_MATCH_KEY));
/** The drive behind your best time on this road, in this car and weather, or null. */
function ghostOf(drives) {
  const { road, car, weather } = drives;
  const best = bestOf(drives, road, car, weather);
  return best && findGhost(readStoredString(NIGHT_DRIVE_GHOSTS_KEY), roundName(road, car, weather), best.time);
}
/** Your best can only come along if there is one and it's remembered; until then it's somebody steady. */
const companyOf = ({ beside }, ghost) => (beside === "best" && !ghost ? "steady" : beside);

/** Who drives beside you against the clock, as createTrip takes them. */
function besideYou(drives) {
  const { road, car, weather } = drives;
  const ghost = ghostOf(drives);
  const company = companyOf(drives, ghost);
  if (company === "best") return [{ ...bestOf(drives, road, car, weather), notes: ghost, car, name: "Your best", who: "your best" }];
  const pacer = PACERS.find(({ id }) => id === company);
  const round = pacer && paceRound(road, car, worldOf(weather), pacer.nerve);
  return round ? [{ ...round, car, name: pacer.tag, who: pacer.who }] : [];
}

/** A finished go with friends. The trip changes as it's driven, so ask only once it's over. */
const goOf = ({ time, splits, recorder }) => ({ time, splits, notes: recorder.notes });

/** Night Drive: against the clock, with friends, or Just Drive, on six roads, in six cars, under any sky. */
export default function NightDriveProgram() {
  const closeProgram = useCloseProgram();
  const [drives, setDrives] = useState(readDrives);
  const [garage, setGarage] = useState(readGarage);
  const built = useMemo(() => garage.map(buildCar), [garage]);
  const mine = built.find(({ id }) => id === drives.built) ?? null; // what Just Drive takes out, unless it's one of the six
  // Which screen, and what it needs: front, times, setup (mode), garage (from), turns (match), or drive (mode, trip, sky, from, match).
  const [at, setAt] = useState(() => (keptDrive() ? { ...keptDrive(), resumed: true } : { screen: "front" }));
  const { screen, mode, match } = at;
  const ghost = useMemo(() => ghostOf(drives), [drives]);

  // Closing the window keeps the car where it was.
  useEffect(() => {
    keepDrive(null);
    return () => keepDrive(at.screen === "drive" ? at : null);
  }, [at]);

  // Another tab may have saved since this one opened.
  const save = (change) => {
    const before = readDrives();
    const next = change(before);
    setDrives(next);
    if (next !== before) writeStoredString(NIGHT_DRIVE_KEY, drivesText(next));
    return next;
  };
  const choose = (part) => save((now) => ({ ...now, ...part }));
  const front = () => setAt({ screen: "front" });
  const saveGarage = (cars) => {
    setGarage(cars);
    writeStoredString(NIGHT_DRIVE_GARAGE_KEY, garageText(cars));
  };
  const openGarage = (from = 0) => setAt({ screen: "garage", from });
  const setUp = (chosen) => setAt({ screen: "setup", mode: chosen });
  const goOut = (more) => setAt((before) => ({ screen: "drive", resumed: false, number: (before.number ?? 0) + 1, ...more }));

  /** `car` is one from the Garage, for Just Drive. */
  const setOffAlone = (chosen, from, part = {}, car = mine) => {
    const now = choose(part);
    const { road, time, weather, rules } = now;
    const clock = chosen === "clock";
    const taken = clock ? null : car; // from the Garage: kept as it is, so it can always go back to this
    if (taken) {
      const now = readGarage();
      const kept = rememberCar(now, taken.id, Date.now());
      if (kept !== now) saveGarage(kept);
    }
    const trip = createTrip({ mode: chosen, road, car: clock ? now.car : car ?? now.car, at: from, weather, rules, best: clock ? bestOf(now, road, now.car, weather) : null, parts: clock ? bestParts(now, road, now.car, weather) : null, rivals: clock ? besideYou(now) : [] });
    goOut({ mode: chosen, trip, from, sky: { time, weather } });
  };
  const setOffNext = (now) => {
    const { road, time, weather, players } = now;
    const trip = createTrip({ mode: "friends", road, car: players[nextTurn(now).player].car, weather, rivals: rivalsIn(now) });
    goOut({ mode: "friends", trip, match: now, sky: { time, weather } });
  };
  const keepMatch = (next) => {
    writeStoredString(NIGHT_DRIVE_MATCH_KEY, matchText(next));
    return next;
  };
  const startMatch = ({ players, rounds, road, time, weather }) => setAt({ screen: "turns", match: createMatch({ players, rounds, road, time, weather }) });

  const finish = () => {
    const { drive, time, splits, recorder, paused } = at.trip;
    if (mode === "friends") {
      keepMatch(addTurn(match, goOf(at.trip)));
      return;
    }
    const { weather } = at.sky;
    const before = bestOf(readDrives(), drive.road, drive.car, weather);
    const best = !paused && (!before || time < before.time);
    writeStoredString(NIGHT_DRIVE_ATTEMPTS_KEY, attemptsText(addAttempt(readAttempts(), { road: drive.road, car: drive.car, weather, time, splits, at: Date.now(), paused, best })));
    if (!paused) save((now) => addRound(now, drive.road, drive.car, weather, time, splits));
    const drove = best ? packDrive(recorder) : null;
    if (drove) writeStoredString(NIGHT_DRIVE_GHOSTS_KEY, addGhost(readStoredString(NIGHT_DRIVE_GHOSTS_KEY), roundName(drive.road, drive.car, weather), time, drove));
  };

  const again = () => setOffAlone(mode, at.from);
  const change = { label: "Change something", onClick: () => setUp(mode) };
  const leave = { label: "Leave", onClick: front };
  const turnOver = (turn) => setAt({ screen: "turns", match: keepMatch(addTurn(match, turn)) });
  const buttons = () => {
    if (mode !== "friends") return { leave: [{ label: "Start again", onClick: again }, ...(mode === "free" ? [{ label: "The Garage", onClick: () => openGarage(at.from) }] : []), change, leave], after: [{ label: "Go again", onClick: again }, change, leave] };
    const last = match.turns.length + 1 === match.players.length * match.rounds;
    return {
      leave: [{ label: "Give up this go", onClick: () => turnOver({ time: null, splits: [], notes: null }) }, leave],
      after: [{ label: last ? "See how it ended" : "Next driver", onClick: () => turnOver(goOf(at.trip)) }],
    };
  };

  return (
    <ProgramWindow title="Night Drive" onClose={closeProgram}>
      {screen === "front" ? <Front drives={drives} hasTimes={hasTime(drives) || readAttempts().length > 0} mine={mine} match={readMatch()} onChoose={setUp} onCarryOn={() => setAt({ screen: "turns", match: readMatch() })} onTimes={() => setAt({ screen: "times" })} /> : null}
      {screen === "times" ? <Times drives={drives} attempts={readAttempts()} onBack={front} onBeat={(part) => setOffAlone("clock", 0, part)} /> : null}
      {screen === "setup" ? (
        <Setup
          mode={mode}
          drives={drives}
          company={companyOf(drives, ghost)}
          hasGhost={Boolean(ghost)}
          garage={built}
          mine={mine}
          onGarage={() => openGarage()}
          onChange={choose}
          onBack={front}
          onDrive={({ at: from }) => (mode === "friends" ? startMatch(drives) : setOffAlone(mode, from))}
        />
      ) : null}
      {screen === "garage" ? (
        <Garage
          cars={garage}
          chosen={drives.built}
          time={drives.time}
          weather={drives.weather}
          onChange={saveGarage}
          onChoose={(id) => choose({ built: id })}
          onBack={() => setUp("free")}
          onDrive={(car) => setOffAlone("free", at.from, { built: car.id }, car)}
        />
      ) : null}
      {screen === "turns" ? <Turns match={match} onDrive={() => setOffNext(match)} onAgain={() => startMatch(match)} onChange={() => setUp("friends")} onLeave={front} /> : null}
      {screen === "drive" ? (
        <Drive
          key={at.number}
          trip={at.trip}
          startPaused={at.resumed}
          inside={drives.inside}
          sky={mode === "free" ? drives : at.sky}
          rules={drives.rules}
          driver={mode === "friends" ? match.players[nextTurn(match).player].name : null}
          {...buttons()}
          onView={() => choose({ inside: !drives.inside })}
          onFinish={finish}
          onChange={choose}
        />
      ) : null}
    </ProgramWindow>
  );
}
