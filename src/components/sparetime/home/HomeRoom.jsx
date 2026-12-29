import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import ClockDock from "@/components/sparetime/ClockDock";
import { useInstalledPrograms } from "@/components/sparetime/InstalledProgramsProvider";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import HomeDoor from "@/components/sparetime/home/HomeDoor";
import HomeRadio, { radioLine } from "@/components/sparetime/home/HomeRadio";
import HomeShelf from "@/components/sparetime/home/HomeShelf";
import { useComingIn } from "@/hooks/useComingIn";
import { useMinute } from "@/hooks/useMinute";
import { getReady } from "@/hooks/useReadyPrograms";
import { useSaves } from "@/hooks/useSaves";
import { isProgramLaunchable } from "@/lib/availability";
import { shortTime, weekdayDate } from "@/lib/clock-format";
import { useClockStore } from "@/lib/clock-store";
import { dayPart } from "@/lib/day-part";
import { createRoom, drawRows, planOf } from "@/lib/home-room";
import { FRAME_MS } from "@/lib/home-scene";
import { isNoted, whatIsWaiting } from "@/lib/home-waiting";
import { greeting } from "@/lib/person";
import { DRAWING_KEY, isDrawing } from "@/lib/pixel-draw-store";
import { radioLevel, recallRadio, toggleRadio, useRadio } from "@/lib/playback";
import { STATIONS, stationIndex } from "@/lib/radio-stations";
import { readStoredString } from "@/lib/storage";

// The room as it was left this visit: the lamp (null follows the hour), the blind, and how far the rain has fallen.
const left = { lamp: null, blind: 0, blindTo: 0, frame: 0 };
let built = { key: "", room: null };
/** The same room again if nothing in it has changed, so coming home is instant. */
function roomFor(plan, part, things) {
  const key = [plan.w, plan.h, plan.scale, plan.columns, plan.plinth, part, things.date.toDateString(), things.lamp, things.noted, things.tuner, things.drawing?.join("")].join();
  if (built.key !== key) built = { key, room: createRoom(plan, part, things) };
  return built.room;
}
/** A drawn piece as a CSS picture. */
function sheetOf(piece) {
  const sheet = Object.assign(document.createElement("canvas"), { width: piece.width, height: piece.height });
  const context = sheet.getContext("2d");
  if (!context) return "none";
  const image = context.createImageData(piece.width, piece.height);
  piece.pixels.forEach((gray, i) => image.data.set([gray, gray, gray, 255], i * 4));
  context.putImageData(image, 0, 0);
  return `url(${sheet.toDataURL()})`;
}

/**
 * Home: a room in the light of the hour. The name is cut into the beam, the window stands over the shelves, and the
 * cabinet holds everything there is to open. The room is one picture (home-room.js); buttons and words lie exactly on
 * it. What's on the wall and the sill works: the radio, the lamp and the blind, and the clock, the calendar, the
 * picture and the plant open their programs. With reduced motion nothing moves by itself.
 */
