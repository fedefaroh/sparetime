// Bulletin without an account: the same board and the same rules (bulletin-core.js), over
// records kept in this browser. Nothing here is ever sent anywhere. No React.
import * as core from "./bulletin-core.js";
import { asHandle, readHandle } from "./bulletin.js";
import { residentPins } from "./bulletin-residents.js";
import { FIRST_PICTURE } from "./bulletin-pictures.js";
import { NAME_KEY, cleanName } from "./person.js";
import { readStoredString, writeStoredString } from "./storage.js";

export const BULLETIN_KEY = "sparetime.bulletin.guest";
const GUEST = "guest"; // the one account there is
const EMPTY = { made: 0, BulletinProfile: [], BulletinPost: [], BulletinAnswer: [], BulletinFollow: [], BulletinPocket: [], BulletinBlock: [], BulletinReport: [] };
const isRow = (row) => typeof row?.id === "string" && row.account_id === GUEST;

/** The kept records, with anything damaged left out. */
export function parseGuest(raw) {
  let saved = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    // Unreadable: start empty below.
  }
  if (saved?.version !== 1) return EMPTY;
  const list = (rows) => (Array.isArray(rows) ? rows.filter(isRow) : []);
  return {
    made: Number.isInteger(saved.made) ? saved.made : 0,
    BulletinProfile: list(saved.BulletinProfile).filter(({ handle }) => handle && asHandle(handle) === handle).slice(0, 1),
    BulletinPost: list(saved.BulletinPost).filter(({ text, posted_at }) => typeof text === "string" && Number.isFinite(posted_at)),
    BulletinAnswer: list(saved.BulletinAnswer).filter(({ text, pin_id, posted_at }) => typeof text === "string" && typeof pin_id === "string" && Number.isFinite(posted_at)),
    BulletinFollow: list(saved.BulletinFollow).filter(({ handle, followed_at }) => handle && asHandle(handle) === handle && Number.isFinite(followed_at)),
    BulletinPocket: list(saved.BulletinPocket).filter(({ pin_id, kept_at }) => typeof pin_id === "string" && Number.isFinite(kept_at)),
    BulletinBlock: list(saved.BulletinBlock).filter(({ handle }) => handle && asHandle(handle) === handle),
    BulletinReport: [], // with nobody else here there is nobody to report
  };
}

/** Whether the residents have pinned anything up since this reader last came by. */
export function hasNews(raw, now) {
  const [profile] = parseGuest(raw).BulletinProfile;
  if (!profile?.visited_at) return false;
  return residentPins(profile.joined_at || profile.previous_visit_at || profile.visited_at, now).some(({ postedAt }) => postedAt > profile.visited_at);
}

let memory = null; // what is shown when this browser keeps nothing
const load = () => {
  const raw = readStoredString(BULLETIN_KEY);
  return raw === null && memory ? memory : parseGuest(raw);
};
const keep = (tables) => {
  memory = writeStoredString(BULLETIN_KEY, JSON.stringify({ version: 1, ...tables })) ? null : tables;
};

const fits = (row, query) => Object.entries(query).every(([key, want]) => {
  if (want === null || typeof want !== "object") return row[key] === want;
  return (!want.$in || want.$in.includes(row[key])) && (want.$lt === undefined || row[key] < want.$lt) && (want.$gt === undefined || row[key] > want.$gt);
});
const store = (name) => ({
  async filter(query, sort, limit = 50) {
    const rows = load()[name].filter((row) => fits(row, query));
    if (sort) rows.sort((a, b) => b[sort.slice(1)] - a[sort.slice(1)]); // only ever newest first
    return rows.slice(0, limit);
  },
  async create(data) {
    const tables = load();
    const made = tables.made + 1;
    const row = { ...data, id: `g${made}`, created_date: String(made).padStart(9, "0") };
    keep({ ...tables, made, [name]: [...tables[name], row] });
    return row;
  },
  async update(id, data) {
    const tables = load();
    keep({ ...tables, [name]: tables[name].map((row) => (row.id === id ? { ...row, ...data } : row)) });
  },
  async delete(id) {
    const tables = load();
    keep({ ...tables, [name]: tables[name].filter((row) => row.id !== id) });
  },
  async deleteMany(query) {
    const tables = load();
    keep({ ...tables, [name]: tables[name].filter((row) => !fits(row, query)) });
  },
  count: async (query) => load()[name].filter((row) => fits(row, query)).length,
});
const entities = { BulletinProfile: store("BulletinProfile"), BulletinPost: store("BulletinPost"), BulletinAnswer: store("BulletinAnswer"), BulletinFollow: store("BulletinFollow"), BulletinPocket: store("BulletinPocket"), BulletinBlock: store("BulletinBlock"), BulletinReport: store("BulletinReport") };
const context = { user: { id: GUEST }, getBase44: () => ({ asServiceRole: { entities } }) };

/** A handle to begin with: the name from Settings if it can be one. It can be changed. */
export function firstHandle(name) {
  return readHandle(name.replace(/\s+/g, "_").replace(/[^A-Za-z0-9_]/g, "")).handle ?? GUEST;
}

export const guestBulletin = {
  async me() {
    const profile = await core.whoAmI(context);
    if (profile) return profile;
    const name = cleanName(readStoredString(NAME_KEY));
    return (await core.join(context, { handle: firstHandle(name), name, picture: FIRST_PICTURE, agreed: true })).profile;
  },
  arrive: () => core.logOn(context),
  board: (before, following) => core.readBoard(context, before, following),
  follows: () => core.readFollows(context),
  follow: (handle, on) => core.follow(context, handle, on),
  connections: (handle) => core.readConnections(context, handle),
  people: () => core.readPeople(context),
  find: (words) => core.find(context, words),
  blocks: () => core.readBlocks(context),
  block: (handle, on) => core.block(context, handle, on),
  pocket: () => core.readPocket(context),
  putInPocket: (id, on) => core.pocketPin(context, id, on),
  pin: (id) => core.readPin(context, id),
  counts: (ids) => core.countAnswers(context, ids),
  answer: (id, text) => core.answerPin(context, id, text),
  removeAnswer: (id) => core.deleteAnswer(context, id),
  profile: (handle, before) => core.readProfile(context, handle, before),
  /** { profile } or { problem }. With nobody else here, the handle can change too. */
  async save(details) {
    const { handle, problem } = readHandle(details.handle);
    if (problem) return { problem };
    const [row] = await entities.BulletinProfile.filter({ account_id: GUEST });
    await entities.BulletinProfile.update(row.id, { handle });
    return core.saveProfile(context, details);
  },
  write: (draft) => core.writePost(context, draft),
  keep: (id) => core.pinPost(context, id),
  remove: (id) => core.deletePost(context, id),
};
