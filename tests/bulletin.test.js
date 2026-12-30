import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { ENOUGH_REPORTS, FOR_GOOD, HOURLY_POSTS, PAGE, POST_LENGTH, VISIT_GAP, cleanPost, cleanShare, PAPER_IDS, SHARED_TEXT, markWords, nearestFirst, WALLPAPERS, cleanWallpaper, dayHeading, dayOf, newSince, postedTime, readHandle, readPost, seenFrom, startsDay } from "../src/lib/bulletin.js";
import { BOARD, DARK_TILES, PICTURE, SCENE_IDS, TILE, TILE_IDS, drawBoard, drawExchange, drawPicture, drawTile } from "../src/lib/bulletin-art.js";
import { DRAFT_KEY, EMPTY_DRAFT, parseDraft } from "../src/lib/bulletin-draft.js";
import { PORTRAIT_IDS } from "../src/lib/bulletin-portraits.js";
import { PICTURE_GROUPS, PICTURE_IDS } from "../src/lib/bulletin-pictures.js";
import { COMMANDS, readLine } from "../src/lib/bulletin-line.js";
import { RESIDENTS, RESIDENT_HANDLES, findResident, isOn, isResidentPin, residentPins, residentProfile } from "../src/lib/bulletin-residents.js";
import { withResidents } from "../src/lib/bulletin-world.js";
import { findStation } from "../src/lib/radio-stations.js";
import { PRIVACY, REASONS, RULES } from "../src/lib/bulletin-rules.js";
import { PROMPTS, promptFor } from "../src/lib/bulletin-prompts.js";
import { RESULT_IDS, shareables, unpacked } from "../src/lib/bulletin-shares.js";
import { programEntry } from "../src/lib/machine.js";
import * as bulletin from "../src/lib/bulletin.server.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const NOW = new Date(2026, 11, 25, 15, 0).getTime();
const HOUR = 3_600_000;

/** A pretend Base44 that keeps records in memory. `as(id)` is one signed-in account's view of it. */
function pretend() {
  const tables = { BulletinProfile: [], BulletinPost: [], BulletinAnswer: [], BulletinFollow: [], BulletinPocket: [], BulletinBlock: [], BulletinReport: [] };
  let made = 0;
  const fits = (row, query) => Object.entries(query).every(([key, want]) => {
    if (want === null || typeof want !== "object") return row[key] === want;
    return (!want.$in || want.$in.includes(row[key])) && (want.$lt === undefined || row[key] < want.$lt) && (want.$gt === undefined || row[key] > want.$gt);
  });
  const store = (name) => ({
    filter: async (query, sort, limit = 50) => {
      const rows = tables[name].filter((row) => fits(row, query));
      if (sort) rows.sort((a, b) => b[sort.slice(1)] - a[sort.slice(1)]);
      return rows.slice(0, limit).map((row) => ({ ...row }));
    },
    create: async (data) => {
      made += 1;
      const row = { ...data, id: `r${made}`, created_date: String(made).padStart(6, "0") };
      tables[name].push(row);
      return { ...row };
    },
    update: async (id, data) => Object.assign(tables[name].find((row) => row.id === id), data),
    delete: async (id) => { tables[name] = tables[name].filter((row) => row.id !== id); },
    deleteMany: async (query) => { tables[name] = tables[name].filter((row) => !fits(row, query)); },
    count: async (query) => tables[name].filter((row) => fits(row, query)).length,
  });
  const entities = Object.fromEntries(Object.keys(tables).map((name) => [name, store(name)]));
  return { tables, as: (id, role = "user") => ({ user: { id, role, email: `${id}@example.com` }, getBase44: () => ({ asServiceRole: { entities } }) }) };
}
async function two() {
  const world = pretend();
  const [ada, ben] = [world.as("a1"), world.as("b1")];
  await bulletin.join(ada, { agreed: true, handle: "ada", name: "Ada", picture: "moth" });
  await bulletin.join(ben, { agreed: true, handle: "ben", name: "Ben", picture: "key" });
  return { ...world, ada, ben };
}

test("bulletin: a handle is one form of a name, and nobody can pass for Sparetime", () => {
  assert.deepEqual(readHandle(" @Faroh_7 "), { handle: "faroh_7" });
  for (const raw of ["", "ab", "a".repeat(21), "two words", "né", "a-b-c", "123", "admin", "_admin_", "SPARETIME", null]) assert.ok(readHandle(raw).problem, String(raw));
});

test("bulletin: a handle belongs to one person, even when two ask at once", async () => {
  const { ada, ben, as, tables } = await two();
  assert.ok((await bulletin.handleIsFree(as("c1"), "ADA")).problem);
  assert.ok((await bulletin.join(as("c1"), { agreed: true, handle: "Ada", name: "Not Ada", picture: "moth" })).problem);
  assert.equal((await bulletin.join(ada, { agreed: true, handle: "other", name: "", picture: "moth" })).profile.handle, "ada", "one profile each");
  assert.equal(tables.BulletinProfile.length, 2);
  const results = await Promise.all(["c1", "d1"].map((id) => bulletin.join(as(id), { agreed: true, handle: "same", name: "", picture: "moth" })));
  assert.equal(results.filter(({ profile }) => profile).length, 1);
  assert.equal(tables.BulletinProfile.filter(({ handle }) => handle === "same").length, 1);
  assert.equal((await bulletin.whoAmI(ben)).handle, "ben");
});

test("bulletin: nobody reads or writes without a handle, and an unreleased Bulletin answers only the owner", async () => {
  const stranger = pretend().as("x1");
  for (const act of [() => bulletin.readBoard(stranger), () => bulletin.writePost(stranger, { text: "hi", share: null }), () => bulletin.logOn(stranger), () => bulletin.readProfile(stranger, "ada"), () => bulletin.saveProfile(stranger, {})]) await assert.rejects(act, { status: 403 });
  assert.throws(() => bulletin.assertOpen({ role: "user" }), { status: 404 }); // private, and this is not a development build
  assert.throws(() => bulletin.assertOpen(), { status: 404 });
  assert.doesNotThrow(() => bulletin.assertOpen({ role: "admin" }));
  assert.doesNotThrow(() => bulletin.assertOpen({ role: "user" }, true));
  const fns = read("src/lib/bulletin-fns.js").split("createServerFn(").slice(1);
  assert.ok(fns.length >= 27 && fns.every((fn) => fn.includes("bulletin.assertOpen(context.user);") && fn.includes(".middleware([requireUser])")));
});

