// Server-only: opens the Signal Room investigation for an account that may have it.
// Nothing here is imported by client code. The two piano recordings live in private
// storage and only leave it as short-lived signed links, after an ownership check.
import { judge, openCase } from "@/lib/investigation-case.server";
import { canOpenProgram } from "@/lib/ownership.server";

const PRIVATE = {
  studio: "mp/private/6b27376fd99197a1a9b9d0b2/app-users/6b27376fd99197a1a9b9d0b3/4fa9ff9ddc11b6df4a6b7a958a087ad3_studio-phrase.wav",
  line: "mp/private/6b27376fd99197a1a9b9d0b2/app-users/6b27376fd99197a1a9b9d0b3/443ea4d9049ab1b627e6b931cd249da6_line-piano.wav",
};

export async function assertOwnsSignalRoom(context) {
  if (!(await canOpenProgram(context, context.user.id, "signal-room"))) throw Object.assign(new Error("Signal Room is not unlocked on this account."), { status: 403 });
}

const sign = async (context, uri) =>
  (await context.getBase44().asServiceRole.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 3600 })).signed_url;

export async function loadInvestigation(context, answers) {
  await assertOwnsSignalRoom(context);
  const [studio, line] = await Promise.all([sign(context, PRIVATE.studio), sign(context, PRIVATE.line)]);
  return openCase({ studio, line }, answers);
}

export async function judgeFinding(context, { page, id, proof }) {
  await assertOwnsSignalRoom(context);
  const verdict = judge(page, id, proof);
  if (!verdict) throw Object.assign(new Error("Unknown finding"), { status: 400 });
  return verdict;
}
