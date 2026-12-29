import Drawn from "@/components/sparetime/highstreet/Drawn";
import { swatch } from "@/lib/high-street-draw";
import { isIn, isLast, mine } from "@/lib/high-street-rules";
import { Who, clockLine, dayName, ratesLine, warning } from "@/lib/high-street-talk";

const cloths = [0, 1, 2, 3].map((seat) => swatch(seat));
export const Cloth = ({ seat }) => <Drawn picture={cloths[seat]} />;
const shops = (n) => `${n} shop${n === 1 ? "" : "s"}`;

const pounds = (n) => (n < 0 ? `−£${-n}` : `£${n}`);

/** How it came out. A day's street is added up; when it's the last one standing, what matters is how long everybody lasted. */
const tableRow = (g, winners) => (row) => {
  const on = winners.includes(row.seat);
  if (isLast(g)) return { seat: row.seat, on, small: on ? `${pounds(row.money)}, ${shops(row.shops)}` : "On the green, with the flask", big: on ? "In" : "Out", under: on ? "to the last" : dayName(row.out), out: !on };
  return { seat: row.seat, on, small: `${row.money < 0 ? `£${-row.money} on the slate` : `£${row.money} in hand`}, ${shops(row.shops)} £${row.worth - row.money}`, big: pounds(row.worth), under: "altogether" };
};
const purseRow = (g) => (seat, i) => {
  if (!isIn(seat)) return { seat: i, small: "On the green, with the flask", big: "Out", under: dayName(seat.out), out: true };
  const warn = warning(g, i);
  return { seat: i, on: !g.over && i === g.turn, small: `${shops(mine(g, i).length)}, ${clockLine(g, i)}`, big: warn ? pounds(seat.money) : `£${Math.abs(seat.money)}`, under: warn || (seat.money < 0 ? "on the slate" : "in hand"), warn };
};

/** Everybody's money, with whoever's turn it is picked out. Once the street's shut, `table` is how it came out. */
export default function Purses({ g, table, winners, onBook }) {
  const rows = table ? table.map(tableRow(g, winners)) : g.seats.map(purseRow(g));
  const rates = ratesLine(g);
  return (
    <div>
      <ol aria-label={table ? "How it came out" : "Everybody’s money"} className="st-street-purses">
        {rows.map(({ seat, on, small, big, under, out, warn }) => (
          <li key={seat} data-on={on || undefined} data-out={out || undefined} data-warn={warn ? true : undefined}>
            <button type="button" title="See what’s come in and gone out" onClick={() => onBook(seat)} className="st-hand">
              <Cloth seat={seat} />
              <b>{Who(g, seat)}</b>
              <i>{small}</i>
              <span>{big}<small>{under}</small></span>
            </button>
          </li>
        ))}
      </ol>
      <p className="st-street-rates">{rates ? `${rates} ` : ""}<span data-extra={rates ? true : undefined}>Press a purse to see where the money went.</span></p>
    </div>
  );
}
