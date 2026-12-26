// The machine itself: pure state transitions, plus how numbers are written. It works like a
// desk calculator, one step at a time: each operator applies the one before it. `sum` is the
// working so far as it will be printed, with brackets wherever that order would be misread.
const MAX_DIGITS = 12;

export const INITIAL = {
  entry: "0", // the number being entered, or the stored value after an operator or a result
  acc: null, // the left side once an operator is waiting
  op: null, // "+" | "-" | "*" | "/"
  typing: true, // entry is a number being entered, not a stored value
  whole: false, // entry was put in all at once (a percent, the memory, the tape), so a digit starts a new one
  mark: null, // how entry is printed when that isn't its value: "10%"
  evaluated: false, // entry is the result of equals
  sum: "",
  loose: false, // sum ends in an addition or subtraction
  error: null,
};

export const OP_LABEL = { "+": "+", "-": "−", "*": "×", "/": "÷" };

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
const cleanEntry = (e) => (e === "" || e === "-" || e === "-0" ? "0" : e);
/** Ready for a new number: after a result or an error everything starts again. */
const ready = (state) => (state.error || state.evaluated ? INITIAL : state);
const enter = (state, entry) => ({ ...state, entry, typing: true, whole: false, mark: null });
const putIn = (state, value, mark = null) => ({ ...ready(state), entry: String(value), typing: true, whole: true, mark });
const printed = (state) => state.mark ?? formatNumber(operand(state.entry));

/** The working with one more step on the end. */
function addStep({ sum, loose, op }, text) {
  const close = op === "*" || op === "/";
  return { sum: `${close && loose ? `(${sum})` : sum} ${OP_LABEL[op]} ${text}`, loose: !close };
}

export function reduce(state, action) {
  switch (action.type) {
    case "clear":
      return INITIAL;

    case "digit": {
      const s = ready(state);
      if (!s.typing || s.whole || s.entry === "0") return enter(s, action.digit);
      if (s.entry.replace(/\D/g, "").length >= MAX_DIGITS) return s;
      return enter(s, s.entry + action.digit);
    }

    case "decimal": {
      const s = ready(state);
      if (!s.typing || s.whole) return enter(s, "0.");
      return s.entry.includes(".") ? s : enter(s, `${s.entry}.`);
    }

    /** A number put in all at once, from the memory or the tape. */
    case "use":
      return Number.isFinite(action.value) ? putIn(state, action.value) : state;

    case "sign": {
      if (state.error || operand(state.entry) === 0) return state;
      if (state.typing && !state.whole) return enter(state, state.entry.startsWith("-") ? state.entry.slice(1) : `-${state.entry}`);
      return putIn(state, -operand(state.entry));
    }

    /** After + or −, a percent is of the number before it: 200 + 10% is 220. */
    case "percent": {
      if (state.error || (state.op && !state.typing)) return state;
      const n = operand(state.entry);
      const of = state.op === "+" || state.op === "-" ? state.acc : 1;
      const value = Number(((of * n) / 100).toPrecision(12));
      return Number.isFinite(value) ? putIn(state, value, state.mark ? null : `${formatNumber(n)}%`) : state;
    }

    case "operator": {
      if (state.error) return state;
      if (state.op && !state.typing) return { ...state, op: action.op };
      const value = operand(state.entry);
      if (!state.op) return { ...INITIAL, acc: value, entry: String(value), op: action.op, typing: false, sum: printed(state) };
      const r = compute(state.acc, state.op, value);
      if (r.error) return failed(r.error);
      return { ...INITIAL, ...addStep(state, printed(state)), acc: r.value, entry: String(r.value), op: action.op, typing: false };
    }

    case "equals": {
      if (state.error || !state.typing || (!state.op && !state.mark)) return state;
      if (!state.op) return { ...INITIAL, sum: state.mark, entry: state.entry, typing: false, evaluated: true };
      const r = compute(state.acc, state.op, operand(state.entry));
      if (r.error) return failed(r.error);
      return { ...INITIAL, sum: addStep(state, printed(state)).sum, entry: String(r.value), typing: false, evaluated: true };
    }

    case "backspace": {
      if (state.error) return INITIAL;
      if (state.typing) return enter(state, state.whole ? "0" : cleanEntry(state.entry.slice(0, -1)));
      if (state.evaluated) return state.entry.includes("e") ? INITIAL : enter(INITIAL, cleanEntry(state.entry.slice(0, -1)));
      return state;
    }

    default:
      return state;
  }
}

/** Commas between thousands, and a real minus sign. */
const group = (text) => {
  const [whole, ...rest] = text.split(/(?=[.e])/);
  return `${whole.replace(/\B(?=(\d{3})+$)/g, ",")}${rest.join("")}`.replaceAll("-", "−");
};

export function formatNumber(n) {
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e12 || abs < 1e-6) {
    const [mantissa, exponent] = n.toExponential(6).split("e");
    const trimmed = mantissa.includes(".") ? mantissa.replace(/0+$/, "").replace(/\.$/, "") : mantissa;
    return group(`${trimmed}e${exponent}`);
  }
  return group(String(Number(n.toPrecision(12))));
}

export function displayText(state) {
  if (state.error) return state.error;
  return state.typing && !state.whole ? group(state.entry) : formatNumber(operand(state.entry));
}

export function pendingText(state) {
  if (state.error) return "";
  if (state.evaluated) return `${state.sum} =`;
  if (state.op) return `${state.sum} ${OP_LABEL[state.op]}${state.mark ? ` ${state.mark}` : ""}`;
  return state.mark ?? "";
}

/** The number on the display, or null when there isn't one to speak of. */
export const valueOf = (state) => (state.error || operand(state.entry) === 0 ? null : operand(state.entry));

export function keyToAction(key) {
  if (/^[0-9]$/.test(key)) return { type: "digit", digit: key };
  if (key === "." || key === ",") return { type: "decimal" };
  if (key === "+" || key === "-" || key === "*" || key === "/") return { type: "operator", op: key };
  if (key === "%") return { type: "percent" };
  if (key === "=" || key === "Enter") return { type: "equals" };
  if (key === "Backspace") return { type: "backspace" };
  return null;
}
