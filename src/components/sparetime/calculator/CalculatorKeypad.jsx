import { OP_LABEL } from "@/lib/calculator-engine";

const digit = (value, more) => ({ label: value, action: { type: "digit", digit: value }, ...more });
const operator = (op, name) => ({ label: OP_LABEL[op], name, action: { type: "operator", op } });
const KEYS = [
  { label: "MC", name: "Empty the memory", action: { type: "forget" }, small: true, needs: "memory" },
  { label: "MR", name: "Use the number in memory", action: { type: "recall" }, small: true, needs: "memory" },
  { label: "M+", name: "Add to memory", action: { type: "remember" }, small: true },
  { label: "Undo", name: "Undo", action: { type: "undo" }, small: true, needs: "undo" },
  { label: "C", name: "Clear", action: { type: "clear" } },
  { label: "±", name: "Change the sign", action: { type: "sign" } },
  { label: "%", name: "Percent", action: { type: "percent" } },
  operator("/", "Divide"),
  digit("7"), digit("8"), digit("9"), operator("*", "Multiply"),
  digit("4"), digit("5"), digit("6"), operator("-", "Subtract"),
  digit("1"), digit("2"), digit("3"), operator("+", "Add"),
  digit("0"),
  { label: ".", name: "Decimal point", action: { type: "decimal" } },
  { label: "Del", name: "Delete the last digit", action: { type: "backspace" } },
  { label: "=", name: "Equals", action: { type: "equals" }, main: true },
];

/** The keys. `can` says whether there is a memory to use and anything to undo. */
export default function CalculatorKeypad({ pendingOp, can, onAction }) {
  return (
    <div role="group" aria-label="Keys" className="st-calc-keys">
      {KEYS.map((key) => {
        const isOp = key.action.type === "operator";
        const active = isOp && key.action.op === pendingOp;
        const off = key.needs && !can[key.needs];
        return (
          <button
            key={key.label}
            type="button"
            aria-label={key.name}
            aria-pressed={isOp ? active : undefined}
            aria-disabled={off || undefined}
            onClick={() => (off ? null : onAction(key.action))}
            className={`st-hand st-calc-key ${key.small ? "is-small" : ""} ${isOp ? "is-op" : ""} ${key.main ? "is-main" : ""} ${active ? "st-on" : ""}`}
          >
            {key.label}
          </button>
        );
      })}
    </div>
  );
}
