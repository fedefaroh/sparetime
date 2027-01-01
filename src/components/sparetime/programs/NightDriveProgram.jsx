import { useEffect, useMemo, useRef, useState } from "react";
import Drive from "@/components/sparetime/nightdrive/Drive";
import Front from "@/components/sparetime/nightdrive/Front";
import Garage from "@/components/sparetime/nightdrive/Garage";
import GoneBy from "@/components/sparetime/nightdrive/GoneBy";
import JustDrive from "@/components/sparetime/nightdrive/JustDrive";
import NightShift from "@/components/sparetime/nightdrive/NightShift";
import RoadMaker from "@/components/sparetime/nightdrive/RoadMaker";
import Times from "@/components/sparetime/nightdrive/Times";
import Turns from "@/components/sparetime/nightdrive/Turns";
import WithFriends from "@/components/sparetime/nightdrive/WithFriends";
import { usePad } from "@/components/sparetime/nightdrive/usePad";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { NIGHT_DRIVE_ATTEMPTS_KEY, parseAttempts } from "@/lib/night-drive-attempts";
import { addTurn, createMatch, nextTurn, rivalsIn } from "@/lib/night-drive-friends";
import { NIGHT_DRIVE_BENCH_KEY, benchText, garageText, onBench, parseBench, parseGarage } from "@/lib/night-drive-bench";
import { NIGHT_DRIVE_GARAGE_KEY, buildCar } from "@/lib/night-drive-garage";
import { carFor, findJob, jobAfter } from "@/lib/night-drive-jobs";
import { NIGHT_DRIVE_LEFT_KEY, NIGHT_DRIVE_NIGHTS_KEY, carryOn, leftText, nightsText, parseLeft, parseNights } from "@/lib/night-drive-nights";
import { canDrive } from "@/lib/night-drive-maker";
import { NIGHT_DRIVE_PRINTS_KEY, parsePrints, printsText } from "@/lib/night-drive-prints";
import { findRoad } from "@/lib/night-drive-roads";
import {
  SHOWN, VIEWS, NIGHT_DRIVE_KEY, NIGHT_DRIVE_MATCH_KEY, drivesText, hasTime, keepDrive, keptDrive, matchText, nextOf, parseDrives, parseMatch,
} from "@/lib/night-drive-saved";
import { NIGHT_DRIVE_SHIFT_KEY, addJob, bestDrive, doneCount, parseShift, shiftText } from "@/lib/night-drive-shift";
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
const readShift = () => parseShift(readStoredString(NIGHT_DRIVE_SHIFT_KEY));
const readPrints = () => parsePrints(readStoredString(NIGHT_DRIVE_PRINTS_KEY));
const readMatch = () => parseMatch(readStoredString(NIGHT_DRIVE_MATCH_KEY));
/** A finished go with friends. The trip changes as it's driven, so ask only once it's over. */
const goOf = ({ time, splits, recorder }) => ({ time, splits, notes: recorder.notes });

