import { useEffect, useState } from "react";
import { readTestAccess } from "@/lib/test-access";

/** null until checked in the browser, then true or false. Always false in public builds. */
export function useTestAccess() {
  const [access, setAccess] = useState(null);
  useEffect(() => {
    setAccess(readTestAccess());
  }, []);
  return access;
}