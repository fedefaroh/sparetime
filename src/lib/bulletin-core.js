// Everything Bulletin reads and writes, wherever the records are kept: online for a signed-in
// account (bulletin.server.js) or in this browser without one (bulletin-guest.js). An
// account's id or email is never given back.
import { DAILY_REPORTS, ENOUGH_REPORTS, FIND_WITHIN, FOR_GOOD, HOURLY_ANSWERS, HOURLY_POSTS, MOST_BLOCKS, MOST_FOLLOWS, MOST_POCKET, NOTE_LENGTH, PAGE, VISIT_GAP, asHandle, cleanFacts, cleanLine, cleanPaper, cleanPicture, cleanWallpaper, drawnPicture, matches, matchesPerson, pageOf, readAnswer, readDetails, readHandle, readPost, wordsOf } from "./bulletin.js";
import { FIRST_PICTURE } from "./bulletin-pictures.js";
import { YOUNGEST, isReason } from "./bulletin-rules.js";
import { findResident, isResidentPin } from "./bulletin-residents.js";

const refuse = (status, message) => Object.assign(new Error(message), { status });
const stores = (context) => {
  const { BulletinProfile, BulletinPost, BulletinAnswer, BulletinFollow, BulletinPocket, BulletinBlock, BulletinReport } = context.getBase44().asServiceRole.entities;
  return { profiles: BulletinProfile, posts: BulletinPost, answers: BulletinAnswer, follows: BulletinFollow, pocket: BulletinPocket, blocks: BulletinBlock, reports: BulletinReport };
};
const byAge = (a, b) => (a.created_date < b.created_date ? -1 : a.created_date > b.created_date ? 1 : a.id < b.id ? -1 : 1);

const showProfile = (row) => ({ handle: row.handle, name: row.name || "", picture: cleanPicture(row.picture), about: row.about || "", away: row.away || "", signature: row.signature || "", station: row.station || "", wallpaper: cleanWallpaper(row.wallpaper), ...pageOf(row) });
/** What its own writer is told about a pin or answer nobody else can see. */
const standing = (row) => (row.removed_at ? { standing: "down" } : row.held_at ? { standing: "held" } : {});
const showPost = (row, author, accountId) => ({
  id: row.id,
  text: row.text || "",
  share: row.share_kind ? { kind: row.share_kind, id: row.share_id, title: row.share_title || "", text: row.share_text || "" } : null,
  paper: cleanPaper(row.paper),
  postedAt: row.posted_at,
  mine: row.account_id === accountId,
  author: showProfile(author),
  ...standing(row),
});

const profileOf = async (context, accountId = context.user.id) => (await stores(context).profiles.filter({ account_id: accountId })).sort(byAge)[0] ?? null;
async function member(context) {
  const profile = await profileOf(context);
  if (!profile) throw refuse(403, "Choose a handle first.");
  return profile;
}

const isGone = (profile) => profile?.paused_until === FOR_GOOD;
/** Why this person can't write just now, or null. They can always read. */
function pauseOf(profile, now = Date.now()) {
  if (isGone(profile)) return "Your account can read Bulletin, but it can no longer write here.";
  return profile.paused_until > now ? "Your account is paused for now, so you can read but not write." : null;
}
/** The accounts this one doesn't see, and that don't see it: a block works both ways. */
async function unseenBy(context) {
  const { blocks } = stores(context);
  const me = context.user.id;
  const [mine, theirs] = await Promise.all([blocks.filter({ account_id: me }, "-blocked_at", MOST_BLOCKS), blocks.filter({ blocked_id: me }, "-blocked_at", 1000)]);
  return new Set([...mine.map((row) => row.blocked_id), ...theirs.map((row) => row.account_id)].filter(Boolean));
}
/** Whether a pin or answer is up for this reader. Its writer always sees their own. */
const isUp = (row, me) => row.account_id === me || !(row.removed_at || row.held_at);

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
export async function join(context, { handle: raw, agreed, ...details }) {
  const already = await profileOf(context);
  if (already) return { profile: showProfile(already) };
  if (agreed !== true) return { problem: `Read the house rules first, and join if you’re ${YOUNGEST} or older.` };
  const { handle, problem } = await handleIsFree(context, raw);
  if (problem) return { problem };
  const { profiles } = stores(context);
  const made = await profiles.create({ ...readDetails(details), account_id: context.user.id, handle, joined_at: Date.now(), agreed_at: Date.now(), visited_at: 0, previous_visit_at: 0 });
  const [holder] = (await profiles.filter({ handle })).sort(byAge);
  if (holder && holder.id !== made.id) {
    await profiles.delete(made.id);
    return { problem: "That one was just taken." };
  }
  const mine = await profileOf(context);
  if (mine && mine.id !== made.id) await profiles.delete(made.id); // joined twice at once
  return { profile: showProfile(mine ?? made) };
}

