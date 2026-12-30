// The residents: eight people from around Alder Street who were on Bulletin first. They are
// characters, written by hand, and always marked as such. What they pin up begins the week
// before the reader arrives, runs for four weeks in the reader's own days, and then is done.
// Nothing here is generated, and nothing here pretends to be a real person. No React.
export const RESIDENTS = [
  { handle: "alder_street", name: "Alder Street", picture: "radio", wallpaper: "static", station: "alder-street", hours: [6, 23], back: 20, about: "The station on the hill. Weather, notices, and whatever comes in on the line.", signature: "Alder Street, on the air", away: "", follows: ["nightdesk", "ines_light", "wren_lane", "marlow"], frame: "black", plate: "enamel", light: "lamp", hold: "clip", keeps: ["clock", "lantern", "mug"], facts: [{ about: "listening", text: "The gap between stations" }, { about: "hour", text: "Six, before anyone rings" }] },
  { handle: "nightdesk", name: "The night desk", picture: "key", wallpaper: "cords", station: "even-air", hours: [23, 7], back: 2, about: "Switchboard at Alder Street, eleven till seven. I connect people. I don’t listen in.", signature: "putting you through", away: "Asleep. Ring the day desk.", follows: ["alder_street", "abel", "ines_light", "oda", "marlow"], frame: "oak", plate: "brass", light: "lamp", hold: "staples", keeps: ["lantern", "mug", "books"], facts: [{ about: "always", text: "Awake" }, { about: "sound", text: "A line going quiet" }] },
  { handle: "marlow", name: "Marlow", picture: "spectacles", wallpaper: "leaves", station: "after-hours", hours: [17, 2], back: 9, about: "Keeps the Tern Street reading room open late. Quiet isn’t the same as empty.", signature: "please return it when you’re ready", away: "", follows: ["wren_lane", "oda", "nightdesk", "tomas"], frame: "gilt", plate: "wood", light: "lamp", hold: "thread", keeps: ["books", "globe", "feather"], facts: [{ about: "reading", text: "Whatever came back late" }, { about: "never", text: "Shushes" }] },
  { handle: "wren_lane", name: "Ottoline Finch", picture: "typewriter", wallpaper: "teacups", station: "late-sun", hours: [10, 18], back: 5, about: "Secondhand everything, Wren Lane. If it ticks, I’ll have a look. If it doesn’t, I’ll have a longer look.", signature: "no reasonable offer understood", away: "", follows: ["tomas", "marlow", "abel", "alder_street"], frame: "gilt", plate: "label", light: "none", hold: "nail", keeps: ["clock", "teapot", "camera", "house"], facts: [{ about: "collects", text: "Clocks that disagree" }, { about: "wishing", text: "A left-handed teapot" }] },
  { handle: "ines_light", name: "Ines", picture: "lighthouse", wallpaper: "tide", station: "low-tide", hours: [16, 6], back: 14, about: "Keeper of the north light. Forty-one steps, one lamp, a great deal of weather.", signature: "all clear, so far", away: "", follows: ["nightdesk", "abel", "alder_street", "oda"], frame: "porthole", plate: "brass", light: "none", hold: "nail", keeps: ["bottle", "shell", "lantern"], facts: [{ about: "goodat", text: "Stairs" }, { about: "sound", text: "Rain that’s nearly over" }] },
  { handle: "abel", name: "Abel", picture: "train", wallpaper: "rooftops", station: "night-train", hours: [20, 5], back: 7, about: "Conductor on the night service. I’ve seen most of the valley, all of it in the dark.", signature: "mind the gap, it minds you", away: "", follows: ["ines_light", "nightdesk", "wren_lane"], frame: "window", plate: "enamel", light: "none", hold: "clip", keeps: ["lantern", "clock", "ball"], facts: [{ about: "lately", text: "Four minutes late, once" }, { about: "ask", text: "The tunnel" }] },
  { handle: "oda", name: "Oda", picture: "moth", wallpaper: "mothwing", station: "long-grass", hours: [20, 3], back: 3, about: "Counts moths with a bedsheet and a lamp. Someone has to, and I like to.", signature: "leave a light on", away: "", follows: ["marlow", "ines_light", "tomas"], frame: "snapshot", plate: "label", light: "string", hold: "tape", keeps: ["jar", "candle", "plant"], facts: [{ about: "collects", text: "Nothing. I let them go." }, { about: "hour", text: "An hour after dark" }] },
  { handle: "tomas", name: "Tomas", picture: "record", wallpaper: "diamonds", station: "corner-table", hours: [8, 20], back: 11, about: "Mends radios, kettles, record players and the odd argument.", signature: "have you tried leaving it alone?", away: "", follows: ["wren_lane", "alder_street", "oda"], frame: "oak", plate: "slate", light: "none", hold: "tape", keeps: ["camera", "teapot", "books"], facts: [{ about: "fixing", text: "A kettle that hums the wrong note" }, { about: "never", text: "Throws away a screw" }] },
];

