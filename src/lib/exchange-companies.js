// The ten companies on the board, and everything that can happen to them. All invented.
//
// A story begins with a question (`lead`) and is settled a few days later, well or badly.
// `also` is another company it touches, less: 1 the same way, -1 the other way.
// `pays` is what a share pays out every ten days, as a part of its price.
const story = (lead, good, bad, also) => ({ lead, good, bad, also });

export const EXCHANGE_COMPANIES = Object.freeze([
  { id: "tern-street-press", name: "Tern Street Press", ticker: "TSP", sector: "Publishing", basePrice: 42.8, volatility: 0.018, trend: 0.0008, pays: 0.01,
    description: "Books, journals, and the forms you fill in when you’ve lost something. Slow, steady, and proud of both.",
    stories: [
      story("A novel nobody expected much of has gone back to the printer. Whether for more copies or for corrections, they won’t say.", "More copies. The novel is on every table in the valley.", "Corrections. Chapter nine had been printed twice, and people preferred it."),
      story("The schools choose their atlas for the next ten years this week. Two printers are still in it.", "Tern Street has the atlas. The other printer had left out the river.", "The atlas went elsewhere. The other printer’s river was better."),
      story("The big press has been making a noise. An engineer has been sent for.", "It was a dropped teaspoon. The press is running faster without it.", "It was the press. A month of printing goes out to other people.", { id: "ashline-works", way: 1 }),
      story("A retired judge has offered the Press his memoirs. The Press is reading them with a lawyer.", "The memoirs are out, and the lawyer has asked for a signed copy.", "The memoirs will not be appearing. Nor, for a while, will the lawyer."),
    ] },
  { id: "northline-transit", name: "Northline Transit", ticker: "NLT", sector: "Transport", basePrice: 27.4, volatility: 0.026, trend: 0.0008, pays: 0,
    description: "Trains, buses, and one ferry it doesn’t like to talk about. Runs the night service through the valley.",
    stories: [
      story("The council votes on a second night train to Low Fenn.", "The second night train is approved. The conductor says he’ll need a second thermos.", "No second train. The council felt that one was already quite late enough.", { id: "blue-hour", way: 1 }),
      story("Divers are looking at the footings of the long bridge.", "The bridge is sound. The divers found a bicycle, in fair condition.", "The bridge is shut for repairs, and freight is going the long way round.", { id: "hearthline", way: 1 }),
      story("The timetable is being redrawn by hand. It’s due at the printer’s any day.", "The new timetable is out, and for the first time every train on it exists.", "The new timetable shows two trains in one tunnel. It has been withdrawn.", { id: "tern-street-press", way: 1 }),
      story("The mill is deciding whether to go on sending its flour by rail.", "The mill has signed for five years. The flour likes the train.", "The mill has bought lorries. They’re already lost."),
    ] },
  { id: "quiet-current", name: "Quiet Current Utilities", ticker: "QCU", sector: "Light and power", basePrice: 38.9, volatility: 0.012, trend: 0.0006, pays: 0.014,
    description: "Keeps the lamps on. You only think about it when it stops, which it would like to point out is rarely.",
    stories: [
      story("The new turbine under the weir is switched on this week, if it’s going to be.", "The turbine turns. The lamps on the hill are a little whiter.", "The turbine turned, once. They’re looking for the part that came off."),
      story("The street lamps come up for renewal, and the council is asking who else might do it.", "Quiet Current keeps the lamps. The other offer was for candles.", "Half the lamps go to somebody cheaper. It’s the half you walk home under."),
      story("A cold spell is forecast. The power company has asked everyone about their kettles.", "Three hard frosts, and nothing failed. Every kettle in the valley was on.", "The lines came down at the first frost. Tea was made on the fire.", { id: "hearthline", way: 1 }),
      story("Somebody has written to say their bill is wrong, and has shown their working.", "The bill was right. The working was very good, though, and they’ve offered the writer a job.", "The bill was wrong. So were four thousand others."),
    ] },
  { id: "lantern-circuit", name: "Lantern Circuit", ticker: "LCT", sector: "Devices", basePrice: 56.1, volatility: 0.043, trend: 0.0012, pays: 0,
    description: "Small machines for the home, some of which do what you ask. Always about to announce something.",
    stories: [
      story("A pocket lamp that knows when you’re reading goes on sale this week.", "The reading lamp has sold out. It’s a very good judge of a book.", "The reading lamp goes out during the exciting parts. They’re coming back in boxes.", { id: "tern-street-press", way: 1 }),
      story("A prototype is being tested behind a curtain. There has been one round of applause and one loud bang.", "The bang was the cork. The machine works.", "The applause was sarcastic. The machine does not work."),
      story("The factory that makes their smallest screw is up for sale.", "Lantern Circuit has bought the screw factory, and the screws.", "A rival has bought the screw factory. Everything will be glued until spring.", { id: "ashline-works", way: 1 }),
      story("An inspector is spending the week with their talking kettle.", "The kettle has passed. The inspector asked if it could come home.", "The kettle has been asked to stop, and won’t."),
    ] },
  { id: "bramble-thread", name: "Bramble & Thread", ticker: "BTH", sector: "Clothing", basePrice: 21.75, volatility: 0.034, trend: 0.0009, pays: 0,
    description: "Coats, mostly. Plain ones that people start wearing all at once, for reasons nobody can give you.",
    stories: [
      story("The long gray coat has been seen on an actor. It isn’t clear if it’s his.", "It’s his. Now it’s everybody’s, and there are none left.", "It was borrowed. He has given it back and said why.", { id: "static-field", way: 1 }),
      story("The wool is late. The ship is known to be at sea, but not where.", "The ship is in, and the wool is dry.", "The ship is in. The wool will need some time by the fire.", { id: "hearthline", way: 1 }),
      story("They’ve made a coat with no pockets, and are waiting to see.", "People love it. They’ve started carrying less.", "People want to know where to put their hands."),
      story("A button has been declared old-fashioned by a magazine. Theirs all have it.", "The magazine has changed its mind, and its buttons.", "Eleven thousand coats are having their buttons moved.", { id: "tern-street-press", way: -1 }),
    ] },
  { id: "hearthline", name: "Hearthline Provisioners", ticker: "HLP", sector: "Food", basePrice: 18.6, volatility: 0.019, trend: 0.0008, pays: 0.012,
    description: "Jam, flour, soup and string. If your grandmother had it in a tin, it came from here.",
    stories: [
      story("The plum harvest is being weighed. Nobody will say anything until all of it has been weighed.", "The most plums since 1922. There will be jam.", "There will be some jam.", { id: "bramble-thread", way: 0.5 }),
      story("A new soup is being tried on the night shift.", "The night shift has asked for the soup by name.", "The night shift has asked who did this."),
      story("The big stores in the city are deciding whether to stock the biscuits.", "The biscuits are going to the city. They’ve been told to write.", "The city found the biscuits “sincere,” and declined.", { id: "northline-transit", way: 1 }),
      story("Weevils have been mentioned in the flour store. One weevil, at least.", "It was a raisin.", "It was not a raisin."),
    ] },
  { id: "static-field", name: "Static Field Broadcasting", ticker: "SFB", sector: "Radio and film", basePrice: 33.2, volatility: 0.048, trend: 0.0007, pays: 0,
    description: "The big broadcaster over the hill. Louder than Alder Street, and knows it.",
    stories: [
      story("Their new serial ends its first week on Friday, and somebody’s been pushed off a roof. It isn’t known who.", "It was the butler. The whole valley was late for supper.", "It was the only one anybody liked. The letters have started."),
      story("They’ve built a taller mast, and turn it on this week.", "You can hear them in the next valley. The next valley has asked for more.", "You can hear them in the taps. They’ve been told to turn it down.", { id: "quiet-current", way: 1 }),
      story("They want the rights to the football, and so does everyone.", "They have the football. The announcer is lying down.", "They have the bowls.", { id: "blue-hour", way: 1 }),
      story("A film about fog has been finished. The critics see it this week.", "“You can hardly see a thing,” say the critics. They mean it kindly.", "“You can hardly see a thing,” say the critics."),
    ] },
  { id: "ashline-works", name: "Ashline Works", ticker: "ALW", sector: "Tools", basePrice: 64.3, volatility: 0.024, trend: 0.001, pays: 0.01,
    description: "Hammers, lathes and shelving that will outlive you. Not cheap. Doesn’t say sorry about it.",
    stories: [
      story("The shipyard wants four hundred of something and has asked Ashline to guess the price.", "The shipyard has said yes to the four hundred. They’re hooks.", "The shipyard has bought the hooks elsewhere, and sent a card."),
      story("The furnace is being relit after its rest. It’s a good furnace, but moody.", "The furnace took first time. They could see it from the station.", "The furnace has gone out again. A man is sitting with it."),
      story("They’re deciding whether to make the hammer lighter. There have been words.", "The lighter hammer hits just as hard. Carpenters are being very polite about it.", "The lighter hammer flies further. It’s been taken off the shelves."),
      story("The new warehouse has its roof lifted on this week, weather allowing.", "The roof is on, and it’s the right way up.", "The roof is on the wrong warehouse.", { id: "northline-transit", way: 1 }),
    ] },
  { id: "blue-hour", name: "Blue Hour Leisure", ticker: "BHL", sector: "Leisure", basePrice: 16.4, volatility: 0.051, trend: 0.0006, pays: 0,
    description: "A dance hall, two boating lakes and a pier. Does well on fine evenings and badly on all the others.",
    stories: [
      story("The dance hall opens again on Saturday, if the floor is dry.", "They danced until the milk train. The floor held.", "The floor wasn’t dry. Four people are engaged, but not on purpose.", { id: "northline-transit", way: 1 }),
      story("A big wheel is going up at the end of the pier. The pier hasn’t been asked.", "The wheel turns, and the pier has got used to it.", "The wheel turns whenever the wind says so. It’s been tied up."),
      story("It’s the lake festival this week, and it all depends on the sky.", "Six clear nights. They ran out of lanterns.", "Six wet nights. They had plenty of lanterns.", { id: "bramble-thread", way: -1 }),
      story("A swan on the boating lake has taken against the customers.", "The swan has been given its own hour, and tickets to it have sold out.", "The swan has the lake."),
    ] },
  { id: "paper-kite", name: "Paper Kite Systems", ticker: "PKS", sector: "Office machines", basePrice: 48.5, volatility: 0.041, trend: 0.0011, pays: 0,
    description: "Machines that sort, file and remind. Offices swear by them, and sometimes at them.",
    stories: [
      story("The town hall is giving the filing machine a week to prove itself.", "It has found a letter from 1911. The town hall is keeping it, and answering the letter.", "It has filed the mayor. The town hall would like its cabinets back."),
      story("The reminding machine has a new bell, and the first offices have it now.", "Nobody has forgotten a thing in days. It’s been ordered everywhere.", "Nobody has slept in days. It’s being sent back everywhere.", { id: "lantern-circuit", way: -1 }),
      story("They’ve asked to do the sorting for the whole of the post office.", "The post is arriving the day before it’s sent. The post office is delighted, and won’t ask.", "Everything went to one house. The people there have been very good about it."),
      story("Two of the founders haven’t spoken since Tuesday. There’s a meeting.", "They’ve made it up. It was about a chair.", "They’ve sawn the chair in half.", { id: "ashline-works", way: 0.5 }),
    ] },
]);

/** Fillers for the foot of the paper. They mean nothing, and nothing depends on them. */
export const SMALL_NEWS = [
  "The clock at the exchange was put right yesterday. It was then found to have been right.",
  "Lost, at the rail: one good idea. The finder is asked to act surprised.",
  "A man bought one share of everything and went home whistling.",
  "Tea at the exchange is now a penny. Trading in biscuits is unofficial, but brisk.",
  "The clerk’s ladder has been mended. He says he preferred it the other way.",
  "Weather for tomorrow: some.",
  "It’s forty years since the great rise in turnips. Nobody who sold has spoken of it.",
  "The chalk is now a slightly different white. Two members have resigned, and come back.",
  "A pigeon got in and settled on Leisure. It fell a little.",
  "The Ledger regrets yesterday’s crossword, which could not be done.",
  "Visitors are reminded that the bell is only for the end of the day, however nice it sounds.",
];
