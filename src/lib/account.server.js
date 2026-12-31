// Server-only: deleting an account. The account is always the signed-in session's.
import { sameEmail } from "./account.js";

const problem = (status, message) => Object.assign(new Error(message), { status });
const OPEN_ORDERS = ["quoted", "pending", "paid"]; // paid but not settled still owes the person something

/**
 * Removes the signed-in account and what Sparetime keeps about it. Base44 holds a removed
 * account for 30 days before it is gone for good, and never removes the app owner's.
 * Payment records, if there are any, are kept. Returns { deleted } or { reason }.
 */
export async function removeAccount(context, typedEmail) {
  const { user } = context;
  if (!sameEmail(typedEmail, user.email)) throw problem(400, "That isn't this account's email.");
  if (user.role === "admin") return { deleted: false, reason: "owner" };
  const { User, CreditAccount, SparetimeOrder, ProgramOwnership, PreviewAccess, AgeCheck, BulletinProfile, BulletinPost, BulletinAnswer, BulletinFollow, BulletinPocket, BulletinBlock, BulletinReport } = context.getBase44().asServiceRole.entities;
  const mine = { account_id: user.id };
  const [credit, orders] = await Promise.all([CreditAccount.filter(mine), SparetimeOrder.filter({ ...mine, status: { $in: OPEN_ORDERS } })]);
  if (credit.some((row) => row.balance_cents > 0) || orders.length > 0) return { deleted: false, reason: "credit" };

  const [profile] = await BulletinProfile.filter(mine);

  // The account goes first: if that fails, nothing about it has changed.
  await User.delete(user.id);
  // Bulletin shows no post whose profile has gone, so either of its two is enough to hide them.
  const left = await Promise.allSettled([BulletinProfile, BulletinPost, BulletinAnswer, BulletinFollow, BulletinPocket, BulletinBlock, BulletinReport, CreditAccount, ProgramOwnership, PreviewAccess, AgeCheck].map((store) => store.deleteMany(mine)));
  // What others hold about this account: blocks against it, reports of it, and follows.
  await Promise.allSettled([BulletinBlock.deleteMany({ blocked_id: user.id }), BulletinReport.deleteMany({ about_id: user.id })]);
  if (profile) await BulletinFollow.deleteMany({ handle: profile.handle }).catch((error) => console.error("Followers left behind:", error?.message));
  left.filter(({ status }) => status === "rejected").forEach(({ reason }) => console.error("Account records left behind:", reason?.message));
  return { deleted: true };
}