test("bulletin: what is sent back never holds an account id or an email", async () => {
  const { ada, ben } = await two();
  await bulletin.writePost(ada, { text: "Hello", share: { kind: "radio", id: "hearth" } }, NOW);
  const sent = JSON.stringify([await bulletin.readBoard(ben), await bulletin.readProfile(ben, "ada"), await bulletin.whoAmI(ben), await bulletin.logOn(ben, NOW)]);
  assert.ok(sent.includes("Hello") && sent.includes("hearth"));
  assert.ok(!/a1|b1|@example|account_id/.test(sent));
});

test("bulletin: only your own post can be deleted", async () => {
  const { ada, ben, tables } = await two();
  const { post } = await bulletin.writePost(ada, { text: "Mine", share: null }, NOW);
  assert.equal(post.mine, true);
  await bulletin.deletePost(ben, post.id);
  assert.equal(tables.BulletinPost.length, 1);
  await bulletin.deletePost(ada, post.id);
  assert.equal(tables.BulletinPost.length, 0);
});

test("bulletin: a second press isn't a second post, and there is a limit for each hour", async () => {
  const { ada, tables } = await two();
  await bulletin.writePost(ada, { text: "Once", share: null }, NOW);
  await bulletin.writePost(ada, { text: "Once", share: null }, NOW + 2000);
  assert.equal(tables.BulletinPost.length, 1);
  tables.BulletinPost = [];
  await Promise.all([1, 2, 3].map(() => bulletin.writePost(ada, { text: "At once", share: null }, NOW)));
  assert.equal(tables.BulletinPost.length, 1);
  for (let i = 1; i < HOURLY_POSTS; i++) await bulletin.writePost(ada, { text: `Post ${i}`, share: null }, NOW + i * 5000);
  assert.ok((await bulletin.writePost(ada, { text: "One too many", share: null }, NOW + 60_000)).problem);
  assert.ok((await bulletin.writePost(ada, { text: "Later", share: null }, NOW + HOUR + 60_000)).post);
});

test("bulletin: the board is newest first, a page at a time, to an end, without anyone who has gone", async () => {
  const { ada, ben, tables } = await two();
  tables.BulletinPost = Array.from({ length: PAGE + 5 }, (_, i) => ({ id: `p${i}`, account_id: i % 2 ? "a1" : "b1", text: `Post ${i}`, posted_at: NOW + i }));
  const first = await bulletin.readBoard(ada);
  assert.equal(first.posts.length, PAGE);
  assert.equal(first.posts[0].text, `Post ${PAGE + 4}`);
  const second = await bulletin.readBoard(ada, first.next);
  assert.deepEqual([second.posts.length, second.next], [5, null]);
  assert.equal(new Set([...first.posts, ...second.posts].map(({ id }) => id)).size, PAGE + 5);
  tables.BulletinProfile = tables.BulletinProfile.filter(({ handle }) => handle !== "ben");
  assert.ok((await bulletin.readBoard(ada)).posts.every(({ author }) => author.handle === "ada"));
  await assert.rejects(bulletin.readBoard(ben), { status: 403 });
});

test("bulletin: coming back marks where you left off, and a refresh doesn't lose it", async () => {
  const { ada } = await two();
  assert.equal((await bulletin.logOn(ada, NOW)).lastVisit, 0);
  assert.equal((await bulletin.logOn(ada, NOW + HOUR * 5)).lastVisit, NOW);
  assert.equal((await bulletin.logOn(ada, NOW + HOUR * 5 + VISIT_GAP - 1)).lastVisit, NOW);
  const posts = [{ postedAt: 9 }, { postedAt: 8, mine: true }, { postedAt: 5 }, { postedAt: 3 }];
  assert.deepEqual([newSince(posts, 5), seenFrom(posts, 5), seenFrom(posts, 0), seenFrom(posts, 9)], [1, 2, -1, -1]);
});

test("bulletin: posts are plain words with a limit, and share only what Sparetime has", () => {
  assert.equal(cleanPost("  a\r\n\n\n\nb\u202e\u0000 \tc  "), "a\n\nb  c");
  assert.ok(readPost({ text: " \n ", share: null }).problem);
  assert.ok(readPost({ text: "x".repeat(POST_LENGTH + 1), share: null }).problem);
  assert.equal(readPost({ text: "🌙".repeat(POST_LENGTH), share: null }).problem, undefined);
  assert.deepEqual(readPost({ text: "", share: { kind: "radio", id: "low-tide", extra: 1 } }), { text: "", paper: "plain", share: { kind: "radio", id: "low-tide", title: "", text: "" } });
  for (const share of [null, { kind: "radio", id: "nowhere" }, { kind: "image", id: "low-tide" }]) assert.equal(cleanShare(share), null);
  const post = read("src/components/sparetime/bulletin/Post.jsx");
  assert.ok(!post.includes("dangerouslySetInnerHTML"));
});

test("bulletin: times are said the way people say them", () => {
  const at = (d, h) => new Date(2026, 11, d, h, 5).getTime();
  assert.equal(postedTime(NOW - 5000, NOW), "Just now");
  assert.match(postedTime(at(24, 22), NOW), /^10:05\sPM$/);
  assert.deepEqual([dayHeading(at(25, 9), NOW), dayHeading(at(24, 9), NOW), dayHeading(at(21, 9), NOW), dayHeading(at(3, 9), NOW)], ["Today", "Yesterday", "Monday, December 21", "December 3"]);
  assert.deepEqual([at(25, 9), at(25, 1), at(24, 23)].map((postedAt) => ({ postedAt })).map((_, i, all) => startsDay(all, i)), [true, false, true]);
  assert.deepEqual([dayOf(at(25, 1), NOW), dayOf(at(24, 23), NOW), dayOf(at(21, 9), NOW), dayOf(at(3, 9), NOW)], ["today", "yesterday", "Monday", "December 3"]);
  assert.equal(dayOf(new Date(2025, 11, 3).getTime(), NOW), "December 3, 2025");
});

