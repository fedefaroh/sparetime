import { markWords } from "@/lib/bulletin";

/** Text with what was looked for marked in it. */
export default function Marked({ text, words = [] }) {
  return markWords(text, words).map((part, index) => (part.hit ? <mark key={index} className="st-found">{part.text}</mark> : part.text));
}
