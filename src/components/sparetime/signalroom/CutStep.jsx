import { useState } from "react";
import Choices from "@/components/sparetime/signalroom/Choices";
import TapeButton from "@/components/sparetime/signalroom/TapeButton";
import { TAPES } from "@/lib/signal-tapes";

/** Step 4, asked twice about one tape: what is heard at the cut, then when it was. */
export default function CutStep({ desk, words, solved, question, options, judge, onAnswer, onChange }) {
  const [chosen, setChosen] = useState(null);
  return (
    <div className="space-y-4">
      <TapeButton desk={desk} id="cut" label="Play the moment it was lost" words={words && TAPES.cut.words} primary={!solved} />
      <Choices title={question} options={options} chosen={chosen} disabled={solved} onChoose={(id) => { setChosen(id); onChange(); }} />
      {solved ? null : <button type="button" disabled={!chosen} onClick={() => onAnswer(judge(chosen))} className="st-hand st-button">Enter it</button>}
    </div>
  );
}
