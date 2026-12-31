import { useState } from "react";
import Drawn from "@/components/sparetime/highstreet/Drawn";
import { swatch } from "@/lib/high-street-draw";
import { isIn, isLast, mine } from "@/lib/high-street-rules";
import { Who, clockLine, dayName, warning } from "@/lib/high-street-talk";

const cloths = [0, 1, 2, 3].map((seat) => swatch(seat));
export const Cloth = ({ seat }) => <Drawn picture={cloths[seat]} className="st-parade-cloth" />;
const shops = (n) => `${n} shop${n === 1 ? "" : "s"}`;
const dollars = (n) => (n < 0 ? `−$${-n}` : `$${n}`);

/** How it came out. A day's street is added up; when it's the last one standing, what matters is how long everybody lasted. */
const tableRow = (g, winners) => (row) => {
  const on = winners.includes(row.seat);
  if (isLast(g)) return { seat: row.seat, on, small: on ? `${dollars(row.money)}, ${shops(row.shops)}` : "On the green, with the flask", big: on ? "In" : "Out", under: on ? "to the last" : dayName(row.out), out: !on };
  return { seat: row.seat, on, small: `${row.money < 0 ? `$${-row.money} on the slate` : `$${row.money} in hand`}, ${shops(row.shops)} $${row.worth - row.money}`, big: dollars(row.worth), under: "altogether" };
};
const purseRow = (g) => (seat, i) => {
  if (!isIn(seat)) return { seat: i, small: "On the green, with the flask", big: "Out", under: dayName(seat.out), out: true };
  const warn = warning(g, i);
  return { seat: i, on: !g.over && i === g.turn, money: seat.money, small: <>{shops(mine(g, i).length)}<span>, {clockLine(g, i)}</span></>, big: warn ? dollars(seat.money) : `$${Math.abs(seat.money)}`, under: warn || (seat.money < 0 ? "on the slate" : "in hand"), warn };
};

function Purse({ g, row: { seat, on, small, big, under, out, warn, money }, onBook }) {
  const [was, setWas] = useState(money), [change, setChange] = useState({ by: 0, times: 0 });
  if (money !== was) { setWas(money); if (money !== undefined && was !== undefined) setChange({ by: money - was, times: change.times + 1 }); }
  return (
    <li className="st-bench-keys" data-fill data-on={on || undefined} data-out={out || undefined} data-warn={warn ? true : undefined}>
      <button type="button" title="See where the money went" onClick={() => onBook(seat)} className="st-hand st-button">
        <Cloth seat={seat} />
        <b>{Who(g, seat)}</b>
        <i>{small}</i>
        <span>{big}<small>{under}</small></span>
        {change.by ? <em key={change.times} aria-hidden="true">{change.by > 0 ? `+$${change.by}` : `−$${-change.by}`}</em> : null}
      </button>
    </li>
  );
}

/** Everybody's money, with whoever's turn it is picked out. Once the street's shut, `table` is how it came out. Press one to open the book at it. */
export default function Purses({ g, table, winners, style, onBook }) {
  const rows = table ? table.map(tableRow(g, winners)) : g.seats.map(purseRow(g));
  return <ol aria-label={table ? "How it came out" : "Everybody’s money"} className="st-parade-purses" style={style}>{rows.map((row) => <Purse key={row.seat} g={g} row={row} onBook={onBook} />)}</ol>;
}
