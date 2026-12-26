import { useState } from "react";
import { Answer, BOX, Field } from "@/components/sparetime/calculator/Helper";
import Choice from "@/components/sparetime/game/Choice";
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
    <section aria-label="Split a bill" className="space-y-5">
      <Field label="The bill" id="split-bill"><input id="split-bill" inputMode="decimal" autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} className={BOX} /></Field>
      <Choice label="Tip" options={TIPS} value={tip} onChange={(next) => choose({ tip: next })} />
      <div role="group" aria-label="People" className="space-y-2">
        <p className="text-[15px] font-semibold">People</p>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="One fewer" aria-disabled={people <= 1 || undefined} onClick={() => (people > 1 ? choose({ people: people - 1 }) : null)} className="st-hand st-button w-12 text-[1.25rem]">−</button>
          <span role="status" className="w-12 text-center font-display text-[1.5rem] tabular-nums">{people}</span>
          <button type="button" aria-label="One more" aria-disabled={people >= 99 || undefined} onClick={() => (people < 99 ? choose({ people: people + 1 }) : null)} className="st-hand st-button w-12 text-[1.25rem]">+</button>
        </div>
      </div>
      <Answer
        value={good ? money(each) : null}
        line={good ? (people > 1 ? "each" : "to pay") : text.trim() ? "Write the bill as a number, like 48.20." : "Write what the bill came to."}
        more={good ? [tip > 0 && `${money(extra)} of it is the tip, so ${money(total)} in all.`, over > 0 && `That’s ${over} ${over === 1 ? "cent" : "cents"} more than you need, so everyone pays the same.`].filter(Boolean).join(" ") : ""}
        printed={printed === sum && good}
        onPrint={() => { onAction({ type: "print", sum, answer: each }); setPrinted(sum); }}
      />
    </section>
  );
}
