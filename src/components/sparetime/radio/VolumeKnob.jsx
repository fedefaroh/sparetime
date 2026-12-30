import { useRef } from "react";
import Knob from "@/components/sparetime/radio/Knob";
import { setRadioVolume } from "@/lib/playback";

const SWEEP = 135; // degrees either side of straight up

/** Volume, from one stop to the other. It turns with the hand, and stops where a real one would. */
export default function VolumeKnob({ volume }) {
  const held = useRef(0); // where the hand has it, before it's rounded to a mark
  const percent = Math.round(volume * 100);
  return (
    <Knob
      angle={(percent / 100) * SWEEP * 2 - SWEEP}
      marks={11}
      at={percent / 10}
      onHold={() => { held.current = percent; }}
      onTurn={(by) => {
        held.current = Math.min(100, Math.max(0, held.current + (by / (SWEEP * 2)) * 100));
        const next = Math.round(held.current / 5) * 5;
        if (next !== percent) setRadioVolume(next / 100);
      }}
    >
      <input type="range" aria-label="Volume" aria-valuetext={`${percent}%`} min={0} max={100} step={5} value={percent} onChange={(event) => setRadioVolume(Number(event.target.value) / 100)} />
    </Knob>
  );
}
