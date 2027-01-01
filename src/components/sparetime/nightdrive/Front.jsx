import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import Fork from "@/components/sparetime/nightdrive/Fork";
import { useAround } from "@/components/sparetime/nightdrive/useAround";
import { inHand } from "@/components/sparetime/nightdrive/usePad";
import Wheel from "@/components/sparetime/nightdrive/Wheel";
import { useRadioKey } from "@/components/sparetime/nightdrive/useRadioKey";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { WITH_FRIENDS } from "@/lib/night-drive-friends";
import { leftWords } from "@/lib/night-drive-nights";
import { wayId } from "@/lib/night-drive-table";
import { planClose } from "@/lib/program-history";
import { isRegisteredProgram } from "@/lib/program-registry";

// The two ways the road goes: [which side, mode, name, what it is].
const WAYS = [[-1, "job", "Night Shift", "Twelve jobs to do before morning."], [1, "free", "Just Drive", "No clock. Go wherever you like."]];

const LABELS = WAYS.map(([way, , name, about]) => ({ way, label: `${name}. ${about}` }));
const KEYS = { ArrowUp: "gas", KeyW: "gas", ArrowDown: "brake", KeyS: "brake", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
const [LOOKED, ASKS] = [2600, 6500]; // ms until you've stopped and looked round, and until it asks which way

/**
 * The front of Night Drive: the road splits, and you choose which way tonight goes. `road` and `car` are the ones you last chose, or your own, `left` the drive
 * you left part of the way round, or null, and `unkept` whether the browser won't save. `time` and `weather` are the night you last chose. `arriving` has you coming up to it in the dark, as the program opens.
 */
export default function Front({ road, car, time, weather, left, unkept, arriving, onChoose, onCarryOn, onClose }) {
  // The road you left is made ready to carry on along, once the lights have come up and there's nothing moving to hold up.
  const [ready, setReady] = useState(false); // it's there to be seen
  const [real, setReal] = useState(true); // and a place, not a painting of one
  const [settled, setSettled] = useState(false);
  const [asks, setAsks] = useState(false);
  const next = left ? wayId(left) : road;
  const onReady = useCallback((drawn) => { setReady(true); setReal(drawn); }, []);
  useEffect(() => {
    if (!ready) return undefined;
    const timers = [setTimeout(() => setSettled(true), arriving ? LOOKED : 300), setTimeout(() => setAsks(true), ASKS)];
    return () => timers.forEach(clearTimeout);
  }, [ready, arriving]);
  useAround(settled ? next : "");
  const { reduceMotion } = useSparetime();
  const router = useRouter();
  const radio = useRadioKey();
  const [side, setSide] = useState(0);
  const [going, setGoing] = useState(0);
  const hands = useRef({ gas: 0, brake: 0, steer: 0 });
  const held = useRef(new Set());
  const driven = useRef(false); // you've set off by yourself, so left and right are the wheel's
  const canDrive = real && !reduceMotion;
  const hold = () => {
    const on = (what) => Number([...held.current].some((code) => KEYS[code] === what));
    hands.current = { gas: on("gas"), brake: on("brake"), steer: on("right") - on("left") };
  };
  useEffect(() => {
    const letGo = () => { held.current.clear(); hands.current = { gas: 0, brake: 0, steer: 0 }; };
    window.addEventListener("blur", letGo);
    return () => window.removeEventListener("blur", letGo);
  }, []);
  const point = (way) => !going && !(way && driven.current) && setSide(way);
  const modeOf = (way) => WAYS.find(([each]) => each === way)[1];
  const go = (way) => {
    setSide(way);
    // Pressed a second time, or with nothing to see yet, you're there.
    if (reduceMotion || going || !ready) onChoose(modeOf(going || way));
    else setGoing(way);
  };
  const back = planClose(router.state.location.state, isRegisteredProgram).origin?.kind === "program" ? "Back" : "Home";
  const pointing = (way) => ({ onPointerEnter: (event) => event.pointerType === "mouse" && point(way), onPointerLeave: (event) => event.pointerType === "mouse" && point(0), onFocus: (event) => (inHand() || event.currentTarget.matches(":focus-visible")) && point(way), onBlur: () => point(0) });
  const home = { id: "home", label: back === "Home" ? "Close Night Drive, back to Home" : "Close Night Drive, back to where you were", words: back, onClick: onClose };
  const ways = WAYS.map(([way, mode, name]) => ({ id: mode, label: name, on: side === way, onClick: () => go(way), more: pointing(way) }));
  const more = [
    ...(left ? [{ id: "left", label: "Carry on", on: !side, onClick: onCarryOn }] : []),
    ...(WITH_FRIENDS ? [{ id: "friends", label: "With Friends", onClick: () => onChoose("friends") }] : []),
    ...(radio ? [radio] : []),
  ];
  const chosen = WAYS.find(([way]) => way === side);
  const line = chosen ? <><b>{chosen[2]}.</b> {chosen[3]}</> : unkept ? "This browser isn’t letting Sparetime save. You can still drive." : left && !asks ? leftWords(left, true) : <>Which way tonight?{canDrive ? <span className="st-with-keys"> Pick one, or hold Up and drive there.</span> : null}</>;
  return (
    <Wheel
      heading="Night Drive"
      rows={(width) => (width >= 640 || !more.length ? [[home, ...more, ...ways]] : [ways, [home, ...more]])}
      line={line}
      onEscape={onClose}
      onKeyDown={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const does = KEYS[event.code];
        if (!does) return;
        const turns = does === "left" || does === "right";
        if (turns && !driven.current && !hands.current.gas) {
          if (event.code.startsWith("Arrow")) event.currentTarget.querySelector(`[data-key="${does === "left" ? "job" : "free"}"]`)?.focus();
          return;
        }
        if (!canDrive) return;
        event.preventDefault();
        held.current.add(event.code);
        if (!turns) setSide(0);
        hold();
      }}
      onKeyUp={(event) => { held.current.delete(event.code); hold(); }}
    >
      {(box) => <Fork box={box} car={car} time={time} weather={weather} arriving={arriving} side={side} going={going} ways={LABELS} hands={hands} driven={driven} next={next} onReady={onReady} onSide={point} onGo={go} onThere={(way, picture) => onChoose(modeOf(way), picture)} />}
    </Wheel>
  );
}
