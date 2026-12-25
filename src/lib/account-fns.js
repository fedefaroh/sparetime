import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { removeAccount } from "@/lib/account.server";
import { requireUser } from "@/lib/auth-middleware";

/** Deletes the signed-in account. `email` is typed by the person to confirm; whose account it is comes from the session. */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ email: z.string().max(254) }))
  .handler(({ data, context }) => removeAccount(context, data.email));
