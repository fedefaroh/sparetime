// Export helpers: a safe filename and a UTF-8 .txt download.

export function noteFilename(title) {
  const cleaned = (title ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+|\.+$/g, "")
    .trim()
    .slice(0, 80)
    .trim();
  return `${cleaned || "Untitled"}.txt`;
}

// Title on the first line when there is one, then a blank line and the body.
export function noteText(note) {
  return note.title.trim() ? `${note.title}\n\n${note.body}` : note.body;
}

export function downloadText(filename, text, type = "text/plain") {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Every page of a journal in one file, in the order they're given. */
export function exportPages(name, notes) {
  downloadText(noteFilename(name), [name, ...notes.map(noteText)].join("\n\n* * *\n\n"));
}

export function exportNote(note) {
  downloadText(noteFilename(note.title), noteText(note));
}