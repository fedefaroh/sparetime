import { PAGES } from "@/lib/internet-pages";
import { readWords } from "@/lib/internet-web";

/** A link to a page here. Dotted once it has been read. */
export function PageLink({ id, web, children, className = "", ...rest }) {
  const go = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    web.go(id);
  };
  return (
    <a href={id === "home" ? "/program/internet" : `/program/internet?page=${id}`} onClick={go} data-been={web.been.includes(id)} className={`st-hand st-web-link ${className}`} {...rest}>
      {children ?? PAGES[id].title}
    </a>
  );
}

/** Words, with any links in them. */
export function Words({ text, web }) {
  return readWords(text).map((part, index) => (part.id ? <PageLink key={index} id={part.id} web={web}>{part.text}</PageLink> : part.text));
}
