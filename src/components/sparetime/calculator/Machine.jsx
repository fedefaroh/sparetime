import CalculatorKeypad from "@/components/sparetime/calculator/CalculatorKeypad";
import Tape from "@/components/sparetime/calculator/Tape";
import { displayText, formatNumber, pendingText } from "@/lib/calculator-engine";

/** The desk calculator: the paper, the display and the keys. */
export default function Machine({ desk, onAction }) {
  const { machine, tape, memory, before } = desk;
  const shown = displayText(machine);
  return (
    <div>
      <Tape lines={tape} onUse={(value) => onAction({ type: "use", value })} onWord={(id, word) => onAction({ type: "word", id, word })} onTear={() => onAction({ type: "tear" })} />
      <div className="st-calc">
        <div role="status" aria-live="polite" aria-atomic="true" aria-label="Display" className="st-calc-display">
          <p className="flex min-h-[1.3em] justify-between gap-3 text-[13px] text-[var(--st-display-soft)]">
            <span className="shrink-0">{memory === null ? "" : `M ${formatNumber(memory)}`}</span>
            <span className="truncate" dir="rtl"><bdi dir="ltr">{pendingText(machine)}</bdi></span>
          </p>
          <p className={`truncate font-display leading-tight tabular-nums ${shown.length > 14 ? "text-[1.375rem]" : "text-[2rem]"}`}>{shown}</p>
        </div>
        <CalculatorKeypad pendingOp={machine.typing ? null : machine.op} can={{ memory: memory !== null, undo: before.length > 0 }} onAction={onAction} />
      </div>
    </div>
  );
}
