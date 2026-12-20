import { refreshOrder, settleFromSession, terminate } from "@/lib/orders.server";
import { verifyStripeSignature } from "@/lib/stripe.server";

// Stripe's signed events. Only a signature-verified, paid session that matches the
// server-made order can add credit or grant a program; replays are harmless.
async function handleEvent(context, event) {
  const session = event.data?.object;
  if (!session || session.metadata?.base44_test_checkout === "true") return;
  const orderId = session.metadata?.order_id;
  if (!orderId) return;
  const store = context.getBase44().asServiceRole.entities.SparetimeOrder;
  const order = await store.get(orderId).catch(() => null);
  if (!order) return;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      if (session.payment_status === "paid") await settleFromSession(context, order, session);
      else await refreshOrder(context, orderId); // delayed: stays pending until Stripe confirms
      break;
    case "checkout.session.async_payment_failed":
      await terminate(context, orderId, "failed");
      break;
    case "checkout.session.expired":
      await terminate(context, orderId, "expired");
      break;
    default:
  }
}

export async function handleStripeWebhook({ request, context }) {
  const caller = await verifyStripeSignature({ request: request.clone() });
  if (!caller) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await handleEvent(context, caller.event);
    return Response.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook failed", error?.message);
    return Response.json({ error: "Could not process event" }, { status: 500 });
  }
}