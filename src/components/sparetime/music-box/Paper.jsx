import { memo } from "react";
import { TEETH, barSteps, holeAt, toothName } from "@/lib/music-box";
import { STEP_WIDTH } from "@/components/sparetime/music-box/useComb";

const DOWN = Array.from({ length: TEETH }, (_, row) => TEETH - 1 - row); // the high notes are at the top

/** One step of paper. It's only drawn again when its own holes change. `teeth` is its holes, as "0,4". */
const Step = memo(function Step({ step, teeth, line, where, stop, locked }) {
  const open = teeth.split(",");
  return (
    <div className={`st-step ${line}`}>
      {DOWN.map((tooth) => {
        const isHole = open.includes(String(tooth));
        return <button key={tooth} type="button" data-hole={holeAt(step, tooth)} tabIndex={stop === tooth ? 0 : -1} aria-pressed={isHole} aria-disabled={locked || undefined} aria-label={`${toothName(tooth)}, ${where}`} className={`st-punch ${isHole ? "is-hole" : ""} ${locked ? "cursor-default" : "st-hand"}`} />;
      })}
    </div>
  );
});

/** The whole strip, with its bars numbered along the top. `stop` is the one place Tab lands on. */
export default function Paper({ strip, bar, onBar, stop, locked }) {
  const size = barSteps(strip);
  const byStep = Array.from({ length: strip.bars * size }, () => []);
  for (const hole of strip.holes) byStep[Math.floor(hole / TEETH)].push(hole % TEETH);
  return (
    <div>
      <div className="flex">
        {Array.from({ length: strip.bars }, (_, index) => (
          <button key={index} type="button" aria-pressed={bar === index} onClick={() => onBar(bar === index ? null : index)} className="st-hand st-bar" style={{ width: size * STEP_WIDTH }}><span className="sr-only">Bar </span>{index + 1}</button>
        ))}
      </div>
      <div className="flex">
        {byStep.map((teeth, step) => {
          const beat = Math.floor((step % size) / 2) + 1;
          return <Step key={step} step={step} teeth={teeth.join(",")} locked={locked} line={step % size === 0 ? "is-bar" : step % 2 === 0 ? "is-beat" : ""} where={`bar ${Math.floor(step / size) + 1}, beat ${beat}${step % 2 ? " and a half" : ""}`} stop={Math.floor(stop / TEETH) === step ? stop % TEETH : -1} />;
        })}
      </div>
    </div>
  );
}
