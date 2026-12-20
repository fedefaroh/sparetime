// Radio catalog. Swap `src` (and set status to "final") when approved tracks
// arrive; the player reads everything from here.
// status "test": synthesized placeholder tones made only to prove the player and
// the audio handoff. They are not launch content.

export const RADIO_TRACKS = [
  {
    id: "rain-window",
    title: "Rain Window",
    mood: "Warm, sparse upright piano.",
    src: "/test-media/audio/rain-window.wav",
    duration: "0:30 loop",
    status: "test",
    source: "Synthesized test tone, 2026-12. Final track pending production.",
  },
  {
    id: "late-sun",
    title: "Late Sun",
    mood: "Smooth and unhurried, with a lighter rhythm.",
    src: "/test-media/audio/late-sun.wav",
    duration: "0:30 loop",
    status: "test",
    source: "Synthesized test tone, 2026-12. Final track pending production.",
  },
  {
    id: "after-hours",
    title: "After Hours",
    mood: "Subdued, for late-night listening.",
    src: "/test-media/audio/after-hours.wav",
    duration: "0:30 loop",
    status: "test",
    source: "Synthesized test tone, 2026-12. Final track pending production.",
  },
];