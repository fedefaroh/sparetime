import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { judgeFinding, loadInvestigation } from "@/lib/investigation.server";

/** The full investigation, only for an account that owns Signal Room. */
export const getInvestigation = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(({ context }) => loadInvestigation(context));

export const answerFinding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().max(20), record: z.boolean().optional() }))
  .handler(({ data, context }) => judgeFinding(context, data.id, data.record === true));