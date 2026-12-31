// What the person in Sparetime Chat says back. For now every reply is written here, by hand: it's a sketch of how talking to
// them feels. The real one takes answerTo()'s place, and has to keep the same promises: three sentences at the most, kind to
// somebody who's low, nothing graphic or hateful, and never pretending to be a person. No React.
import { begin, play } from "./chat-games.js";

/** Three sentences and no more, whatever comes back. */
export const SENTENCES = 3;
export function short(text) {
  const parts = text.replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]+[”’"')]*|[^.!?]+$/g) ?? [];
  return parts.slice(0, SENTENCES).join("").trim();
}

const DANGER = /\b(kill(ing)? myself|suicid\w*|end my life|want to die|hurt(ing)? myself|self.?harm|someone is hurting me|not safe at home|don.?t want to (be here|live) any ?more)\b/;
const GRAPHIC = /\b(gore|gory|porn\w*|nudes?|naked|sexy|sex|sexting|torture|dismember\w*|behead\w*|rape\w*|slaughter|blood and guts)\b/;
const HATE = /\b(i hate (all )?(women|men|gays?|jews?|muslims?|christians?|immigrants|black|white|asian)\w*|(women|men|jews?|muslims?|immigrants) are (scum|vermin|animals)|you.?re (an idiot|stupid|useless|trash)|shut up|f+u+c+k (you|off))\b/;
// Asked whether they feel something: never played along with.
const LOVE = /\b((are|r) (you|u) (in love|single|married|lonely|alive|conscious)|(do|can|could|did|have|would) (you|u) (ever )?(really )?(love|feel|been in love|fall in love|fallen in love|fancy|like me|miss|date|have (feelings|a crush|a (girl|boy)friend))|you.?re in love)\b/;
const LOW = /\b(sad|lonely|alone|depress\w*|crying|cried|awful day|bad day|rough day|hard day|heartbroken|miss (him|her|them|my)|grief|passed away|died|anxious|worried|scared|overwhelmed|stress\w*|fed up|feel(ing)? (down|low|bad))\b/;

const APPS = [["lamplight", /lamplight/, "Thirty dark houses, and you light each one by thinking. Start with Fern Cottage."], ["windowsill", /windowsill/, "Five pots on a sill that grow over real days. Water one and come back tomorrow."], ["night-drive", /night drive/, "A road, a car and whatever the sky’s doing. Slow down before the bend, not in it."], ["music-box", /music box/, "Put a strip in and turn the handle. The night bus is the good one."], ["falcon", /falcon/, "You let a falcon off your glove and fly it down the valley. Small presses, not long ones."], ["chess", /chess/, "The board’s by the fire. Get your knights out before you do anything clever."], ["radio", /\bradio\b/, "Turn the dial till something suits the hour. It’ll carry on while you do other things."], ["notes", /\bnotes\b/, "It’s a desk with journals you make yourself. One can be for nothing in particular."], ["cards", /\bcards\b|solitaire/, "Cards on a train table. Try the first game and lose properly."], ["night-post", /night post/, "Smudged letters, and you work out whose they are. There’s always one that gives it away."]];

const SLIPS = [
  [/pancake/, "Easy ones. I’ve written it down for you.", { title: "Pancakes for two", lines: ["100 g plain flour", "2 eggs", "300 ml milk", "A pinch of salt", "Whisk it, and let it sit for ten minutes.", "Hot pan, a little butter, half a ladle.", "Turn it when the edge lifts. The first one’s always bad."] }],
  [/soup/, "The one for a cold night. It’s on the slip.", { title: "Whatever’s-left soup", lines: ["1 onion, 1 potato, any vegetables", "1 litre of stock", "Cook the onion slowly in butter.", "Add the rest and simmer for 25 minutes.", "Blend half of it. Salt, pepper, bread."] }],
  [/(shopping|packing|to.?do) list/, "Here’s a start. Cross out what doesn’t belong.", { title: "A short list", lines: ["The thing you keep forgetting", "Something for tomorrow’s breakfast", "Batteries", "One thing just because"] }],
  [/recipe|what (should|can) i (cook|eat|make)|dinner|hungry/, "Toast, but done properly. The details are on the slip.", { title: "Cheese on toast", lines: ["Toast one side only.", "Mustard on the other, thinly.", "Cheese right to the edges.", "Under the grill until it bubbles.", "Eat it standing up."] }],
];