/** Starts a visit. Returns when the last one was, or 0 the first time, and when they joined. */
export async function logOn(context, now = Date.now()) {
  const profile = await member(context);
  const joinedAt = profile.joined_at || profile.previous_visit_at || profile.visited_at || now; // older profiles didn't keep it
  const again = now - (profile.visited_at || 0) < VISIT_GAP;
  const lastVisit = (again ? profile.previous_visit_at : profile.visited_at) || 0;
  const changes = { ...(profile.joined_at ? {} : { joined_at: joinedAt }), ...(again ? {} : { visited_at: now, previous_visit_at: lastVisit }) };
  if (Object.keys(changes).length) await stores(context).profiles.update(profile.id, changes);
  return { profile: showProfile(profile), lastVisit, joinedAt, pausedUntil: pauseOf(profile, now) ? profile.paused_until : 0, owner: context.user.role === "admin" };
}

/** The profiles of these accounts, by account, without anyone blocked either way or gone for good. */
async function authorsOf(context, rows) {
  const me = context.user.id;
  const ids = [...new Set(rows.map((row) => row.account_id))];
  if (!ids.length) return new Map();
  const [people, unseen] = await Promise.all([stores(context).profiles.filter({ account_id: { $in: ids } }, undefined, ids.length), unseenBy(context)]);
  return new Map(people.filter((row) => row.account_id === me || (!unseen.has(row.account_id) && !isGone(row))).map((row) => [row.account_id, row]));
}
/** { pin id: how many answers this reader would see } for pins that have any. */
export async function countAnswers(context, ids) {
  const rows = ids.length ? (await stores(context).answers.filter({ pin_id: { $in: ids } }, "-posted_at", 1000)).filter((row) => isUp(row, context.user.id)) : [];
  const authors = await authorsOf(context, rows);
  return rows.filter((row) => authors.has(row.account_id)).reduce((counts, { pin_id: id }) => ({ ...counts, [id]: (counts[id] ?? 0) + 1 }), {});
}
/** Rows as they are shown, with their answers counted, without any that are down or whose writer this reader doesn't see. */
async function showAll(context, all) {
  const rows = all.filter((row) => isUp(row, context.user.id));
  const [authors, counts] = await Promise.all([authorsOf(context, rows), countAnswers(context, rows.map(({ id }) => id))]);
  return rows.filter((row) => authors.has(row.account_id)).map((row) => ({ ...showPost(row, authors.get(row.account_id), context.user.id), answers: counts[row.id] ?? 0 }));
}

/** One page of pins, newest first, from everyone or the accounts in `query`. */
async function page(context, query, before) {
  const rows = await stores(context).posts.filter({ ...query, ...(before ? { posted_at: { $lt: before } } : {}) }, "-posted_at", PAGE + 1);
  const shown = rows.slice(0, PAGE);
  return { posts: await showAll(context, shown), next: rows.length > PAGE ? shown.at(-1).posted_at : null };
}

const followRows = (context) => stores(context).follows.filter({ account_id: context.user.id }, "-followed_at", MOST_FOLLOWS);
/** Who this account follows: [{ handle, since }], latest first. */
export async function readFollows(context) {
  await member(context);
  return (await followRows(context)).map(({ handle, followed_at: since }) => ({ handle, since }));
}

/** Everyone's pins, or with `following` only those of people this account follows, and its own. */
export async function readBoard(context, before, following = false) {
  await member(context);
  if (!following) return page(context, {}, before);
  const handles = (await followRows(context)).map(({ handle }) => handle);
  const people = handles.length ? await stores(context).profiles.filter({ handle: { $in: handles } }, undefined, handles.length) : [];
  return page(context, { account_id: { $in: [context.user.id, ...people.map((row) => row.account_id)] } }, before);
}

