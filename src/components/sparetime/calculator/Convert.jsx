import { useState } from "react";
import { Answer, Field, LINE, Pick, Writing } from "@/components/sparetime/calculator/Helper";
import { formatNumber } from "@/lib/calculator-engine";
import { UNITS, convert, readNumber, roughly, unitName } from "@/lib/calculator-helpers";

const KINDS = Object.entries(UNITS).map(([id, { name }]) => [id, name]);

export default function Convert({ desk, start, wide, onAction }) {
  const [text, setText] = useState(String(start === null ? 1 : roughly(start)));
  const [printed, setPrinted] = useState("");
  const { kind } = desk;
  const { units } = UNITS[kind];
  const [from, to] = desk.units[kind] ?? UNITS[kind].start;
  const amount = readNumber(text);
  const good = amount !== null && Math.abs(amount) < 1e12 && (kind === "heat" || amount >= 0);
  const answer = good ? roughly(convert(kind, amount, from, to)) : null;
  const pair = (next) => onAction({ type: "choose", choice: { units: { ...desk.units, [kind]: next } } });
  const list = (id, value, onChange) => (
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={LINE}>
      {Object.entries(units).map(([unit, [name]]) => <option key={unit} value={unit}>{name}</option>)}
    </select>
  );
  const spaced = (value, unit) => `${formatNumber(value)}${kind === "heat" ? "" : " "}${unitName(kind, unit, value)}`;
  const sum = good ? `${spaced(amount, from)} in ${unitName(kind, to, 2)}` : "";
  return (
    <>
      <Writing>
      <Pick label="What" options={KINDS} columns={wide ? 4 : 2} value={kind} onChange={(next) => onAction({ type: "choose", choice: { kind: next } })} />
      <Field label="How much" id="convert-amount"><input id="convert-amount" inputMode={kind === "heat" ? "text" : "decimal"} autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} className={LINE} /></Field>
      <div className="st-till-swap">
        <Field label="From" id="convert-from">{list("convert-from", from, (unit) => pair(unit === to ? [unit, from] : [unit, to]))}</Field>
        <button type="button" onClick={() => pair([to, from])} className="st-hand st-button">Swap</button>
        <Field label="To" id="convert-to">{list("convert-to", to, (unit) => pair(unit === from ? [to, unit] : [from, unit]))}</Field>
      </div>
      </Writing>
      <Answer
        value={good ? formatNumber(answer) : null}
        line={good ? unitName(kind, to, answer) : text.trim() ? "Write how much as a number, like 2.5." : "Write how much."}
        more={kind === "cooking" ? "Cups and spoons are the American ones." : ""}
        printed={printed === sum && good}
        onPrint={() => { onAction({ type: "print", sum, answer }); setPrinted(sum); }}
      />
    </>
  );
}
