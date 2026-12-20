// Server-only pricing. The browser names a scope; every number comes from here.
import { PAID_PROGRAMS, findPaidProgram } from "@/lib/paid-catalog";
import * as credit from "@/lib/credit.server";
import { listOwnedIds } from "@/lib/ownership.server";

export const STRIPE_MIN_CENTS = 50;
export const TOPUP_CENTS = 100;

/**
 * mode: "credit" (finish inside Sparetime), "stripe" (hosted Checkout for dueCents),
 * "short" (needs more credit first; nothing is spent).
 * Sandbox-only rule: when an account has credit and applying it leaves a positive
 * remainder below Stripe's minimum on a collection purchase, the remainder becomes
 * a recorded courtesy discount. Not approved for live use.
 */
export async function buildQuote(context, accountId, scope) {
  const account = await credit.getAccount(context, accountId);
  const balance = account.balance_cents;
  if (scope.type === "topup") {
    return { kind: "topup", programIds: [], titles: [], listCents: TOPUP_CENTS, creditCents: 0, courtesyCents: 0, dueCents: TOPUP_CENTS, balanceBefore: balance, balanceAfter: balance + TOPUP_CENTS, mode: "stripe", shortfallCents: 0 };
  }
  const owned = new Set(await listOwnedIds(context, accountId));
  const programs =
    scope.type === "all"
      ? PAID_PROGRAMS.filter((p) => !owned.has(p.id))
      : [findPaidProgram(scope.programId)].filter((p) => p && !owned.has(p.id));
  if (!programs.length) {
    return { error: scope.type === "all" ? "This account already owns every program." : "This account already owns that program, or it does not exist." };
  }
  const listCents = programs.reduce((sum, p) => sum + p.priceCents, 0);
  const base = { kind: "unlock", programIds: programs.map((p) => p.id), titles: programs.map((p) => p.name), listCents, balanceBefore: balance, courtesyCents: 0, shortfallCents: 0 };
  const covered = Math.min(balance, listCents);
  const remainder = listCents - covered;
  if (remainder === 0) return { ...base, mode: "credit", creditCents: covered, dueCents: 0, balanceAfter: balance - covered };
  if (scope.type === "program") {
    return { ...base, mode: "short", creditCents: 0, dueCents: 0, balanceAfter: balance, shortfallCents: remainder };
  }
  if (remainder >= STRIPE_MIN_CENTS) {
    return { ...base, mode: "stripe", creditCents: covered, dueCents: remainder, balanceAfter: balance - covered };
  }
  if (covered > 0) {
    return { ...base, mode: "credit", creditCents: covered, courtesyCents: remainder, dueCents: 0, balanceAfter: balance - covered };
  }
  return { ...base, mode: "short", creditCents: 0, dueCents: 0, balanceAfter: balance, shortfallCents: remainder };
}