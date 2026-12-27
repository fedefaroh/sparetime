import { useEffect, useMemo, useRef, useState } from "react";
import Drive from "@/components/sparetime/nightdrive/Drive";
import Front from "@/components/sparetime/nightdrive/Front";
import Garage from "@/components/sparetime/nightdrive/Garage";
import JustDrive from "@/components/sparetime/nightdrive/JustDrive";
import NightShift from "@/components/sparetime/nightdrive/NightShift";
import RoadMaker from "@/components/sparetime/nightdrive/RoadMaker";
import Times from "@/components/sparetime/nightdrive/Times";
import Turns from "@/components/sparetime/nightdrive/Turns";
import WithFriends from "@/components/sparetime/nightdrive/WithFriends";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { NIGHT_DRIVE_ATTEMPTS_KEY, addAttempt, attemptsText, parseAttempts } from "@/lib/night-drive-attempts";
import { addTurn, createMatch, nextTurn, rivalsIn } from "@/lib/night-drive-friends";
import { NIGHT_DRIVE_BENCH_KEY, benchText, garageText, onBench, parseBench, parseGarage } from "@/lib/night-drive-bench";
import { NIGHT_DRIVE_GARAGE_KEY, buildCar } from "@/lib/night-drive-garage";
import { packDrive } from "@/lib/night-drive-ghost";
import { NIGHT_DRIVE_LEFT_KEY, NIGHT_DRIVE_NIGHTS_KEY, carryOn, leftText, nightsText, parseLeft, parseNights } from "@/lib/night-drive-nights";
import { PACERS, paceRound } from "@/lib/night-drive-pace";
import { canDrive } from "@/lib/night-drive-maker";
import { findRoad } from "@/lib/night-drive-roads";
import {
  SHOWN, VIEWS, NIGHT_DRIVE_GHOSTS_KEY, NIGHT_DRIVE_KEY, NIGHT_DRIVE_MATCH_KEY, addGhost, addRound, bestOf, bestParts, drivesText, findGhost, hasTime, keepDrive, keptDrive,
  matchText, nextOf, parseDrives, parseMatch, roundName,
} from "@/lib/night-drive-saved";
import { worldOf } from "@/lib/night-drive-sky";
import { NIGHT_DRIVE_ROADS_KEY, NIGHT_DRIVE_TABLE_KEY, ownOf, parseRoads, roads, roadsText, wayId } from "@/lib/night-drive-table";
import { createTrip } from "@/lib/night-drive-trip";
import { readStoredString, writeStoredString } from "@/lib/storage";

const readDrives = () => parseDrives(readStoredString(NIGHT_DRIVE_KEY));
const readGarage = () => parseGarage(readStoredString(NIGHT_DRIVE_GARAGE_KEY));
const readBench = () => parseBench(readStoredString(NIGHT_DRIVE_BENCH_KEY));
const readRoads = () => parseRoads(readStoredString(NIGHT_DRIVE_ROADS_KEY));
const readTable = () => roads.parse(readStoredString(NIGHT_DRIVE_TABLE_KEY));
const readNights = () => parseNights(readStoredString(NIGHT_DRIVE_NIGHTS_KEY));
const readLeft = () => parseLeft(readStoredString(NIGHT_DRIVE_LEFT_KEY));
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

