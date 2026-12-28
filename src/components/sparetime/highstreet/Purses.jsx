import Drawn from "@/components/sparetime/highstreet/Drawn";
import { swatch } from "@/lib/high-street-draw";
import { clockPays, mine } from "@/lib/high-street-rules";
import { Who } from "@/lib/high-street-talk";

const cloths = [0, 1, 2, 3].map((seat) => swatch(seat));
export const Cloth = ({ seat }) => <Drawn picture={cloths[seat]} />;
const shops = (n) => `${n} shop${n === 1 ? "" : "s"}`;

/** Everybody's money, with whoever's turn it is picked out. Once the street's shut, `table` is how it came out. */
export default function Purses({ g, table, winners }) {
  const rows = table
    ? table.map((row) => ({ seat: row.seat, on: winners.includes(row.seat), small: `${row.money < 0 ? `£${-row.money} on the slate` : `£${row.money} in hand`}, ${shops(row.shops)} £${row.worth - row.money}`, big: row.worth < 0 ? `−£${-row.worth}` : `£${row.worth}`, under: "altogether" }))
    : g.seats.map(({ money }, i) => ({ seat: i, on: !g.over && i === g.turn, small: `${shops(mine(g, i).length)}, clock pays £${clockPays(g, i)}`, big: `£${Math.abs(money)}`, under: money < 0 ? "on the slate" : "in hand" }));
  return (
    <ol aria-label={table ? "How it came out" : "Everybody’s money"} className="st-street-purses">
      {rows.map(({ seat, on, small, big, under }) => (
        <li key={seat} data-on={on || undefined}>
          <Cloth seat={seat} />
          <b>{Who(g, seat)}</b>
          <i>{small}</i>
          <span>{big}<small>{under}</small></span>
        </li>
      ))}
    </ol>
  );
}
