import { useState } from "react";
import { hasSavedData } from "@/lib/saved-data";

/** Asks before uninstalling. `confirm` holds StoreConfirm's props while the question is open. */
export function useUninstall(program, onUninstall) {
  const [question, setQuestion] = useState(null);

  const ask = () =>
    setQuestion(
      hasSavedData(program.id)
        ? `Uninstall ${program.name}? What you saved in it stays on this device and comes back if you install it again.`
        : `Uninstall ${program.name}? You can install it again at any time.`,
    );
  const close = () => setQuestion(null);

  const confirm = question
    ? {
        label: `Uninstall ${program.name}`,
        question,
        action: "Uninstall",
        onConfirm: () => {
          close();
          onUninstall(program);
        },
        onCancel: () => {
          close();
          // The button comes back once the question closes.
          requestAnimationFrame(() => document.getElementById(`uninstall-${program.id}`)?.focus());
        },
      }
    : null;

  return { ask, confirm };
}
