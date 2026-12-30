import { useState } from "react";
import { Answer, Field, LINE, Writing } from "@/components/sparetime/calculator/Helper";
import { keyOf, longDay, readDay } from "@/lib/calendar-days";
import { daysBetween, daysText, weeksText } from "@/lib/calculator-helpers";

/** "12/26/2026" style is left to the browser; the tape uses "Dec 26, 2026". */
const shortDay = (key) => longDay(key).replace(/^\w+, (\w{3})\w*/, "$1");

export default function Days({ onAction }) {
  const [today] = useState(() => keyOf(new Date()));
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState("");
  const [printed, setPrinted] = useState("");
  const days = daysBetween(from, to);
  const good = days !== null;
  const sum = good ? `Days, ${shortDay(days < 0 ? to : from)} to ${shortDay(days < 0 ? from : to)}` : "";
  const away = !good || (from !== today && to !== today) ? "" : days === 0 ? "" : (from === today) === (days > 0) ? "from today" : "ago";
  const other = from === today ? to : from;
  return (
    <>
      <Writing>
      <Field label="From" id="days-from"><input id="days-from" type="date" min="0001-01-01" max="9999-12-31" value={from} onChange={(event) => setFrom(event.target.value)} className={LINE} /></Field>
      <Field label="To" id="days-to"><input id="days-to" type="date" min="0001-01-01" max="9999-12-31" value={to} onChange={(event) => setTo(event.target.value)} className={LINE} /></Field>
      {from === today ? null : <button type="button" onClick={() => setFrom(today)} className="st-hand st-wall-word justify-self-start">Count from today</button>}
      </Writing>
      <Answer
        value={good ? daysText(days) : null}
        line={good ? (days === 0 ? "They’re the same day." : [weeksText(days), away].filter(Boolean).join(" ") || "between them") : "Choose the two days."}
        more={good && readDay(other) && days !== 0 ? `${longDay(from === today ? to : other)}.` : ""}
        printed={printed === sum && good}
        onPrint={() => { onAction({ type: "print", sum, answer: Math.abs(days) }); setPrinted(sum); }}
      />
    </>
  );
}
