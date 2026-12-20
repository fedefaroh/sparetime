const KEYS = [
  { label: "C", name: "Clear", action: { type: "clear" } },
  { label: "Del", name: "Backspace", action: { type: "backspace" } },
  { label: "÷", name: "Divide", action: { type: "operator", op: "/" } },
  { label: "×", name: "Multiply", action: { type: "operator", op: "*" } },
  { label: "7", action: { type: "digit", digit: "7" } },
  { label: "8", action: { type: "digit", digit: "8" } },
  { label: "9", action: { type: "digit", digit: "9" } },
  { label: "-", name: "Subtract", action: { type: "operator", op: "-" } },
  { label: "4", action: { type: "digit", digit: "4" } },
  { label: "5", action: { type: "digit", digit: "5" } },
  { label: "6", action: { type: "digit", digit: "6" } },
  { label: "+", name: "Add", action: { type: "operator", op: "+" } },
  { label: "1", action: { type: "digit", digit: "1" } },
  { label: "2", action: { type: "digit", digit: "2" } },
  { label: "3", action: { type: "digit", digit: "3" } },
  { label: "=", name: "Equals", action: { type: "equals" }, span: "row-span-2" },
  { label: "0", action: { type: "digit", digit: "0" }, span: "col-span-2" },
  { label: ".", name: "Decimal point", action: { type: "decimal" } },
];

const BASE =
  "st-hand flex items-center justify-center border border-[var(--st-ink)] text-lg active:translate-y-px";

export default function CalculatorKeypad({ pendingOp, onAction }) {
  return (
    <div className="grid auto-rows-[3.5rem] grid-cols-4 gap-2">
      {KEYS.map((key) => {
        const isOp = key.action.type === "operator";
        const active = isOp && key.action.op === pendingOp;
        const tone = active
          ? "bg-[var(--st-ink)] text-[var(--st-surface)]"
          : isOp || key.action.type === "equals"
            ? "bg-[var(--st-paper-deep)] hover:bg-[var(--st-line)]"
            : "bg-[var(--st-surface)] hover:bg-[var(--st-paper-deep)]";
        return (
          <button
            key={key.label}
            type="button"
            aria-label={key.name}
            aria-pressed={isOp ? active : undefined}
            onClick={() => onAction(key.action)}
            className={`${BASE} ${tone} ${key.span ?? ""}`}
          >
            {key.label}
          </button>
        );
      })}
    </div>
  );
}