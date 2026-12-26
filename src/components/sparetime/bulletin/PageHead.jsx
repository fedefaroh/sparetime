import Picture from "@/components/sparetime/bulletin/Picture";
import Wallpaper from "@/components/sparetime/bulletin/Wallpaper";
import { pauseRadio, playRadio, selectStation, useRadio } from "@/lib/playback";
import { findStation } from "@/lib/radio-stations";

/** A page's station: it waits to be played, and never starts by itself. */
function PageStation({ id }) {
  const radio = useRadio();
  const station = findStation(id);
  if (!station) return null;
  const on = radio.playing && radio.stationId === id;
  const press = () => {
    if (on) return pauseRadio();
    selectStation(id);
    playRadio();
  };
  return (
    <div className="flex items-center gap-3 border-t border-[var(--st-line)] px-4 py-2">
      <p className="min-w-0 flex-1 text-[15px]"><span className="text-[var(--st-ink-soft)]">Page station:</span> <span className="font-semibold">{station.name}</span></p>
      <button type="button" aria-label={`${on ? "Stop" : "Play"} ${station.name}`} onClick={press} className={`st-hand st-button st-button-quiet ${on ? "st-on" : ""}`}>{on ? "Stop" : "Play"}</button>
    </div>
  );
}

/** The top of someone's page: wallpaper, picture, names, a few words, and the station they chose. */
export default function PageHead({ profile, counts, onList, children }) {
  const { name, handle, about, away, signature, picture, wallpaper, station, resident } = profile;
  return (
    <section aria-label="Profile" className="overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border-strong)] bg-[var(--st-surface)]">
      <Wallpaper id={wallpaper} className="h-20 border-b border-[var(--st-border-strong)]" />
      <div className="-mt-12 px-4 pb-4">
        <Picture id={picture} size={96} alive />
        <h3 className="mt-3 break-words font-display text-[1.5rem] leading-tight">{name || `@${handle}`}</h3>
        <p className="break-words text-[15px] text-[var(--st-ink-soft)]">@{handle}{resident ? " · Resident" : ""}</p>
        {counts ? (
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
            <li className="flex min-h-[2.25rem] items-center gap-1.5"><span className="font-semibold tabular-nums">{counts.pins}</span> {counts.pins === 1 ? "Pin" : "Pins"}</li>
            {["following", "followers"].map((list) => (
              <li key={list}>
                <button type="button" onClick={() => onList(list)} className="st-hand flex min-h-[2.25rem] items-center gap-1.5 underline decoration-[var(--st-line)] underline-offset-4 hover:decoration-[var(--st-ink)]"><span className="font-semibold tabular-nums">{counts[list]}</span> {list === "following" ? "Following" : counts[list] === 1 ? "Follower" : "Followers"}</button>
              </li>
            ))}
          </ul>
        ) : null}
        {about ? <p className="mt-3 break-words text-[16px] leading-relaxed">{about}</p> : null}
        {signature ? <p className="mt-2 break-words text-[15px] italic text-[var(--st-ink-soft)]">{signature}</p> : null}
        {children ? <div className="mt-4">{children}</div> : null}
      </div>
      {away ? <p className="break-words border-t border-[var(--st-line)] px-4 py-2 text-[15px]"><span className="font-semibold">Away:</span> {away}</p> : null}
      {station ? <PageStation id={station} /> : null}
    </section>
  );
}
