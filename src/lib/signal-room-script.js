// Signal Room: the free transmission. Every audio file here is a TEST recording
// (browser-synthesized voices, generated tones) made only to prove the scene.
// Approved announcer, cue, caller and piano audio are still needed, and each
// transcript line must be rewritten to match the final recording.
//
// A script is a list of steps played in order: { src } plays a file, { silence }
// waits in milliseconds. `line` is the transcript line revealed when the step
// begins.

import { buildChannelThreeMix } from "@/lib/line-mix";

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

// ---- The full investigation (test access) ----
// TEST recordings. The Studio B monitor and Channel Three share one piano
// performance (same phrase, same dry click on the same key, twice); Channel
// Three is the thinner line take with the caller's voice over it. `cues` reveal
// transcript lines at a time (ms) into the recording.
const CLICK_ONE = "One key gives a dry click.";
const CLICK_TWO = "The same key clicks a second time.";

export const EVIDENCE = [
  {
    id: "public",
    name: "Public feed",
    origin: "What reached listeners at home during the noon program.",
    steps: [
      {
        src: `${BASE}announcer.mp3`,
        line: { id: "ev-pub-1", who: "Announcer", text: "...clear skies through the afternoon. And now, the farm prices. Barley is up two..." },
      },
      { silence: 5000, line: { id: "ev-pub-2", text: "[The announcer is cut off. Silence follows.]" } },
    ],
  },
  {
    id: "studio",
    name: "Studio B monitor",
    origin: "Recorded in Studio B, from the studio's own monitor feed.",
    steps: [
      { src: `${BASE}cue-voice.mp3`, line: { id: "ev-st-1", who: "Cue line", text: "Studio B, stand by." } },
      {
        src: `${BASE}studio-phrase.wav`,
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
        src: () => buildChannelThreeMix(`${BASE}caller.mp3`, `${BASE}line-piano.wav`),
        cues: [
          { at: 100, line: { id: "ev-ln-1", who: "Caller", text: "Is the piano still playing where you are?" } },
          { at: 700, line: { id: "ev-ln-2", text: `[Under the voice, the same short piano phrase, thinner. ${CLICK_ONE}]` } },
          { at: 1900, line: { id: "ev-ln-3", text: `[${CLICK_TWO}]` } },
        ],
      },
    ],
  },
];

export const EVIDENCE_LINES = Object.fromEntries(
  EVIDENCE.map((clip) => [
    clip.id,
    clip.steps.flatMap((s) => (s.cues ? s.cues.map((c) => c.line) : s.line ? [s.line] : [])),
  ]),
);

export const FINDINGS = [
  { id: "studio", label: "The piano came from Studio B." },
  { id: "room", label: "The piano came from the caller's room." },
  { id: "unknown", label: "The source cannot be established." },
];

export const CORRECTION = "Public feed silent. Studio B's piano remained audible on Channel Three.";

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