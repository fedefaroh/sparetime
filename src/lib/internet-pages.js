// What is on the Internet: the directory, and three sites from the valley, all invented and
// written by hand. Nothing here is generated, and nothing reaches the real web.
//
// A page's `body` is its words in order: a paragraph, or a block { type }:
//   heading, quote, card, sign (something handwritten or pinned up)
//   rows      a table of [name, words]
//   schedule  [from hour, to hour, name, about], with the one that is on now marked
//   today     one of `days` for the day of the week, beginning on Sunday
//   hours     whether somewhere is open now, by this device's clock
// Words can lead somewhere: "[[address|what it says]]". A page marked `unlisted` is in neither
// the directory nor search until someone has been there; its address is written somewhere else.
export const HOME = { address: "directory.valley", title: "The Valley Directory" };

const site = (id, name, address, line, look, nav) => ({ id, name, address, line, look, nav });
export const SITES = {
  alder: site("alder", "Alder Street", "alderstreet.valley", "The station on the hill. On the air, more or less, since 1931.", "station", ["alder", "alder-schedule", "alder-notices", "alder-letters", "missing-noon"]),
  tern: site("tern", "Tern Street Reading Room", "ternstreet.valley", "Open late. Quiet isn’t the same as empty.", "library", ["tern", "tern-rules", "tern-found", "tern-cuttings", "place-memory"]),
  wren: site("wren", "O. Finch, Secondhand", "wrenlane.valley", "Wren Lane. Most things, once.", "shop", ["wren", "wren-clocks", "wren-repairs", "directory-letter"]),
};
const DIRECTORY = site("directory", "The Valley Directory", HOME.address, "", "directory", []);

const page = (id, from, path, title, nav, body, more = {}) => ({ id, site: from, address: path ? `${from.address}/${path}` : from.address, title, nav, body, ...more });
const { alder, tern, wren } = SITES;

