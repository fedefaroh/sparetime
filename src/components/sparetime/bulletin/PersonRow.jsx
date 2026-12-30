import FollowButton from "@/components/sparetime/bulletin/FollowButton";
import Leaf from "@/components/sparetime/bulletin/Leaf";
import Marked from "@/components/sparetime/bulletin/Marked";
import { Stamp } from "@/components/sparetime/bulletin/Picture";

/** One person's calling card: names, a line about them, and following. `line` is a resident's number on the exchange. */
export default function PersonRow({ person, line, words, following, isMe, onPerson, onFollow }) {
  const name = person.name || `@${person.handle}`;
  return (
    <Leaf of={person.handle} paper="typed" hold={person.hold} className="st-calling">
      <div className="st-calling-top">
        <div>
          <button type="button" onClick={() => onPerson(person.handle)} className="st-hand st-tap st-post-name"><Marked text={name} words={words} /></button>
          <p className="st-post-when">@<Marked text={person.handle} words={words} />{person.resident && !line ? " · Resident" : ""}{line ? ` · Line ${line}` : ""}</p>
          {person.on === undefined ? null : <p className="st-post-when" data-on={person.on || undefined}>{person.on ? "Here now" : person.away || "Not here just now"}</p>}
        </div>
        <Stamp id={person.picture} />
      </div>
      {person.about ? <p className="st-calling-about">{person.about}</p> : null}
      {isMe ? <p className="st-post-when">This is you</p> : <FollowButton person={person} following={following} onFollow={onFollow} quiet />}
    </Leaf>
  );
}
