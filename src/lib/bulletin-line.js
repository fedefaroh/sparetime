// The line: what can be typed to Bulletin, and what it means. Everything it does has a button
// somewhere too; this is the quick way for anyone who likes to type. No React.
import { asHandle } from "./bulletin.js";
import { STATIONS } from "./radio-stations.js";

export const COMMANDS = [
  { say: "rain", does: "Anything you type: people who go by it, and pins that say it" },
  { say: "go ines", does: "Someone’s page" },
  { say: "follow oda", does: "Patch a cord through to someone. unfollow takes it out" },
  { say: "who", does: "Who is on the line right now" },
  { say: "new", does: "Start a pin, with or without its first words" },
  { say: "pocket", does: "The pins you’ve kept for yourself" },
  { say: "tune hearth", does: "Put a station on. stop turns it off" },
  { say: "board", does: "Everyone’s pins. following shows only theirs, me is your page" },
];

const near = (list, words, keys) => {
  const asked = words.toLowerCase().replace(/^@/, "").trim();
  if (!asked) return null;
  const names = (one) => keys(one).map((name) => name.toLowerCase());
  const exact = list.find((one) => names(one).includes(asked));
  const starts = list.filter((one) => names(one).some((name) => name.startsWith(asked) || name.split(/[\s_]+/).includes(asked)));
  return exact ?? (starts.length === 1 ? starts[0] : null);
};
/** The person meant by a handle, a name or the start of one, from `people`; else any handle as typed. */
const person = (people, words) => near(people, words, ({ handle, name }) => [handle, name || handle])?.handle ?? asHandle(words);

/**
 * What a typed line asks for: { act, ... }. `people` are those who can be named by name.
 * A line that is no command is what to look for: people, and pins. "@ines_light" goes straight there.
 */
export function readLine(raw, people) {
  const line = String(raw ?? "").trim().replace(/^[/>]+\s*/, "");
  if (!line) return null;
  const [first, ...others] = line.split(/\s+/);
  const rest = others.join(" ");
  const who = (act) => {
    const handle = person(people, rest);
    return handle ? { act, handle } : { act: "say", text: `${first.toLowerCase()} needs a name after it, like “${first.toLowerCase()} ines”.` };
  };
  switch (first.toLowerCase()) {
    case "help": case "?": return { act: "help" };
    case "board": case "everyone": case "home": if (!rest) return { act: "board" }; break;
    case "following": if (!rest) return { act: "following" }; break;
    case "who": case "people": case "exchange": if (!rest) return { act: "people" }; break;
    case "me": case "mine": if (!rest) return { act: "me" }; break;
    case "pocket": if (!rest) return { act: "pocket" }; break;
    case "stop": case "hush": if (!rest) return { act: "stop" }; break;
    case "new": case "write": case "pin": return { act: "new", text: rest };
    case "go": case "see": case "page": return who("go");
    case "follow": return who("follow");
    case "unfollow": return who("unfollow");
    case "find": case "look": return rest ? { act: "find", words: rest } : { act: "say", text: "find needs a word after it, like “find rain”." };
    case "tune": case "play": {
      const station = near(STATIONS, rest, ({ id, name }) => [id, name]);
      return station ? { act: "tune", station } : { act: "say", text: `There’s no station called “${rest || "that"}”. Try ${STATIONS.slice(0, 3).map(({ name }) => name).join(", ")}.` };
    }
    default:
  }
  const exact = line.startsWith("@") && people.find(({ handle }) => handle === asHandle(line));
  return exact ? { act: "go", handle: exact.handle } : { act: "find", words: line };
}
