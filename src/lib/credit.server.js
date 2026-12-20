// Server-only balance storage. Storage has no multi-record transactions, so the
// guarantee comes from single-record conditional updates: a balance change and
// its "already applied" marker are written in the same atomic update, which
// makes every debit, top-up and release happen at most once, never negative.
const ents = (context) => context.getBase44().asServiceRole.entities;

const byAge = (a, b) =>
  a.created_date < b.created_date ? -1 : a.created_date > b.created_date ? 1 : a.id < b.id ? -1 : 1;

/** The account's one balance record. If a race created two, everyone uses the oldest. */
export async function getAccount(context, accountId) {
  const store = ents(context).CreditAccount;
  const find = async () => (await store.filter({ account_id: accountId })).sort(byAge)[0];
  let account = await find();
  if (!account) {
    await store.create({ account_id: accountId, balance_cents: 0, applied_orders: [], lock_until: 0 });
    account = await find();
  }
  return account;
}

/** "applied" | "already" (marker present) | "insufficient". */
export async function spend(context, account, cents, marker) {
  const store = ents(context).CreditAccount;
  const result = await store.updateMany(
    { id: account.id, balance_cents: { $gte: cents }, applied_orders: { $nin: [marker] } },
    { $inc: { balance_cents: -cents }, $push: { applied_orders: marker } },
  );
  if (result.updated > 0) return "applied";
  const fresh = await store.get(account.id);
  return fresh.applied_orders.includes(marker) ? "already" : "insufficient";
}

/** Adds credit once per marker. Returns true only for the call that applied it. */
export async function add(context, account, cents, marker) {
  const result = await ents(context).CreditAccount.updateMany(
    { id: account.id, applied_orders: { $nin: [marker] } },
    { $inc: { balance_cents: cents }, $push: { applied_orders: marker } },
  );
  return result.updated > 0;
}

/** Gives back a reserved spend, once, and only if that spend really happened. */
export async function release(context, account, cents, spendMarker, releaseMarker) {
  const result = await ents(context).CreditAccount.updateMany(
    { id: account.id, applied_orders: { $in: [spendMarker], $nin: [releaseMarker] } },
    { $inc: { balance_cents: cents }, $push: { applied_orders: releaseMarker } },
  );
  return result.updated > 0;
}

export const ledger = (context, entry) => ents(context).LedgerEntry.create(entry);

/** Writes the ledger row for an order step unless it already exists, so a retry never doubles it. */
export async function ledgerOnce(context, entry) {
  const found = await ents(context).LedgerEntry.filter({ order_id: entry.order_id, kind: entry.kind });
  if (found.length > 0) return;
  await ledger(context, entry);
  // Concurrent retries can each write one: keep only the oldest row for this step.
  const rows = (await ents(context).LedgerEntry.filter({ order_id: entry.order_id, kind: entry.kind })).sort(byAge);
  for (const extra of rows.slice(1)) await ents(context).LedgerEntry.delete(extra.id).catch(() => {});
}

export async function hasMarker(context, account, marker) {
  const fresh = await ents(context).CreditAccount.get(account.id);
  return fresh.applied_orders.includes(marker);
}

/** Runs `fn` while holding the account, so purchases for one account never overlap. */
export async function withAccountLock(context, accountId, fn) {
  const account = await getAccount(context, accountId);
  const store = ents(context).CreditAccount;
  const now = Date.now();
  const until = now + 20000;
  // A lock left by an interrupted request simply expires; the next request takes it over.
  const got = await store.updateMany({ id: account.id, lock_until: { $lt: now } }, { $set: { lock_until: until } });
  if (got.updated === 0) {
    throw Object.assign(new Error("Another purchase on this account is still in progress. Try again in a moment."), { status: 409 });
  }
  try {
    return await fn();
  } finally {
    // Only clear our own lock, never one another request took over after ours expired.
    await store.updateMany({ id: account.id, lock_until: until }, { $set: { lock_until: 0 } });
  }
}