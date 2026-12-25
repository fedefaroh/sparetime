import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { judgeFinding, loadInvestigation } from "@/lib/investigation.server";

const word = z.string().max(20);
const proof = z.array(word).length(2);

/** The investigation as far as these answers open it, only for an account that owns Signal Room. */
export const getInvestigation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ answers: z.record(word, z.object({ id: word, proof })) }))
  .handler(({ data, context }) => loadInvestigation(context, data.answers));

export const answerFinding = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ page: word, id: word, proof }))
  .handler(({ data, context }) => judgeFinding(context, data));