const recordOf = async (context, handle) => (handle ? (await stores(context).profiles.filter({ handle })).sort(byAge)[0] : null) ?? null;
/** Whoever has this handle, if this reader may see them. */
async function holderOf(context, handle) {
  const row = await recordOf(context, handle);
  if (!row || row.account_id === context.user.id) return row;
  return isGone(row) || (await unseenBy(context)).has(row.account_id) ? null : row;
}

export async function readProfile(context, raw, before) {
  await member(context);
  const row = await holderOf(context, asHandle(raw));
  if (!row) return { profile: null, posts: [], next: null };
  const { posts, follows } = stores(context);
  const [kept, pins, following, followers, shown] = await Promise.all([
    row.pinned_id && !before ? posts.filter({ id: row.pinned_id, account_id: row.account_id }) : [],
    // Pins nobody else can see aren't counted.
    Promise.all([{}, { removed_at: { $gt: 0 } }, { held_at: { $gt: 0 } }].map((which) => posts.count({ account_id: row.account_id, ...which }))).then(([all, down, held]) => all - down - held),
    follows.count({ account_id: row.account_id }),
    follows.count({ handle: row.handle }),
    page(context, { account_id: row.account_id }, before),
  ]);
  return { profile: showProfile(row), mine: row.account_id === context.user.id, pinned: (await showAll(context, kept))[0] ?? null, counts: { pins, following, followers }, ...shown };
}

/** Follows `raw`, or stops. Following twice is following once. */
export async function follow(context, raw, on, now = Date.now()) {
  const me = await member(context);
  const handle = asHandle(raw);
  const { follows } = stores(context);
  const mine = await follows.filter({ account_id: context.user.id, handle });
  if (!on) {
    for (const row of mine) await follows.delete(row.id);
    return { following: false };
  }
  if (handle === me.handle) return { problem: "That’s you." };
  if (mine.length) return { following: true };
  if (!findResident(handle) && !(await holderOf(context, handle))) return { problem: `Nobody here goes by @${handle || "that"}.` };
  if ((await followRows(context)).length >= MOST_FOLLOWS) return { problem: `That’s ${MOST_FOLLOWS} people. Stop following someone first.` };
  await follows.create({ account_id: context.user.id, handle, followed_at: now });
  return { following: true };
}

/** Who someone follows and who follows them: profiles, or just { handle } for a resident. */
export async function readConnections(context, raw) {
  await member(context);
  const handle = asHandle(raw);
  const row = await holderOf(context, handle);
  const { follows, profiles } = stores(context);
  const [out, back] = await Promise.all([row ? follows.filter({ account_id: row.account_id }, "-followed_at", MOST_FOLLOWS) : [], follows.filter({ handle }, "-followed_at", MOST_FOLLOWS)]);
  const handles = out.map((one) => one.handle);
  const [people, authors] = await Promise.all([handles.length ? profiles.filter({ handle: { $in: handles } }, undefined, handles.length) : [], authorsOf(context, back)]);
  const unseen = await unseenBy(context);
  const byHandle = new Map(people.filter((one) => !unseen.has(one.account_id) && !isGone(one)).map((one) => [one.handle, showProfile(one)]));
  return {
    following: handles.map((one) => byHandle.get(one) ?? (findResident(one) ? { handle: one } : null)).filter(Boolean),
    followers: back.filter((one) => authors.has(one.account_id)).map((one) => showProfile(authors.get(one.account_id))),
  };
}

/** The people who joined most recently, without the one asking. */
export async function readPeople(context) {
  const me = await member(context);
  const [rows, unseen] = await Promise.all([stores(context).profiles.filter({}, "-joined_at", 60), unseenBy(context)]);
  return rows.filter((row) => row.id !== me.id && !unseen.has(row.account_id) && !isGone(row)).map(showProfile);
}

