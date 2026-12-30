import { useState } from "react";
import { Answer, Field, LINE, Pick, Writing } from "@/components/sparetime/calculator/Helper";
import { money, readNumber, splitBill } from "@/lib/calculator-helpers";

const TIPS = [[0, "None"], [10, "10%"], [15, "15%"], [18, "18%"], [20, "20%"], [25, "25%"]];

export default function Split({ desk, start, onAction }) {
  const [text, setText] = useState(start === null ? "" : String(Number(start.toFixed(2)) || ""));
  const [printed, setPrinted] = useState("");
  const { people, tip } = desk;
  const bill = readNumber(text);
  const good = bill !== null && bill > 0 && bill < 1e9;
  const { tip: extra, total, each, over } = splitBill(good ? bill : 0, tip, people);
  const choose = (choice) => onAction({ type: "choose", choice });
  const sum = `${good ? money(bill) : ""}${tip ? ` + ${tip}% tip` : ""}${people > 1 ? ` between ${people}` : ""}`;
  return (
    <>
      <Writing>
      <Field label="The bill" id="split-bill"><input id="split-bill" inputMode="decimal" autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} className={LINE} /></Field>
      <Pick label="Tip" options={TIPS} columns={6} value={tip} onChange={(next) => choose({ tip: next })} />
      <div role="group" aria-label="People" className="st-till-people">
        <p className="font-bold">People</p>
        <div>
          <button type="button" aria-label="One fewer" aria-disabled={people <= 1 || undefined} onClick={() => (people > 1 ? choose({ people: people - 1 }) : null)} className="st-hand st-button">−</button>
          <span role="status">{people}</span>
          <button type="button" aria-label="One more" aria-disabled={people >= 99 || undefined} onClick={() => (people < 99 ? choose({ people: people + 1 }) : null)} className="st-hand st-button">+</button>
        </div>
      </div>
      </Writing>
      <Answer
        value={good ? money(each) : null}
        line={good ? (people > 1 ? "each" : "to pay") : text.trim() ? "Write the bill as a number, like 48.20." : "Write what the bill came to."}
        more={good ? [tip > 0 && `${money(extra)} of it is the tip, so ${money(total)} in all.`, over > 0 && `That’s ${over} ${over === 1 ? "cent" : "cents"} more than you need, so everyone pays the same.`].filter(Boolean).join(" ") : ""}
        printed={printed === sum && good}
        onPrint={() => { onAction({ type: "print", sum, answer: each }); setPrinted(sum); }}
      />
    </>
  );
}
