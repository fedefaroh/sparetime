import FollowButton from "@/components/sparetime/bulletin/FollowButton";
import Marked from "@/components/sparetime/bulletin/Marked";
import Picture from "@/components/sparetime/bulletin/Picture";

/** One person in a list: picture, names, a line about them, and following. `line` is a resident's number on the exchange. */
export default function PersonRow({ person, line, words, following, isMe, onPerson, onFollow }) {
  const name = person.name || `@${person.handle}`;
  return (
    <li className="flex items-start gap-3 py-3">
      <Picture id={person.picture} size={56} />
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => onPerson(person.handle)} className="st-hand st-tap block max-w-full truncate text-left text-[16px] font-semibold underline decoration-[var(--st-line)] underline-offset-4 hover:decoration-[var(--st-ink)]"><Marked text={name} words={words} /></button>
        <p className="text-sm text-[var(--st-ink-soft)]">
          @<Marked text={person.handle} words={words} />{person.resident && !line ? " · Resident" : ""}{line ? ` · Line ${line}` : ""}{person.on === undefined ? "" : person.on ? " · Here now" : person.away ? ` · ${person.away}` : " · Not here just now"}
        </p>
        {person.about ? <p className="mt-1 text-[15px] leading-snug">{person.about}</p> : null}
      </div>
      {isMe ? <span className="text-sm text-[var(--st-ink-soft)]">You</span> : <FollowButton person={person} following={following} onFollow={onFollow} quiet />}
    </li>
  );
}
