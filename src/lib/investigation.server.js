// Server-only: the Signal Room investigation (script, answer logic, premium recordings).
// Nothing here is imported by client code. The two piano recordings live in private
// storage and only leave it as short-lived signed links, after an ownership check.
import { listOwnedIds } from "@/lib/ownership.server";

const FREE = "/test-media/audio/signal/";
const PRIVATE = {
  studio: "mp/private/6b27376fd99197a1a9b9d0b2/app-users/6b27376fd99197a1a9b9d0b3/4fa9ff9ddc11b6df4a6b7a958a087ad3_studio-phrase.wav",
  line: "mp/private/6b27376fd99197a1a9b9d0b2/app-users/6b27376fd99197a1a9b9d0b3/443ea4d9049ab1b627e6b931cd249da6_line-piano.wav",
};
const CLICK_ONE = "One key gives a dry click.";
const CLICK_TWO = "The same key clicks a second time.";

const FINDINGS = [
  { id: "studio", label: "The piano came from Studio B." },
  { id: "room", label: "The piano came from the caller's room." },
  { id: "unknown", label: "The source cannot be established." },
];
const FEEDBACK = {
  studio: "Supported. The Studio B monitor and Channel Three carry the same phrase and the same dry click, twice, on the same key.",
  room: "Not supported. Nothing on Channel Three places the piano in a room. Compare the Studio B monitor with Channel Three again.",
  unknown: "Not yet. Two recordings can be compared directly: the Studio B monitor and Channel Three. Play one, then the other.",
};
const CORRECTION = "Public feed silent. Studio B's piano remained audible on Channel Three.";

export async function assertOwnsSignalRoom(context) {
  const owned = await listOwnedIds(context, context.user.id);
  if (!owned.includes("signal-room")) throw Object.assign(new Error("Signal Room is not unlocked on this account."), { status: 403 });
}

const sign = async (context, uri) =>
  (await context.getBase44().asServiceRole.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 3600 })).signed_url;

export async function loadInvestigation(context) {
  await assertOwnsSignalRoom(context);
  const [studio, line] = await Promise.all([sign(context, PRIVATE.studio), sign(context, PRIVATE.line)]);
  const evidence = [
    {
      id: "public",
      name: "Public feed",
      origin: "What reached listeners at home during the noon program.",
      steps: [
        { src: `${FREE}announcer.mp3`, line: { id: "ev-pub-1", who: "Announcer", text: "...clear skies through the afternoon. And now, the farm prices. Barley is up two..." } },
        { silence: 5000, line: { id: "ev-pub-2", text: "[The announcer is cut off. Silence follows.]" } },
      ],
    },
    {
      id: "studio",
      name: "Studio B monitor",
      origin: "Recorded in Studio B, from the studio's own monitor feed.",
      steps: [
        { src: `${FREE}cue-voice.mp3`, line: { id: "ev-st-1", who: "Cue line", text: "Studio B, stand by." } },
        {
          src: studio,
          cues: [
            { at: 700, line: { id: "ev-st-2", text: `[A short piano phrase. ${CLICK_ONE}]` } },
            { at: 1900, line: { id: "ev-st-3", text: `[${CLICK_TWO}]` } },
          ],
        },
      ],
    },
    {
      id: "line",
      name: "Channel Three",
      origin: "Taken from the operator's spare line during the silence. The source is not stated.",
      steps: [
        {
          mix: { voice: `${FREE}caller.mp3`, piano: line },
          cues: [
            { at: 100, line: { id: "ev-ln-1", who: "Caller", text: "Is the piano still playing where you are?" } },
            { at: 700, line: { id: "ev-ln-2", text: `[Under the voice, the same short piano phrase, thinner. ${CLICK_ONE}]` } },
            { at: 1900, line: { id: "ev-ln-3", text: `[${CLICK_TWO}]` } },
          ],
        },
      ],
    },
  ];
  return { evidence, findings: FINDINGS };
}

export async function judgeFinding(context, id, record) {
  await assertOwnsSignalRoom(context);
  if (!FEEDBACK[id]) throw Object.assign(new Error("Unknown finding"), { status: 400 });
  return { feedback: FEEDBACK[id], correct: id === "studio", correction: record && id === "studio" ? CORRECTION : null };
}