const PALETTE = { ink: "#1", soft: "#2", faint: "#3", paper: "#4", surface: "#5" };
/** A canvas that insists on whole pixels in the fixed palette, and remembers what was drawn. */
function easel() {
  const drawn = [];
  const ctx = {
    fillRect: (...box) => {
      assert.ok(box.every(Number.isInteger) && Object.values(PALETTE).includes(ctx.fillStyle), `${ctx.fillStyle} ${box}`);
      drawn.push(`${ctx.fillStyle}${box}`);
    },
  };
  return { ctx, drawn };
}

test("bulletin: every picture is a scene of its own, and none that was released has gone", () => {
  assert.deepEqual([...PICTURE_IDS].sort(), [...SCENE_IDS, ...PORTRAIT_IDS].sort());
  assert.equal(PICTURE_IDS.length, 60);
  assert.ok(PICTURE_GROUPS.every(({ pictures }) => pictures.length === 6 || pictures.length === 8));
  for (const id of ["radio", "moth", "lamp", "cat", "mug", "moon", "house", "umbrella", "plant", "key", "boat", "cassette"]) assert.ok(PICTURE_IDS.includes(id), id);
  const seen = new Set();
  for (const id of SCENE_IDS) {
    const { ctx, drawn } = easel();
    for (const t of [0, 58, 300]) drawPicture(ctx, PALETTE, id, t);
    assert.ok(drawn.length > 200 && new Set(drawn.map((box) => box.slice(0, 2))).size >= 4, `${id} has depth`);
    seen.add(drawn.join());
  }
  assert.equal(seen.size, SCENE_IDS.length);
  assert.ok(PICTURE === 48 && TILE === 32 && BOARD.width > 0);
});

test("bulletin: the noticeboard keeps the hour and pins up a paper for each post, and wallpapers draw", () => {
  const at = (scene) => { const { ctx, drawn } = easel(); drawBoard(ctx, PALETTE, scene, 0); return drawn.join(); };
  const looks = ["morning", "day", "evening", "night"].map((part) => at({ part, papers: 3 }));
  assert.equal(new Set(looks).size, 4);
  assert.notEqual(at({ part: "day", papers: 0 }), at({ part: "day", papers: 1 }));
  assert.equal(at({ part: "day", papers: 10 }), at({ part: "day", papers: 99 }));
  assert.deepEqual(WALLPAPERS.slice(1).map(({ id }) => id), TILE_IDS);
  assert.ok(DARK_TILES.length >= 9 && DARK_TILES.every((id) => TILE_IDS.includes(id)));
  const tiles = TILE_IDS.map((id) => { const { ctx, drawn } = easel(); drawTile(ctx, PALETTE, id); assert.equal(drawn[0], `${DARK_TILES.includes(id) ? PALETTE.ink : PALETTE.paper}0,0,32,32`, id); return drawn.join(); });
  assert.equal(new Set(tiles).size, TILE_IDS.length);
  assert.equal(cleanWallpaper("javascript:"), "none");
});

test("bulletin: only a program that is here and has something offers it, as it really is", () => {
  const saved = {
    "sparetime.falcon.high-score": "1240",
    "sparetime.hangman.stats": JSON.stringify({ wins: 1, best: 1 }),
    "sparetime.signalroom.log": JSON.stringify({ version: 2, step: 6 }),
    "sparetime.notes.v1": JSON.stringify({ version: 1, notes: [{ id: "a", title: "", body: `First line\n${"x".repeat(3000)}`, updatedAt: 2 }, { id: "b", title: "Gone", body: "", updatedAt: 3, deletedAt: 3 }] }),
  };
  const found = shareables((key) => saved[key] ?? null, ["notes", "falcon", "hangman", "chess", "radio", "calendar"]);
  assert.deepEqual(found.map(({ id }) => id), ["notes", "falcon", "hangman", "radio"]);
  assert.deepEqual(found[1].items.map(({ label }) => label), ["Best flight: 1,240"]);
  assert.deepEqual(found[2].items.map(({ label }) => label), ["1 word found"]);
  assert.equal(found[0].items.length, 1);
  assert.equal([...found[0].items[0].share.text].length, SHARED_TEXT);
  assert.deepEqual(shareables((key) => saved[key] ?? null, ["signal-room"])[0].items[0].label, "Solved The Missing Noon");
  for (const { items } of found) for (const { share } of items) assert.deepEqual(cleanShare(share), share);
  for (const id of RESULT_IDS) assert.ok(programEntry(id) && cleanShare({ kind: "result", id, title: "x" }), id);
  assert.deepEqual(shareables(() => "{broken", ["notes", ...RESULT_IDS]), []);
  assert.equal(cleanShare({ kind: "result", id: "settings", title: "x" }), null);
});

test("bulletin: a shared note is a copy, and paper and signature are kept", async () => {
  const { ada, ben } = await two();
  await bulletin.saveProfile(ada, { name: "Ada", picture: "owl", signature: "still up", station: "nowhere", wallpaper: "waves" });
  await bulletin.writePost(ada, { text: "", paper: "night", share: { kind: "note", id: "note", title: "Rain", text: "It finds the one shoe with a hole." } }, NOW);
  const [post] = (await bulletin.readBoard(ben)).posts;
  assert.deepEqual([post.paper, post.share.title, post.share.text], ["night", "Rain", "It finds the one shoe with a hole."]);
  assert.deepEqual([post.author.signature, post.author.station, post.author.wallpaper], ["still up", "", "waves"]);
});

