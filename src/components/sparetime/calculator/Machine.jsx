import CalculatorKeypad, { Key } from "@/components/sparetime/calculator/CalculatorKeypad";
import Handle from "@/components/sparetime/calculator/Handle";
import Tape from "@/components/sparetime/calculator/Tape";
import Wheels from "@/components/sparetime/calculator/Wheels";
import { displayText, formatNumber, pendingText } from "@/lib/calculator-engine";

/** The adding machine: the paper climbing out of it, the wheels behind their glass, the keys, and the handle. `covered` while a helper's sheet lies over the keys. */
export default function Machine({ desk, plan, place, down, quiet, covered, onAction }) {
  const { machine, tape, memory, before } = desk;
  const { glass, strip, scale } = plan, shown = displayText(machine), held = memory === null ? "" : formatNumber(memory);
  return (
    <>
      <Tape plan={plan} place={place} lines={tape} covered={covered} onUse={covered ? null : (value) => onAction({ type: "use", value })} onWord={(id, word) => onAction({ type: "word", id, word })} />
      {covered && plan.shape === "narrow" ? null : <Key label="Tear off" name="Tear off the paper" off={!tape.length} style={place(plan.tear)} onPress={() => onAction({ type: "tear" })} />}
      {plan.memory ? <p className="st-till-memory" style={place(plan.memory)}><span>Memory</span><b>{held || "empty"}</b></p> : null}
      <div inert={covered || undefined}>
        <div role="status" aria-live="polite" aria-atomic="true" aria-label="Display" className="st-till-glass" style={place(glass)}>
          <p style={{ height: strip * scale }}>
            <span>{plan.memory || !held ? "" : `M ${held}`}</span>
            <span className="truncate" dir="rtl"><bdi dir="ltr">{pendingText(machine)}</bdi></span>
          </p>
          <Wheels box={{ w: glass.w, h: glass.h - strip }} scale={scale} text={machine.error ? "" : shown} shut={Boolean(machine.error)} quiet={quiet} />
          <p className={machine.error ? "st-till-trouble" : "sr-only"}>{shown}</p>
        </div>
        <CalculatorKeypad plan={plan} place={place} pendingOp={machine.typing ? null : machine.op} down={down} can={{ memory: memory !== null, undo: before.length > 0 }} onAction={onAction} />
        {plan.handle ? <Handle plan={plan} place={place} prints={tape.at(-1)?.id ?? 0} quiet={quiet} onPull={() => onAction({ type: "equals" })} /> : null}
      </div>
    </>
  );
}
