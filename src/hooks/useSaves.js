import { useEffect, useState } from "react";
import { canStore } from "@/lib/storage";

/** Whether this browser keeps anything: null until it has been asked. */
export function useSaves() {
  const [saves, setSaves] = useState(null);
  useEffect(() => setSaves(canStore()), []);
  return saves;
}
