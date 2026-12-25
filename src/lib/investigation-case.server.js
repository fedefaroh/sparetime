// Server-only: the four pages of the Signal Room case. A page is sent only once the
// one before it is answered and proved, so nothing ahead of the reader reaches the
// browser. No access check here; investigation.server.js makes it first.
//
// Evidence is a recording (`steps`) or a paper (`rows`). A step plays a file
// (`src`), a mix, a made-up sound (`sound`, see signal-sounds.js) or `silence`.
const FREE = "/test-media/audio/signal/";
const CLICK_ONE = "One key gives a dry click.";
const CLICK_TWO = "The same key clicks a second time.";

const lineTest = (tones) => ({
  length: 4.6,
  parts: [
    { kind: "hum", gain: 0.02 },
    ...tones.map((at) => ({ kind: "tone", at, freq: 660, dur: 0.22, gain: 0.25 })),
  ],
});

const pages = (files) => [
  {
    id: "source",
    question: "Where did the piano on Channel Three come from?",
    original: "Public feed silent. Channel Three active.",
    correction: "Public feed silent. Studio B's piano remained audible on Channel Three.",
    answer: "studio",
    proofs: [["studio", "line"]],
    findings: [
      { id: "studio", label: "The piano came from Studio B.", feedback: "Supported. The Studio B monitor and Channel Three carry the same phrase and the same dry click, twice, on the same key." },
      { id: "room", label: "The piano came from the caller's room.", feedback: "Not supported. Nothing on Channel Three places the piano in a room. Compare the Studio B monitor with Channel Three again." },
      { id: "unknown", label: "The source cannot be established.", feedback: "Not yet. Two recordings can be compared directly. Listen for the key that clicks." },
    ],
    evidence: [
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
            src: files.studio,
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
            mix: { voice: `${FREE}caller.mp3`, piano: files.line },
            cues: [
              { at: 100, line: { id: "ev-ln-1", who: "Caller", text: "Is the piano still playing where you are?" } },
              { at: 700, line: { id: "ev-ln-2", text: `[Under the voice, the same short piano phrase, thinner. ${CLICK_ONE}]` } },
              { at: 1900, line: { id: "ev-ln-3", text: `[${CLICK_TWO}]` } },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "cord",
    question: "How did the piano reach the spare line?",
    original: "Spare line not in use.",
    correction: "Spare line in use. A cord joined it to the Studio B monitor some time after the morning test.",
    answer: "cord",
    proofs: [["patch", "test-late"]],
    findings: [
      { id: "leak", label: "It leaked across from Channel One.", feedback: "Not supported. Channel One was silent at the time. There was nothing on it to leak." },
      { id: "cord", label: "Someone joined the two lines with a cord.", feedback: "Supported. The sheet shows a cord that was not there in the morning, and the later test shows the spare line had come alive." },
      { id: "air", label: "The spare line picked it out of the air.", feedback: "Not supported. The spare line gave nothing at eight that morning. Something in the building changed after that." },
    ],
    evidence: [
      {
        id: "test-early",
        name: "Line test, 8:00",
        origin: "The engineer sends one tone down Channel One, two down Two, three down Three.",
        steps: [{
          sound: lineTest([0.4, 1.5, 1.85]),
          cues: [
            { at: 350, line: { id: "ev-te-1", text: "[Channel One: one tone.]" } },
            { at: 1450, line: { id: "ev-te-2", text: "[Channel Two: two tones.]" } },
            { at: 2900, line: { id: "ev-te-3", text: "[Channel Three: nothing.]" } },
          ],
        }],
      },
      {
        id: "test-late",
        name: "Line test, 12:30",
        origin: "The same test, made after the sound came back.",
        steps: [{
          sound: lineTest([0.4, 1.5, 1.85, 2.9, 3.25, 3.6]),
          cues: [
            { at: 350, line: { id: "ev-tl-1", text: "[Channel One: one tone.]" } },
            { at: 1450, line: { id: "ev-tl-2", text: "[Channel Two: two tones.]" } },
            { at: 2850, line: { id: "ev-tl-3", text: "[Channel Three: three tones, quite clear.]" } },
          ],
        }],
      },
      {
        id: "patch",
        name: "Patch bay sheet",
        origin: "Which cord joins which line. Checked twice that day.",
        rows: [
          ["8:00", "Studio A to Channel One. Cue feed to Channel Two. Studio B monitor: no cord. Spare line: no cord."],
          ["12:30", "Studio A to Channel One. Cue feed to Channel Two. Studio B monitor to spare line."],
          ["Changed by", "Not signed."],
        ],
      },
    ],
  },
  {
    id: "caller",
    question: "Where was the caller?",
    original: "12:03. A listener at home, asking about the program.",
    correction: "12:03. The call came from inside the building, on the telephone outside Studio B.",
    answer: "inside",
    proofs: [["bell", "board"], ["board", "public"]],
    findings: [
      { id: "home", label: "At home, beside a radio.", feedback: "Not supported. Listeners at home had silence. Only someone near the piano could ask if it was still playing." },
      { id: "unknown", label: "The call cannot be placed.", feedback: "Not yet. The bell rings one way for the street and another way for the house." },
      { id: "inside", label: "Inside the building, outside Studio B.", feedback: "Supported. It was a house line, the one in the corridor by Studio B. Nobody at home could have heard a piano to ask about." },
    ],
    evidence: [
      {
        id: "bell",
        name: "Switchboard bell, 12:03",
        origin: "Caught by the desk microphone as the call came in.",
        steps: [{
          sound: { length: 3.4, parts: [{ kind: "hum", gain: 0.02 }, { kind: "bell", at: 0.5, dur: 0.4, gain: 0.2 }, { kind: "bell", at: 1.2, dur: 0.4, gain: 0.2 }] },
          cues: [
            { at: 450, line: { id: "ev-bl-1", text: "[Two short rings.]" } },
            { at: 2300, line: { id: "ev-bl-2", text: "[Nobody picks up. The line stays open.]" } },
          ],
        }],
      },
      {
        id: "board",
        name: "Switchboard card",
        origin: "Kept in the operator's hand, call by call.",
        rows: [
          ["12:01", "Street line. \"Your station has gone quiet.\""],
          ["12:03", "House line 2. Did not answer it."],
          ["12:05", "Street line. \"Are you off the air?\""],
          ["12:09", "Street line. The same question."],
          ["Printed below", "Street lines give one long ring. House lines give two short. House 1, front door. House 2, corridor, Studio B."],
        ],
      },
    ],
  },
  {
    id: "player",
    question: "Who was playing?",
    original: "Noon interlude played by the staff pianist.",
    correction: "Played by:",
    blank: true,
    answer: "blank",
    proofs: [["sheet", "board"], ["sheet", "line"]],
    findings: [
      { id: "pianist", label: "The staff pianist.", feedback: "Not supported. The pianist had signed out and left by the front door before noon." },
      { id: "caller", label: "The caller.", feedback: "Not supported. The caller was on the telephone, in the corridor, while the piano was still going." },
      { id: "blank", label: "Nobody on the record. Leave the line blank.", feedback: "Supported. The room was locked and its key was on the hook. Everyone the papers can name was somewhere else." },
    ],
    evidence: [
      {
        id: "sheet",
        name: "Studio B day sheet",
        origin: "Pinned to the studio door.",
        rows: [
          ["11:40", "Noon interlude cancelled. One key clicks. Tuner sent for."],
          ["11:52", "Pianist signed out, front door."],
          ["11:55", "Studio B empty. Locked. Key on the operator's hook."],
          ["12:20", "Key taken by the engineer."],
        ],
      },
      {
        id: "empty",
        name: "Studio B, 12:20",
        origin: "The engineer unlocks the room and leaves a recorder running.",
        steps: [{
          sound: { length: 6, parts: [{ kind: "hum", gain: 0.015 }, { kind: "ticks", every: 1, gain: 0.12 }, { kind: "click", at: 4.3, gain: 0.5 }] },
          cues: [
            { at: 200, line: { id: "ev-em-1", text: "[An empty room. A wall clock.]" } },
            { at: 4300, line: { id: "ev-em-2", text: "[One key, pressed once. A dry click.]" } },
          ],
        }],
      },
    ],
  },
];

const ENDING = {
  card: "THE CORD WAS MINE. THE PIANO WAS NOT.",
  recording: {
    id: "tonight",
    name: "Channel Three, tonight",
    origin: "The desk speaker is off.",
    steps: [{
      sound: {
        length: 10,
        parts: [
          { kind: "hum", gain: 0.02 },
          ...[[1.6, 329.63], [2.5, 392], [3.4, 440], [4.9, 392], [6.4, 293.66], [7.6, 261.63]].map(([at, freq]) => ({ kind: "note", at, freq, gain: 0.16 })),
        ],
      },
      cues: [
        { at: 200, line: { id: "ev-tn-1", text: "[An open line.]" } },
        { at: 1600, line: { id: "ev-tn-2", text: "[A piano, a long way off, slower than before.]" } },
        { at: 7600, line: { id: "ev-tn-3", text: "[Every key sounds. None of them click.]" } },
      ],
    }],
  },
};

const isPair = (pair, proof) => new Set(proof).size === 2 && pair.every((id) => proof.includes(id));
const proves = (page, proof) => page.proofs.some((pair) => isPair(pair, proof));
const isSolved = (page, given) => given?.id === page.answer && proves(page, given.proof);

/** Everything the reader may see: each page up to the first one still open, and the ending after the last. */
export function openCase(files, answers = {}) {
  const all = pages(files);
  const firstOpen = all.findIndex((page) => !isSolved(page, answers[page.id]));
  const shown = firstOpen === -1 ? all : all.slice(0, firstOpen + 1);
  return {
    total: all.length,
    pages: shown.map((page, index) => {
      const solved = index !== firstOpen;
      return {
        id: page.id,
        question: page.question,
        original: page.original,
        findings: page.findings.map(({ id, label }) => ({ id, label })),
        evidence: page.evidence,
        solved,
        correction: solved ? page.correction : null,
        blank: solved && page.blank === true,
      };
    }),
    ending: firstOpen === -1 ? ENDING : null,
  };
}

/** Judges one finding and the two pieces of evidence given for it. Null when there is no such finding. */
export function judge(pageId, findingId, proof) {
  const page = pages({}).find(({ id }) => id === pageId);
  const finding = page?.findings.find(({ id }) => id === findingId);
  if (!finding) return null;
  if (findingId !== page.answer) return { correct: false, feedback: finding.feedback };
  if (!proves(page, proof)) return { correct: false, feedback: "That may be so, but those two do not show it together. Choose a different pair." };
  return { correct: true, feedback: finding.feedback };
}
