// Internet's closed archive. Every page here is fictional. Body items are plain
// paragraphs, or { type: "quote" | "card" } blocks. Copy in this file is draft
// text pending editorial review.

export const PAGES = {
  "missing-noon": {
    id: "missing-noon",
    title: "The Missing Noon Broadcast",
    body: [
      "For eleven minutes on a Tuesday in March, the noon program from the Alder Street station went out across the whole valley and nobody heard it.",
      "The schedule was ordinary: the weather, a piano interlude played live from Studio B, then the farm prices. The transmitter log shows full power the entire time. Listeners at home all reported the same thing. The dial lit, the speaker hummed, and there was silence.",
      "The switchboard filled within minutes. Most callers said it was not static. It was a clean quiet, the way a room is quiet just after someone has stopped speaking.",
      "The station's engineer checked the line, the tubes and the aerial and found nothing wrong. At 12:11 the sound returned in the middle of a sentence, a farm price read to an empty hour. No one has explained the gap.",
      "A note kept at the operator's desk adds one detail that the public log leaves out.",
    ],
    related: [{ id: "third-channel", label: "Read: The Third Channel" }],
  },
  "third-channel": {
    id: "third-channel",
    title: "The Third Channel",
    kicker: "Supplement to The Missing Noon Broadcast",
    body: [
      "The Alder Street station sent its program out on one channel. Inside the building there were three monitor lines. Channel One carried the broadcast. Channel Two carried the cue feed from the studios. Channel Three was a spare, wired to the operator's desk and rarely switched on.",
      "During the eleven minutes of silence, listeners at home heard nothing. At the operator's desk, Channel Three was still audible.",
      "The operator described it as faint but steady: a piano, played in an ordinary room, the way someone plays when they believe no one is listening.",
      { type: "quote", text: "Is the piano still playing where you are?", cite: "A caller, on the switchboard that noon" },
      "The operator did not answer the call. Before the sound returned at 12:11, the operator wrote a card in pencil and taped it under the desk lamp.",
      { type: "card", label: "Handwritten, on the card", text: "LISTEN WITH THE SPEAKER OFF." },
      "The card is still there. The station has never said what it means.",
    ],
    action: { program: "signal-room", label: "Open Signal Room", note: "Solve what happened, by listening." },
    related: [{ id: "missing-noon", label: "Back to The Missing Noon Broadcast" }],
  },
  "place-memory": {
    id: "place-memory",
    title: "Can a Place Remember You?",
    body: [
      "Ask anyone who has worked a long time in one building and they will tell you the building knows them.",
      "The Tern Street reading room is the usual example. Its night staff keep a list of small courtesies: the lamp at the corner table that comes on before the switch is touched, the third stair that stays silent for regulars and creaks for strangers.",
      "Architects call this wear. Staff call it recognition. A place used the same way every day settles into the shape of that use, and the people who fit the shape are, in a quiet sense, remembered.",
      "The question is whether it works in reverse. Former staff say that years after leaving they still feel the room correct them: a step taken a little too fast, a door closed a little too hard.",
      "No one at Tern Street claims the room remembers anyone fondly. Only that it keeps a place for them, and notices when it is empty.",
    ],
  },
  "market-closed": {
    id: "market-closed",
    title: "The Market Closed Early",
    body: [
      "Trading ended before the closing bell.",
      "The exchange's last printed sheet showed four prices unchanged and two left blank. A statement expected before closing did not arrive.",
      "The next morning, the blank spaces were still there.",
    ],
  },
  "war-vintage": {
    id: "war-vintage",
    title: "War Vintage",
    body: [
      "Two offices issued separate statements this morning. Both said they expected no announcement.",
      "A duplicate of the dispatch was filed under War Vintage. No parties were named.",
      "In the margin, someone had written, \"Hold until confirmed.\"",
    ],
  },
  "directory-letter": {
    id: "directory-letter",
    title: "A Letter Found in the Directory",
    body: [
      "The directory came from a secondhand shop on Wren Lane. At the letter M, someone had folded a sheet of blue stationery around a telephone number.",
      "\"I remember the announcer taking a breath,\" the writer says. \"Then I could hear the kettle in our kitchen again.\"",
      "The number has been crossed out once, lightly enough to read.",
    ],
  },
  about: {
    id: "about",
    title: "About this archive",
    tag: "Fictional archive",
    body: [
      "Internet is a small archive kept inside Sparetime. Everything in it is invented, including the places, the people and the events. Nothing here connects to the real web.",
      "Choose a phrase on the search page to read an entry. Some entries lead to others.",
    ],
  },
};

// The five phrases on the search list, in order. Other pages are reached by links.
export const SEARCH_IDS = [
  "missing-noon",
  "place-memory",
  "market-closed",
  "war-vintage",
  "directory-letter",
];