/** { people, pins }: who goes by these words, and the newest pins with all of them in. */
export async function find(context, raw) {
  await member(context);
  const words = wordsOf(raw);
  if (!words.length) return { people: [], pins: [] };
  const { posts, profiles } = stores(context);
  const [rows, everyone, unseen] = await Promise.all([posts.filter({}, "-posted_at", FIND_WITHIN), profiles.filter({}, "-joined_at", FIND_WITHIN), unseenBy(context)]);
  return { people: everyone.filter((row) => !unseen.has(row.account_id) && !isGone(row)).map(showProfile).filter((person) => matchesPerson(person, words)), pins: (await showAll(context, rows)).filter((post) => matches(post, words)) };
}

const pocketRows = (context) => stores(context).pocket.filter({ account_id: context.user.id }, "-kept_at", MOST_POCKET);
/** What is in this account's own pocket: { ids } latest first, and the `pins` among them that are records. */
export async function readPocket(context) {
  await member(context);
  const ids = (await pocketRows(context)).map(({ pin_id: id }) => id);
  const rows = ids.length ? await stores(context).posts.filter({ id: { $in: ids } }, undefined, ids.length) : [];
  return { ids, pins: await showAll(context, rows) };
}
/** Puts a pin in the pocket, or takes it out. */
export async function pocketPin(context, id, on, now = Date.now()) {
  await member(context);
  const { pocket, posts } = stores(context);
  const kept = await pocket.filter({ account_id: context.user.id, pin_id: id });
  if (!on) {
    for (const row of kept) await pocket.delete(row.id);
    return { kept: false };
  }
  if (kept.length) return { kept: true };
  if (!isResidentPin(id) && !(await posts.filter({ id })).length) return { problem: "That pin has been taken down." };
  if ((await pocketRows(context)).length >= MOST_POCKET) return { problem: `Your pocket holds ${MOST_POCKET}. Take something out first.` };
  await pocket.create({ account_id: context.user.id, pin_id: id, kept_at: now });
  return { kept: true };
}

const showAnswer = (row, author, accountId) => ({ id: row.id, text: row.text, postedAt: row.posted_at, mine: row.account_id === accountId, author: showProfile(author), ...standing(row) });

/** One pin, or null, and its answers from the first to the last. */
export async function readPin(context, id) {
  await member(context);
  const { posts, answers } = stores(context);
  const [rows, said] = await Promise.all([isResidentPin(id) ? [] : posts.filter({ id }), answers.filter({ pin_id: id }, "-posted_at", 300)]);
  const [[pin = null], authors] = await Promise.all([showAll(context, rows), authorsOf(context, said)]);
  return { pin, answers: said.filter((row) => authors.has(row.account_id) && isUp(row, context.user.id)).map((row) => showAnswer(row, authors.get(row.account_id), context.user.id)).reverse() };
}

/** Answers a pin. */
export async function answerPin(context, id, raw, now = Date.now()) {
  const profile = await member(context);
  const { text, problem = pauseOf(profile, now) } = readAnswer(raw);
  if (problem) return { problem };
  const { posts, answers } = stores(context);
  if (!isResidentPin(id) && !(await showAll(context, await posts.filter({ id }))).length) return { problem: "That pin has been taken down." };
  const recent = await answers.filter({ account_id: context.user.id, posted_at: { $gt: now - 3_600_000 } }, "-posted_at", HOURLY_ANSWERS);
  const again = recent.find((row) => row.pin_id === id && row.text === text && now - row.posted_at < 60_000);
  if (again) return { answer: showAnswer(again, profile, context.user.id) };
  if (recent.length >= HOURLY_ANSWERS) return { problem: `That’s ${HOURLY_ANSWERS} answers in an hour. Take a break and come back.` };
  return { answer: showAnswer(await answers.create({ account_id: context.user.id, pin_id: id, text, posted_at: now }), profile, context.user.id) };
}

/** Deletes one of the session's own answers. */
export async function deleteAnswer(context, id) {
  const { answers } = stores(context);
  const [row] = await answers.filter({ id, account_id: context.user.id });
  if (row) await answers.delete(row.id);
  return { deleted: true };
}

export async function saveProfile(context, details) {
  const profile = await member(context);
  const pause = pauseOf(profile);
  if (pause) return { problem: pause };
  const next = readDetails(details);
  await stores(context).profiles.update(profile.id, next);
  return { profile: showProfile({ ...profile, ...next }) };
}

