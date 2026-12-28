import { Cloth } from "@/components/sparetime/highstreet/Purses";
import { PLACES, charge, priceOf } from "@/lib/high-street-rules";
import { cap, who } from "@/lib/high-street-talk";

const DONE_UP = ["", ", done up once", ", done up twice", ", done up three times"];
const RULES = [
  ["Roll, then choose.", "Walk one dice, the other, or both. You see what’s waiting before you go."],
  ["One job a turn.", "Open the shop you’re at, or do up one you already have."],
  ["Shops next door to each other charge half as much again,", "for each neighbour that’s yours too."],
  ["Passing the clock pays you", "£10, and what’s in all your tills."],
  ["If you can’t pay, it goes on the slate.", "Nobody’s ever turned out. You just can’t buy until it’s cleared."],
  ["At nine, count up:", "your money, and what each shop cost to open. What you spent doing them up has gone."],
];

/** Below the street: how it goes, and every shop in words. */
export default function Notes({ g }) {
  return (
    <div className="st-street-notes">
      <section aria-labelledby="st-street-rules">
        <h3 id="st-street-rules">How it goes</h3>
        <ul>{RULES.map(([first, rest]) => <li key={first}><b className="font-semibold">{first}</b> {rest}</li>)}</ul>
      </section>
      {g ? (
        <section aria-labelledby="st-street-shops">
          <h3 id="st-street-shops">Every shop</h3>
          <ol className="st-street-shops">
            {PLACES.filter((place) => place.shop).map(({ id, name, keeper }) => {
              const { owner, level } = g.shops[id];
              return (
                <li key={id}>
                  {owner === null ? <span /> : <Cloth seat={owner} />}
                  <span>{cap(name)}, {keeper}</span>
                  <span>{owner === null ? `to let, £${priceOf(g, id)}` : `${who(g, owner)}, charges £${charge(g, id)}${DONE_UP[level]}`}</span>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