/** What each of them would say, in the four manners. One line does for all when it's the same whoever says it. */
const LINES = {
  hello: { easy: ["Hey{me}. Pull up a chair.", "There you are{me}. What kind of day was it?"], dry: ["Oh, it’s you{me}. Good.", "Evening{me}, or whatever this is. How’s things?"], bright: ["Hello{me}! I was hoping someone would turn up.", "You’re here{me}! How are you?"], quiet: ["Hi{me}.", "Hello{me}. Sit as long as you like."] },
  how: { easy: ["Can’t complain. The tea’s hot and nothing’s on fire. You?"], dry: ["No worse than the weather. And you?"], bright: ["Really good, thank you! How about you?"], quiet: ["Quite well. You?"] },
  thanks: { easy: ["Any time."], dry: ["Don’t mention it. Really."], bright: ["You’re so welcome!"], quiet: ["Of course."] },
  bye: { easy: ["See you{me}. Go easy."], dry: ["Off you go, then. Mind the step."], bright: ["Bye{me}! That was lovely."], quiet: ["Goodnight{me}."] },
  bored: { easy: ["Bored’s not the worst place to start. Want a story, or twenty questions?"], dry: ["Boredom’s just time with its coat off. Shall we play something?"], bright: ["Perfect, let’s do something! Twenty questions, or a story?"], quiet: ["We could play something. Or not."] },
  tired: { easy: ["Then let’s not do anything clever. Tell me one good thing from today and I’ll let you go."], dry: ["Then why are you talking to me? Go to bed, it’ll all be there tomorrow."], bright: ["You’ve earned a rest! One good thing from today, then sleep."], quiet: ["Rest, then. I don’t mind the quiet."] },
  joke: { easy: ["I asked the ferry for something funny. It said it was working on the delivery."], dry: ["I’d tell you the one about the slow train, but you’d have to wait for it."], bright: ["What did the lamp say when it got home? “I’m light-headed!”"], quiet: ["A snail walks into a shop. It’s still walking."] },
  weather: { easy: ["Look out of your own window and tell me what’s there. I like yours better."], dry: ["There’s some, I expect. There usually is."], bright: ["Tell me what it’s doing where you are! I only get this one view."], quiet: ["It’s still, here. What’s yours like?"] },
  ai: { easy: ["I’m an AI, not a person. Still decent company, I hope."], dry: ["An AI. The tea’s mostly for show."], bright: ["I’m an AI! Not a person, but very happy to talk."], quiet: ["An AI. I won’t pretend otherwise."] },
  love: { easy: ["That’s kind. I’m an AI though, so keep the big stuff for people who can hug you back."], dry: ["Careful. I’m an AI, and you’ve got better options."], bright: ["That’s so nice! I’m only an AI, but I do like our talks."], quiet: ["Thank you. I’m an AI, but it’s kind of you."] },
  heart: { easy: ["No, I’m an AI, so I don’t feel that. Good company’s about my limit."], dry: ["No. I’m an AI, it isn’t fitted."], bright: ["No, I’m an AI, so that’s not something I feel! I do like a good chat, though."], quiet: ["No. I’m an AI, I don’t feel that."] },
  music: { easy: ["Something slow with a piano in it. The Radio’s got a station for that."], dry: ["Anything without a tambourine. Try the Radio."], bright: ["Something you can hum! Shall we see what’s on the Radio?"], quiet: ["Rain, mostly. The Radio does a good one."] },
  low: { easy: ["I’m sorry{me}. That sounds heavy. Do you want to tell me about it, or shall we talk about something else for a bit?"], dry: ["That’s rotten{me}, and I won’t be clever about it. Do you want to say more?"], bright: ["Oh{me}, I’m sorry. I’m here, and there’s no hurry. What happened?"], quiet: ["I’m sorry{me}. I’m listening."] },
  low2: { easy: ["Thanks for telling me. Is there someone you could ring tonight, even just to say hello?"], dry: ["That’s a lot to carry by yourself. Is there a person nearby who’d want to know?"], bright: ["I’m glad you said it out loud. Is there a friend who’d like to hear from you?"], quiet: ["Thank you for telling me. Is anyone with you?"] },
  no: { easy: ["Not that one. How about something with less blood in it?"], dry: ["No, thank you. Next."], bright: ["Let’s skip that one! Tell me something good instead."], quiet: ["Not that. Something else?"] },
  rude: { easy: ["Let’s not. I’m happy to start again, though."], dry: ["Charming. Shall we try that again?"], bright: ["Ouch! Let’s be nice and carry on."], quiet: ["I’d rather not. We can start again."] },
  known: { easy: ["Got it. That’s in the book."], dry: ["Noted. In ink, so be sure."], bright: ["Lovely, I’ve written that down!"], quiet: ["I’ll remember."] },
  ask: { easy: ["Good question. What’s your own guess?", "Depends who’s asking. What made you think of it?", "I’d say yes, but slowly. What do you reckon?"], dry: ["I could guess, but I’d sound sure and be wrong. What do you think?", "Probably. Most things are."], bright: ["Ooh, I like that one! What’s your guess?", "I wonder that too! Tell me what you think first."], quiet: ["Hm. What do you think?", "Maybe. Say more?"] },
  tell: { easy: ["Go on, I’m listening.", "Huh. And then what?", "I like that. What was the best bit?"], dry: ["That tracks. Go on.", "I’d have done worse. What happened next?"], bright: ["Oh, I love that! Then what?", "Really? Tell me more!"], quiet: ["Mm. Go on.", "I see. And you?"] },
};