export async function writePost(context, draft, now = Date.now()) {
  const profile = await member(context);
  const { text, share, paper, problem = pauseOf(profile, now) } = readPost(draft);
  if (problem) return { problem };
  const { posts } = stores(context);
  const recent = await posts.filter({ account_id: context.user.id, posted_at: { $gt: now - 3_600_000 } }, "-posted_at", HOURLY_POSTS);
  const [last] = recent;
  // The same post again within a minute is a second press, not a second post.
  const same = (row) => Math.abs(now - row.posted_at) < 60_000 && (row.text || "") === text && ["id", "title", "text"].every((part) => (row[`share_${part}`] || "") === (share?.[part] ?? ""));
  if (last && same(last)) return { post: showPost(last, profile, context.user.id) };
  if (recent.length >= HOURLY_POSTS) return { problem: `That’s ${HOURLY_POSTS} pins in an hour. Take a break and come back.` };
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

/** Takes down one of the session's own pins, with its answers. One that is already gone counts as deleted. */
export async function deletePost(context, id) {
  const { posts, answers } = stores(context);
  const [row] = await posts.filter({ id, account_id: context.user.id });
  if (row) {
    await posts.delete(row.id);
    await answers.deleteMany({ pin_id: row.id });
  }
  return { deleted: true };
}

// ---- Looking after one another ----

/** Blocks a person, both ways and without telling them, or hides a resident. `on` false undoes it. */
export async function block(context, raw, on, now = Date.now()) {
  const me = await member(context);
  const handle = asHandle(raw);
  const { blocks, follows } = stores(context);
  const mine = await blocks.filter({ account_id: context.user.id, handle });
  if (!on) {
    for (const row of mine) await blocks.delete(row.id);
    return { blocked: false };
  }
  if (handle === me.handle) return { problem: "That’s you." };
  if (mine.length) return { blocked: true };
  const resident = findResident(handle);
  const them = resident ? null : await recordOf(context, handle);
  if (!resident && !them) return { problem: "They aren’t here any more." };
  if ((await blocks.filter({ account_id: context.user.id }, "-blocked_at", MOST_BLOCKS)).length >= MOST_BLOCKS) return { problem: `That’s ${MOST_BLOCKS} people. Unblock someone first.` };
  await blocks.create({ account_id: context.user.id, blocked_id: them?.account_id ?? "", handle, blocked_at: now });
  await follows.deleteMany({ account_id: context.user.id, handle });
  if (them) await follows.deleteMany({ account_id: them.account_id, handle: me.handle });
  return { blocked: true };
}
/** The handles this account has blocked or hidden, latest first. */
export async function readBlocks(context) {
  await member(context);
  return (await stores(context).blocks.filter({ account_id: context.user.id }, "-blocked_at", MOST_BLOCKS)).map(({ handle }) => handle);
}

const KINDS = { pin: "posts", answer: "answers" };
/** The record a report is about, whoever is asking: { row, about, said } or null. */
async function targetOf(context, kind, id) {
  if (kind === "page") {
    const row = await recordOf(context, asHandle(id));
    return row && { row, about: row.account_id, said: [row.name, row.about, row.signature, row.away, ...cleanFacts(row.facts).map(({ text }) => text)].filter(Boolean).join(" / ") };
  }
  if (!Object.hasOwn(KINDS, kind)) return null;
  const [row] = await stores(context)[KINDS[kind]].filter({ id });
  return row ? { row, about: row.account_id, said: [row.text, row.share_title, row.share_kind === "note" ? row.share_text : ""].filter(Boolean).join(" / ") } : null;
}

/** Reports a pin, an answer or a page. Once each; enough different people hold a pin or answer back until the owner looks. */
export async function report(context, { kind, id, reason, note }, now = Date.now()) {
  await member(context);
  if (!isReason(reason)) return { problem: "Choose what’s wrong." };
  const target = await targetOf(context, kind, id);
  if (!target) return { problem: "That’s already gone." };
  if (target.about === context.user.id) return { problem: "That’s yours. You can take it down." };
  const { reports } = stores(context);
  const about = { kind, target_id: kind === "page" ? target.row.handle : id };
  const open = (await reports.filter(about, "-reported_at", 200)).filter((row) => !row.closed_at);
  if (open.some((row) => row.account_id === context.user.id)) return { reported: true };
  if ((await reports.count({ account_id: context.user.id, reported_at: { $gt: now - 86_400_000 } })) >= DAILY_REPORTS) return { problem: "That’s a lot of reports for one day. They’re being looked at." };
  await reports.create({ ...about, account_id: context.user.id, about_id: target.about, reason, note: cleanLine(note, NOTE_LENGTH), said: cleanLine(target.said, 1500), reported_at: now, closed_at: 0, outcome: "" });
  if (kind !== "page" && !target.row.held_at && open.length + 1 >= ENOUGH_REPORTS) await stores(context)[KINDS[kind]].update(target.row.id, { held_at: now });
  return { reported: true };
}

// ---- The owner's desk ----
function assertOwner(context) {
  if (context.user.role !== "admin") throw refuse(403, "Forbidden");
}

/** What has been reported and not decided, the most reported first, and who is paused. Who reported is never included. */
export async function readDesk(context, now = Date.now()) {
  assertOwner(context);
  const { reports, profiles } = stores(context);
  const [all, waiting, gone] = await Promise.all([reports.filter({ closed_at: 0 }, "-reported_at", 500), profiles.filter({ paused_until: { $gt: now } }, "-paused_until", 200), profiles.filter({ paused_until: FOR_GOOD }, undefined, 200)]);
  const cases = new Map();
  for (const row of all) {
    const key = `${row.kind} ${row.target_id}`;
    if (!cases.has(key)) cases.set(key, { kind: row.kind, id: row.target_id, said: row.said, about: row.about_id, lastAt: row.reported_at, reports: [] });
    cases.get(key).reports.push({ reason: row.reason, note: row.note || "" });
  }
  const shown = await Promise.all([...cases.values()].map(async ({ about, ...one }) => {
    const target = await targetOf(context, one.kind, one.id);
    const [writer] = await profiles.filter({ account_id: about });
    if (!writer) return { ...one, person: null, pin: null };
    return { ...one, person: showProfile(writer), pausedUntil: writer.paused_until || 0, own: writer.account_id === context.user.id, gone: !target, held: Boolean(target?.row.held_at), pin: target && one.kind === "pin" ? { ...showPost(target.row, writer, ""), answers: 0 } : null };
  }));
  return { cases: shown.sort((a, b) => b.reports.length - a.reports.length || b.lastAt - a.lastAt), paused: [...gone, ...waiting].map((row) => ({ ...showProfile(row), until: row.paused_until })) };
}

/** Decides about a pin, an answer or a page: take it `down` or leave it, and close its reports. A page taken down is left with its handle and its picture, unless they drew that themselves. */
export async function settle(context, { kind, id, down }, now = Date.now()) {
  assertOwner(context);
  const target = await targetOf(context, kind, id);
  const { profiles, reports } = stores(context);
  if (target && kind === "page" && down) await profiles.update(target.row.id, { name: "", about: "", away: "", signature: "", facts: "", ...(drawnPicture(target.row.picture) ? { picture: FIRST_PICTURE } : {}) });
  if (target && kind !== "page") await stores(context)[KINDS[kind]].update(target.row.id, { held_at: 0, removed_at: down ? now : 0 });
  for (const row of await reports.filter({ kind, target_id: kind === "page" ? asHandle(id) : id, closed_at: 0 }, undefined, 500)) await reports.update(row.id, { closed_at: now, outcome: down ? "down" : "fine" });
  return { settled: true };
}

/** Pauses someone for `days`, for good with FOR_GOOD, or lets them back with 0. */
export async function pause(context, raw, days, now = Date.now()) {
  assertOwner(context);
  const row = await recordOf(context, asHandle(raw));
  if (!row) return { problem: "They aren’t here any more." };
  if (row.account_id === context.user.id) return { problem: "That’s you." };
  await stores(context).profiles.update(row.id, { paused_until: days === FOR_GOOD ? FOR_GOOD : days > 0 ? now + days * 86_400_000 : 0 });
  return { paused: days !== 0 };
}
