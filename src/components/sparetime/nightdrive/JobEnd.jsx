import { endRows, endText } from "@/lib/night-drive-jobs";

/** How a job went: in words, then place by place. */
export default function JobEnd({ trip }) {
  return (
    <>
      <p className="max-w-[34rem] text-[15px]">{endText(trip.run, { paused: trip.paused, best: trip.best?.time ?? null }).text}</p>
      <table className="text-[15px] tabular-nums">
        <tbody>
          {endRows(trip.run).map(([name, time]) => (
            <tr key={name}>
              <th scope="row" className="pr-6 text-left font-normal text-[var(--st-ink-soft)]">{name}</th>
              <td className="text-right">{time}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
