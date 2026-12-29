import WholePicture from "@/components/sparetime/home/WholePicture";
import { findAppStoreProgram } from "@/lib/app-catalog";
import { isProgramListed } from "@/lib/availability";

/** One or two other apps that suit this one, each with its picture and the reason. Choosing one opens its page. */
export default function StoreGoesWith({ program, onShow }) {
  const others = Object.entries(program.goesWith)
    .filter(([id]) => isProgramListed(id))
    .map(([id, reason]) => ({ ...findAppStoreProgram(id), reason }));
  if (!others.length) return null;
  return (
    <section aria-labelledby="store-app-with">
      <h3 id="store-app-with">Goes well with</h3>
      <ul>
        {others.map((program) => (
          <li key={program.id}>
            <button type="button" onClick={() => onShow(program.id)} className="st-hand st-shop-with">
              <span><WholePicture program={program} width={40} /></span>
              <span className="min-w-0 flex-1"><b>{program.name}</b>{program.reason}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
