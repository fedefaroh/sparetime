import { useRef, useState } from "react";

/** Follow, or stop. It says what is so now, and pressing changes it. */
export default function FollowButton({ person, following, onFollow, quiet = false }) {
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const name = person.name || `@${person.handle}`;
  const press = async () => {
    if (busy.current) return;
    busy.current = true;
    const { problem } = await onFollow(person.handle, !following).catch(() => ({ problem: true }));
    setFailed(Boolean(problem));
    busy.current = false;
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={following} aria-label={`${following ? "Following" : "Follow"} ${name}`} onClick={press} className={`st-hand st-button ${following ? "st-on" : quiet ? "" : "st-button-primary"}`}>{following ? "Following" : "Follow"}</button>
      {failed ? <span role="alert" className="text-sm">That didn’t go through.</span> : null}
    </span>
  );
}