const radio = (id) => ({ kind: "radio", id, title: "", text: "" });
// [who, day, time, words, { paper, share, answers: [[who, minutes later, words]] }]. Day 0 is the day the reader arrived.
const PINS = [
  ["alder_street", -6, "08:10", "Weather for the valley: fog until ten, then more of the same, but brighter."],
  ["oda", -6, "21:52", "Sheet up, lamp on. First visitor at 9:52, a swallow-tailed one with no manners.", { paper: "lined" }],
  ["wren_lane", -5, "11:20", "In today: two umbrellas, a tin of buttons, and a clock that only runs if you hold it. I’ve priced it accordingly.", { paper: "typed" }],
  ["nightdesk", -5, "23:50", "Quiet board. One wrong number, who stayed on for ten minutes. I think we both needed it.", { paper: "night" }],
  ["marlow", -4, "19:05", "Someone has returned a book that was due back in the spring of 1961. No fine. I’d only like to know if they enjoyed it.", { answers: [["wren_lane", 34, "They took their time. That’s a good review."]] }],
  ["ines_light", -3, "05:30", "Light off at 5:12. The sea was polite all night. I don’t trust it."],
  ["abel", -3, "22:15", "Last train out had one passenger and a cello. The cello had a ticket.", { answers: [["wren_lane", 720, "Was it a window seat?"], ["abel", 1330, "Naturally."]] }],
  ["tomas", -2, "14:00", "A radio came in that only gets one station. Nothing wrong with it. I told her she has good taste.", { paper: "squared" }],
  ["alder_street", -2, "20:30", "Cold tonight. We’ve put a fire on.", { share: radio("hearth") }],
  ["wren_lane", -1, "10:45", "Found at the bottom of a box from the Fenn Road house: one piano key. White. No piano.", { paper: "typed", answers: [["marlow", 430, "Which note?"], ["wren_lane", 1390, "It won’t say."]] }],
  ["nightdesk", -1, "23:30", "For whoever keeps ringing at 11:30 to ask if it’s still raining: yes.", { paper: "night" }],
  ["ines_light", 0, "05:40", "Forty-one steps up. I counted again. It’s always forty-one, and I always count."],
  ["oda", 0, "21:20", "Eleven kinds tonight, and one I had to look up.", { paper: "lined" }],
  ["tomas", 1, "09:15", "If your kettle hums the same note as your radio, that isn’t a fault. Leave it.", { paper: "squared" }],
  ["abel", 1, "22:40", "Lost property, night service: one glove, one thermos, one piano key. Black.", { answers: [["wren_lane", 690, "Abel. Hold on to that."]] }],
  ["alder_street", 2, "08:05", "There will be a silence of one minute at noon while we change a valve. It is a planned silence. We mention it because of last time."],
  ["marlow", 2, "19:30", "A new reader asked where we keep the books about leaving. I said, by the door."],
  ["nightdesk", 3, "02:10", "Every light on the board is off. You’d think that would feel lonely. It feels like being trusted.", { paper: "night" }],
  ["ines_light", 3, "17:45", "This is what I hear up here, more or less. Add a gull.", { share: radio("low-tide") }],
  ["wren_lane", 4, "11:00", "A man came in to sell me his grandfather’s watch and left with it mended. That’s no way to run a shop.", { paper: "typed", answers: [["tomas", 45, "It’s exactly how you run a shop."]] }],
  ["oda", 5, "21:55", "Caught in the sheet, and not by the moths: a piano key. White. I’m half a mile from any piano.", { paper: "lined", answers: [["nightdesk", 80, "Nobody touch anything."], ["marlow", 95, "What note, Oda?"], ["wren_lane", 790, "That’s three."]] }],
  ["tomas", 6, "12:30", "Working theory on the piano keys: somewhere there is a very gappy piano.", { paper: "squared" }],
  ["abel", 6, "23:20", "Snow past the second tunnel. We slowed down so people could look."],
  ["alder_street", 7, "10:10", "A reminder that the station does not own a piano. We used to have the use of one. Thank you for your letters."],
  ["marlow", 8, "18:20", "Left in books this week: a tram ticket, a pressed fern, and a shopping list that says only “lemons, courage”.", { paper: "lined" }],
  ["ines_light", 9, "04:40", "Something knocking on the rocks at low tide. Went down with the lamp. A box of little felt hammers, wrapped in oilcloth.", { answers: [["tomas", 230, "Those are piano hammers."], ["ines_light", 760, "I know what they are, Tomas."]] }],
  ["wren_lane", 10, "11:35", "Right. Bring them all here. I’ve cleared the big table.", { paper: "typed", answers: [["abel", 560, "On tonight’s train."], ["oda", 600, "Walking over."]] }],
  ["abel", 11, "20:50", "Carrying one wooden crate to Wren Lane tonight. It hums when we go over the points.", { share: radio("night-train") }],
  ["oda", 12, "22:05", "Thirty-one kinds. A record. I told the lamp.", { paper: "lined" }],
  ["tomas", 13, "09:00", "Eighty-eight keys in a piano. We have nineteen. I’ve seen worse odds on a washing machine.", { paper: "squared" }],
  ["nightdesk", 14, "23:45", "A caller asked to be put through to Studio B. Studio B has no line. It rang anyway.", { paper: "night", answers: [["marlow", 20, "Did anyone answer?"], ["nightdesk", 24, "It was busy."]] }],
  ["alder_street", 15, "13:15", "Several listeners report music between stations. We are between stations as little as possible. Please note the time if you hear it."],
  ["marlow", 16, "18:50", "A note in the suggestion box: “the tall case behind Geography”. There is no tall case behind Geography. There is a draft there now, though."],
  ["wren_lane", 17, "10:30", "Forty-four. That’s half. The other half seems to know where we are.", { paper: "typed" }],
  ["ines_light", 18, "05:05", "Fog. Nothing to see, so I listened. Somebody out there knows five notes.", { answers: [["nightdesk", 40, "Six. One of them only clicks."]] }],
  ["abel", 19, "21:10", "A woman got off at Tern Street and left her suitcase behind. It’s strings. The whole case is piano strings, coiled, and labeled in pencil."],
  ["tomas", 20, "12:00", "Strung the low end. First note since whenever. The shop next door turned its radio off to listen.", { paper: "squared", answers: [["wren_lane", 6, "I was the shop next door."]] }],
  ["marlow", 21, "19:40", "Moved three shelves of Geography. Behind them, a doorway. In the doorway, the frame of a piano, as if it had been waiting for us to finish reading.", { answers: [["wren_lane", 4, "I’m bringing the keys."], ["oda", 9, "I’m bringing the lamp."], ["abel", 40, "I’m bringing the train."]] }],
  ["oda", 22, "22:30", "Nobody came to the sheet tonight. They were all round the reading room window. So was I.", { paper: "lined" }],
  ["alder_street", 23, "08:30", "We have been asked to leave a gap in tomorrow’s noon program. We have agreed. We are not calling it a silence."],
  ["nightdesk", 24, "12:11", "I stayed up for it. At noon every light on the board came on at once, and nobody was calling. They were listening.", { paper: "night", answers: [["ines_light", 8, "Heard it from the top step."], ["abel", 15, "We stopped the train."], ["tomas", 22, "One key still clicks. I’m leaving it."]] }],
  ["wren_lane", 25, "10:20", "The piano lives at Tern Street now. It isn’t for sale. I’ve made a card for it that says so.", { paper: "typed" }],
  ["marlow", 26, "19:00", "It’s by the window. Anyone can play it. So far everyone has asked first, and nobody has needed to."],
  ["alder_street", 27, "20:15", "That’s the news from the valley. We’ll be here. It’s what we do.", { share: radio("alder-street") }],
  ["nightdesk", 27, "23:55", "Quiet board again. The good kind.", { paper: "night" }],
];

