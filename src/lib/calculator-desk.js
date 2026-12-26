// The whole desk: the machine, its roll of paper, the number in its memory, and one step back
// at a time. Only the paper, the memory and a few choices are kept. No React.
import { INITIAL, reduce, valueOf } from "./calculator-engine.js";
import { UNITS } from "./calculator-helpers.js";

export const CALCULATOR_KEY = "sparetime.calculator";
export const TAPE_LIMIT = 100;
const WORD_LIMIT = 40;
const SUM_LIMIT = 400;
const STEPS_BACK = 60;

export const emptyDesk = () => ({ machine: INITIAL, tape: [], memory: null, sound: true, people: 2, tip: 0, kind: "cooking", units: {}, before: [] });

const back = ({ machine, tape, memory }) => ({ machine, tape, memory });
/** Puts a line on the paper. The oldest go once the roll is long. */
export function print(tape, sum, answer) {
  const id = tape.reduce((highest, line) => Math.max(highest, line.id), 0) + 1;
  return [...tape, { id, sum: sum.slice(0, SUM_LIMIT), answer, word: "" }].slice(-TAPE_LIMIT);
}

function change(desk, action) {
  const { machine, tape, memory } = desk;
  switch (action.type) {
    case "remember": { // M+ adds the display to what is held
      const value = valueOf(machine);
      if (value === null) return desk;
      const held = Number(((memory ?? 0) + value).toPrecision(12));
      return { ...desk, memory: Number.isFinite(held) && held !== 0 ? held : null, machine: machine.typing && !machine.whole ? { ...machine, whole: true } : machine };
    }
    case "recall":
      return memory === null ? desk : { ...desk, machine: reduce(machine, { type: "use", value: memory }) };
    case "forget":
      return memory === null ? desk : { ...desk, memory: null };
    case "print":
      return { ...desk, tape: print(tape, action.sum, action.answer) };
    case "tear":
      return tape.length ? { ...desk, tape: [] } : desk;
    default: {
      const next = reduce(machine, action);
      if (next === machine) return desk;
      const done = action.type === "equals" && next.evaluated;
      return { ...desk, machine: next, tape: done ? print(tape, next.sum, Number(next.entry)) : tape };
    }
  }
}

/** One press. Everything but writing a word or changing a choice can be undone. */
export function press(desk, action) {
  if (action.type === "undo") {
    const last = desk.before.at(-1);
    return last ? { ...desk, ...last, before: desk.before.slice(0, -1) } : desk;
  }
  if (action.type === "word") return { ...desk, tape: desk.tape.map((line) => (line.id === action.id ? { ...line, word: action.word.slice(0, WORD_LIMIT) } : line)) };
  if (action.type === "choose") return { ...desk, ...action.choice };
  if (action.type === "replace") return { ...action.desk, machine: desk.machine };
  const next = change(desk, action);
  return next === desk ? desk : { ...next, before: [...desk.before, back(desk)].slice(-STEPS_BACK) };
}

export const deskText = ({ tape, memory, sound, people, tip, kind, units }) => JSON.stringify({ tape, memory, sound, people, tip, kind, units });

const isLine = (line) => Number.isInteger(line?.id) && line.id > 0 && typeof line.sum === "string" && line.sum.length <= SUM_LIMIT && Number.isFinite(line.answer) && typeof line.word === "string";
/** What was saved. Damaged parts are left out one at a time, so one bad line doesn't lose the roll. */
export function parseDesk(raw) {
  let value = null;
  try {
    value = JSON.parse(raw);
  } catch {
    // Starts as new.
  }
  const desk = emptyDesk();
  if (!value || typeof value !== "object") return desk;
  const seen = new Set();
  const tape = (Array.isArray(value.tape) ? value.tape : []).filter((line) => isLine(line) && !seen.has(line.id) && seen.add(line.id));
  return {
    ...desk,
    tape: tape.slice(-TAPE_LIMIT).map(({ id, sum, answer, word }) => ({ id, sum, answer, word: word.slice(0, WORD_LIMIT) })),
    memory: Number.isFinite(value.memory) && value.memory !== 0 ? value.memory : null,
    sound: value.sound !== false,
    people: Number.isInteger(value.people) && value.people >= 1 && value.people <= 99 ? value.people : desk.people,
    tip: Number.isFinite(value.tip) && value.tip >= 0 && value.tip <= 100 ? value.tip : desk.tip,
    kind: Object.hasOwn(UNITS, value.kind) ? value.kind : desk.kind,
    units: Object.fromEntries(Object.keys(UNITS).flatMap((kind) => {
      const pair = value.units?.[kind];
      return Array.isArray(pair) && pair.length === 2 && pair.every((unit) => Object.hasOwn(UNITS[kind].units, unit)) ? [[kind, pair]] : [];
    })),
  };
}