export default function HomeRoom({ programs, lastId, rainFalling, arriving, returning, onArrived, onOpen, onOpenClock }) {
  const { name } = usePreferences();
  const { isInstalled } = useInstalledPrograms();
  const now = useMinute();
  const saves = useSaves();
  const radio = useRadio();
  const { timers } = useClockStore();
  const part = now ? dayPart(now) : null;
  const [size, setSize] = useState(null);
  const [lampAsked, askLamp] = useState(left.lamp);
  const [blindDown, setBlindDown] = useState(left.blindTo === 1);
  const [hint, setHint] = useState(null);
  const stageRef = useRef(null);
  const roomRef = useRef(null);
  const artRef = useRef(null);
  const paintRef = useRef(null);
  const heard = useRef(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const measure = () => stage.clientWidth && stage.clientHeight && setSize((was) => (was?.w === stage.clientWidth && was.h === stage.clientHeight ? was : { w: stage.clientWidth, h: stage.clientHeight }));
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    measure();
    return () => observer.disconnect();
  }, []);
  useEffect(() => recallRadio(), []);

  const standing = programs.filter(({ category }) => category !== "system");
  const find = (id) => programs.find((program) => program.id === id);
  const hasRadio = isInstalled("radio");
  const tuner = hasRadio && radio.used;
  const timing = isInstalled("clock") && timers.some(({ status }) => status === "running");
  const shown = programs.map(({ id }) => id).join();
  const lamp = lampAsked ?? (part === "evening" || part === "night");
  const today = now?.toDateString();

  const foot = timing || saves === false;
  const plan = useMemo(() => size && planOf(size.w, size.h, standing.length, foot), [size, standing.length, foot]);
  const room = useMemo(() => {
    if (!plan || !part) return null;
    const drawing = readStoredString(DRAWING_KEY) ?? "";
    return roomFor(plan, part, { lamp, date: new Date(), tuner, noted: isNoted(readStoredString), drawing: isDrawing(drawing) && drawing.includes("1") ? Array.from(drawing, Number) : null });
  }, [plan, part, lamp, tuner, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const boards = useMemo(() => (room ? sheetOf(drawRows(plan.shelf.w, plan.columns, part)) : "none"), [room && plan, part]); // eslint-disable-line react-hooks/exhaustive-deps
  const face = useMemo(() => (room ? sheetOf(room.key()) : "none"), [room]);
  const where = useMemo(
    () => (part ? whatIsWaiting(part, programs.filter(({ id }) => isProgramLaunchable(id)), readStoredString, lastId) : null),
    [part, shown, lastId], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    heard.current = { on: radio.playing, place: stationIndex(radio.stationId) / (STATIONS.length - 1) };
    paintRef.current?.();
  }, [radio.playing, radio.stationId]);

  // The living picture. Nothing is drawn while the page is hidden.
  useLayoutEffect(() => {
    const canvas = artRef.current;
    const context = room ? canvas.getContext("2d") : null;
    if (!context) return undefined;
    canvas.width = room.width;
    canvas.height = room.height;
    const image = context.createImageData(room.width, room.height);
    const target = new Uint32Array(image.data.buffer);
    const paint = () => {
      room.frame(target, left.frame, { still: !rainFalling, blind: left.blind, now: new Date(), radio: { ...heard.current, level: rainFalling ? Math.min(1, radioLevel()) : 0.3 } });
      context.putImageData(image, 0, 0);
    };
    paintRef.current = paint;
    paint();
    const timer = rainFalling ? setInterval(() => {
      if (document.hidden) return;
      left.frame += 1;
      left.blind += Math.max(-0.14, Math.min(0.14, left.blindTo - left.blind));
      paint();
    }, FRAME_MS) : null;
    return () => {
      paintRef.current = null;
      clearInterval(timer);
    };
  }, [room, rainFalling]);
  // Reduced motion: the clock's hands still have to move.
  useEffect(() => {
    if (!rainFalling) paintRef.current?.();
  }, [now, rainFalling]);

  const glassRef = useComingIn({ arriving, returning, plan: room ? plan : null, roomRef, onArrived });

  const place = ({ x, y, w, h }) => ({ position: "absolute", left: x * plan.scale, top: y * plan.scale, width: w * plan.scale, height: h * plan.scale });
  const point = (program) => {
    setHint(program ? `Open ${program.name}` : null);
    getReady(program);
  };
  const turnLamp = () => {
    left.lamp = !lamp;
    askLamp(!lamp);
  };
  const pullBlind = () => {
    left.blindTo = blindDown ? 0 : 1;
    setBlindDown(!blindDown);
    if (!rainFalling) {
      left.blind = left.blindTo;
      paintRef.current?.();
    }
  };
  const thing = (id, words, act, more = {}) => {
    const spot = room?.spots[id];
    if (!spot || !act) return null;
    const [x, y, w, h] = spot;
    return <button key={id} type="button" aria-label={words} title={words} onClick={act} onPointerEnter={() => setHint(words)} onPointerLeave={() => setHint(null)} onFocus={() => setHint(words)} onBlur={() => setHint(null)} className="st-hand" style={place({ x, y, w, h })} {...more} />;
  };
  const opens = (spot, id, words) => {
    const program = find(id);
    return thing(spot, words, program && (() => onOpen(program)));
  };
  const written = part ? isNoted(readStoredString) : false;
  const u = (plan?.scale ?? 2) / 2;
  const rest = saves === false ? "This browser isn’t keeping your work" : tuner && radioLine(radio) ? (plan?.wide || !radio.playing ? radioLine(radio) : radio.station.name) : saves === null ? "" : plan && !plan.greet && part ? greeting(part, name) : "Your work is kept on this device";

  return (
    <div ref={stageRef} className="st-room-stage" data-arriving={arriving ? "true" : undefined}>
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        {/* Lettering cut into whatever it lies on: a dark floor the grain shows through, shade under the upper edge, a lit slope at the foot, and light on the lip below. */}
        <filter id="st-cut" x="-4%" y="-20%" width="108%" height="150%" colorInterpolationFilters="sRGB">
          <feOffset in="SourceAlpha" dx={0.4 * u} dy={1.1 * u} result="d" /><feOffset in="SourceAlpha" dy={-0.9 * u} result="u" /><feOffset in="SourceAlpha" dx={0.1 * u} dy={1.15 * u} result="l" />
          <feFlood floodColor="#0b0b0b" floodOpacity=".82" /><feComposite in2="SourceAlpha" operator="in" result="floor" />
          <feFlood floodColor="#8a8a8a" floodOpacity=".34" /><feComposite in2="SourceAlpha" operator="in" /><feComposite in2="u" operator="out" result="slope" />
          <feFlood floodColor="#000" floodOpacity=".95" /><feComposite in2="SourceAlpha" operator="in" /><feComposite in2="d" operator="out" result="shade" />
          <feFlood floodColor="#fff" floodOpacity=".62" /><feComposite in2="l" operator="in" /><feComposite in2="SourceAlpha" operator="out" result="light" />
          <feMerge><feMergeNode in="light" /><feMergeNode in="floor" /><feMergeNode in="slope" /><feMergeNode in="shade" /></feMerge>
        </filter>
      </svg>
      <h1 className="sr-only">Sparetime</h1>
      <div
        ref={roomRef}
        className="st-home-room"
        data-kind={plan ? (plan.wide ? "wide" : plan.small ? "small" : "narrow") : undefined}
        data-short={plan?.wide && plan.rows < 3 ? "true" : undefined}
        data-tiny={plan?.small && plan.w < 176 ? "true" : undefined}
        data-reduce-motion={rainFalling ? undefined : "true"}
        style={plan ? { "--u": u, width: size.w, height: plan.h * plan.scale - size.h > 4 ? plan.h * plan.scale : size.h } : undefined}
      >
        <canvas ref={artRef} aria-hidden="true" style={plan ? { width: plan.w * plan.scale, height: plan.h * plan.scale } : undefined} />
        {room ? (
          <>
            {room.display ? <p className="st-room-now" style={place(room.display)}><span aria-hidden="true">{now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span><span className="sr-only">{`${weekdayDate(now)}, `}</span><b>{shortTime(now)}</b></p> : <p className="sr-only">{`${weekdayDate(now)}, ${shortTime(now)}`}</p>}
            <div className="st-room-things">
              {opens("picture", "pixel-draw", "Open Pixel Draw")}
              {opens("clock", "clock", "Open Clock")}
              {opens("calendar", "calendar", written ? "A note for today. Open Calendar" : "Open Calendar")}
              {thing("blind", blindDown ? "Raise the blind" : "Lower the blind", pullBlind)}
              {hasRadio ? thing("radio", `${radio.playing ? "Pause" : "Play"} the radio on the sill`, toggleRadio) : null}
              {thing("lamp", lamp ? "Turn the lamp off" : "Turn the lamp on", turnLamp)}
              {opens("plant", "windowsill", "Open Windowsill")}
            </div>
            {tuner ? <HomeRadio style={place({ x: room.spots.tuner[0], y: room.spots.tuner[1], w: room.spots.tuner[2], h: room.spots.tuner[3] })} room={room.spots.tuner[2] * plan.scale} onOpen={() => find("radio") && onOpen(find("radio"))} /> : null}
            <HomeDoor plan={plan} place={place} face={face} part={part} name={name} where={where} start={find("radio") ?? standing[0] ?? find("more-programs") ?? programs[0]} onOpen={onOpen} onHint={point} />
          </>
        ) : null}
        {/* The programs are here from the first, so the one you came from can take the focus. */}
        <HomeShelf plan={plan ?? FIRST} place={plan ? place : () => undefined} boards={boards} programs={programs} reduceMotion={!rainFalling} onOpen={onOpen} onHint={point} />
        {plan ? (
          <div className="st-room-says" data-quiet={plan.plinth ? undefined : "true"} style={place({ x: 7, y: plan.h - 13, w: plan.w - 14, h: 13 })}>
            {hint ? <span aria-hidden="true">{hint}</span> : <ClockDock onOpen={onOpenClock} rest={<span>{rest}</span>} />}
          </div>
        ) : null}
      </div>
      {arriving ? <div ref={glassRef} aria-hidden="true" className="st-room-glass" /> : null}
    </div>
  );
}
const FIRST = planOf(1280, 800, 16); // before the page has been measured
