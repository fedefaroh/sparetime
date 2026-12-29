import { useState } from "react";
import { hasSavedData } from "@/lib/saved-data";

/** Asks before deleting an app. What was saved in it always stays. `confirm` holds StoreConfirm's props while the question is open. */
export function useUninstall(program, onUninstall) {
  const [question, setQuestion] = useState(null);

  const ask = () =>
    setQuestion(
      hasSavedData(program.id)
        ? `Delete ${program.name}? What you saved in it stays on this device, and it’ll be there if you download it again.`
        : `Delete ${program.name}? You can download it again whenever you like.`,
    );
  const close = () => setQuestion(null);

  const confirm = question
    ? {
        label: `Delete ${program.name}`,
        question,
        action: "Delete",
        onConfirm: () => {
          close();
          onUninstall(program);
        },
        onCancel: () => {
          close();
          // The button comes back once the question closes.
          requestAnimationFrame(() => document.getElementById(`delete-${program.id}`)?.focus());
        },
      }
    : null;

  return { ask, confirm };
}
