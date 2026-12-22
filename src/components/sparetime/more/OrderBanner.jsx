import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useAuth } from "@/lib/AuthContext";
import { cancelCheckout, getOrder } from "@/lib/checkout-fns";
import { findPaidProgram, formatPrice } from "@/lib/paid-catalog";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/** Shows the server's order status after Checkout. The success URL itself changes nothing. */
export default function OrderBanner({ openOrderId, onContinue }) {
  const { user } = useAuth();
  const { order: orderParam, then, canceled } = useSearch({ strict: false });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const orderId = orderParam ?? openOrderId;
  const query = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => getOrder({ data: { orderId } }),
    enabled: Boolean(user && orderId),
    gcTime: 0,
    refetchInterval: (q) => (["pending", "quoted", "paid"].includes(q.state.data?.status) ? 3000 : false),
  });
  const order = query.data;
  const status = order?.status;

  useEffect(() => {
    if (status === "settled" || status === "expired" || status === "failed" || status === "canceled") {
      queryClient.invalidateQueries({ queryKey: ["credit"] });
      queryClient.invalidateQueries({ queryKey: ["ownership"] });
    }
  }, [status, queryClient]);

  if (!user || !orderId) return null;
  if (query.isError) return <p role="alert" className="rounded-[var(--st-radius)] border border-[var(--st-danger)] p-3 text-sm">That order could not be found on this account.</p>;
  if (!order) return <p role="status" className="border border-[var(--st-line)] p-3 text-sm">Checking your order...</p>;

  const clear = () => navigate({ to: "/program/$programId", params: { programId: "more-programs" }, search: {}, replace: true, state: true });
  const cancel = async () => {
    await cancelCheckout({ data: { orderId } });
    query.refetch();
  };
  const thenScope = then === "all" ? { type: "all" } : findPaidProgram(then) ? { type: "program", programId: then } : null;
  const credited = order.creditCents ? ` ${formatPrice(order.creditCents)} of credit was returned.` : "";

  return (
    <div role="status" className="space-y-2 rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-sm">
      {status === "settled" ? <p>{order.kind === "topup" ? "Payment confirmed. $1 of credit was added." : "Payment confirmed. Your programs are unlocked."}</p> : null}
      {status === "paid" ? <p>Payment confirmed. Finishing up...</p> : null}
      {status === "pending" || status === "quoted" ? (
        <p>{canceled ? "Checkout was not completed." : "Waiting for Stripe to confirm payment."} Nothing is added until the payment is confirmed.</p>
      ) : null}
      {status === "canceled" ? <p>Checkout canceled. Nothing was charged.{credited}</p> : null}
      {status === "expired" ? <p>Checkout expired. Nothing was charged.{credited}</p> : null}
      {status === "failed" ? <p>Payment failed. Nothing was charged.{credited}</p> : null}
      <div className="flex flex-wrap gap-2">
        {order.checkoutUrl ? <a href={order.checkoutUrl} className={`${BTN} no-underline`}>Resume checkout</a> : null}
        {status === "pending" ? <button type="button" onClick={cancel} className={BTN}>Cancel checkout</button> : null}
        {status === "settled" && order.kind === "topup" && thenScope ? (
          <button type="button" onClick={() => { clear(); onContinue(thenScope); }} className={BTN}>Continue to your purchase</button>
        ) : null}
        {["settled", "canceled", "expired", "failed"].includes(status) && orderParam ? <button type="button" onClick={clear} className={BTN}>Dismiss</button> : null}
      </div>
    </div>
  );
}