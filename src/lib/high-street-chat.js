// What the shopkeepers say when they're spoken to: first something about how things stand, and then whatever's on their mind.
import { KEEPERS, PLACE_WORDS } from "./high-street-words.js";
import { PLACES } from "./high-street-rules.js";

export const CHAT = {
  Sid: ["I do requests. I don’t do quiet.", "Captain Wen’s parrot came in for a trim. It asked for a refund as well."],
  Hal: ["You can tell a lot about a street by its bees. This one’s got manners.", "Don’t swat. Introduce yourself."],
  Jack: ["Everything’s mendable. Some of it’s just very small.", "I lent somebody the long ladder. I’d like to say who, but I’m up a short one."],
  Otto: ["The secret’s butter. The other secret’s more butter.", "The twins have eaten the display again. I put it out for them, really."],
  Ines: ["There’s a parcel here from 1962. I’m nearly sure whose it is.", "People don’t write enough. Except to complain, and they do it beautifully."],
  Tomas: ["If it crackles, that’s weather. If it whistles, that’s me.", "I’ve got every station but the one you want. That’s how they work."],
  Nell: ["Cows know when it’s Sunday. I’ve never told them.", "The blue one isn’t off. That one’s off. I’ll move it."],
  Odile: ["A hat is a small roof with opinions.", "Colonel Lunn has bought the same cap nine times. I admire it."],
  Ottoline: ["That’s not dust, that’s how you know it’s old.", "Somebody left one glove. I’ve priced it as half a pair."],
  Felix: ["If you see my ladder, tell it I’m on the top shelf.", "I’ve read the end of everything. It’s mostly people going home."],
  Ida: ["Have you had any water today? I thought not.", "I can mix you something for it. I won’t say what’s in it."],
  Vera: ["I can hear one of them losing time. It’s in this room, and it knows.", "Nine o’clock is when it says nine. Not when the bus gets here."],
  Rosa: ["That table’s for people who are only stopping a minute. They’ve been there since ten.", "Leo’s learning to carry three plates. We’ve two left."],
  Clare: ["If you listen you can hear next week’s film being wound on.", "People whisper in here even when it’s shut. I like that."],
  Nora: ["It’s a good drying day. You can tell by how fast that one’s leaving.", "I’ve never lost a shirt. I’ve only met a few I’d no home for."],
  Una: ["It’s only knots, when you think about it. Knots with a plan.", "I counted those stitches twice. I got two very good answers."],
  Wen: ["He was a ship’s parrot. He still calls everybody below decks.", "You can’t beat a chip on a wall in the wind."],
  Sam: ["Listen to that. That’s a wheel with nothing wrong with it.", "Going down’s free. I only charge for up."],
  Ada: ["That one’s asleep. Do keep your voice down.", "I don’t have favourites. The fern does."],
  Edie: ["The mint ones are for thinking. The toffees are for not talking.", "I weigh them properly at Christmas. Everybody hates it."],
  Dot: ["The tortoise went for a walk on Monday. We’re very proud.", "They all look better when you’ve said good morning."],
  Ivor: ["Nobody’s ever too old for the train set. I’ve checked.", "I had that yo-yo off your mayor. He may have it back when he says sorry."],
  Rowan: ["I know everybody by their heels.", "You walk like somebody with somewhere to be. It’s very hard on a sole."],
  Greta: ["Everyone says loose. Nobody means loose.", "That is a pin. Stand still, and it will remain a pin."],
  Theo: ["The best picture I ever took was of the lens cap.", "Come back at four. The light’s kind at four."],
  Dora: ["It’s never the piano. It’s the third finger, it’s always the third finger.", "The wind plays that window, when it’s from the west. It’s not bad."],
  Bram: ["The late one shakes the glasses. You get so you miss it.", "There’s a room with no view. I give it to people who’d like a lie-in."],
  Peg: ["Everything here’s home-made. Some of it was even made at my home.", "Sit on that side. The other side’s been painted, or it’s about to be."],
  Abel: ["Hold tight. That’s advice for the bus, but it does for most things.", "I’ve never been late. I’ve been early for the next one."],
  Tam: ["You can feel it in the rail before you hear it. Put your hand there. Not there.", "Eleven levers. Ten of them do something."],
  Tom: ["That key’s for a shop that isn’t there any more. I keep it in case.", "They all look the same till you’ve had the wrong one in the lock."],
  Hugh: ["One drawing pin per notice. We are not made of drawing pins.", "I took down the one about taking down notices."],
  Eli: ["They’re not wonky, they’re local.", "Sow it, water it, and then don’t stare at it."],
  Lou: ["The seven-fifteen’s on time. It’s the twelve o’clock I worry about.", "Lost property’s two umbrellas and a tuba. Nobody’s come about the tuba."],
};
/** Who keeps the place at `at`, if anybody does. */
export const keeperAt = (at) => { const { id, shop, keeper } = PLACES[at]; return shop ? keeper : PLACE_WORDS[id][0]; };
/** The `n`th thing they'd say there, going round. `owner` is null when it's to let, and `yours` when the person asking has it. */
export function chatAt(at, n, { owner = null, yours = false } = {}) {
  const { id, shop } = PLACES[at], name = keeperAt(at);
  if (!name) return null;
  const first = !shop ? [PLACE_WORDS[id][1]] : owner === null ? [KEEPERS[name].empty] : yours ? [KEEPERS[name].yours] : [], lines = [...first, ...CHAT[name]];
  return { name, says: lines[n % lines.length] };
}
