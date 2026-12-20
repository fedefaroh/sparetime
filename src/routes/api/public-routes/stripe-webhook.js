import { createFileRoute } from "@tanstack/react-router";

// Signature verification happens inside the handler (see webhook.server.js).
export const Route = createFileRoute("/api/public-routes/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const { handleStripeWebhook } = await import("@/lib/webhook.server");
        return handleStripeWebhook({ request, context });
      },
    },
  },
});