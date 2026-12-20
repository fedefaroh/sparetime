// Server-only order lifecycle: create, reserve credit, settle, release.
// Every step is safe to run twice: status moves by conditional update and every
// balance change carries its own once-only marker.
import * as credit from "@/lib/credit.server";
import { PAID_IDS } from "@/lib/paid-catalog";
import { listOwnedIds } from "@/lib/ownership.server";
import { buildQuote } from "@/lib/quote.server";
import { appIdMetadata, appOrigin, stripe } from "@/lib/stripe.server";

const ents = (context) => context.getBase44().asServiceRole.entities;
const OPEN = ["quoted", "pending"];

export const publicOrder = (o) => ({
  id: o.id, kind: o.kind, mode: o.mode, status: o.status, programIds: o.program_ids ?? [],
  listCents: o.list_price_cents, creditCents: o.credit_applied_cents, courtesyCents: o.courtesy_discount_cents,
  dueCents: o.amount_due_cents, returnTo: o.return_to ?? null,
  checkoutUrl: o.status === "pending" && o.mode === "stripe" ? o.checkout_url ?? null : null,
});

const reload = (context, id) => ents(context).SparetimeOrder.get(id);

async function grantOwned(context, accountId, programIds) {
  const have = new Set(await listOwnedIds(context, accountId));
  const missing = programIds.filter((id) => PAID_IDS.includes(id) && !have.has(id));
  if (missing.length) {
    await ents(context).ProgramOwnership.bulkCreate(missing.map((program_id) => ({ account_id: accountId, program_id, source: "purchase" })));
  }
}

/** Gives reserved credit back once if the order will never be paid. */
async function releaseIfReserved(context, order) {
  // The spend marker, not the flag, proves credit was taken (a crash may land between the two writes).
  if (!order.credit_applied_cents) return;
  const account = await credit.getAccount(context, order.account_id);
  const done = await credit.release(context, account, order.credit_applied_cents, `spend:${order.id}`, `release:${order.id}`);
  if (done || (await credit.hasMarker(context, account, `release:${order.id}`))) {
    await credit.ledgerOnce(context, { account_id: order.account_id, order_id: order.id, kind: "release", amount_cents: order.credit_applied_cents, note: `Order ${order.status}` });
  }
}

/** Moves an open order to a final unpaid status, then returns its credit. */
export async function terminate(context, orderId, status) {
  await ents(context).SparetimeOrder.updateMany({ id: orderId, status: { $in: OPEN } }, { $set: { status } });
  const order = await reload(context, orderId);
  if (["canceled", "failed", "expired"].includes(order.status)) await releaseIfReserved(context, order);
  return order;
}

async function finishPaid(context, order) {
  if (order.kind === "topup") {
    const account = await credit.getAccount(context, order.account_id);
    await credit.add(context, account, order.list_price_cents, `topup:${order.id}`);
    await credit.ledgerOnce(context, { account_id: order.account_id, order_id: order.id, kind: "topup", amount_cents: order.list_price_cents, note: "Stripe Checkout top-up" });
  } else {
    await grantOwned(context, order.account_id, order.program_ids ?? []);
  }
  await ents(context).SparetimeOrder.updateMany({ id: order.id, status: "paid" }, { $set: { status: "settled" } });
  return reload(context, order.id);
}

/** Settles only when the Stripe session is paid and matches the server-made order. */
export async function settleFromSession(context, order, session) {
  const matches =
    session.id === order.stripe_session_id &&
    session.payment_status === "paid" &&
    session.amount_total === order.amount_due_cents &&
    String(session.currency).toLowerCase() === order.currency &&
    session.metadata?.order_id === order.id;
  if (!matches) throw new Error(`Stripe session does not match order ${order.id}`);
  await ents(context).SparetimeOrder.updateMany(
    { id: order.id, status: "pending" },
    { $set: { status: "paid", stripe_payment_intent: String(session.payment_intent ?? "") } },
  );
  const fresh = await reload(context, order.id);
  return fresh.status === "paid" ? finishPaid(context, fresh) : fresh;
}

const stamped = (value) => Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(String(value)) ? value : `${value}Z`);