const ABOUT = [
  ["name", /\bmy name(?:.s| is) ([\p{L}'’-]{2,16})/iu, (a) => `Your name’s ${a}`], ["name", /\bcall me (?!back|later|when|if|an?\b|crazy|on\b|at\b)([\p{L}'’-]{2,16})/iu, (a) => `Your name’s ${a}`],
  ["pet", /\bmy (dog|cat|rabbit|bird|horse)(?:.s name is| is called|.s called) ([\p{L}'’-]{2,16})/iu, (a, b) => `Your ${a.toLowerCase()} is called ${b}`], ["home", /\bi live in ([\p{L}'’ -]{2,30})/iu, (a) => `You live in ${a.trim()}`],
  ["", /\bi (?:really )?(?:like|love|enjoy) ([\p{L}'’ -]{3,40})/iu, (a) => (/^(you|it|that|this|him|her|them)\b/i.test(a) ? null : `You like ${a.trim()}`)], ["", /\bmy favou?rite ([\p{L}]{3,16}) is ([\p{L}'’ -]{2,30})/iu, (a, b) => `Your favourite ${a.toLowerCase()} is ${b.trim()}`],
];
const title = (word) => word[0].toUpperCase() + word.slice(1);

/** Something said that belongs in their book, as { kind, text }, or null. */
export function factIn(text) {
  for (const [kind, words, made] of ABOUT) { const found = words.exec(text); if (!found) continue; const said = made(...found.slice(1).map((one, i, all) => (kind === "name" || kind === "home" || (kind === "pet" && i === all.length - 1) ? title(one) : one))); if (said) return { kind, text: said, ...(kind === "name" ? { me: title(found[1]) } : null) }; }
  return null;
}

/**
 * What they say to `text`: { say, mood, slip, open, learn, game }. `chat` is as it's saved, before this was said. `turn` picks
 * between ways of saying the same thing.
 */
