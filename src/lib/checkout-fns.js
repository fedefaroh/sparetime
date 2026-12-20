import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import * as credit from "@/lib/credit.server";
import { PAID_IDS } from "@/lib/paid-catalog";
import { cancelStripeOrder, confirmWithCredit, openStripeOrder, publicOrder, refreshOrder, startStripeCheckout } from "@/lib/orders.server";
import { buildQuote } from "@/lib/quote.server";

const Scope = z.object({ type: z.enum(["program", "all", "topup"]), programId: z.string().max(40).optional() });
const ReturnTo = z.string().max(40).refine((v) => v === "all" || PAID_IDS.includes(v)).optional();

/** The signed-in account's balance and any checkout still open. */
export const getMyBalance = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const account = await credit.getAccount(context, context.user.id);
    const open = await openStripeOrder(context, context.user.id);
    return { balanceCents: account.balance_cents, openOrder: open ? publicOrder(open) : null };
  });

export const quotePurchase = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ scope: Scope }))
  .handler(({ data, context }) => buildQuote(context, context.user.id, data.scope));

export const confirmUnlock = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    scope: Scope,
    expected: z.object({ creditCents: z.number().int(), courtesyCents: z.number().int(), programIds: z.array(z.string().max(40)).max(10) }),
  }))
  .handler(async ({ data, context }) => publicOrder(await confirmWithCredit(context, context.user.id, data.scope, data.expected)));

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ scope: Scope, expectedDueCents: z.number().int(), returnTo: ReturnTo }))
  .handler(({ data, context }) => startStripeCheckout(context, context.user, data.scope, data.expectedDueCents, data.returnTo));

/** Only the order's own account can read it. */
export const getOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ orderId: z.string().max(60) }))
  .handler(async ({ data, context }) => {
    const order = await context.getBase44().asServiceRole.entities.SparetimeOrder.get(data.orderId).catch(() => null);
    if (!order || order.account_id !== context.user.id) throw Object.assign(new Error("Not found"), { status: 404 });
    return publicOrder(await refreshOrder(context, order.id));
  });

export const cancelCheckout = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ orderId: z.string().max(60) }))
  .handler(async ({ data, context }) => publicOrder(await cancelStripeOrder(context, context.user.id, data.orderId)));