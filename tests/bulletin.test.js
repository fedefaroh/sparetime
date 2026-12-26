import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { HOURLY_POSTS, PAGE, POST_LENGTH, VISIT_GAP, cleanPost, cleanShare, PAPER_IDS, SHARED_TEXT, WALLPAPERS, cleanWallpaper, dayHeading, dayOf, newSince, postedTime, readHandle, readPost, seenFrom, startsDay } from "../src/lib/bulletin.js";
import { BOARD, PICTURE, SCENE_IDS, TILE, TILE_IDS, drawBoard, drawPicture, drawTile } from "../src/lib/bulletin-art.js";
import { DRAFT_KEY, EMPTY_DRAFT, parseDraft } from "../src/lib/bulletin-draft.js";
import { PICTURE_GROUPS, PICTURE_IDS } from "../src/lib/bulletin-pictures.js";
import { PROMPTS, promptFor } from "../src/lib/bulletin-prompts.js";
import { RESULT_IDS, shareables } from "../src/lib/bulletin-shares.js";
import { programEntry } from "../src/lib/machine.js";
import * as bulletin from "../src/lib/bulletin.server.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const NOW = new Date(2026, 11, 25, 15, 0).getTime();
const HOUR = 3_600_000;

/** A pretend Base44 that keeps records in memory. `as(id)` is one signed-in account's view of it. */
function pretend() {
  const tables = { BulletinProfile: [], BulletinPost: [] };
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
  });
  const entities = { BulletinProfile: store("BulletinProfile"), BulletinPost: store("BulletinPost") };
  return { tables, as: (id) => ({ user: { id, email: `${id}@example.com` }, getBase44: () => ({ asServiceRole: { entities } }) }) };
}
async function two() {
  const world = pretend();
  const [ada, ben] = [world.as("a1"), world.as("b1")];
  await bulletin.join(ada, { handle: "ada", name: "Ada", picture: "moth" });
  await bulletin.join(ben, { handle: "ben", name: "Ben", picture: "key" });
  return { ...world, ada, ben };
}

test("bulletin: a handle is one form of a name, and nobody can pass for Sparetime", () => {
  assert.deepEqual(readHandle(" @Faroh_7 "), { handle: "faroh_7" });
  for (const raw of ["", "ab", "a".repeat(21), "two words", "né", "a-b-c", "123", "admin", "_admin_", "SPARETIME", null]) assert.ok(readHandle(raw).problem, String(raw));
});

test("bulletin: a handle belongs to one person, even when two ask at once", async () => {
  const { ada, ben, as, tables } = await two();
  assert.ok((await bulletin.handleIsFree(as("c1"), "ADA")).problem);
  assert.ok((await bulletin.join(as("c1"), { handle: "Ada", name: "Not Ada", picture: "moth" })).problem);
  assert.equal((await bulletin.join(ada, { handle: "other", name: "", picture: "moth" })).profile.handle, "ada", "one profile each");
  assert.equal(tables.BulletinProfile.length, 2);
  const results = await Promise.all(["c1", "d1"].map((id) => bulletin.join(as(id), { handle: "same", name: "", picture: "moth" })));
  assert.equal(results.filter(({ profile }) => profile).length, 1);
  assert.equal(tables.BulletinProfile.filter(({ handle }) => handle === "same").length, 1);
  assert.equal((await bulletin.whoAmI(ben)).handle, "ben");
});

test("bulletin: nobody reads or writes without a handle, and an unreleased Bulletin answers nobody", async () => {
  const stranger = pretend().as("x1");
  for (const act of [() => bulletin.readBoard(stranger), () => bulletin.writePost(stranger, { text: "hi", share: null }), () => bulletin.logOn(stranger), () => bulletin.readProfile(stranger, "ada"), () => bulletin.saveProfile(stranger, {})]) await assert.rejects(act, { status: 403 });
  assert.throws(() => bulletin.assertOpen(), { status: 404 }); // private, and this is not a development build
  const fns = read("src/lib/bulletin-fns.js").split("createServerFn(").slice(1);
  assert.ok(fns.length >= 9 && fns.every((fn) => fn.includes("bulletin.assertOpen();") && fn.includes(".middleware([requireUser])")));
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
  assert.deepEqual([...PICTURE_IDS].sort(), [...SCENE_IDS].sort());
  assert.equal(PICTURE_GROUPS.length, 4);
  for (const id of ["radio", "moth", "lamp", "cat", "mug", "moon", "house", "umbrella", "plant", "key", "boat", "cassette"]) assert.ok(PICTURE_IDS.includes(id), id);
  const seen = new Set();
  for (const id of SCENE_IDS) {
    const { ctx, drawn } = easel();
    for (const t of [0, 58, 300]) drawPicture(ctx, PALETTE, id, t);
    assert.ok(drawn.length > 200 && new Set(drawn.map((box) => box.slice(0, 2))).size >= 4, `${id} has depth`);
    seen.add(drawn.join());
  }
  assert.equal(seen.size, SCENE_IDS.length);
  assert.ok(PICTURE === 48 && TILE === 16 && BOARD.width > 0);
});

test("bulletin: the noticeboard keeps the hour and pins up a paper for each post, and wallpapers draw", () => {
  const at = (scene) => { const { ctx, drawn } = easel(); drawBoard(ctx, PALETTE, scene, 0); return drawn.join(); };
  const looks = ["morning", "day", "evening", "night"].map((part) => at({ part, papers: 3 }));
  assert.equal(new Set(looks).size, 4);
  assert.notEqual(at({ part: "day", papers: 0 }), at({ part: "day", papers: 1 }));
  assert.equal(at({ part: "day", papers: 10 }), at({ part: "day", papers: 99 }));
  assert.deepEqual(WALLPAPERS.slice(1).map(({ id }) => id), TILE_IDS);
  for (const id of TILE_IDS) drawTile(easel().ctx, PALETTE, id);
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
