import { ENDLESS, NIGHTS } from "@/lib/mothlight-nights";
import { lockedBy, recordLine } from "@/lib/mothlight-records";

const ROUTES = [...NIGHTS, { id: ENDLESS, name: "Until morning", about: "The lights never end. How far can you go?" }];

/** Every night, with your best flight. A night opens when the one before it is finished. */
export default function NightList({ records, onChoose }) {
  return (
    <section aria-label="Nights" className="mx-auto w-full max-w-[44rem] space-y-4">
      <div className="space-y-1">
        <h3 className="font-display text-[1.5rem] leading-tight">Choose a night</h3>
        <p className="text-[15px]">Hold to climb, let go to come down. Land in the middle of a light to make it bright.</p>
      </div>
      <ul className="grid gap-2 min-[700px]:grid-cols-2">
        {ROUTES.map(({ id, name, about }) => {
          const before = lockedBy(records, id);
          return (
            <li key={id}>
              <button type="button" disabled={Boolean(before)} onClick={() => onChoose(id)} className="st-hand st-button st-locked h-full w-full flex-col items-start justify-start gap-1 whitespace-normal px-4 py-3 text-left">
                <span className="text-[1rem] font-semibold">{name}</span>
                <span className="text-sm font-normal">{about}</span>
                <span className="text-sm font-normal text-[var(--st-ink-soft)]">{before ? `Finish ${before.name} to open` : recordLine(records, id)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
