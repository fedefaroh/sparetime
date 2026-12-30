/** A page of plain words in short parts: the house rules, or what Bulletin keeps. */
export default function Sheet({ title, lead, parts, children }) {
  return (
    <section aria-labelledby="sheet-title" className="space-y-4">
      <h3 id="sheet-title" className="font-display text-[1.5rem] leading-tight">{title}</h3>
      <p className="text-[16px] leading-relaxed">{lead}</p>
      <dl className="space-y-4">
        {parts.map(([name, words]) => (
          <div key={name}>
            <dt className="text-[16px] font-semibold">{name}</dt>
            <dd className="mt-0.5 text-[16px] leading-relaxed">{words}</dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  );
}
