// What home says to you: a greeting for the hour, and one line after it. They change with every part of the day and don't come
// round again for more than a week, and some belong to a day of their own. Nothing here counts days, asks where you've
// been or hurries anybody. No React.
import { dayPart } from "./day-part.js";
import { withName } from "./person.js";

/** A line is this long at most, to stay at two or three rows on the narrowest door. */
export const LONGEST = 46;
export const HELLOS = {
  morning: [
    ["Good morning.", "Nothing needs doing yet."],
    ["You’re up.", "The kettle’s only just on."],
    ["Morning.", "The valley’s still half asleep."],
    ["Good morning.", "It’s the quiet part of the day."],
    ["Up early?", "You have the place to yourself."],
    ["Hello again.", "The light’s just reached the shelves."],
    ["Good morning.", "Start anywhere. Or don’t."],
    ["Morning.", "Somebody’s left the blind up for you."],
    ["There you are.", "The tea’s still hot."],
  ],
  day: [
    ["Good afternoon.", "Take the long way round."],
    ["Hello again.", "Everything’s where you left it."],
    ["Taking a break?", "This is a good place for one."],
    ["Good afternoon.", "The day can wait a while."],
    ["There you are.", "Pull up a chair."],
    ["Afternoon.", "Nobody’s expecting you anywhere."],
    ["Good afternoon.", "The plant’s pleased to see you."],
    ["Got a minute?", "Or an hour. Nobody’s timing it."],
    ["Come on in.", "Pick something off the shelf."],
  ],
  evening: [
    ["Good evening.", "The lamp’s already on."],
    ["Home again.", "Shoes off. Pick something."],
    ["Good evening.", "The rest of today is yours."],
    ["Evening.", "The windows are lighting up over there."],
    ["Long day?", "Sit down. There’s no rush."],
    ["Good evening.", "It’s a good night to stay in."],
    ["Hello again.", "The kettle’s on."],
    ["Evening.", "Something low on the radio, maybe."],
    ["There you are.", "The day’s done with you now."],
  ],
  night: [
    ["Still up?", "So is the mast."],
    ["Can’t sleep?", "You’re in good company."],
    ["Still up?", "One more, then. Something quiet."],
    ["Hello, night owl.", "The valley’s all yours."],
    ["Still up?", "The rain is, too."],
    ["It’s late.", "Late is a good time for this."],
    ["Still here?", "The lamp doesn’t mind."],
    ["Still up?", "There are a few lights on over there."],
    ["Up late?", "Nobody’s going to tell."],
  ],
};
/** Some parts of the week have words of their own, every other week. 0 is Sunday. */
const WEEK = {
  "1 morning": ["Monday.", "It can wait until you’ve had your tea."],
  "3 day": ["Halfway there.", "Sit down a minute."],
  "5 evening": ["It’s Friday.", "Nowhere to be tomorrow."],
  "5 night": ["Friday night.", "Stay up as long as you like."],
  "6 morning": ["It’s Saturday.", "No alarm. Good."],
  "0 morning": ["Sunday morning.", "The slow kind."],
  "0 evening": ["Sunday evening.", "There’s still some weekend left."],
};
/** And a few days of the year, every time. */
const YEAR = {
  "1-1": ["Happy New Year.", "Take it slowly. There’s plenty of it."],
  "3-20": ["Hello, spring.", "The windowsill’s been waiting for this."],
  "6-21": ["Hello, summer.", "The longest light of the year."],
  "9-22": ["Hello, autumn.", "Good weather for staying in."],
  "10-31": ["Who’s there?", "Only the scarecrow."],
  "12-21": ["Hello, winter.", "The longest night. We have lamps."],
  "12-31": ["Last one of the year.", "However it went, sit down."],
};

const named = (text, name) => (text.includes(",") ? text : withName(text, name));

/** { hello, plain, line } for a moment: `hello` has their name in it if there’s one, and room for it in the words; `plain` never does. */
export function helloAt(date, name = "") {
  const part = dayPart(date);
  // After midnight it's still the night before.
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (part === "night" && date.getHours() < 5 ? 1 : 0));
  const count = Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 864e5);
  const all = HELLOS[part];
  const own = YEAR[`${day.getMonth() + 1}-${day.getDate()}`] ?? (Math.floor((count + 4) / 7) % 2 ? WEEK[`${day.getDay()} ${part}`] : null);
  const [plain, line] = own ?? all[(count * 4) % all.length];
  return { hello: named(plain, name), plain, line };
}
