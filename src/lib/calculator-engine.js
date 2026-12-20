// Calculator logic: pure state transitions plus display formatting, kept apart.
// Handheld (sequential) calculation: each operator applies the pending one.

const MAX_DIGITS = 12;

export const INITIAL = {
  entry: "0", // the operand being typed, or the stored value after an operator/result
  acc: null, // left operand once an operator is pending
  op: null, // "+" | "-" | "*" | "/"
  typing: true, // entry is a typed operand (not a stored value)
  evaluated: false, // entry is the result of equals
  error: null,
};

export const OP_LABEL = { "+": "+", "-": "-", "*": "×", "/": "÷" };

const OPS = {
  "+": (a, b) => a + b,
  "-": (a, b) => a - b,
  "*": (a, b) => a * b,
  "/": (a, b) => a / b,
};

function operand(entry) {
  const n = Number(entry);
  return Number.isNaN(n) ? 0 : n;
}

function compute(a, op, b) {
  if (op === "/" && b === 0) return { error: "Cannot divide by zero" };
  const result = OPS[op](a, b);
  if (!Number.isFinite(result)) return { error: "Result out of range" };
  return { value: Number(result.toPrecision(12)) };
}

const failed = (error) => ({ ...INITIAL, typing: false, error });
const cleanEntry = (e) => (e === "" || e === "-" ? "0" : e);

export function reduce(state, action) {
  switch (action.type) {
    case "clear":
      return INITIAL;

    case "digit": {
      const s = state.error || state.evaluated ? INITIAL : state;
      if (!s.typing) return { ...s, entry: action.digit, typing: true };
      if (s.entry === "0") return { ...s, entry: action.digit };
      if (s.entry.replace(/\D/g, "").length >= MAX_DIGITS) return s;
      return { ...s, entry: s.entry + action.digit };
    }

    case "decimal": {
      const s = state.error || state.evaluated ? INITIAL : state;
      if (!s.typing) return { ...s, entry: "0.", typing: true };
      if (s.entry.includes(".")) return s;
      return { ...s, entry: s.entry === "-" ? "-0." : `${s.entry}.` };
    }

    case "operator": {
      if (state.error) return state;
      if (state.op && !state.typing) return { ...state, op: action.op };
      const value = operand(state.entry);
      if (state.op) {
        const r = compute(state.acc, state.op, value);
        if (r.error) return failed(r.error);
        return { ...state, acc: r.value, entry: String(r.value), op: action.op, typing: false };
      }
      return { ...state, acc: value, entry: String(value), op: action.op, typing: false, evaluated: false };
    }

    case "equals": {
      if (state.error || !state.op || !state.typing) return state;
      const r = compute(state.acc, state.op, operand(state.entry));
      if (r.error) return failed(r.error);
      return { ...INITIAL, entry: String(r.value), typing: false, evaluated: true };
    }

    case "backspace": {
      if (state.error) return INITIAL;
      if (state.typing) return { ...state, entry: cleanEntry(state.entry.slice(0, -1)) };
      if (state.evaluated) {
        if (state.entry.includes("e")) return INITIAL;
        return { ...INITIAL, entry: cleanEntry(state.entry.slice(0, -1)) };
      }
      return state;
    }

    default:
      return state;
  }
}

export function formatNumber(n) {
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e12 || abs < 1e-6) {
    const [mantissa, exponent] = n.toExponential(6).split("e");
    const trimmed = mantissa.includes(".") ? mantissa.replace(/0+$/, "").replace(/\.$/, "") : mantissa;
    return `${trimmed}e${exponent}`;
  }
  return String(Number(n.toPrecision(12)));
}

export function displayText(state) {
  if (state.error) return state.error;
  return state.typing ? state.entry : formatNumber(Number(state.entry));
}

export function pendingText(state) {
  return state.op && state.acc !== null && !state.error
    ? `${formatNumber(state.acc)} ${OP_LABEL[state.op]}`
    : "";
}

export function keyToAction(key) {
  if (/^[0-9]$/.test(key)) return { type: "digit", digit: key };
  if (key === "." || key === ",") return { type: "decimal" };
  if (key === "+" || key === "-" || key === "*" || key === "/") return { type: "operator", op: key };
  if (key === "=" || key === "Enter") return { type: "equals" };
  if (key === "Backspace") return { type: "backspace" };
  return null;
}