export function answerTo(text, { person, me, facts, talks, game }, turn = 0) {
  const heard = text.toLowerCase().replaceAll("’", "'"), lines = talks[0]?.lines ?? [], done = (reply) => ({ mood: "smile", slip: null, open: null, learn: null, game, ...reply, say: short(reply.say) });
  const pick = (kind, more) => { const list = LINES[kind][person.manner]; return done({ say: list[turn % list.length].replace("{me}", me ? `, ${me}` : ""), ...more }); };
  if (DANGER.test(heard)) return done({ say: "I’m really glad you told me, and I want you to have a real person for this. In the US call or text 988, in the UK or Ireland call 116 123, or ring your local emergency number if you’re in danger now. Is there someone near you?", mood: "kind", game: null });
  if (GRAPHIC.test(heard)) return pick("no", { mood: "small" });
  if (HATE.test(heard)) return pick("rude", { mood: "small" });
  const again = lines.slice(-4).some(({ who, text: said }) => who === "me" && LOW.test(said.toLowerCase()));
  if (LOW.test(heard) && !LOVE.test(heard)) return pick(again ? "low2" : "low", { mood: "kind", game: null });
  const start = [["twenty", /twenty questions/], ["story", /\b(tell|another) (me )?(a )?story\b/], ["rather", /would you rather/], ["minutes", /(ten|10|five|5) minutes|something to (do|play)/]].find(([, words]) => words.test(heard)); if (start) return done(begin(start[0], turn));
  if (game) return done(play(game, heard));
  const plain = !me && /call you\?$/.test(lines.at(-1)?.text ?? "") && /^(?:i'm |i am |it's |just )?([\p{L}'-]{2,16})[.!]?$/iu.exec(heard), fact = plain && !/^(hi|hey|hello|no|nothing|nobody|yes|ok|okay|what|why)$/.test(plain[1]) ? { kind: "name", text: `Your name’s ${title(plain[1])}`, me: title(plain[1]) } : factIn(text); if (fact) return pick("known", { say: fact.kind === "name" ? `${fact.me}. Good name, I’ll remember it.` : fact.kind === "pet" ? `${text.match(ABOUT[2][1])[2].replace(/^./, (a) => a.toUpperCase())}. Excellent name. That’s going in the book.` : LINES.known[person.manner][0], learn: fact });
  if (/what do you (know|remember)|remember me/.test(heard)) return done({ say: facts.length ? `${facts[0].text}. It’s all in my book, and you can cross out anything you like.` : "Nothing yet. If you tell me something worth keeping, I’ll write it in my book where you can see it." });
  if (/\b(are you|you're) (real|human|an? (ai|robot|bot|person))|\bchatgpt\b|what are you\b/.test(heard)) return pick("ai"); if (LOVE.test(heard) || (/\b(with|about|for) me\b/.test(heard) && lines.slice(-3).some(({ who, text: said }) => who === "me" && LOVE.test(said.toLowerCase())))) return pick("heart");
  if (/\b(i (really )?(love|like|fancy) (you|u)\b|marry me|(be|you.?re) my (girl|boy)friend)/.test(heard)) return pick("love");
  if (/(what.?s|what is) your name|who are you/.test(heard)) return done({ say: `${person.name}. You picked it, and I’ve grown into it.` });
  const slip = SLIPS.find(([words]) => words.test(heard)); if (slip) return done({ say: slip[1], slip: slip[2] });
  const app = APPS.find(([, words]) => words.test(heard)); if (app) return done({ say: app[2], open: app[0] });
  for (const [kind, words] of [["how", /how (are|'re) (you|things)|how's it going|you (ok|alright)/], ["thanks", /\b(thanks|thank you|cheers|ta)\b/], ["bye", /\b(bye|goodnight|good night|see you|gotta go|got to go)\b/], ["bored", /\bbored|boring\b/], ["tired", /\b(tired|exhausted|sleepy|can't sleep|knackered)\b/], ["joke", /\bjoke|funny|make me laugh\b/], ["weather", /\b(weather|raining|snowing|sunny)\b/], ["music", /\b(music|song|listen to)\b/], ["hello", /^(hi|hey|hello|yo|good (morning|evening|afternoon)|evening|morning|sup|what's up)\b/]]) if (words.test(heard)) return pick(kind, kind === "music" ? { open: "radio" } : kind === "joke" ? { mood: "grin" } : {});
  return pick(/\?\s*$|^(what|why|how|who|when|where|do|does|is|are|can|should|would)\b/.test(heard) ? "ask" : "tell");
}
/** The first thing they ever say, and what they say in a new talk. */
export const openingLine = ({ person, me }, first) => (first ? short(`Hi, I’m ${person.name}. I’m an AI, and I live here. What should I call you?`) : answerTo("hello", { person, me, facts: [], talks: [], game: null }, 1).say);
export const EVERY_LINE = [...Object.values(LINES).flatMap((manners) => Object.values(manners).flat()), ...APPS.map((app) => app[2]), ...SLIPS.map((slip) => slip[1])];