test("bulletin: you can keep one of your own posts at the top of your page, and nobody else's", async () => {
  const { ada, ben } = await two();
  const { post } = await bulletin.writePost(ada, { text: "Keep me", share: null }, NOW);
  assert.equal((await bulletin.pinPost(ben, post.id)).pinned, null);
  await bulletin.pinPost(ada, post.id);
  assert.equal((await bulletin.readProfile(ben, "ada")).pinned.text, "Keep me");
  await bulletin.deletePost(ada, post.id);
  assert.equal((await bulletin.readProfile(ben, "ada")).pinned, null);
});

test("bulletin: an unfinished post waits, whole or not at all", () => {
  const draft = { text: "Half a tho", share: { kind: "radio", id: "hearth", title: "", text: "" }, paper: "typed" };
  assert.deepEqual(parseDraft(JSON.stringify({ version: 1, ...draft })), draft);
  for (const raw of [null, "{", "[]", '{"version":1,"text":7,"share":{"kind":"image"},"paper":"gold"}']) assert.deepEqual(parseDraft(raw), EMPTY_DRAFT);
  assert.ok(read("src/hooks/useSignOut.js").includes("dropDraft()") && DRAFT_KEY);
  assert.equal(new Set(PAPER_IDS).size, 5);
});

test("bulletin: there is a different thing to write about each day, and it lasts all day", () => {
  assert.equal(new Set(PROMPTS).size, PROMPTS.length);
  assert.equal(promptFor(new Date(2026, 11, 25, 1)), promptFor(new Date(2026, 11, 25, 23)));
  assert.notEqual(promptFor(new Date(2026, 11, 25)), promptFor(new Date(2026, 11, 26)));
});