/** Finds the Checkout session made for an order whose session id was never saved. */
async function findSession(order) {
  const since = Math.floor(stamped(order.created_date) / 1000) - 120;
  const list = await stripe(`/checkout/sessions?limit=100&created[gte]=${since}`);
  return list.data.find((s) => s.metadata?.order_id === order.id) ?? null;
}

/** Brings an order up to date from Stripe and repairs half-finished steps. */
export async function refreshOrder(context, orderId) {
  let order = await reload(context, orderId);
  if (order.status === "pending" && order.mode === "stripe" && order.stripe_session_id) {
    const session = await stripe(`/checkout/sessions/${order.stripe_session_id}`);
    if (session.payment_status === "paid") order = await settleFromSession(context, order, session);
    else if (session.status === "expired") order = await terminate(context, orderId, "expired");
  } else if (order.status === "pending" && order.mode === "credit" && order.credit_reserved) {
    order = await finishCreditOrder(context, order);
  } else if (order.status === "quoted") {
    // The session may exist even though its reference was never saved: look for it first.
    const found = order.mode === "stripe" ? await findSession(order) : null;
    if (found) {
      await ents(context).SparetimeOrder.updateMany({ id: order.id, status: "quoted" }, { $set: { status: "pending", stripe_session_id: found.id, checkout_url: found.url ?? "" } });
      return refreshOrder(context, orderId);
    }
    // Truly never reached Stripe: give up after two minutes and return any reserved credit.
    if (Date.now() - stamped(order.created_date) > 120000) order = await terminate(context, orderId, "failed");
  } else if (order.status === "paid") {
    order = await finishPaid(context, order);
  } else if (["canceled", "failed", "expired"].includes(order.status)) {
    await releaseIfReserved(context, order);
  }
  return order;
}

async function finishCreditOrder(context, order) {
  const account = await credit.getAccount(context, order.account_id);
  const marker = `spend:${order.id}`;
  const outcome = order.credit_applied_cents ? await credit.spend(context, account, order.credit_applied_cents, marker) : "already";
  if (outcome === "insufficient") {
    await terminate(context, order.id, "failed");
    throw Object.assign(new Error("Not enough credit."), { status: 409 });
  }
  if (outcome !== "insufficient") {
    if (order.credit_applied_cents) await credit.ledgerOnce(context, { account_id: order.account_id, order_id: order.id, kind: "spend", amount_cents: -order.credit_applied_cents, note: order.program_ids.join(", ") });
    if (order.courtesy_discount_cents) {
      await credit.ledgerOnce(context, { account_id: order.account_id, order_id: order.id, kind: "courtesy", amount_cents: 0, note: `Sandbox courtesy discount of ${order.courtesy_discount_cents} cents` });
    }
  }
  await grantOwned(context, order.account_id, order.program_ids);
  await ents(context).SparetimeOrder.updateMany({ id: order.id, status: "pending" }, { $set: { status: "settled" } });
  return reload(context, order.id);
}

const sameIds = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/** Confirmed credit-only purchase. The browser's expected numbers must match the server's. */
export async function confirmWithCredit(context, accountId, scope, expected) {
  return credit.withAccountLock(context, accountId, async () => {
    const quote = await buildQuote(context, accountId, scope);
    if (quote.error) throw Object.assign(new Error(quote.error), { status: 409 });
    if (quote.mode !== "credit") throw Object.assign(new Error("This purchase cannot be paid from credit alone."), { status: 409 });
    if (quote.creditCents !== expected.creditCents || quote.courtesyCents !== expected.courtesyCents || !sameIds(quote.programIds, expected.programIds)) {
      throw Object.assign(new Error("The price or your balance changed. Review the purchase again."), { status: 409 });
    }
    const order = await ents(context).SparetimeOrder.create({
      account_id: accountId, kind: "unlock", mode: "credit", program_ids: quote.programIds, list_price_cents: quote.listCents,
      credit_applied_cents: quote.creditCents, courtesy_discount_cents: quote.courtesyCents, amount_due_cents: 0,
      currency: "usd", status: "pending", credit_reserved: true,
    });
    return finishCreditOrder(context, order);
  });
}

