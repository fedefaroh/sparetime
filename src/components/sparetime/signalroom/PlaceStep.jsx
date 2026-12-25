import { useState } from "react";
import TapeButton from "@/components/sparetime/signalroom/TapeButton";
import { ROOMS, judgeRoom } from "@/lib/signal-case";
import { TAPES } from "@/lib/signal-tapes";

/** The rooms in their places, either side of the hall. */
function FloorPlan({ chosen, onChoose, disabled }) {
  const room = (index) => {
    const { id, name } = ROOMS[index];
    return (
      <button type="button" disabled={disabled} aria-pressed={chosen === id} onClick={() => onChoose(id)} className={`st-hand st-button min-h-[4.5rem] w-full whitespace-normal ${chosen === id ? "st-on" : ""}`}>
        {name}
      </button>
    );
  };
  return (
    <div role="group" aria-label="Floor plan" className="grid grid-cols-[1fr_3.25rem_1fr] gap-1">
      {room(0)}
      <div aria-hidden="true" className="row-span-2 flex items-center justify-center rounded-[var(--st-radius)] bg-[var(--st-surface-2)] text-sm text-[var(--st-ink-soft)]">Hall</div>
      {room(1)}
      {room(2)}
      {room(3)}
    </div>
  );
}

/** Step 3: match what is behind the piano to a room. */
export default function PlaceStep({ desk, words, solved, onAnswer, onChange }) {
  const [chosen, setChosen] = useState(null);
  const room = ROOMS.find(({ id }) => id === chosen);
  const choose = (id) => {
    if (ROOMS.some((one) => one.id === desk.tape)) desk.stop();
    setChosen(id);
    onChange();
  };
  return (
    <div className="space-y-4">
      <TapeButton desk={desk} id="room" label="Play the cleaned tape" words={words && TAPES.room.words} primary={!solved} />
      <FloorPlan chosen={chosen} onChoose={choose} disabled={solved} />
      {room ? (
        <div className="space-y-3 rounded-[var(--st-radius)] border border-[var(--st-border-strong)] p-4">
          <p className="text-[15px] leading-relaxed"><span className="font-semibold">{room.name}.</span> {room.about}</p>
          <TapeButton desk={desk} id={room.id} label="Play its test tape" words={words && room.heard} />
          {solved ? null : <button type="button" onClick={() => onAnswer(judgeRoom(room.id))} className="st-hand st-button">The piano was here</button>}
        </div>
      ) : <p className="text-[15px] text-[var(--st-ink-soft)]">Choose a room to hear its test tape.</p>}
    </div>
  );
}
