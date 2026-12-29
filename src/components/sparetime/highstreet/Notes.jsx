import { Cloth } from "@/components/sparetime/highstreet/Purses";
import { FLOOR, PLACES, charge, isLast, priceOf } from "@/lib/high-street-rules";
import { BRIEFLY, cap, who } from "@/lib/high-street-talk";

const DONE_UP = ["", ", done up once", ", done up twice", ", done up three times"];
const BOTH = [
  ["Roll, then choose.", "Walk one dice, the other, or both. You see what’s waiting before you go."],
  ["One job a turn.", "Open the shop you’re at, do up one you already have, or make an offer."],
  ["Shops next door to each other charge half as much again,", "for each neighbour that’s yours too."],
  ["At somebody else’s shop you can offer to buy it.", "The price is a quarter more than they’ve put into it. They can say no once a day, and one that’s been done up three times is never for sale."],
  ["There are two streets, with the railway between them.", "Passing either end of town, the clock or the bus stop, pays you £10 and what’s in all your tills."],
  ["The crossing holds you up.", "Stop there and you miss your next turn, once. Then the gates go up by themselves."],
  ["Station Road has places of its own.", "The letting office opens any empty shop, the market pays for every shop you have, the station sends a trainful to your best one, and the noticeboard could be anything."],
];
const RULES = {
  nine: [
    ...BOTH,
    ["If you can’t pay, it goes on the slate.", "Nobody’s ever turned out. You just can’t buy until it’s cleared."],
    ["At nine, count up:", "your money, and what each shop cost to open. What you spent doing them up has gone."],
  ],
  last: [
    ...BOTH,
    ["From Tuesday there are rates to pay", "each time you pass either end of town, and they keep going up. The board on the tower says how much."],
    ["End a turn with nothing and you’ve one more to put it right.", "Still nothing at the end of that, and you’re out. If somebody pays you in between, you’re all right again."],
    [`£${-FLOOR} on the slate and you’re out at once.`, "Shops that were yours are to let again, for anybody."],
    ["It’s over when there’s one of you left,", "however many days that takes."],
  ],
};

/** Below the street: how it goes, and every shop in words. */
export default function Notes({ g, mode = isLast(g) ? "last" : "nine", onHow, onPlace }) {
  return (
    <div className="st-street-notes">
      <section aria-labelledby="st-street-rules">
        <h3 id="st-street-rules">How it goes</h3>
        <ul>{RULES[mode].map(([first, rest]) => <li key={first}><b className="font-semibold">{first}</b> {rest}</li>)}</ul>
        <button type="button" onClick={onHow} className="st-hand st-button mt-3">See it in pictures</button>
      </section>
      {g ? (
        <section aria-labelledby="st-street-shops">
          <h3 id="st-street-shops">Every place</h3>
          <ol className="st-street-shops">
            {PLACES.map(({ id, name, keeper, shop }, at) => {
              const { owner, level } = g.shops[id] ?? { owner: null };
              return (
                <li key={id}>
                  {owner === null ? <span /> : <Cloth seat={owner} />}
                  <button type="button" onClick={() => onPlace(at)} className="st-hand">{cap(name)}{keeper ? `, ${keeper}` : ""}</button>
                  <span>{!shop ? BRIEFLY[id] : owner === null ? `to let, £${priceOf(g, id)}` : `${who(g, owner)}, charges £${charge(g, id)}${DONE_UP[level]}`}</span>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