test("no effect hands React the result of scrolling, which newer browsers make a promise", () => {
  const files = readdirSync(new URL("../src/", import.meta.url), { recursive: true }).filter((name) => /\.jsx?$/.test(name));
  assert.ok(files.length > 100);
  for (const name of files) assert.ok(!/Effect\(\(\) => [^{\n]*\.scroll/.test(read(`src/${name}`)), name);
});

test("bulletin: without an account it opens as you, works the same, and keeps everything in this browser", async () => {
  const kept = new Map([["sparetime.name", "Faroh M"]]);
  let blocked = false;
  const before = globalThis.window;
  globalThis.window = { localStorage: {
    getItem: (key) => { if (blocked) throw new Error("blocked"); return kept.get(key) ?? null; },
    setItem: (key, value) => { if (blocked) throw new Error("blocked"); kept.set(key, value); },
    removeItem: (key) => kept.delete(key),
  } };
  try {
    const { BULLETIN_KEY, firstHandle, guestBulletin, parseGuest } = await import("../src/lib/bulletin-guest.js");
    assert.deepEqual([firstHandle(""), firstHandle("Al"), firstHandle("José 7")], ["guest", "guest", "jos_7"]);
    const me = await guestBulletin.me();
    assert.deepEqual([me.handle, me.name], ["faroh_m", "Faroh M"]);
    assert.equal((await guestBulletin.arrive()).lastVisit, 0);
    const { post } = await guestBulletin.write({ text: "Hello", share: { kind: "radio", id: "hearth" } });
    assert.equal(parseGuest(kept.get(BULLETIN_KEY)).BulletinPost.length, 1);
    assert.ok((await guestBulletin.save({ ...me, handle: "no" })).problem);
    assert.equal((await guestBulletin.save({ ...me, handle: "faroh", about: "Hi" })).profile.handle, "faroh");
    const page = await guestBulletin.profile("faroh");
    assert.deepEqual([page.mine, page.posts.length, page.posts[0].author.about], [true, 1, "Hi"]);
    await guestBulletin.remove(post.id);
    assert.equal((await guestBulletin.board()).posts.length, 0);
    for (const raw of [null, "{", "[]", '{"version":1,"BulletinPost":[{"id":"x"}],"BulletinProfile":7}']) assert.deepEqual(parseGuest(raw).BulletinPost, []);
    blocked = true; // a browser that keeps nothing still works until the page closes
    await guestBulletin.me();
    await guestBulletin.write({ text: "Kept for now", share: null });
    assert.equal((await guestBulletin.board()).posts.length, 1);
  } finally {
    globalThis.window = before;
  }
  assert.ok(!/fetch|Fns|-fns|base44Client/.test(read("src/lib/bulletin-guest.js")));
});

test("bulletin: opening it never asks anyone to sign in or log on", () => {
  const source = read("src/components/sparetime/programs/BulletinProgram.jsx");
  assert.ok(!/LogOn|Guest\b|\/login|\/register|Sign in/.test(source));
});

/** `context` as the screens see it: its own board with the residents in it. */
const worldOf = (context, joinedAt, now) => withResidents({
  board: (before, following) => bulletin.readBoard(context, before, following), profile: (handle, before) => bulletin.readProfile(context, handle, before), follows: () => bulletin.readFollows(context),
  connections: (handle) => bulletin.readConnections(context, handle), people: () => bulletin.readPeople(context), find: (words) => bulletin.find(context, words), pin: (id) => bulletin.readPin(context, id), counts: (ids) => bulletin.countAnswers(context, ids),
}, joinedAt, () => now);
const DAY = 24 * HOUR;

test("bulletin: following is one cord each, counted on both pages, and only for someone who is there", async () => {
  const { ada, ben } = await two();
  assert.ok((await bulletin.follow(ada, "nobody_here", true)).problem);
  assert.ok((await bulletin.follow(ada, "@Ada", true)).problem);
  await bulletin.follow(ada, "@Ben", true, NOW);
  await bulletin.follow(ada, "ben", true, NOW + 1);
  await bulletin.follow(ada, "oda", true, NOW + 2);
  assert.deepEqual((await bulletin.readFollows(ada)).map(({ handle }) => handle), ["oda", "ben"]);
  assert.deepEqual((await bulletin.readProfile(ben, "ada")).counts, { pins: 0, following: 2, followers: 0 });
  assert.deepEqual((await bulletin.readProfile(ada, "ben")).counts, { pins: 0, following: 0, followers: 1 });
  const seen = await bulletin.readConnections(ben, "ben");
  assert.deepEqual(seen.followers.map(({ handle }) => handle), ["ada"]);
  assert.ok(!/a1|b1|account_id/.test(JSON.stringify(seen)));
  await bulletin.follow(ada, "ben", false);
  assert.equal((await bulletin.readConnections(ben, "ben")).followers.length, 0);
});

test("bulletin: the following board is only the people followed, and yourself", async () => {
  const { ada, ben, as } = await two();
  await bulletin.join(as("c1"), { agreed: true, handle: "cleo", name: "", picture: "fox" });
  for (const [who, text] of [[ada, "from ada"], [ben, "from ben"], [as("c1"), "from cleo"]]) await bulletin.writePost(who, { text, share: null }, NOW);
  await bulletin.follow(ada, "ben", true, NOW);
  assert.deepEqual((await bulletin.readBoard(ada, undefined, true)).posts.map(({ text }) => text).sort(), ["from ada", "from ben"]);
  assert.equal((await bulletin.readBoard(ada)).posts.length, 3);
});

test("bulletin: answers hang from their pin, only yours can be deleted, and they go when the pin does", async () => {
  const { ada, ben, tables } = await two();
  const { post } = await bulletin.writePost(ada, { text: "Anyone up?", share: null }, NOW);
  assert.ok((await bulletin.answerPin(ben, "gone", "hello")).problem && (await bulletin.answerPin(ben, post.id, "  ")).problem);
  const { answer } = await bulletin.answerPin(ben, post.id, "Always.", NOW + 1000);
  await bulletin.answerPin(ben, post.id, "Always.", NOW + 2000);
  await bulletin.answerPin(ada, post.id, "Good.", NOW + 3000);
  assert.deepEqual((await bulletin.readPin(ada, post.id)).answers.map(({ text }) => text), ["Always.", "Good."]);
  assert.equal((await bulletin.readBoard(ben)).posts[0].answers, 2);
  await bulletin.deleteAnswer(ada, answer.id);
  assert.equal(tables.BulletinAnswer.length, 2);
  await bulletin.deletePost(ada, post.id);
  assert.equal(tables.BulletinAnswer.length, 0);
});

test("bulletin: a search finds people by name, and pins by what they say or share", async () => {
  const { ada, ben } = await two();
  await bulletin.writePost(ada, { text: "Rain on the roof", share: null }, NOW);
  await bulletin.writePost(ben, { text: "", share: { kind: "radio", id: "rain-window" } }, NOW + 1);
  const found = async (words) => { const { people, pins } = await bulletin.find(ada, words); return [people.length, pins.length]; };
  assert.deepEqual(await found("rain"), [0, 2]);
  assert.deepEqual(await found("RAIN roof"), [0, 1]);
  assert.deepEqual(await found("@Ben"), [1, 0]); // a name is found among people, not in every pin they wrote
  assert.deepEqual([await found("snow"), await found("  ")], [[0, 0], [0, 0]]);
  assert.ok(!/account_id|a1|b1/.test(JSON.stringify(await bulletin.find(ada, "ben"))));
});

test("residents: whole people with somewhere to go, whose handles nobody else can have", () => {
  assert.equal(RESIDENTS.length, 8);
  for (const { handle, name, picture, wallpaper, station, about, signature, away, hours, follows, back } of RESIDENTS) {
    assert.ok(readHandle(handle).problem, handle);
    assert.ok(name && about && signature && back > 0 && PICTURE_IDS.includes(picture) && findStation(station) && cleanWallpaper(wallpaper) === wallpaper, handle);
    assert.ok(about.length <= 160 && signature.length <= 60 && away.length <= 60 && hours.length === 2, handle);
    assert.ok(follows.every((one) => findResident(one) && one !== handle), handle);
    assert.ok(residentProfile(handle, NOW).resident);
  }
  for (let hour = 0; hour < 24; hour++) assert.ok(RESIDENTS.some((one) => isOn(one, new Date(2026, 11, 25, hour).getTime())), `${hour}: somebody is always up`);
});

test("residents: their story comes a little at a time, in order, and then it is done", () => {
  const start = new Date(2026, 11, 25, 15).getTime();
  const count = (days) => residentPins(start, start + days * DAY).length;
  assert.ok(count(0) >= 10 && count(7) > count(0) && count(28) > count(14));
  assert.equal(count(28), count(400));
  const all = residentPins(start, start + 40 * DAY);
  assert.equal(new Set(all.map(({ id }) => id)).size, all.length);
  for (const { id, text, share, paper, said, postedAt } of all) {
    assert.ok(isResidentPin(id) && id.length <= 60 && [...text].length <= POST_LENGTH && PAPER_IDS.includes(paper), id);
    if (share) assert.deepEqual(cleanShare(share), share);
    said.forEach((answer, i) => assert.ok(answer.postedAt > (said[i - 1]?.postedAt ?? postedAt) && answer.author.handle, id));
  }
  assert.ok(residentPins(start, start).every(({ postedAt, said }) => postedAt <= start && said.every((answer) => answer.postedAt <= start)));
  assert.equal(isResidentPin("r-oda-99-0000"), false);
});

test("residents: they are in among everyone, on every page of the board, and no server ever holds them", async () => {
  const { ada, ben, tables } = await two();
  const now = NOW + 10 * DAY;
  tables.BulletinPost = Array.from({ length: PAGE + 5 }, (_, i) => ({ id: `p${i}`, account_id: "b1", text: `Post ${i}`, posted_at: NOW + i * 6 * HOUR }));
  const world = worldOf(ada, NOW, now);
  const first = await world.board();
  const second = await world.board(first.next);
  const all = [...first.posts, ...second.posts];
  assert.equal(all.filter(({ author }) => author.resident).length, residentPins(NOW, now).length);
  assert.equal(new Set(all.map(({ id }) => id)).size, all.length);
  assert.deepEqual(all.map(({ postedAt }) => postedAt), all.map(({ postedAt }) => postedAt).toSorted((a, b) => b - a));
  const target = all.find(({ author }) => author.handle === "tomas");
  await bulletin.answerPin(ben, target.id, "Leave it.", now);
  const { pin, answers } = await world.pin(target.id);
  assert.equal(pin.answers, answers.length);
  assert.equal(answers.at(-1).author.handle, "ben");
  assert.ok((await world.find("piano key")).pins.length >= 2);
  assert.deepEqual((await world.find("n")).people.length > 2, true);
  assert.deepEqual((await world.find("ottoline")).people.map(({ handle }) => handle), ["wren_lane"]);
});

test("residents: they follow you back in their own time, and only you see it", async () => {
  const { ada, ben } = await two();
  await bulletin.follow(ada, "nightdesk", true, NOW);
  const followers = async (who, now) => (await worldOf(who, NOW, now).profile("ada")).counts.followers;
  assert.deepEqual([await followers(ada, NOW + HOUR), await followers(ada, NOW + 3 * HOUR), await followers(ben, NOW + 3 * HOUR)], [0, 1, 0]);
  const { followers: list } = await worldOf(ada, NOW, NOW + 3 * HOUR).connections("ada", true);
  assert.deepEqual(list.map(({ handle, resident }) => [handle, resident]), [["nightdesk", true]]);
  const desk = await worldOf(ben, NOW, NOW).profile("nightdesk");
  assert.equal(desk.counts.followers, RESIDENTS.filter(({ follows }) => follows.includes("nightdesk")).length + 1);
});

test("the line: every command it lists works, names can be said any way, and anything else is looked for", () => {
  for (const { say } of COMMANDS) assert.ok(!["say", undefined].includes(readLine(say, RESIDENTS)?.act), say);
  const read = (line) => readLine(line, RESIDENTS);
  assert.deepEqual(read("go ottoline"), { act: "go", handle: "wren_lane" });
  assert.deepEqual(read("> FOLLOW @Oda "), { act: "follow", handle: "oda" });
  assert.deepEqual(read("follow somebody_else"), { act: "follow", handle: "somebody_else" });
  assert.deepEqual(read("ines"), { act: "find", words: "ines" });
  assert.deepEqual(read("@ines_light"), { act: "go", handle: "ines_light" });
  assert.deepEqual(read("@ines"), { act: "find", words: "@ines" });
  assert.deepEqual(read("wet shoes"), { act: "find", words: "wet shoes" });
  assert.deepEqual(read("who left the light on"), { act: "find", words: "who left the light on" });
  assert.deepEqual(read("new It is late"), { act: "new", text: "It is late" });
  assert.equal(read("tune low").station.id, "low-tide");
  for (const bad of ["tune", "tune jazz fm", "follow", "find"]) assert.equal(read(bad).act, "say", bad);
  assert.equal(read("   "), null);
});

test("the exchange: a lamp for whoever is here, and a cord for whoever you follow", () => {
  const at = (lines) => { const { ctx, drawn } = easel(); drawExchange(ctx, PALETTE, { lines }, 3); return drawn.join(); };
  const none = RESIDENT_HANDLES.map(() => ({ on: false, tied: false }));
  const looks = [none, none.map((one, i) => ({ ...one, on: i === 2 })), none.map((one, i) => ({ ...one, tied: i === 2 })), none.map(() => ({ on: true, tied: true }))].map(at);
  assert.equal(new Set(looks).size, 4);
});

test("bulletin: what was looked for is marked, whatever is typed, and the nearest names come first", () => {
  assert.deepEqual(markWords("Rain on Rainy St.", ["rain"]).filter(({ hit }) => hit).map(({ text }) => text), ["Rain", "Rain"]);
  assert.equal(markWords("a.b (c) [d] $1", [".", "(", "[", "$1"]).map(({ text }) => text).join(""), "a.b (c) [d] $1");
  assert.deepEqual(nearestFirst([{ handle: "karin", name: "" }, { handle: "x", name: "Mary Rin" }, { handle: "rina", name: "" }], ["rin"]).map(({ handle }) => handle), ["x", "rina", "karin"]);
});

test("bulletin: a pocket is only yours, holds each pin once, and lets go of pins that are gone", async () => {
  const { ada, ben } = await two();
  const { post } = await bulletin.writePost(ada, { text: "Worth keeping", share: null }, NOW);
  await bulletin.pocketPin(ben, post.id, true, NOW);
  await bulletin.pocketPin(ben, post.id, true, NOW + 1);
  const resident = residentPins(NOW, NOW)[0].id;
  await bulletin.pocketPin(ben, resident, true, NOW + 2);
  assert.ok((await bulletin.pocketPin(ben, "gone", true)).problem);
  const mine = { ...worldOf(ben, NOW, NOW) };
  const pocket = () => withResidents({ ...mine, pocket: () => bulletin.readPocket(ben), counts: (ids) => bulletin.countAnswers(ben, ids) }, NOW, () => NOW).pocket();
  assert.deepEqual((await pocket()).map(({ id }) => id), [resident, post.id]);
  assert.deepEqual((await bulletin.readPocket(ada)).ids, []);
  assert.ok(!JSON.stringify(await bulletin.readProfile(ada, "ben")).includes("pocket"));
  await bulletin.deletePost(ada, post.id);
  assert.deepEqual((await pocket()).map(({ id }) => id), [resident]);
  await bulletin.pocketPin(ben, resident, false);
  assert.equal((await pocket()).length, 0);
});

test("bulletin: a drawing goes up as it was made, an article only if anyone can come across it, and never an image", () => {
  const cells = Array.from({ length: 1024 }, (_, i) => (i % 5 === 0 ? "1" : "0")).join("");
  const read = (key) => ({ "sparetime.pixeldraw.v1": cells, "sparetime.patternmaker.v1": JSON.stringify({ v: 1, mode: "mirror", cells: "10".repeat(32) }), "sparetime.dice": JSON.stringify({ version: 1, count: 2, rolls: [[4, 6], [2]] }) })[key] ?? null;
  const found = Object.fromEntries(shareables(read, ["pixel-draw", "pattern-maker", "dice", "internet", "exchange"]).map(({ id, items }) => [id, items]));
  assert.equal(unpacked(found["pixel-draw"][0].share.text).join(""), cells);
  assert.equal(found["pattern-maker"].length, 1);
  assert.deepEqual(found.dice.map(({ label }) => label), ["Rolled 4, 6. That’s 10", "Rolled 2"]);
  assert.equal(found.exchange, undefined);
  for (const items of Object.values(found)) for (const { share } of items) assert.deepEqual(cleanShare(share), share);
  assert.equal(shareables((key) => (key === "sparetime.pixeldraw.v1" ? "0".repeat(1024) : null), ["pixel-draw"]).length, 0);
  for (const share of [{ kind: "drawing", id: "pixel-draw", text: "https://example.com/x.png" }, { kind: "drawing", id: "camera", text: "f".repeat(256) }, { kind: "drawing", id: "pixel-draw", text: "0".repeat(256) }, { kind: "article", id: "third-channel" }, { kind: "article", id: "constructor" }]) assert.equal(cleanShare(share), null);
});

/** Ada, Ben and Cleo, and the owner, who has a page of their own. */
async function village() {
  const world = await two();
  const [cleo, owner] = [world.as("c1"), world.as("o1", "admin")];
  await bulletin.join(cleo, { agreed: true, handle: "cleo", name: "Cleo", picture: "fox" });
  await bulletin.join(owner, { agreed: true, handle: "keeper", name: "Keeper", picture: "owl" });
  return { ...world, cleo, owner };
}
const texts = async (who) => (await bulletin.readBoard(who)).posts.map(({ text }) => text);

test("safety: nobody joins without agreeing to the rules, and the pages say something in every part", async () => {
  const someone = pretend().as("x1");
  for (const agreed of [undefined, false, "yes"]) assert.ok((await bulletin.join(someone, { handle: "someone", name: "", picture: "fox", agreed })).problem);
  assert.equal(await bulletin.whoAmI(someone), null);
  for (const [name, words] of [...RULES, ...PRIVACY]) assert.ok(name && words.length > 40, name);
});

test("safety: a block works both ways, everywhere, and undoing it brings everything back but the follow", async () => {
  const { ada, ben, cleo } = await village();
  const { post } = await bulletin.writePost(ben, { text: "from ben", share: null }, NOW);
  const { post: hers } = await bulletin.writePost(ada, { text: "from ada", share: null }, NOW + 1);
  const { post: third } = await bulletin.writePost(cleo, { text: "from cleo", share: null }, NOW + 2);
  await bulletin.answerPin(ben, third.id, "ben says", NOW + 3);
  await bulletin.follow(ada, "ben", true, NOW);
  await bulletin.follow(ben, "ada", true, NOW);
  await bulletin.block(ada, "ben", true, NOW);
  await bulletin.block(ada, "ben", true, NOW);
  for (const [who, other, pin] of [[ada, "ben", post.id], [ben, "ada", hers.id]]) {
    assert.ok(!(await texts(who)).includes(`from ${other}`));
    assert.equal((await bulletin.readProfile(who, other)).profile, null);
    assert.equal((await bulletin.readPin(who, pin)).pin, null);
    assert.ok((await bulletin.answerPin(who, pin, "hello?")).problem);
    assert.ok((await bulletin.follow(who, other, true)).problem);
    assert.ok(!(await bulletin.readPeople(who)).some(({ handle }) => handle === other));
    assert.deepEqual(await bulletin.find(who, other), { people: [], pins: [] });
    assert.deepEqual(await bulletin.readFollows(who), []);
  }
  assert.deepEqual([(await bulletin.readPin(ada, third.id)).answers.length, (await bulletin.readBoard(ada)).posts[0].answers, (await bulletin.readPin(cleo, third.id)).answers.length], [0, 0, 1]);
  assert.deepEqual(await bulletin.readBlocks(ada), ["ben"]);
  assert.deepEqual(await bulletin.readBlocks(ben), [], "nobody is told");
  await bulletin.block(ada, "ben", false);
  assert.ok((await texts(ada)).includes("from ben") && (await texts(ben)).includes("from ada"));
});

test("safety: a hidden resident is gone from everywhere, and only for that reader", async () => {
  const { ada, ben } = await village();
  await bulletin.block(ada, "oda", true, NOW);
  const now = NOW + 6 * DAY;
  const worldFor = (who) => withResidents({ ...worldOf(who, NOW, now), board: (b, f) => bulletin.readBoard(who, b, f), profile: (h, b) => bulletin.readProfile(who, h, b), connections: (h) => bulletin.readConnections(who, h), people: () => bulletin.readPeople(who), find: (w) => bulletin.find(who, w), pin: (id) => bulletin.readPin(who, id), counts: (ids) => bulletin.countAnswers(who, ids) }, NOW, () => now, () => bulletin.readBlocks(who));
  const [hers, his] = [worldFor(ada), worldFor(ben)];
  const all = JSON.stringify([await hers.board(), await hers.people(), await hers.find("moth"), await hers.connections("marlow")]);
  assert.ok(!all.includes('"oda"'));
  assert.equal((await hers.profile("oda")).profile, null);
  assert.ok(JSON.stringify(await his.board()).includes('"oda"'));
});

test("safety: a report is counted once each, and enough different people hold a pin back until it is looked at", async () => {
  const { ada, ben, cleo, owner, as, tables } = await village();
  const { post } = await bulletin.writePost(ben, { text: "Something awful", share: null }, NOW);
  const about = { kind: "pin", id: post.id, reason: "unkind", note: "" };
  assert.ok((await bulletin.report(ben, about)).problem, "not your own");
  assert.ok((await bulletin.report(ada, { ...about, reason: "because" })).problem);
  assert.ok((await bulletin.report(ada, { ...about, kind: "constructor" })).problem);
  for (let i = 0; i < 4; i++) await bulletin.report(ada, about, NOW);
  assert.equal(tables.BulletinReport.length, 1);
  await bulletin.report(cleo, about, NOW);
  assert.ok((await texts(ada)).includes("Something awful"), "two aren't enough");
  await bulletin.join(as("d1"), { agreed: true, handle: "dora", name: "", picture: "fox" });
  await bulletin.report(as("d1"), about, NOW);
  assert.equal(ENOUGH_REPORTS, 3);
  assert.ok(!(await texts(ada)).includes("Something awful"));
  assert.equal((await bulletin.readBoard(ben)).posts[0].standing, "held", "its writer is told");
  await bulletin.settle(owner, { kind: "pin", id: post.id, down: false }, NOW);
  assert.ok((await texts(ada)).includes("Something awful"));
  await bulletin.report(ada, about, NOW + 1);
  assert.ok((await texts(cleo)).includes("Something awful"), "reports already decided don't count again");
});

test("safety: the desk is the owner's alone, shows what they need, and never who said so", async () => {
  const { ada, ben, cleo, owner } = await village();
  const { post } = await bulletin.writePost(ben, { text: "Buy my watches", share: null }, NOW);
  await bulletin.report(ada, { kind: "pin", id: post.id, reason: "selling", note: "Third one today" }, NOW);
  await bulletin.report(cleo, { kind: "page", id: "ben", reason: "pretending", note: "" }, NOW + 1);
  for (const act of [() => bulletin.readDesk(ada), () => bulletin.settle(ada, { kind: "pin", id: post.id, down: true }), () => bulletin.pause(ada, "ben", 7)]) await assert.rejects(act, { status: 403 });
  const desk = await bulletin.readDesk(owner, NOW);
  assert.equal(desk.cases.length, 2);
  const sent = JSON.stringify(desk);
  assert.ok(sent.includes("Third one today") && sent.includes("Buy my watches"));
  assert.ok(!/"ada"|"cleo"|a1|c1|b1|account_id|about_id/.test(sent), "not who reported it, nor any account");
  await bulletin.settle(owner, { kind: "pin", id: post.id, down: true }, NOW);
  assert.ok(!(await texts(ada)).includes("Buy my watches"));
  assert.equal((await bulletin.readBoard(ben)).posts[0].standing, "down");
  assert.equal((await bulletin.readProfile(ada, "ben")).counts.pins, 0, "nor is it counted");
  await bulletin.saveProfile(ben, { name: "The Real Mayor", about: "Mayor", picture: "key" });
  await bulletin.settle(owner, { kind: "page", id: "ben", down: true }, NOW);
  assert.deepEqual((({ handle, name, about, picture }) => ({ handle, name, about, picture }))((await bulletin.readProfile(ada, "ben")).profile), { handle: "ben", name: "", about: "", picture: "key" });
  assert.equal((await bulletin.readDesk(owner, NOW)).cases.length, 0);
});

test("safety: taking a reported pin down first doesn't hide who wrote it", async () => {
  const { ada, ben, owner } = await village();
  const { post } = await bulletin.writePost(ben, { text: "Something awful", share: null }, NOW);
  await bulletin.report(ada, { kind: "pin", id: post.id, reason: "unkind", note: "" }, NOW);
  await bulletin.deletePost(ben, post.id);
  const [one] = (await bulletin.readDesk(owner, NOW)).cases;
  assert.deepEqual([one.gone, one.person.handle, one.said, one.about], [true, "ben", "Something awful", undefined]);
  await bulletin.settle(owner, { kind: "pin", id: post.id, down: true }, NOW);
  assert.equal((await bulletin.readDesk(owner, NOW)).cases.length, 0);
});

test("safety: someone paused can read but not write, and for good means nothing of theirs is up", async () => {
  const { ada, ben, owner } = await village();
  const { post } = await bulletin.writePost(ada, { text: "hello", share: null }, NOW);
  await bulletin.writePost(ben, { text: "from ben", share: null }, NOW);
  await bulletin.pause(owner, "ben", 7, NOW);
  assert.equal((await bulletin.logOn(ben, NOW)).pausedUntil, NOW + 7 * DAY, "a moment, so each reader sees their own date");
  assert.ok((await bulletin.writePost(ben, { text: "again", share: null }, NOW + 1)).problem && (await bulletin.answerPin(ben, post.id, "hi", NOW + 1)).problem);
  assert.ok((await texts(ben)).includes("hello") && (await texts(ada)).includes("from ben"));
  assert.ok((await bulletin.writePost(ben, { text: "back", share: null }, NOW + 8 * DAY)).post, "it ends by itself");
  await bulletin.pause(owner, "ben", FOR_GOOD, NOW);
  assert.deepEqual(await texts(ada), ["hello"]);
  assert.equal((await bulletin.readProfile(ada, "ben")).profile, null);
  assert.deepEqual((await bulletin.readDesk(owner, NOW)).paused.map(({ handle, until }) => [handle, until]), [["ben", FOR_GOOD]]);
  assert.ok((await bulletin.join(ada, { agreed: true, handle: "ben", name: "", picture: "fox" })).profile.handle === "ada");
  assert.ok((await bulletin.pause(owner, "keeper", 7)).problem, "not yourself");
  await bulletin.pause(owner, "ben", 0, NOW);
  assert.ok((await texts(ada)).includes("from ben"));
});

test("safety: every reason can be sent, and the menu is on pins, answers and pages", () => {
  assert.ok(REASONS.length >= 6 && REASONS.some(({ id }) => id === "danger"));
  for (const file of ["Post", "PinPage", "Profile"]) assert.match(read(`src/components/sparetime/bulletin/${file}.jsx`), /<Care kind="(pin|answer|page)"/, file);
});
