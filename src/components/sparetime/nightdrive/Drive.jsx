import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GameOverlay from "@/components/sparetime/game/GameOverlay";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import Finish from "@/components/sparetime/nightdrive/Finish";
import { useDriving } from "@/components/sparetime/nightdrive/useDriving";
import { useSize } from "@/hooks/use-size";
import { useGameLoop } from "@/hooks/useGameLoop";
import { airBed, engineBed } from "@/lib/game-beds";
import { carAir, crashSound, lampBreakSound, lapSound } from "@/lib/game-sounds";
import { CARS, KNOCK } from "@/lib/night-drive";
import { dashParts } from "@/lib/night-drive-dash";
import { createCamera, drawDrive, follow } from "@/lib/night-drive-draw";
import { Light } from "@/lib/night-drive-light";
import { findRoad, nameAt } from "@/lib/night-drive-roads";
import { gapText, timeText } from "@/lib/night-drive-saved";
import { gapNow, rivalOf, stepTrip } from "@/lib/night-drive-trip";
import { recallRadio, selectStation, toggleRadio, useRadio } from "@/lib/playback";
import { STATIONS, stationIndex } from "@/lib/radio-stations";

const PIXELS = 57_600; // about how many the picture is drawn with, whatever its size on screen
const WORDS_LAST = 5000; // ms a line of news stays

const lampLine = ([left, right]) => (!left && !right ? "Both headlights are gone." : `Your ${left ? "right" : "left"} headlight’s gone.`);

