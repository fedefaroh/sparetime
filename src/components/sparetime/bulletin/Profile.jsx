import { useState } from "react";
import EditProfile from "@/components/sparetime/bulletin/EditProfile";
import Picture from "@/components/sparetime/bulletin/Picture";
import Posts from "@/components/sparetime/bulletin/Posts";
import { useBulletinProfile } from "@/hooks/useBulletin";

/** One person's page: their picture, names, a line about them, an away message and their posts. */
export default function Profile({ handle, now, alone, onSave, onSaved, onDelete }) {
  const query = useBulletinProfile(handle);
  const [editing, setEditing] = useState(false);
  const first = query.data?.pages[0];
  if (first && !first.profile) return <p className="py-8 text-center text-[15px]">Nobody here goes by @{handle}.</p>;
  if (editing) {
    return <EditProfile profile={first.profile} alone={alone} onSave={onSave} onCancel={() => setEditing(false)} onSaved={(profile) => { setEditing(false); onSaved(profile); }} />;
  }
  const profile = first?.profile;
  return (
    <div className="space-y-4">
      {profile ? (
        <section aria-label="Profile" className="space-y-3">
          <div className="flex items-start gap-4">
            <Picture id={profile.picture} size={88} />
            <div className="min-w-0 flex-1">
              <h3 className="break-words font-display text-[1.375rem] leading-tight">{profile.name || `@${profile.handle}`}</h3>
              <p className="break-words text-[15px] text-[var(--st-ink-soft)]">@{profile.handle}</p>
              {profile.about ? <p className="mt-2 break-words text-[15px] leading-relaxed">{profile.about}</p> : null}
            </div>
          </div>
          {profile.away ? <p className="break-words rounded-[var(--st-radius)] border border-[var(--st-border-strong)] px-3 py-2 text-[15px]"><span className="font-semibold">Away:</span> {profile.away}</p> : null}
          {first.mine ? <button type="button" onClick={() => setEditing(true)} className="st-hand st-button">Change your profile</button> : null}
        </section>
      ) : null}
      <div className={profile ? "border-t border-[var(--st-line)]" : ""}>
        <Posts query={query} now={now} empty={first?.mine ? "You haven’t posted yet." : "No posts yet."} onDelete={onDelete} />
      </div>
    </div>
  );
}
