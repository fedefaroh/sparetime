import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { hasPreview, listOwnedIds, setOwnedIds } from "@/lib/ownership.server";

/** The signed-in account's owned program ids and whether its private preview is on. The account comes from the session. */
export const getMyOwnership = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const [owned, preview] = await Promise.all([listOwnedIds(context, context.user.id), hasPreview(context, context.user.id)]);
    return { owned, preview };
  });

/** Admin only: assign test ownership to the account with this email. */
export const setTestOwnership = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().email().max(200), programIds: z.array(z.string().max(40)).max(10) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") {
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    }
    const matches = await context.getBase44().asServiceRole.entities.User.filter({ email: data.email });
    if (!matches.length) throw Object.assign(new Error("No account with that email"), { status: 404 });
    return { owned: await setOwnedIds(context, matches[0].id, data.programIds) };
  });