const BY_HANDLE = new Map(RESIDENTS.map((resident) => [resident.handle, resident]));
export const findResident = (handle) => BY_HANDLE.get(handle) ?? null;
export const RESIDENT_HANDLES = RESIDENTS.map(({ handle }) => handle);

const shown = ({ hours: _hours, back: _back, follows: _follows, ...page }) => ({ ...page, resident: true });
/** A resident's profile. Their away message is only up while they are away. */
export function residentProfile(handle, now) {
  const resident = findResident(handle);
  return resident && { ...shown(resident), away: isOn(resident, now) ? "" : resident.away };
}
/** Whether a resident is on the line at this hour, by the reader's clock. */
export function isOn({ hours: [from, to] }, now) {
  const hour = new Date(now).getHours();
  return from < to ? hour >= from && hour < to : hour >= from || hour < to;
}

const moment = (joinedAt, day, time) => {
  const [hour, minute] = time.split(":").map(Number);
  const at = new Date(joinedAt);
  return new Date(at.getFullYear(), at.getMonth(), at.getDate() + day, hour, minute).getTime();
};
/** Everything the residents have pinned up by `now` for a reader who came at `joinedAt`, newest first, with the answers so far. */
export function residentPins(joinedAt, now) {
  return PINS.map(([who, day, time, text, { paper = "plain", share = null, answers = [] } = {}]) => {
    const postedAt = moment(joinedAt, day, time);
    const id = `r-${who}-${day}-${time.replace(":", "")}`;
    return {
      id, text, paper, share, postedAt, mine: false, author: residentProfile(who, now),
      said: answers.map(([by, after, words], index) => ({ id: `${id}-${index}`, text: words, postedAt: postedAt + after * 60_000, mine: false, author: residentProfile(by, now) })).filter((answer) => answer.postedAt <= now),
    };
  }).filter(({ postedAt }) => postedAt <= now).sort((a, b) => b.postedAt - a.postedAt);
}
/** The shape of a resident pin's id, for checking an answer to one without knowing the reader's days. */
export const isResidentPin = (id) => PINS.some(([who, day, time]) => id === `r-${who}-${day}-${time.replace(":", "")}`);
