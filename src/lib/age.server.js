// Server-only: whether an account has passed the age question. Each has one record, saying that it did and when. It never holds a birthday.
import { AGREEMENT } from "./privacy.js";

const checks = (context) => context.getBase44().asServiceRole.entities.AgeCheck;
export async function hasPassed(context) {
  return (await checks(context).filter({ account_id: context.user.id })).length > 0;
}
export async function markPassed(context, now = Date.now()) {
  if (!(await hasPassed(context))) await checks(context).create({ account_id: context.user.id, passed_at: now, agreed_to: AGREEMENT });
  return { passed: true };
}