/** The account's newest open Stripe order, brought up to date, or null. */
export async function openStripeOrder(context, accountId) {
  const rows = await ents(context).SparetimeOrder.filter({ account_id: accountId, status: { $in: OPEN } });
  let open = null;
  // Every open order is reconciled (credit-only ones too), so an interrupted purchase repairs itself.
  for (const row of rows) {
    const fresh = await refreshOrder(context, row.id).catch(() => row);
    if (!open && fresh.mode === "stripe" && OPEN.includes(fresh.status)) open = fresh;
  }
  return open;
}

/** Creates the server-side order, reserves credit, then starts hosted Checkout. */
export async function startStripeCheckout(context, user, scope, expectedDueCents, returnTo) {
  const origin = appOrigin();
  return credit.withAccountLock(context, user.id, async () => {
    if (await openStripeOrder(context, user.id)) {
      throw Object.assign(new Error("A checkout is already in progress. Resume or cancel it first."), { status: 409 });
    }
    const quote = await buildQuote(context, user.id, scope);
    if (quote.error) throw Object.assign(new Error(quote.error), { status: 409 });
    if (quote.mode !== "stripe" || quote.dueCents !== expectedDueCents) {
      throw Object.assign(new Error("The price or your balance changed. Review the purchase again."), { status: 409 });
    }
    const order = await ents(context).SparetimeOrder.create({
      account_id: user.id, kind: quote.kind, mode: "stripe", program_ids: quote.programIds, list_price_cents: quote.listCents,
      credit_applied_cents: quote.creditCents, courtesy_discount_cents: 0, amount_due_cents: quote.dueCents,
      currency: "usd", status: "quoted", return_to: returnTo ?? "", credit_reserved: false,
    });
    if (quote.creditCents > 0) {
      const account = await credit.getAccount(context, user.id);
      const outcome = await credit.spend(context, account, quote.creditCents, `spend:${order.id}`);
      if (outcome === "insufficient") {
        await terminate(context, order.id, "failed");
        throw Object.assign(new Error("Not enough credit."), { status: 409 });
      }
      await ents(context).SparetimeOrder.update(order.id, { credit_reserved: true });
      await credit.ledgerOnce(context, { account_id: user.id, order_id: order.id, kind: "spend", amount_cents: -quote.creditCents, note: "Credit reserved for Checkout" });
    }
    let session;
    try {
      const then = returnTo ? `&then=${encodeURIComponent(returnTo)}` : "";
      const name = quote.kind === "topup" ? "Sparetime program credit" : `Sparetime: ${quote.titles.join(", ")}`;
      session = await stripe("/checkout/sessions", {
        method: "POST",
        idempotencyKey: `sparetime-order-${order.id}`,
        body: {
          mode: "payment",
          client_reference_id: order.id,
          customer_email: user.email,
          success_url: `${origin}/program/more-programs?order=${order.id}${then}`,
          cancel_url: `${origin}/program/more-programs?order=${order.id}&canceled=1${then}`,
          expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
          line_items: { 0: { quantity: 1, price_data: { currency: "usd", unit_amount: quote.dueCents, product_data: { name } } } },
          metadata: { order_id: order.id, account_id: user.id, ...appIdMetadata() },
        },
      });
    } catch (error) {
      await terminate(context, order.id, "failed");
      throw error;
    }
    // If this save is interrupted the order stays "quoted"; reconcile finds the session by its metadata.
    await ents(context).SparetimeOrder.update(order.id, { status: "pending", stripe_session_id: session.id, checkout_url: session.url });
    return { orderId: order.id, url: session.url };
  });
}

/** Cancels a pending Checkout the account chose to abandon, then returns reserved credit. */
export async function cancelStripeOrder(context, accountId, orderId) {
  const order = await reload(context, orderId);
  if (order.account_id !== accountId) throw Object.assign(new Error("Not found"), { status: 404 });
  if (order.status !== "pending" || !order.stripe_session_id) return refreshOrder(context, orderId);
  try {
    await stripe(`/checkout/sessions/${order.stripe_session_id}/expire`, { method: "POST", body: {} });
  } catch {
    return refreshOrder(context, orderId); // already paid or expired: trust Stripe, not the click
  }
  return terminate(context, orderId, "canceled");
}