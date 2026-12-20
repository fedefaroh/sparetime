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
      "The operator described it as faint but steady: a piano, played in an ordinary room, the way someone plays when they believe no one is listening. It was not the studio piano. The studio was dark.",
      { type: "quote", text: "Is the piano still playing where you are?", cite: "A caller, on the switchboard that noon" },
      "The operator did not answer the call. Before the sound returned at 12:11, the operator wrote a card in pencil and taped it under the desk lamp.",
      { type: "card", label: "Handwritten, on the card", text: "LISTEN WITH THE SPEAKER OFF." },
      "The card is still there. The station has never said what it means.",
    ],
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
      "On the second Saturday of October the Pell Square market closed at two in the afternoon. In living memory it had never closed before dusk.",
      "Nobody rang the bell. Stallholders describe the same moment: a feeling that the day was finished, as clear as a clock striking. They folded their awnings and left their prices chalked on the boards.",
      "The square emptied in under twenty minutes. A baker said he left bread on the counter. A flower seller said her buckets were full when she walked away, and that she did not feel she was leaving anything behind.",
      "By three the light had turned low and amber, and the pigeons were gone too. The council logged it as an early closure and moved on.",
      "The following Saturday the market ran until dusk. The prices on the boards were still the ones from the week before, and no one wiped them off.",
    ],
  },
  "war-vintage": {
    id: "war-vintage",
    title: "War Vintage",
    body: [
      "In the cellar of a farmhouse above the Cray valley, a case of wine turned up with a single label written in pencil: War Vintage.",
      "The bottles date from a harvest when most of the pickers were away. Those who stayed brought in what grapes they could and pressed them together, red and white, sweet and sour, from every row.",
      "It is not a good wine by any usual standard. Tasters describe it as thin at first, then crowded: many small flavors arriving one after another, none of them in charge.",
      "Each cork carries a different village name, burned in with a hot nail. The family believes these were the villages of the people who picked that part of the harvest.",
      "Two bottles are left. The family has agreed not to open them, and not to sell them either.",
    ],
  },
  "directory-letter": {
    id: "directory-letter",
    title: "A Letter Found in the Directory",
    body: [
      "A secondhand shop on Wren Lane sold a telephone directory for the price of the paper. Inside, pressed between the pages for the letter M, was a letter on blue stationery.",
      "It begins in the middle of a thought: \"...so if you are reading this, the number is still yours.\" There is no date, no signature and no return address.",
      "The writer asks the reader to check whether the entries on the facing page are still correct. A name, an address, a number. She says only that you will know which one.",
      "The shop owner tried every number on the page. Most were disconnected. One rang for a long time and was answered by someone who said nothing and did not hang up.",
      "The directory is back on the shelf. The letter stays inside it, at M.",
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