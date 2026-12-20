// Signal Room: the free transmission. Every audio file here is a TEST recording
// (browser-synthesized voices, generated tones) made only to prove the scene.
// Approved announcer, cue, caller and piano audio are still needed, and each
// transcript line must be rewritten to match the final recording.
//
// A script is a list of steps played in order: { src } plays a file, { silence }
// waits in milliseconds. `line` is the transcript line revealed when the step
// begins.

const BASE = "/test-media/audio/signal/";

export const CHANNELS = [
  { id: 1, name: "Channel One", tag: "Public program" },
  { id: 2, name: "Channel Two", tag: "Staff cue line" },
  { id: 3, name: "Channel Three", tag: "Spare line" },
];

const SCRIPTS = {
  one: [
    {
      src: `${BASE}announcer.mp3`,
      line: { id: "one-1", who: "Announcer", text: "...clear skies through the afternoon. And now, the farm prices. Barley is up two..." },
    },
    { silence: 5000, line: { id: "one-2", text: "[The announcer is cut off. The rest of the excerpt is silent.]" } },
  ],
  two: [
    { src: `${BASE}cue-tone.wav`, line: { id: "two-1", text: "[Three short cue beeps.]" } },
    { src: `${BASE}cue-voice.mp3`, line: { id: "two-2", who: "Cue line", text: "Studio B, stand by." } },
  ],
  hiss: [
    { src: `${BASE}hiss.wav`, line: { id: "three-hiss", text: "[Over the desk speaker, Channel Three is only a faint hiss.]" } },
  ],
  transmission: [
    { src: `${BASE}caller.mp3`, line: { id: "three-1", who: "Caller", text: "Is the piano still playing where you are?" } },
    { silence: 700 },
    { src: `${BASE}piano.wav`, reach: true, line: { id: "three-2", text: "[A few piano notes, faint and slow.]" } },
  ],
};

// The full investigation (script, answers, premium recordings) is served by the
// server only to accounts that own Signal Room; see investigation.server.js.

// Transcript lines per channel, in reading order. A line only appears once its
// step has played; the private transmission stays hidden until it is reached.
export const TRANSCRIPT_ORDER = {
  1: ["one-1", "one-2"],
  2: ["two-1", "two-2"],
  3: ["three-hiss", "three-1", "three-2"],
};

export const LINES = Object.fromEntries(
  Object.values(SCRIPTS).flatMap((steps) => steps.filter((s) => s.line).map((s) => [s.line.id, s.line])),
);

// What the receiver does for a setting. Channel Three only gives up its
// transmission with the desk speaker off and headphone monitoring on.
export function routeFor({ channel, speaker, headphones }) {
  if (!speaker && !headphones) return { kind: "none" };
  if (channel === 1) return { kind: "normal", steps: SCRIPTS.one };
  if (channel === 2) return { kind: "normal", steps: SCRIPTS.two };
  if (!speaker && headphones) return { kind: "transmission", steps: SCRIPTS.transmission };
  return { kind: "hiss", steps: SCRIPTS.hiss };
}