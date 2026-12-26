// Everything Bulletin reads and writes, wherever the records are kept: online for a signed-in
// account (bulletin.server.js) or in this browser without one (bulletin-guest.js). An
// account's id or email is never given back.
import { HOURLY_POSTS, PAGE, VISIT_GAP, cleanPaper, cleanPicture, cleanWallpaper, readDetails, readHandle, readPost } from "./bulletin.js";

const refuse = (status, message) => Object.assign(new Error(message), { status });
const stores = (context) => {
  const { BulletinProfile, BulletinPost } = context.getBase44().asServiceRole.entities;
  return { profiles: BulletinProfile, posts: BulletinPost };
};
const byAge = (a, b) => (a.created_date < b.created_date ? -1 : a.created_date > b.created_date ? 1 : a.id < b.id ? -1 : 1);

const showProfile = (row) => ({ handle: row.handle, name: row.name || "", picture: cleanPicture(row.picture), about: row.about || "", away: row.away || "", signature: row.signature || "", station: row.station || "", wallpaper: cleanWallpaper(row.wallpaper) });
const showPost = (row, author, accountId) => ({
  id: row.id,
  text: row.text || "",
  share: row.share_kind ? { kind: row.share_kind, id: row.share_id, title: row.share_title || "", text: row.share_text || "" } : null,
  paper: cleanPaper(row.paper),
  postedAt: row.posted_at,
  mine: row.account_id === accountId,
  author: showProfile(author),
});

const profileOf = async (context, accountId = context.user.id) => (await stores(context).profiles.filter({ account_id: accountId })).sort(byAge)[0] ?? null;
async function member(context) {
  const profile = await profileOf(context);
  if (!profile) throw refuse(403, "Choose a handle first.");
  return profile;
}

/** This account's own profile, or null before a handle is chosen. */
export async function whoAmI(context) {
  const profile = await profileOf(context);
  return profile && showProfile(profile);
}

export async function handleIsFree(context, raw) {
  const { handle, problem } = readHandle(raw);
  if (problem) return { problem };
  const taken = await stores(context).profiles.filter({ handle });
  return taken.length ? { problem: "That one is taken." } : { handle };
}

/** Makes the profile. Storage has no unique fields, so if two people ask at once the older record keeps the handle. */
export async function join(context, { handle: raw, ...details }) {
  const already = await profileOf(context);
  if (already) return { profile: showProfile(already) };
  const { handle, problem } = await handleIsFree(context, raw);
  if (problem) return { problem };
  const { profiles } = stores(context);
  const made = await profiles.create({ ...readDetails(details), account_id: context.user.id, handle, visited_at: 0, previous_visit_at: 0 });
  const [holder] = (await profiles.filter({ handle })).sort(byAge);
  if (holder && holder.id !== made.id) {
    await profiles.delete(made.id);
    return { problem: "That one was just taken." };
  }
  const mine = await profileOf(context);
  if (mine && mine.id !== made.id) await profiles.delete(made.id); // joined twice at once
  return { profile: showProfile(mine ?? made) };
}

/** Starts a visit. Returns when the last one was, or 0 the first time. */
export async function logOn(context, now = Date.now()) {
  const profile = await member(context);
  if (now - (profile.visited_at || 0) < VISIT_GAP) return { profile: showProfile(profile), lastVisit: profile.previous_visit_at || 0 };
  const lastVisit = profile.visited_at || 0;
  await stores(context).profiles.update(profile.id, { visited_at: now, previous_visit_at: lastVisit });
  return { profile: showProfile(profile), lastVisit };
}

/** One page of posts, newest first, from everyone or one person. A post whose writer has gone is left out. */
async function page(context, query, before) {
  const { posts, profiles } = stores(context);
  const rows = await posts.filter({ ...query, ...(before ? { posted_at: { $lt: before } } : {}) }, "-posted_at", PAGE + 1);
  const shown = rows.slice(0, PAGE);
  const ids = [...new Set(shown.map((row) => row.account_id))];
  const people = ids.length ? await profiles.filter({ account_id: { $in: ids } }, undefined, ids.length) : [];
  const authors = new Map(people.map((row) => [row.account_id, row]));
  return {
    posts: shown.filter((row) => authors.has(row.account_id)).map((row) => showPost(row, authors.get(row.account_id), context.user.id)),
    next: rows.length > PAGE ? shown.at(-1).posted_at : null,
  };
}

export async function readBoard(context, before) {
  await member(context);
  return page(context, {}, before);
}

export async function readProfile(context, raw, before) {
  await member(context);
  const { handle } = readHandle(raw);
  const [row] = handle ? (await stores(context).profiles.filter({ handle })).sort(byAge) : [];
  if (!row) return { profile: null, posts: [], next: null };
  const [kept] = row.pinned_id && !before ? await stores(context).posts.filter({ id: row.pinned_id, account_id: row.account_id }) : [];
  return { profile: showProfile(row), mine: row.account_id === context.user.id, pinned: kept ? showPost(kept, row, context.user.id) : null, ...(await page(context, { account_id: row.account_id }, before)) };
}

export async function saveProfile(context, details) {
  const profile = await member(context);
  const next = readDetails(details);
  await stores(context).profiles.update(profile.id, next);
  return { profile: showProfile({ ...profile, ...next }) };
}

export async function writePost(context, draft, now = Date.now()) {
  const profile = await member(context);
  const { text, share, paper, problem } = readPost(draft);
  if (problem) return { problem };
  const { posts } = stores(context);
  const recent = await posts.filter({ account_id: context.user.id, posted_at: { $gt: now - 3_600_000 } }, "-posted_at", HOURLY_POSTS);
  const [last] = recent;
  // The same post again within a minute is a second press, not a second post.
  const same = (row) => Math.abs(now - row.posted_at) < 60_000 && (row.text || "") === text && ["id", "title", "text"].every((part) => (row[`share_${part}`] || "") === (share?.[part] ?? ""));
  if (last && same(last)) return { post: showPost(last, profile, context.user.id) };
  if (recent.length >= HOURLY_POSTS) return { problem: `That’s ${HOURLY_POSTS} posts in an hour. Take a break and come back.` };
  const row = await posts.create({ account_id: context.user.id, text, paper, share_kind: share?.kind ?? "", share_id: share?.id ?? "", share_title: share?.title ?? "", share_text: share?.text ?? "", posted_at: now });
  // Two presses can arrive together, each before the other is kept: the older record stays.
  const [first] = (await posts.filter({ account_id: context.user.id, posted_at: { $gt: now - 60_000 } }, "-posted_at", HOURLY_POSTS)).filter(same).sort(byAge);
  if (first && first.id !== row.id) {
    await posts.delete(row.id);
    return { post: showPost(first, profile, context.user.id) };
  }
  return { post: showPost(row, profile, context.user.id) };
}

/** Keeps one of your own posts at the top of your page, or none when `id` is null. */
export async function pinPost(context, id) {
  const profile = await member(context);
  const { profiles, posts } = stores(context);
  const [row] = id ? await posts.filter({ id, account_id: context.user.id }) : [];
  await profiles.update(profile.id, { pinned_id: row?.id ?? "" });
  return { pinned: row?.id ?? null };
}

/** Deletes one of the session's own posts. One that is already gone counts as deleted. */
export async function deletePost(context, id) {
  const { posts } = stores(context);
  const [row] = await posts.filter({ id, account_id: context.user.id });
  if (row) await posts.delete(row.id);
  return { deleted: true };
}