/** Behind the wheel. States: driving (which includes waiting to set off), paused, and done once it's been timed. */
export default function Drive({ trip, startPaused, inside, onView, onFinish, onAgain, onCars, onFront }) {
  const { drive, best } = trip;
  const timed = trip.mode === "clock";
  const car = CARS[drive.car];
  const { reduceMotion } = useSparetime();
  const { isInstalled } = useInstalledPrograms();
  const radio = useRadio();
  const hasRadio = isInstalled("radio");
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const size = useSize(boxRef);
  const [state, setState] = useState(startPaused ? "paused" : "driving");
  const [camera] = useState(createCamera);
  const [clock, setClock] = useState(timed ? drive.time : drive.travelled);
  const [gap, setGap] = useState(null); // ms behind your best, as you go
  const [moved, setMoved] = useState(drive.moved);
  const [where, setWhere] = useState(() => nameAt(findRoad(drive.road), drive.at));
  const [news, setNews] = useState(null); // { text }, for a moment
  const driving = state === "driving";
  const road = findRoad(drive.road);

  useEffect(recallRadio, []);

  // Whole pixels, as near as they come to the same number of them on any screen.
  const scale = size ? Math.max(1, Math.round(Math.sqrt((size.width * size.height) / PIXELS))) : 1;
  const [width, height] = size ? [Math.max(120, Math.ceil(size.width / scale)), Math.max(120, Math.ceil(size.height / scale))] : [320, 180];
  const picture = useMemo(() => new Light(width, height), [width, height]);

  const dash = useMemo(
    () => (hasRadio ? { on: radio.playing, name: radio.station.name, dial: stationIndex(radio.stationId) / (STATIONS.length - 1) } : null),
    [hasRadio, radio.playing, radio.station, radio.stationId],
  );
  const draw = useCallback(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    drawDrive(picture, drive, camera, { inside, still: reduceMotion, radio: dash, ghost: rivalOf(trip) });
    picture.show(context);
  }, [picture, drive, trip, camera, inside, reduceMotion, dash]);
  useEffect(() => {
    follow(camera, drive, reduceMotion);
    draw();
  }, [draw, camera, drive, reduceMotion]);
  useEffect(() => {
    if (!startPaused) canvasRef.current?.focus({ preventScroll: true });
  }, [startPaused]);

  const pause = useCallback(() => setState("paused"), []);
  const nextStation = useCallback(() => {
    selectStation(STATIONS[(stationIndex(radio.stationId) + 1) % STATIONS.length].id);
    if (!radio.playing) toggleRadio();
  }, [radio.stationId, radio.playing]);
  const onKey = (code) => {
    if (code === "Escape") pause(); // instead of closing the window
    else if (code === "KeyV") onView();
    else if (code === "KeyR" && hasRadio) toggleRadio();
    else if (code === "KeyN" && hasRadio) nextStation();
    else return false;
    return true;
  };
  const { read, letGo, thumbProps } = useDriving({ driving, onKey });
  useEffect(() => {
    if (!driving) letGo();
  }, [driving, letGo]);

  // The engine, the tyres and the rain, for as long as it's being driven. They need a press first, so they start with it.
  const beds = useRef(null);
  useEffect(() => {
    if (!driving || !moved) return undefined;
    const made = { engine: engineBed(), tyres: airBed({ pitch: 2100, sharp: 0.5 }), slide: airBed({ pitch: 800, sharp: 2.2 }), rain: airBed({ pitch: 2600, sharp: 0.4 }) };
    beds.current = made;
    return () => {
      beds.current = null;
      Object.values(made).forEach((bed) => bed.stop());
    };
  }, [driving, moved]);
  useEffect(() => {
    beds.current?.rain.set({ level: inside ? 0.026 : 0.018, pitch: inside ? 1500 : 2600, smooth: 0.3 });
  }, [inside, driving, moved]);

  useEffect(() => {
    if (!news) return undefined;
    const timer = setTimeout(() => setNews(null), WORDS_LAST);
    return () => clearTimeout(timer);
  }, [news]);

  const quiet = useRef(0); // steps before another knock is heard
  useGameLoop({
    running: driving,
    onStep: () => {
      const input = read();
      const lamps = drive.lamps.join();
      const { round, passed } = stepTrip(trip, input);
      follow(camera, drive, reduceMotion);
      if (!drive.moved) return;
      if (!moved) setMoved(true);
      const air = carAir(drive, input.gas, inside, car.voice);
      for (const name of ["engine", "tyres", "slide"]) beds.current?.[name].set(air[name]);
      quiet.current -= 1;
      if (drive.knock > KNOCK && quiet.current <= 0) {
        crashSound(Math.min(1, drive.knock / 12));
        quiet.current = 12;
      }
      if (round && timed) {
        lapSound(!best || trip.time < best.time);
        setNews(null);
        setState("done");
        onFinish();
      } else if (round) {
        if (lamps !== "true,true") setNews({ text: "Back at the last houses. Your headlights are mended." });
      } else if (passed) {
        setNews({ text: `${nameAt(road, passed.metres)}, ${timeText(passed.time)}.${passed.gap === null ? "" : ` ${gapText(passed.gap)}${passed.gap ? " your best." : " with your best."}`}` });
      } else if (drive.lamps.join() !== lamps) {
        lampBreakSound();
        setNews({ text: `${lampLine(drive.lamps)} It’ll be mended at the last houses.` });
      }
      if (drive.ticks % 6 === 0) {
        setClock(timed ? drive.time : drive.travelled);
        setGap(gapNow(trip));
        setWhere(nameAt(road, drive.at));
      }
    },
    onDraw: draw,
    onAway: pause,
  });

  const resume = () => {
    setState("driving");
    canvasRef.current?.focus({ preventScroll: true });
  };
  const box = dashParts(width, height).radio;
  const key = (left, wide) => ({ left: left * scale, top: box.y * scale, width: wide * scale, height: box.height * scale });

  return (
    <div className="relative flex w-full flex-col gap-3">
      <div className="st-night-drive-top flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[1.25rem] leading-tight tabular-nums">{timed ? timeText(state === "done" ? trip.time : clock * 1000) : `${(clock / 1609.3).toFixed(1)} miles`}</p>
          <p className="text-sm tabular-nums text-[var(--st-ink-soft)]">{!best ? car.name : gap === null || !driving ? `Best ${timeText(best.time)}` : `${gapText(gap)}${Math.abs(gap) < 50 ? "" : " your best"}`}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onView} className="st-hand st-button">{inside ? "From behind" : "From inside"}</button>
          <button type="button" disabled={!driving} onClick={pause} className="st-hand st-button">Pause</button>
        </div>
      </div>
      <div ref={boxRef} className="st-night-drive relative w-full overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-strong)] bg-[#0d0d0d]">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          tabIndex={0}
          aria-label={`${car.name} on ${road.name.toLowerCase()}, at night, in the rain. Drive with the arrow keys. Space is the handbrake.`}
          {...thumbProps}
          className="absolute left-0 top-0 touch-none select-none outline-none"
          style={{ width: width * scale, height: height * scale, imageRendering: "pixelated", WebkitTouchCallout: "none" }}
        />
        {inside && hasRadio && driving ? (
          <>
            <button type="button" onClick={toggleRadio} aria-label={`${radio.playing ? "Pause" : "Play"} radio, ${radio.station.name}`} className="st-hand st-dash-key" style={key(box.x, box.width - box.next - 2)} />
            <button type="button" onClick={nextStation} aria-label="Next station" className="st-hand st-dash-key" style={key(box.x + box.width - box.next, box.next)} />
          </>
        ) : null}
        {state === "paused" ? <GameOverlay title="Paused" actions={[{ label: "Carry on", onClick: resume }, { label: "Start again", onClick: onAgain }, { label: "Another car", onClick: onCars }, { label: "Leave", onClick: onFront }]} /> : null}
        {state === "done" ? (
          <GameOverlay title={timeText(trip.time)} actions={[{ label: "Go again", onClick: onAgain }, { label: "Another car", onClick: onCars }, { label: "Leave", onClick: onFront }]}>
            <Finish trip={trip} />
          </GameOverlay>
        ) : null}
      </div>
      <p role="status" className="min-h-[1.5rem] text-center text-sm text-[var(--st-ink-soft)]">
        {state === "done" ? null : news ? <span className="text-[var(--st-ink)]">{news.text}</span> : moved ? where : (
          <>
            <span className="st-with-keys">Up to go, Down to brake, Left and Right to steer. Space is the handbrake.{timed ? " The clock starts when you do." : ""}</span>
            <span className="st-with-thumbs">Your left thumb steers, from wherever you put it. The right side brakes. The car goes by itself{timed ? ", and the clock starts when you touch the road" : ""}.</span>
          </>
        )}
      </p>
    </div>
  );
}
