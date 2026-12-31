import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import * as age from "@/lib/age.server";
import { requireUser } from "@/lib/auth-middleware";

/** Whether the signed-in account has passed the age question. */
export const getAgeStanding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => ({ passed: await age.hasPassed(context) }));

/** Notes that the signed-in account has passed, and agreed to what an account keeps. It takes no birthday, and refuses one. */
export const keepAgePassed = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ passed: z.literal(true), agreed: z.literal(true) }).strict())
  .handler(({ context }) => age.markPassed(context));
