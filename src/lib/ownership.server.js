// Server-only ownership logic. Records are read and written with the service
// role only, and the account is always the authenticated session's, never a
// client-supplied id.
import { PAID_IDS } from "@/lib/paid-catalog";

const records = (context) => context.getBase44().asServiceRole.entities.ProgramOwnership;

export async function listOwnedIds(context, accountId) {
  const rows = await records(context).filter({ account_id: accountId });
  return [...new Set(rows.map((row) => row.program_id).filter((id) => PAID_IDS.includes(id)))];
}

/** The private free preview: an explicit, enabled server-side record for this account. Grants no ownership. */
export async function hasPreview(context, accountId) {
  const rows = await context.getBase44().asServiceRole.entities.PreviewAccess.filter({ account_id: accountId, enabled: true });
  return rows.length > 0;
}

/** The one server-side access decision for a paid program: real ownership or the private preview. */
export async function canOpenProgram(context, accountId, programId) {
  const [owned, preview] = await Promise.all([listOwnedIds(context, accountId), hasPreview(context, accountId)]);
  return owned.includes(programId) || preview;
}

/**
 * Makes the account own exactly `programIds` (test ownership). One record per
 * account and program: duplicates are removed, missing ones added, extras deleted.
 */
export async function setOwnedIds(context, accountId, programIds) {
  const store = records(context);
  const wanted = new Set(programIds.filter((id) => PAID_IDS.includes(id)));
  const rows = await store.filter({ account_id: accountId });
  const kept = new Set();
  for (const row of rows) {
    if (wanted.has(row.program_id) && !kept.has(row.program_id)) kept.add(row.program_id);
    else await store.delete(row.id);
  }
  const missing = [...wanted].filter((id) => !kept.has(id));
  if (missing.length) {
    await store.bulkCreate(missing.map((program_id) => ({ account_id: accountId, program_id, source: "test" })));
  }
  return [...wanted];
}