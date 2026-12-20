// Video catalog. Swap `src`, `duration` and `transcript` (and set status to
// "final") when approved recordings arrive; the player reads everything here.
// status "test": AI-generated placeholder footage made only to prove the player
// and the audio handoff. It is not launch content, and its transcript describes
// the intended final recording, not the placeholder.

const TEST_SOURCE = "Placeholder footage, 2026-12. Final recording pending production.";
const NO_SOUND = [{ text: "No speech, and no sound that matters to the story." }];

export const VIDEO_CLIPS = [
  {
    id: "noon-broadcast",
    title: "Noon Broadcast",
    blurb: "A fragment of the public feed, cutting to silence.",
    src: "https://media.base44.com/videos/public/6b27376fd99197a1a9b9d0b2/0c1525c00ebaaba81d582dcf5407ada6_Noon_Broadcast.mp4",
    duration: "0:06",
    status: "test",
    source: TEST_SOURCE,
    transcript: [
      { who: "Announcer", text: "...clear skies through the afternoon, light wind from the north. And now, the farm prices. Barley is up two..." },
      { text: "[The voice stops mid-sentence. The room sound drops away. Silence, with only a faint hum.]" },
      { text: "[Very faint, far beneath the hum: a piano.]" },
      { who: "Caller", text: "Hello? Is it just me?" },
    ],
    // Reserved for Signal Room. Not shown to visitors; the piano's source stays
    // unresolved in all public copy.
    signalRoom: {
      sourceId: "alder-street-channel-three",
      note: "The hidden piano under the silence is the lead-in to the Signal Room transmission.",
    },
  },
  {
    id: "after-the-rain",
    title: "After the Rain",
    blurb: "Rain collecting on a parked car window.",
    src: "https://media.base44.com/videos/public/6b27376fd99197a1a9b9d0b2/1a56141e6022b5f5f78d5a869aa3340a_After_the_Rain.mp4",
    duration: "0:06",
    status: "test",
    source: TEST_SOURCE,
    transcript: NO_SOUND,
  },
  {
    id: "kitchen-curtain",
    title: "Kitchen Curtain",
    blurb: "A fixed shot of a curtain moving in the sun.",
    src: "https://media.base44.com/videos/public/6b27376fd99197a1a9b9d0b2/de0a60acc4839843fb8ba9260f0caf40_Kitchen_Curtain.mp4",
    duration: "0:06",
    status: "test",
    source: TEST_SOURCE,
    transcript: NO_SOUND,
  },
  {
    id: "before-the-lights",
    title: "Before the Lights",
    blurb: "An empty pitch as the floodlights come on.",
    src: "https://media.base44.com/videos/public/6b27376fd99197a1a9b9d0b2/8d59fa465d650c2f039d182f8e3d89a3_Before_the_Lights.mp4",
    duration: "0:06",
    status: "test",
    source: TEST_SOURCE,
    transcript: NO_SOUND,
    // Framing reference for the future Last Kick program.
    reference: {
      program: "last-kick",
      framing: "Wide, fixed, tripod height. Empty pitch, both goals visible, floodlights coming on one by one.",
    },
  },
  {
    id: "sidewalk",
    title: "Sidewalk",
    blurb: "A quiet street-level observation.",
    src: "https://media.base44.com/videos/public/6b27376fd99197a1a9b9d0b2/067f4b9daf4ab5c852331742b3fd3b21_Sidewalk.mp4",
    duration: "0:06",
    status: "test",
    source: TEST_SOURCE,
    transcript: NO_SOUND,
  },
  {
    id: "late-window",
    title: "Late Window",
    blurb: "A still late-evening view from indoors.",
    src: "https://media.base44.com/videos/public/6b27376fd99197a1a9b9d0b2/ebf50d861045dca31562494e8fe943bb_Late_Window.mp4",
    duration: "0:06",
    status: "test",
    source: TEST_SOURCE,
    transcript: NO_SOUND,
  },
];