/** Night Drive: Night Shift or Just Drive, on six roads, in six cars, under any sky. */
export default function NightDriveProgram() {
  const closeProgram = useCloseProgram();
  const [drives, setDrives] = useState(readDrives);
  const [garage, setGarage] = useState(readGarage);
  const [bench, setBench] = useState(readBench); // cars being worked on, which may not be saved
  const built = useMemo(() => garage.map(buildCar), [garage]);
  const mine = built.find(({ id }) => id === drives.built) ?? null; // what Just Drive takes out, unless it's one of the six
  const [made, setMade] = useState(readRoads);
  const [table, setTable] = useState(readTable); // and roads, the same
  const ready = useMemo(() => made.filter(({ plan }) => canDrive(plan)), [made]);
  // Which screen, and what it needs: front, times, setup (mode, and in Just Drive the `tray` that's open), garage or roads (back), turns (match), or drive (mode, trip, sky,
  // match, and `tried` when it's a car straight from the Garage or a road from the Road Maker: how that was left, to go back to).
  const [at, setAt] = useState(() => (keptDrive() ? { ...keptDrive(), resumed: true } : { screen: "front" }));
  const { screen, mode, match } = at;
  const ghost = useMemo(() => ghostOf(drives), [drives]);

  const [nights, setNights] = useState(readNights);
  const [left, setLeft] = useState(readLeft);
  const latest = useRef(drives);
  useEffect(() => {
    latest.current = drives;
  }, [drives]);

  // Closing the window keeps the car where it was. In Just Drive so does leaving it, or closing Sparetime altogether.
  // Trying out something you're making leaves whatever drive you left alone.
  useEffect(() => {
    keepDrive(null);
    const leaveIt = () => {
      if (at.screen !== "drive" || at.mode !== "free" || at.tried || !at.trip.drive.moved) return;
      const text = leftText(at.trip, latest.current);
      writeStoredString(NIGHT_DRIVE_LEFT_KEY, text);
      setLeft(parseLeft(text));
    };
    window.addEventListener("pagehide", leaveIt);
    return () => {
      window.removeEventListener("pagehide", leaveIt);
      leaveIt();
      keepDrive(at.screen === "drive" ? at : null);
    };
  }, [at]);

  // Another tab may have saved since this one opened.
  const [unkept, setUnkept] = useState(false); // the browser wouldn't save the last thing
  const save = (change) => {
    const before = readDrives();
    const next = change(before);
    setDrives(next);
    if (next !== before) setUnkept(!writeStoredString(NIGHT_DRIVE_KEY, drivesText(next)));
    return next;
  };
  const choose = (part) => save((now) => ({ ...now, ...part }));
  const front = () => setAt({ screen: "front" });
  /** Changes the saved cars, and makes `id` the one Just Drive takes out. Returns them. */
  const saveGarage = (change, id) => {
    const next = change(readGarage());
    setGarage(next);
    writeStoredString(NIGHT_DRIVE_GARAGE_KEY, garageText(next));
    choose({ built: next.some((car) => car.id === id) ? id : null });
    return next;
  };
  const saveBench = (next) => {
    setBench(next);
    const saved = readGarage();
    writeStoredString(NIGHT_DRIVE_BENCH_KEY, benchText(next, saved));
    // A saved car on the bench is the one to take out.
    if (next.on !== bench.on && saved.some(({ id }) => id === next.on)) choose({ built: next.on });
  };
  /** Changes the saved roads, and makes `id` where Just Drive goes. Without one, it only stops going to a road that's gone. False when the browser wouldn't keep them. */
  const saveRoads = (change, id) => {
    const next = change(readRoads());
    setMade(next);
    const kept = writeStoredString(NIGHT_DRIVE_ROADS_KEY, roadsText(next));
    const chosen = next.find((road) => road.id === id);
    if (chosen) choose({ own: ownOf(chosen), start: 0 });
    else if (drives.own && !next.some((road) => road.id === drives.own.id)) choose({ own: null, start: 0 });
    return kept;
  };
  const saveTable = (next) => {
    setTable(next);
    writeStoredString(NIGHT_DRIVE_TABLE_KEY, roads.text(next, readRoads()));
  };
  const saveNights = (change) => {
    const next = change(readNights());
    setNights(next);
    writeStoredString(NIGHT_DRIVE_NIGHTS_KEY, nightsText(next));
  };
  /** The Garage as it was left, or with this car on the bench. */
  const openGarage = (id = null, back = null) => {
    if (id && id !== bench.on && onBench(bench, garage).some((car) => car.id === id)) setBench({ ...bench, on: id });
    setAt({ screen: "garage", back });
  };
  const setUp = (chosen, tray = null) => setAt({ screen: "setup", mode: chosen, tray });
  const goOut = (more) => setAt((before) => ({ screen: "drive", resumed: false, number: (before.number ?? 0) + 1, ...more }));

  /** `car` is one from the Garage, for Just Drive. `tried` is how the Garage or the Road Maker was left when it came straight from there: { screen, ... }, with `way` the road and `from` where on it when it's a road. */
  const setOffAlone = (chosen, part = {}, car = mine, tried = null) => {
    const now = choose(part);
    const { road, start, time, weather, rules } = now;
    const clock = chosen === "clock";
    const way = findRoad(tried?.way ?? wayId(now));
    const trip = createTrip({ mode: chosen, road: clock ? road : way.id, car: clock ? now.car : car ?? now.car, at: tried?.from ?? way.starts[start], time, weather, rules, best: clock ? bestOf(now, road, now.car, weather) : null, parts: clock ? bestParts(now, road, now.car, weather) : null, rivals: clock ? besideYou(now) : [] });
    goOut({ mode: chosen, trip, sky: { time, weather }, tried });
  };
  /** Back to the drive you left, in the car it was, with that night's sky and rules. */
  const goOn = () => {
    const { road, own, back, start, time, weather, rules, car, built } = left;
    choose({ road, own, back, start, time, weather, rules, car, built: garage.some(({ id }) => id === built?.id) ? built.id : null });
    goOut({ mode: "free", trip: carryOn(left), sky: { time, weather } });
  };
  const setOffNext = (now) => {
    const { road, time, weather, players } = now;
    const trip = createTrip({ mode: "friends", road, car: players[nextTurn(now).player].car, time, weather, rivals: rivalsIn(now) });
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

  const again = () => setOffAlone(mode, {}, at.tried ? at.trip.drive.car : mine, at.tried);
  const toRoads = { label: at.tried ? "Back to the Road Maker" : "The Road Maker", onClick: () => setAt({ screen: "roads", back: at.tried }) };
  const toGarage = { label: at.tried ? "Back to the Garage" : "The Garage", onClick: () => openGarage(at.trip?.drive.car.id, at.tried) };
  const change = { label: "Change something", onClick: () => setUp(mode) };
  const leave = { label: "Leave", onClick: front };
  const turnOver = (turn) => setAt({ screen: "turns", match: keepMatch(addTurn(match, turn)) });
  const buttons = () => {
    if (mode !== "friends") return { leave: at.tried ? [at.tried.way ? toRoads : toGarage, { label: "Start again", onClick: again }, leave] : [{ label: "Start again", onClick: again }, ...(mode === "free" && typeof at.trip?.drive.car !== "string" ? [toGarage] : []), change, leave], after: [{ label: "Go again", onClick: again }, change, leave] };
    const last = match.turns.length + 1 === match.players.length * match.rounds;
    return {
      leave: [{ label: "Give up this go", onClick: () => turnOver({ time: null, splits: [], notes: null }) }, leave],
      after: [{ label: last ? "See how it ended" : "Next driver", onClick: () => turnOver(goOf(at.trip)) }],
    };
  };

  const news = unkept ? <p role="status" className="text-[15px]">This browser isn’t letting Sparetime save. You can still drive, but what you change won’t be here next time.</p> : null;

  return (
    <ProgramWindow title="Night Drive" onClose={closeProgram}>
      {screen === "front" ? <Front drives={drives} mine={mine} left={left} news={news} onChoose={(chosen) => setUp(chosen)} onCarryOn={goOn} /> : null}
      {screen === "times" ? <Times drives={drives} attempts={readAttempts()} onBack={() => setUp("clock")} onBeat={(part) => setOffAlone("clock", part)} /> : null}
      {screen === "setup" && mode === "clock" ? (
        <NightShift
          drives={drives}
          company={companyOf(drives, ghost)}
          hasGhost={Boolean(ghost)}
          hasTimes={hasTime(drives) || readAttempts().length > 0}
          news={news}
          onChange={choose}
          onTimes={() => setAt({ screen: "times" })}
          onBack={front}
          onDrive={() => setOffAlone("clock")}
        />
      ) : null}
      {screen === "setup" && mode === "friends" ? <WithFriends drives={drives} onChange={choose} onBack={front} onDrive={() => startMatch(drives)} /> : null}
      {screen === "setup" && mode === "free" ? (
        <JustDrive
          drives={drives}
          nights={nights}
          left={left}
          garage={built}
          roads={ready}
          mine={mine}
          onChange={(part) => {
            if (part.built) saveBench({ ...bench, on: part.built });
            choose(part);
          }}
          onNights={saveNights}
          onCarryOn={goOn}
          onGarage={() => openGarage(bench.on ? null : mine?.id)}
          onRoads={() => {
            if (!table.on && drives.own && made.some(({ id }) => id === drives.own.id)) setTable({ ...table, on: drives.own.id });
            setAt({ screen: "roads" });
          }}
          tray={at.tray}
          news={news}
          working={{ cars: onBench(bench, garage).some(({ saved }) => !saved), roads: roads.all(table, made).some(({ saved }) => !saved) }}
          onBack={front}
          onDrive={() => setOffAlone("free")}
        />
      ) : null}
      {screen === "garage" ? (
        <Garage
          cars={garage}
          bench={bench}
          back={at.back}
          time={drives.time}
          weather={drives.weather}
          onBench={saveBench}
          onSave={saveGarage}
          onBack={() => setUp("free", "car")}
          onDrive={(car, tried) => setOffAlone("free", {}, car, tried)}
        />
      ) : null}
      {screen === "roads" ? (
        <RoadMaker
          saved={made}
          table={table}
          back={at.back}
          car={mine ?? drives.car}
          time={drives.time}
          weather={drives.weather}
          onTable={saveTable}
          onSave={saveRoads}
          onBack={() => setUp("free", "road")}
          onDrive={(way, from, tried) => setOffAlone("free", {}, mine, { ...tried, way, from })}
        />
      ) : null}
      {screen === "turns" ? <Turns match={match} onDrive={() => setOffNext(match)} onAgain={() => startMatch(match)} onChange={() => setUp("friends")} onLeave={front} /> : null}
      {screen === "drive" ? (
        <Drive
          key={at.number}
          trip={at.trip}
          startPaused={at.resumed}
          view={drives.view}
          shown={mode === "free" ? drives.shown : "all"}
          weather={mode === "free" ? drives.weather : at.sky.weather}
          rules={drives.rules}
          driver={mode === "friends" ? match.players[nextTurn(match).player].name : null}
          {...buttons()}
          onView={() => choose({ view: nextOf(VIEWS, drives.view) })}
          onShown={() => choose({ shown: nextOf(SHOWN, drives.shown) })}
          onFinish={finish}
          onChange={choose}
        />
      ) : null}
    </ProgramWindow>
  );
}