export const PAGES = Object.fromEntries([
  // ---- Alder Street, the station ----
  page("alder", alder, "", "Alder Street, on the air", "Front page", [
    { type: "today", label: "Weather for the valley", days: [
      "Fog in the low fields until ten. After that, Sunday.",
      "Rain by lunch. It will try to look like it’s stopping. It isn’t.",
      "Clear and cold. You’ll hear the trains from further off than usual.",
      "Wind from the north. The mast hums in it. That isn’t part of the program.",
      "Low cloud all day. The north light will be on early.",
      "Showers, and one good hour in the afternoon. We can’t say which.",
      "Bright, for a while. Bring the washing in by four.",
    ] },
    "We are a small station on a hill. We read the weather, the trains and the farm prices, and we play what we have. Most of what we have was left to us.",
    { type: "schedule", brief: true, rows: "alder-schedule" },
    { type: "heading", text: "New this week" },
    "The [[alderstreet.valley/letters|letters page]] has been brought up to date, which took most of a winter. There is something new on the [[alderstreet.valley/notices|noticeboard]] every day.",
    "People still write to us about [[alderstreet.valley/missing-noon|the eleven minutes]]. We’ve put what we know on a page of its own, so that we can stop saying it over the telephone.",
    "For a clock that agrees with ours, ask [[wrenlane.valley/clocks|Miss Finch in Wren Lane]]. She has several, and one of them must.",
  ], { words: "radio station weather music broadcast", action: { program: "radio", label: "Open Radio", note: "Alder Street is at the far end of the dial." } }),

  page("alder-schedule", alder, "schedule", "What’s on, and when", "What’s on", [
    "The same every day. We tried a different program on Thursdays once, and people were late for things.",
    { type: "schedule", rows: [
      [6, 9, "Up with the valley", "Weather, trains and one piece of music chosen for its patience."],
      [9, 12, "The work program", "Nothing with words in it. You have enough to listen to."],
      [12, 13, "Noon", "Weather, an interlude, then the farm prices. We are careful about noon."],
      [13, 17, "The long afternoon", "Records from the back shelf, played all the way through."],
      [17, 20, "The way home", "The trains again, and who is on them if they’ve asked us to say."],
      [20, 23, "By the fire", "We put a microphone near the fire and don’t say much."],
      [23, 6, "The open line", "No announcer. The transmitter stays on so that nobody finds the dial empty."],
    ] },
    "Someone sits at the switchboard all through the open line. If you can’t sleep and you’d like to know who, try [[alderstreet.valley/night|the night desk]]. We don’t list it. It isn’t a secret, only quiet.",
    "The reading room at [[ternstreet.valley|Tern Street]] keeps the old program sheets, tied up by year.",
  ], { words: "program guide times radio today tonight" }),

  page("alder-notices", alder, "notices", "The noticeboard", "Notices", [
    "Read out at eight in the morning and pinned here for anyone who was in the bath.",
    { type: "today", label: "Today’s notice", sign: true, days: [
      "FOUND on the hill path: one brown glove, left hand. Its owner will be the person with one cold hand.",
      "WANTED: a tenor for the Fenn Road singers. The last one is well. He has simply had enough.",
      "LOST: a grey cat, answers to nothing. Probably not lost. Please just say if you’ve seen him.",
      "The number four bus will stop at the mill again from today. Nobody here ever learned why it didn’t.",
      "FOR COLLECTION: eleven umbrellas, all black. Describe yours with care.",
      "The bridge at Low Fenn is closed to carts and open to ducks. The ducks have been told.",
      "THANK YOU to whoever mended the station gate in the night. You left your spanner. It’s on the hook.",
    ] },
    { type: "heading", text: "Standing notices" },
    { type: "rows", rows: [
      ["Lost umbrellas", "After a month they go to [[wrenlane.valley|Wren Lane]], where you may buy yours back."],
      ["Lost books", "They aren’t lost. They belong to [[ternstreet.valley|Tern Street]]. Please take them home."],
      ["Lost time", "See [[alderstreet.valley/missing-noon|the missing noon]]. We have no other information."],
    ] },
    "To leave a notice, telephone before seven and speak clearly. We read out what we hear.",
  ], { words: "lost and found wanted cat glove umbrella announcements" }),

  page("alder-letters", alder, "letters", "Letters to the station", "Letters", [
    "We answer everything in the end. These are printed with the writers’ leave, or after a very long silence that we took for leave.",
    { type: "quote", text: "Your man reads the farm prices as though he’s sorry about them.", cite: "A farmer, Low Fenn" },
    "He is a little sorry about them. We’ve asked him to be sorry more quietly.",
    { type: "quote", text: "My mother leaves you on for the dog. The dog has died. She would like to know if she may go on leaving you on.", cite: "Fenn Road" },
    "Yes. Tell her we’d noticed the dog wasn’t writing in.",
    { type: "quote", text: "I counted moths by your fire program last night. Thirty kinds. I think they like the crackle.", cite: "O., near the long field" },
    "We’ve told the fire.",
    { type: "quote", text: "On the day of the silence I put my ear right up to the speaker. Have you ever listened to a house while it’s listening to you?", cite: "Not signed" },
    "We have kept this one with [[alderstreet.valley/missing-noon|the papers from that day]]. If you wrote it, there’s [[wrenlane.valley/letter|another letter]] we think you should see.",
    { type: "quote", text: "What time is it really?", cite: "A child, Wren Lane" },
    "That depends on who you ask. [[wrenlane.valley/clocks|Ask next door.]]",
  ], { words: "listeners mail dog farmer moths" }),

  page("missing-noon", alder, "missing-noon", "The Missing Noon Broadcast", "The missing noon", [
    "For eleven minutes on a Tuesday in March, the noon program from the Alder Street station went out across the whole valley and nobody heard it.",
    "The schedule was ordinary: the weather, a piano interlude played live from Studio B, then the farm prices. The transmitter log shows full power the entire time. Listeners at home all reported the same thing. The dial lit, the speaker hummed, and there was silence.",
    "The switchboard filled within minutes. Most callers said it was not static. It was a clean quiet, the way a room is quiet just after someone has stopped speaking.",
    "The station’s engineer checked the line, the tubes and the aerial and found nothing wrong. At 12:11 the sound returned in the middle of a sentence, a farm price read to an empty hour. No one has explained the gap.",
    "A note kept at the operator’s desk adds one detail that the public log leaves out.",
  ], { related: ["third-channel", "directory-letter"], words: "silence piano studio tuesday march mystery" }),

  page("third-channel", alder, "missing-noon/third-channel", "The Third Channel", "", [
    "The Alder Street station sent its program out on one channel. Inside the building there were three monitor lines. Channel One carried the broadcast. Channel Two carried the cue feed from the studios. Channel Three was a spare, wired to the operator’s desk and rarely switched on.",
    "During the eleven minutes of silence, listeners at home heard nothing. At the operator’s desk, Channel Three was still audible.",
    "The operator described it as faint but steady: a piano, played in an ordinary room, the way someone plays when they believe no one is listening.",
    { type: "quote", text: "Is the piano still playing where you are?", cite: "A caller, on the switchboard that noon" },
    "The operator did not answer the call. Before the sound returned at 12:11, the operator wrote a card in pencil and taped it under the desk lamp.",
    { type: "card", label: "Handwritten, on the card", text: "LISTEN WITH THE SPEAKER OFF." },
    "The card is still there. The station has never said what it means.",
  ], {
    kicker: "Supplement to The Missing Noon Broadcast",
    unlisted: true,
    action: { program: "signal-room", label: "Open Signal Room", note: "Solve what happened, by listening." },
    related: ["missing-noon", "alder-letters"],
  }),

  page("night", alder, "night", "The night desk", "", [
    { type: "hours", from: 23, to: 7, open: "Someone is at the switchboard now.", closed: "The night desk begins at eleven. The chair is empty and the lamp is off." },
    "You found it. Hello.",
    "This page is for people who are up. There’s nothing here you need to do. From eleven until seven I sit with forty-eight small lights and wait for one of them to come on.",
    { type: "heading", text: "Things people ring about at night" },
    { type: "rows", rows: [
      ["11 PM", "What tomorrow’s weather is. They know. They want to be told."],
      ["1 AM", "Somebody’s name, that they had a minute ago."],
      ["2 AM", "Nothing. They say sorry, wrong number, and then they stay on."],
      ["3 AM", "Whether anyone else is awake. Yes. You’d be surprised how many."],
      ["5 AM", "The trains."],
    ] },
    { type: "today", label: "Written in the log last night", sign: true, days: [
      "Every line quiet from one till four. I read the instructions on the kettle.",
      "A man rang to hear the time and thanked me by name. I hadn’t given it.",
      "Rain on the skylight. A caller asked me to hold the telephone up to it. I did.",
      "Someone rang to say the light in the reading room was still on. It’s always on. We agreed that was nice.",
      "Two callers, same minute, same question, opposite ends of the valley. I put them through to each other.",
      "Nobody. Then the milk train. Then nobody, but friendlier.",
      "A long call about a short dream. No charge.",
    ] },
    "If you want company that isn’t me, [[ternstreet.valley|Tern Street]] keeps its lamp on until two. If it’s the dark you mind, there’s a woman in the long field who hangs up a sheet and a light every night, and you’d be amazed what comes to it.",
    "Go to bed when you’re ready. [[alderstreet.valley/schedule|We’re on again at six.]]",
  ], { unlisted: true, words: "night switchboard sleep awake" }),

  // ---- Tern Street, the reading room ----
  page("tern", tern, "", "The reading room", "Front page", [
    { type: "hours", from: 17, to: 2, open: "Open now, until two. Come in. Mind the third stair.", closed: "Closed until five. The lamp at the corner table is on anyway." },
    "One long room, eleven tables, and books on every wall that would hold still. You don’t need a ticket, a reason, or to be quiet. People just are.",
    { type: "today", label: "On the front table today", days: [
      "“A Short History of Long Weekends.” The last chapter is missing. We think the author went home.",
      "“Bridges of the Lower Valley, With Apologies.” Written by the man who built two of them.",
      "“How to Fold a Map,” in its original folds. We’re afraid to open it.",
      "“The Beekeeper’s Second Opinion.” It disagrees with his first.",
      "“Tides for People Who Live Inland.” Much borrowed. Nobody has said why.",
      "“Everything I Know About Fog.” Forty blank pages and a very good ending.",
      "“The Night Train Cookbook.” Everything in it can be made with one hand.",
    ] },
    { type: "heading", text: "While you’re here" },
    { type: "rows", rows: [
      ["[[ternstreet.valley/rules|The rules]]", "There are six. One of them is about soup."],
      ["[[ternstreet.valley/found|Left in books]]", "Things people used as bookmarks and forgot, or didn’t forget."],
      ["[[ternstreet.valley/cuttings|The cuttings drawer]]", "Old newspapers, small pieces of. In no order that we’ll admit to."],
      ["[[ternstreet.valley/place|Can a place remember you?]]", "An essay about this room, by someone who worked in it."],
    ] },
    "If you hear a radio, it’s the one in the back office, tuned to [[alderstreet.valley|Alder Street]] and turned down as far as it goes.",
  ], { words: "library books open late marlow" }),

  page("tern-rules", tern, "rules", "The rules of the room", "The rules", [
    "Painted on a board by the door in 1904, and added to since in different hands.",
    { type: "rows", rows: [
      ["One", "Take any book to any table. Take any table to any book, if you can manage it quietly."],
      ["Two", "Do not tell people how it ends."],
      ["Three", "No soup. (This was added after the soup.)"],
      ["Four", "Someone asleep over a book is still reading it."],
      ["Five", "Books are due back when you’ve finished with them, or when they’ve finished with you."],
      ["Six", "Last person out leaves the corner lamp on."],
    ] },
    "People ask about the sixth rule. It is the oldest. It was on the board before there was electricity, and it said “candle.”",
    "There used to be a rule about clocks. The one over the door was taken down because everyone kept looking at it, and it went to [[wrenlane.valley/clocks|Wren Lane]], where it’s said to be much happier.",
    "On the matter of the lamp, see also [[ternstreet.valley/place|Can a Place Remember You?]]",
  ], { words: "soup lamp sleeping overdue fines" }),

  page("tern-found", tern, "found", "Left in books", "Left in books", [
    "We go through the returns every Friday. Whatever falls out goes in the tray for a year and a day, except newspaper, which goes in [[ternstreet.valley/cuttings|the drawer]]. After that we put it back in a book, a different one, and hope.",
    { type: "rows", rows: [
      ["A train ticket", "Single, never used. In “Goodbye, and Other Useful Phrases.”"],
      ["Half a photograph", "A woman laughing at whoever is on the other half."],
      ["A recipe for plum cake", "In a book about engines. There is butter on several of the engines."],
      ["A list", "“Things to say to M.” The first four are crossed out. The fifth is “hello.”"],
      ["A leaf", "Oak. In the atlas, on the page for a sea."],
      ["A shop receipt", "On the back, in small capitals, an address. See below."],
      ["Another list", "“Things M. might say.” In a different hand, in a different book, eleven years later. We have put them in the same envelope."],
    ] },
    { type: "card", label: "On the back of the receipt", text: "wrenlane.valley/back-room" },
    "We haven’t tried it. It seemed private. But we’re a reading room, and there it is, written down.",
    "If something here is yours, come and get it. If you’re M., come and get it soon. Gloves and umbrellas are not found in books and should be asked after at [[alderstreet.valley/notices|the station]].",
  ], { words: "bookmark lost ticket photograph recipe list" }),

  page("tern-cuttings", tern, "cuttings", "The cuttings drawer", "Cuttings", [
    "Somebody before our time cut pieces out of the newspaper every day for thirty years and left no note to say what they were looking for. We’ve read the whole drawer. We think they were looking for the things that were never followed up.",
    { type: "heading", text: "Read them here" },
    { type: "rows", rows: [
      ["[[ternstreet.valley/cuttings/market|The Market Closed Early]]", "From the money page. Two prices were never printed."],
      ["[[ternstreet.valley/cuttings/dispatch|War Vintage]]", "Two offices, one dispatch, no names."],
    ] },
    { type: "heading", text: "Too short for a page" },
    "“The mayor denied the remark. He was then asked which remark.”",
    "“A piano was reported on the Fenn Road. On inspection there was no piano, but several people agreed about it.”",
    "“Correction: yesterday’s correction was right the first time.”",
    "There is an empty envelope at the back of the drawer marked with the date of [[alderstreet.valley/missing-noon|the missing noon]]. It was empty when we got it. It has been opened many times.",
    "The drawer itself was bought from [[wrenlane.valley|Miss Finch]], who said it had come with its contents and she hadn’t liked to look.",
  ], { words: "newspaper news archive clippings" }),

  page("market-closed", tern, "cuttings/market", "The Market Closed Early", "", [
    "Trading ended before the closing bell.",
    "The exchange’s last printed sheet showed four prices unchanged and two left blank. A statement expected before closing did not arrive.",
    "The next morning, the blank spaces were still there.",
  ], { kicker: "From the cuttings drawer", action: { program: "exchange", label: "Open Sparetime Exchange", note: "It has been known to happen again." }, related: ["tern-cuttings", "war-vintage"], words: "exchange prices trading money newspaper" }),

  page("war-vintage", tern, "cuttings/dispatch", "War Vintage", "", [
    "Two offices issued separate statements this morning. Both said they expected no announcement.",
    "A duplicate of the dispatch was filed under War Vintage. No parties were named.",
    "In the margin, someone had written, “Hold until confirmed.”",
  ], { kicker: "From the cuttings drawer", related: ["tern-cuttings", "market-closed"], words: "dispatch statement announcement newspaper" }),

  page("place-memory", tern, "place", "Can a Place Remember You?", "An essay", [
    "Ask anyone who has worked a long time in one building and they will tell you the building knows them.",
    "The Tern Street reading room is the usual example. Its night staff keep a list of small courtesies: the lamp at the corner table that comes on before the switch is touched, the third stair that stays silent for regulars and creaks for strangers.",
    "Architects call this wear. Staff call it recognition. A place used the same way every day settles into the shape of that use, and the people who fit the shape are, in a quiet sense, remembered.",
    "The question is whether it works in reverse. Former staff say that years after leaving they still feel the room correct them: a step taken a little too fast, a door closed a little too hard.",
    "No one at Tern Street claims the room remembers anyone fondly. Only that it keeps a place for them, and notices when it is empty.",
  ], { related: ["tern-rules", "tern-found", "wren-clocks"], words: "essay building memory stair lamp" }),

  // ---- Wren Lane, the shop ----
  page("wren", wren, "", "Come in, it’s all for sale", "Front page", [
    { type: "hours", from: 10, to: 18, open: "The shop is open. Push the door, it sticks.", closed: "The shop is shut. You may look in the window. The window doesn’t mind." },
    "Most of what’s here belonged to somebody who was fond of it. I try to sell it to somebody who will be.",
    { type: "today", label: "In the window today", tag: true, days: [
      "A birdcage with the door wired open. $2, or free to a bird.",
      "A set of six glasses. There are five. The set remembers six.",
      "One umbrella, black, from the station. If it’s yours, we can come to an arrangement.",
      "A typewriter with no letter Q. I’ve used it for a year and had no complaints.",
      "A globe from before several countries. It still spins the right way.",
      "A tin of buttons. Every one is the last of its set.",
      "A walking stick with a compass in the handle. It points to Low Fenn. I don’t know why it does that.",
    ] },
    { type: "heading", text: "How the prices work" },
    { type: "rows", rows: [
      ["White tag", "The price."],
      ["Yellow tag", "The price, but I’d talk about it."],
      ["No tag", "I haven’t decided if I can part with it. Ask twice."],
    ] },
    "I don’t buy books. Anything with pages in goes to [[ternstreet.valley|Tern Street]]. I do buy clocks, and I shouldn’t. [[wrenlane.valley/clocks|You’ll see.]]",
    "If it’s broken, it may go [[wrenlane.valley/repairs|next door]]. If it’s a radio, I’ll have tested it on [[alderstreet.valley|Alder Street]], because that’s where the last owner left the dial.",
  ], { words: "shop antiques junk ottoline finch buy sell secondhand umbrella typewriter globe" }),

  page("wren-clocks", wren, "clocks", "The clock wall", "The clocks", [
    "There are fourteen clocks on the back wall and no two agree. People ask me to set them. I did once. By the Thursday they had all gone back to what they thought.",
    { type: "rows", rows: [
      ["The station clock", "Out of a railway waiting room. Always right, and lets you know it."],
      ["The kitchen clock", "Ten minutes fast, so that somebody would catch a bus. It never slowed down after they retired."],
      ["The reading room clock", "From over the door at [[ternstreet.valley/rules|Tern Street]]. Slow in the evenings. It wants people to stay."],
      ["The small brass one", "Only runs if you hold it. Not for sale. I’ve got used to it."],
      ["The one with no hands", "Ticks perfectly. I find it restful."],
    ] },
    "A boy came in and asked which one was right. I told him to pick the one he liked and be on time for that.",
    "Somebody always asks about a clock from the station. No. Theirs is still up on its wall, and I’m told [[alderstreet.valley/missing-noon|they’ve had trouble enough with noon]].",
  ], { words: "time clock watch slow fast", action: { program: "clock", label: "Open Clock", note: "One that agrees with everybody else." } }),

  page("wren-repairs", wren, "repairs", "Next door mends things", "Repairs", [
    "The man next door mends radios, kettles, record players and now and then an argument. He won’t have a page of his own, so he has part of mine.",
    { type: "card", label: "Pinned to his door", text: "HAVE YOU TRIED LEAVING IT ALONE?" },
    { type: "rows", rows: [
      ["Radios", "Yes. If it only gets [[alderstreet.valley|one station]], he’ll ask you first whether that’s a fault."],
      ["Kettles", "Yes."],
      ["Watches", "Bring them to me. He has the eyes for it but not the patience."],
      ["Umbrellas", "He says that an umbrella is a decision, not an object, and to ask [[alderstreet.valley/notices|the station]]."],
      ["Anything a child has made", "At once, and at no charge."],
    ] },
    "He’s in from eight. If the shutter’s down he’s listening to something. Knock between songs.",
  ], { words: "fix mend broken radio kettle tomas" }),

  page("directory-letter", wren, "letter", "A Letter Found in the Directory", "A letter", [
    "The directory came from a secondhand shop on Wren Lane. At the letter M, someone had folded a sheet of blue stationery around a telephone number.",
    "“I remember the announcer taking a breath,” the writer says. “Then I could hear the kettle in our kitchen again.”",
    "The number has been crossed out once, lightly enough to read.",
  ], { related: ["missing-noon", "alder-letters", "tern-found"], words: "telephone blue stationery announcer kettle" }),

  page("back-room", wren, "back-room", "The back room", "", [
    "Oh. You’ll have found the receipt.",
    "This is where I keep the things I tell people have already gone. It isn’t a trick. Some things aren’t ready to be asked about, that’s all.",
    { type: "rows", rows: [
      ["A suitcase", "Locked. Something in it shifts, slowly, about a second after you put it down."],
      ["A music stand", "It’s always turned a little further towards the door in the morning."],
      ["A pair of shoes", "Dancing shoes, new, with a note in the left one: “Not yet.”"],
      ["Half a photograph", "A man, laughing at whoever is on [[ternstreet.valley/found|the other half]]."],
      ["A telephone", "Not joined to anything. It rang once, on a Tuesday in March, [[alderstreet.valley/missing-noon|at noon]]. I didn’t get to it in time."],
    ] },
    "I’ll tell you what I told the last person who came back here. You can’t buy any of it. You can come and see it whenever you like.",
    { type: "sign", text: "Please put the curtain back as you found it. O.F." },
  ], { unlisted: true, words: "curtain suitcase receipt" }),

  // ---- The directory's own page ----
  page("about", DIRECTORY, "about", "About this Internet", "", [
    "This is a small Internet that belongs to Sparetime. Every place, person and event on it is invented, and nothing here connects to the real web.",
    { type: "heading", text: "Getting around" },
    { type: "rows", rows: [
      ["The directory", "Every site there is, by subject. Home always brings you back to it."],
      ["Links", "Underlined words lead somewhere. Dotted ones lead somewhere you’ve been."],
      ["The bar at the top", "Type an address, or type words and it will look for them."],
      ["Keep", "Puts a page on the front of the directory, where you can find it again."],
    ] },
    "Some pages change with the day, and some know what time it is. A few aren’t in the directory at all. Their addresses are written down somewhere, by somebody.",
    "The pages you keep, and which ones you’ve read, are saved only on this device.",
    "You might begin at [[alderstreet.valley|the station]], [[ternstreet.valley|the reading room]] or [[wrenlane.valley|the shop]].",
  ], { words: "help how fictional" }),
].map((one) => [one.id, one]));

/** The directory's subjects, and what is under each. */
export const SUBJECTS = [
  { name: "On the air", site: "alder", pages: ["alder-schedule", "alder-notices", "alder-letters", "missing-noon"] },
  { name: "Books and papers", site: "tern", pages: ["tern-found", "tern-cuttings", "tern-rules", "place-memory"] },
  { name: "Shops and repairs", site: "wren", pages: ["wren-clocks", "wren-repairs", "directory-letter"] },
];

/** The pages anyone can come across for themselves, so the ones that can be shared. */
export const LISTED = Object.values(PAGES).filter(({ unlisted }) => !unlisted).map(({ id }) => id);
/** A schedule block's rows: its own, or those of the page it names. */
export const rowsOf = ({ rows }) => (typeof rows === "string" ? PAGES[rows].body.find(({ type }) => type === "schedule").rows : rows);