/** Night Drive: Night Shift or Just Drive, on seven roads, in six cars, under any sky. */
export default function NightDriveProgram() {
  const closeProgram = useCloseProgram();
  usePad();
  const [drives, setDrives] = useState(readDrives);
  const [garage, setGarage] = useState(readGarage);
  const [bench, setBench] = useState(readBench); // cars being worked on, which may not be saved
  const built = useMemo(() => garage.map(buildCar), [garage]);
  const mine = built.find(({ id }) => id === drives.built) ?? null; // what Just Drive takes out, unless it's one of the six
  const [made, setMade] = useState(readRoads);
  const [table, setTable] = useState(readTable); // and roads, the same
  const ready = useMemo(() => made.filter(({ plan }) => canDrive(plan)), [made]);
  // Which screen, and what it needs: front, times, setup (mode, in Just Drive the `tray` that's open, and in Night Shift whether a job's `picked`), garage or roads (back), turns (match), or drive (mode, trip, sky,
  // match, and `tried` when it's a car straight from the Garage or a road from the Road Maker: how that was left, to go back to).
  const [at, setAt] = useState(() => (keptDrive() ? { ...keptDrive(), resumed: true } : { screen: "front", arriving: true }));
  const { screen, mode, match } = at;
  const [shift, setShift] = useState(readShift);
  const best = useMemo(() => bestDrive(shift.jobs[shift.on]), [shift]);

  const [nights, setNights] = useState(readNights);
  const [left, setLeft] = useState(readLeft);
  const [prints, setPrints] = useState(readPrints); // photographs, kept in the Garage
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
  /** What Night Shift keeps, changed. */
  const saveShift = (change) => {
    const next = change(readShift());
    setShift(next);
    setUnkept(!writeStoredString(NIGHT_DRIVE_SHIFT_KEY, shiftText(next)));
    return next;
  };
  // Somebody who's driven before this was here doesn't need telling. It's under Pause for anybody.
  const taught = drives.taught || Boolean(left) || doneCount(shift) > 0 || hasTime(drives);
  const front = () => setAt({ screen: "front" });
  /** Changes the saved cars, and makes `id` the one Just Drive takes out. False when the browser wouldn't keep them. */
  const saveGarage = (change, id) => {
    const next = change(readGarage());
    setGarage(next);
    const kept = writeStoredString(NIGHT_DRIVE_GARAGE_KEY, garageText(next));
    choose({ built: next.some((car) => car.id === id) ? id : null });
    if (!kept) setUnkept(true);
    return kept;
  };
  const saveBench = (next) => {
    setBench(next);
    const saved = readGarage();
    const kept = writeStoredString(NIGHT_DRIVE_BENCH_KEY, benchText(next, saved));
    setUnkept(!kept);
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
  /** Changes the photographs. False when the browser wouldn't keep them, and then they're only here until it's closed. */
  const [loose, setLoose] = useState(false);
  const savePrints = (change) => {
    const next = change(loose ? prints : readPrints());
    setPrints(next);
    const kept = writeStoredString(NIGHT_DRIVE_PRINTS_KEY, printsText(next));
    setLoose(!kept);
    return kept;
  };
  /** The Garage as it was left, or with this car on the bench. */
  const openGarage = (id = null, back = null) => {
    if (id && id !== bench.on && onBench(bench, garage).some((car) => car.id === id)) setBench({ ...bench, on: id });
    setAt({ screen: "garage", back });
  };
  const setUp = (chosen, tray = null) => setAt({ screen: "setup", mode: chosen, tray });
  /** In from where the road splits, with the last you saw of it. */
  const comeIn = (chosen, from) => setAt({ screen: "setup", mode: chosen, from });
  const goOut = (more) => setAt((before) => ({ screen: "drive", resumed: false, number: (before.number ?? 0) + 1, ...more }));

  /** `car` is one from the Garage, for Just Drive. `tried` is how the Garage or the Road Maker was left when it came straight from there: { screen, ... }, with `way` the road and `from` where on it when it's a road. */
  const setOffAlone = (car = mine, tried = null) => {
    const now = readDrives();
    const { start, time, weather, rules } = now;
    const way = findRoad(tried?.way ?? wayId(now));
    const trip = createTrip({ mode: "free", road: way.id, car: car ?? now.car, at: tried?.from ?? way.starts[start], time, weather, rules });
    goOut({ mode: "free", trip, sky: { time, weather }, tried });
  };
  /** Off to do the job you've picked, with your best drive of it beside you if you like. From Your times it's `id`, in the car you did it in. */
  const setOffOnJob = ({ id = null, car = null } = {}) => {
    const now = id ? saveShift((before) => ({ ...before, on: id })) : readShift();
    const job = findJob(id ?? shift.on);
    const kept = now.jobs[job.id];
    const beside = shift.beside && bestDrive(kept);
    const trip = createTrip({ mode: "job", job, car: carFor(job, car ?? (id && kept?.car) ?? drives.car), best: kept?.time ? { time: kept.time, splits: kept.times } : null, rivals: beside ? [beside] : [] });
    goOut({ mode: "job", trip, sky: { time: job.time, weather: job.weather } });
  };
  const toJobs = (id = null) => {
    if (id) saveShift((now) => ({ ...now, on: id }));
    setAt({ screen: "setup", mode: "job", picked: Boolean(id) });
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
    const { drive, run, time, recorder, paused } = at.trip;
    if (mode === "friends") {
      keepMatch(addTurn(match, goOf(at.trip)));
      return;
    }
    const { job, end, made } = run;
    saveShift((now) => addJob(now, job.id, { good: end.good && !paused, late: end.late, time, times: made.map((each) => each.time), car: drive.car, notes: recorder.notes }));
  };

  const again = () => (mode === "job" ? setOffOnJob({ car: at.trip.drive.car }) : setOffAlone(at.tried ? at.trip.drive.car : mine, at.tried));
  const toRoads = { label: at.tried ? "Back to the Road Maker" : "The Road Maker", short: "Road Maker", onClick: () => setAt({ screen: "roads", back: at.tried }) };
  const toGarage = { label: at.tried ? "Back to the Garage" : "The Garage", short: "Garage", onClick: () => openGarage(at.trip?.drive.car.id, at.tried) };
  const change = { label: "Change something", short: "Change", onClick: () => setUp(mode) };
  const leave = { label: "Leave", onClick: front };
  const turnOver = (turn) => setAt({ screen: "turns", match: keepMatch(addTurn(match, turn)) });
  const buttons = () => {
    if (mode === "job") {
      const jobs = { label: "All jobs", onClick: () => toJobs() };
      const following = at.trip && jobAfter(at.trip.run.job);
      return {
        leave: [{ label: "Start again", onClick: again }, jobs],
        after: () => {
          const next = { label: `Next, ${following.name.replace(/^The /, "the ")}`, short: "Next job", onClick: () => toJobs(following.id) };
          const anew = { label: "Again", onClick: again };
          return at.trip.run.end.good && !at.trip.paused ? [next, anew, jobs] : [anew, next, jobs];
        },
      };
    }
    if (mode !== "friends") return { leave: at.tried ? [at.tried.way ? toRoads : toGarage, { label: "Start again", onClick: again }, leave] : [{ label: "Start again", onClick: again }, ...(mode === "free" && typeof at.trip?.drive.car !== "string" ? [toGarage] : []), change, leave], after: () => [] };
    const last = match.turns.length + 1 === match.players.length * match.rounds;
    return {
      leave: [{ label: "Give up this go", short: "Give up", onClick: () => turnOver({ time: null, splits: [], notes: null }) }, leave],
      after: () => [{ label: last ? "See how it ended" : "Next driver", onClick: () => turnOver(goOf(at.trip)) }],
    };
  };

  const news = unkept ? <p role="status" className="text-[15px]">This browser isn’t letting Sparetime save. You can still drive, but what you change won’t be here next time.</p> : null;

  // These all hold the whole computer. Only taking turns, which is put away, is in the window.
  if (screen === "times") return <Times drives={drives} attempts={readAttempts()} shift={shift} news={news} onBack={() => toJobs()} onAgain={(id) => setOffOnJob({ id })} />;
  if (screen === "setup" && mode === "job") {
    return (
      <>
      <NightShift
        shift={shift}
        car={drives.car}
        picked={Boolean(at.picked)}
        hasBest={Boolean(best)}
        hasTimes={doneCount(shift) > 0 || hasTime(drives) || readAttempts().length > 0}
        news={news}
        onPick={(id) => toJobs(id)}
        onCar={(car) => choose({ car })}
        onBeside={(beside) => saveShift((now) => ({ ...now, beside }))}
        onTimes={() => setAt({ screen: "times" })}
        onBack={front}
        onDrive={() => setOffOnJob()}
      />
      <GoneBy picture={at.from ?? null} />
      </>
    );
  }
  if (screen === "setup" && mode === "friends") return <WithFriends drives={drives} onChange={choose} onBack={front} onDrive={() => startMatch(drives)} />;
  if (screen === "setup" && mode === "free") {
    return (
      <>
      <JustDrive
        drives={drives}
        onTheBench={(onBench(bench, garage).find(({ id }) => id === bench.on) ?? onBench(bench, garage)[0])?.name}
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
        onDrive={() => setOffAlone()}
      />
      <GoneBy picture={at.from ?? null} />
      </>
    );
  }
  if (screen === "roads") {
    return (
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
        onDrive={(way, from, tried) => setOffAlone(mine, { ...tried, way, from })}
      />
    );
  }

  if (screen === "front") return <Front road={wayId(drives)} car={mine ?? drives.car} time={drives.time} weather={drives.weather} left={left} unkept={unkept} arriving={Boolean(at.arriving)} onChoose={comeIn} onCarryOn={goOn} onClose={closeProgram} />;
  if (screen === "garage") {
    return (
      <Garage
        cars={garage}
        bench={bench}
        prints={prints}
        unkept={unkept}
        back={at.back}
        time={drives.time}
        weather={drives.weather}
        onBench={saveBench}
        onSave={saveGarage}
        onPrints={savePrints}
        onBack={() => setUp("free", "car")}
        onDrive={(car, tried) => setOffAlone(car, tried)}
      />
    );
  }
  if (screen === "drive") {
    return (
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
        onLearned={taught ? null : () => choose({ taught: true })}
        onView={() => choose({ view: nextOf(VIEWS, drives.view) })}
        onShown={() => choose({ shown: nextOf(SHOWN, drives.shown) })}
        onFinish={finish}
        onChange={choose}
      />
    );
  }

  return (
    <ProgramWindow title="Night Drive" onClose={closeProgram}>
      <Turns match={match} onDrive={() => setOffNext(match)} onAgain={() => startMatch(match)} onChange={() => setUp("friends")} onLeave={front} />
    </ProgramWindow>
  );
}
