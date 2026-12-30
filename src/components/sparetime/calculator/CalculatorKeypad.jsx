import { useCallback } from "react";
import Drawn from "@/components/sparetime/bulletin/Drawn";
import { OP_LABEL } from "@/lib/calculator-engine";
import { drawCap, hasSign } from "@/lib/calculator-pieces";

const digit = (value) => [value, { action: { type: "digit", digit: value }, tone: "digit" }];
const operator = (op, name) => [OP_LABEL[op], { name, action: { type: "operator", op }, tone: "op" }];
/** Every key by its label: what it's called, what it does, and which cap it has. Where each is, is in calculator-room.js. */
const KEYS = Object.fromEntries([
  ["MC", { name: "Empty the memory", action: { type: "forget" }, needs: "memory" }],
  ["MR", { name: "Use the number in memory", action: { type: "recall" }, needs: "memory" }],
  ["M+", { name: "Add to memory", action: { type: "remember" } }],
  ["Undo", { name: "Undo", action: { type: "undo" }, needs: "undo" }],
  ["C", { name: "Clear", action: { type: "clear" } }],
  ["±", { name: "Change the sign", action: { type: "sign" } }],
  ["%", { name: "Percent", action: { type: "percent" } }],
  ["Del", { name: "Delete the last digit", action: { type: "backspace" } }],
  [".", { name: "Decimal point", action: { type: "decimal" }, tone: "digit" }],
  ["=", { name: "Equals", action: { type: "equals" }, tone: "main" }],
  operator("/", "Divide"), operator("*", "Multiply"), operator("-", "Subtract"), operator("+", "Add"),
  ..."0123456789".split("").map(digit),
]);

/** One key in its well. The cap goes down when it's pressed, from the screen or the keyboard, and `held` keeps it down. */
export function Key({ label, name, tone = "work", held, down, off, style, onPress }) {
  const draw = useCallback((w, h) => drawCap(w, h, tone, label, held), [tone, label, held]);
  return (
    <button type="button" aria-label={name} aria-pressed={held} aria-disabled={off || undefined} data-down={held || down || undefined} data-tone={tone} onClick={() => (off ? null : onPress())} className="st-hand st-till-key" style={style}>
      <span><Drawn draw={draw} />{hasSign(label) ? null : <b>{label}</b>}</span>
    </button>
  );
}

/** The keys. `can` says whether there is a memory to use and anything to undo, and `down` is the action the keyboard just did. */
export default function CalculatorKeypad({ plan, place, pendingOp, down, can, onAction }) {
  return (
    <div role="group" aria-label="Keys">
      {[...new Set(plan.rows.flat())].map((label) => {
        const { name = label, action, tone, needs } = KEYS[label];
        const same = down && down.type === action.type && down.digit === action.digit && down.op === action.op;
        return <Key key={label} label={label} name={name} tone={tone} held={action.type === "operator" ? action.op === pendingOp : undefined} down={same} off={needs && !can[needs]} style={place(plan.places[label])} onPress={() => onAction(action)} />;
      })}
    </div>
  );
}
