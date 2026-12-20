import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { beginCheckoutWindow } from "@/lib/checkout-nav";
import { confirmUnlock, quotePurchase, startCheckout } from "@/lib/checkout-fns";
import { saveIntent, takeIntent } from "@/lib/purchase-intent";

const returnKey = (scope) => (scope.type === "all" ? "all" : scope.programId);

/** The purchase dialog's state: quote, confirm, top-up-first. Prices always come from the server. */
export function usePurchase() {
  const { user, navigateToLogin } = useAuth();
  const queryClient = useQueryClient();
  const [state, setState] = useState(null);

  const start = useCallback(
    async (scope) => {
      if (!user) {
        saveIntent(scope);
        navigateToLogin();
        return;
      }
      setState({ scope, quote: null, busy: true, error: null, done: null });
      try {
        const quote = await quotePurchase({ data: { scope } });
        setState({ scope, quote: quote.error ? null : quote, busy: false, error: quote.error ?? null, done: null });
      } catch (error) {
        setState({ scope, quote: null, busy: false, error: error.message, done: null });
      }
    },
    [user, navigateToLogin],
  );

  useEffect(() => {
    if (!user) return;
    const intent = takeIntent();
    if (intent) start(intent);
  }, [user, start]);

  const checkout = async (scope, expectedDueCents, returnTo) => {
    const win = beginCheckoutWindow();
    try {
      const { url } = await startCheckout({ data: { scope, expectedDueCents, returnTo } });
      win.go(url);
    } catch (error) {
      win.abort();
      throw error;
    }
  };

  const run = async (action) => {
    setState((s) => ({ ...s, busy: true, error: null }));
    try {
      await action();
    } catch (error) {
      setState((s) => ({ ...s, busy: false, error: error.message }));
    }
  };

  const confirm = () =>
    run(async () => {
      const { scope, quote } = state;
      if (quote.mode === "credit") {
        const order = await confirmUnlock({
          data: { scope, expected: { creditCents: quote.creditCents, courtesyCents: quote.courtesyCents, programIds: quote.programIds } },
        });
        await Promise.all([queryClient.invalidateQueries({ queryKey: ["ownership"] }), queryClient.invalidateQueries({ queryKey: ["credit"] })]);
        setState((s) => ({ ...s, busy: false, done: order }));
      } else {
        await checkout(scope, quote.dueCents);
        setState((s) => ({ ...s, busy: false }));
      }
    });

  const topUpFirst = () =>
    run(async () => {
      await checkout({ type: "topup" }, 100, returnKey(state.scope));
      setState((s) => ({ ...s, busy: false }));
    });

  return { state, start, confirm, topUpFirst, close: () => setState(null) };
}