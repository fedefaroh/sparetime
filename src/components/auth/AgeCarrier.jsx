import { useState } from "react";
import { useAgeStanding } from "@/hooks/useAgeStanding";
import { isCarried } from "@/lib/age";

/** Passing the age question on the way to a new account is put on that account, wherever signing in lands. */
export default function AgeCarrier() {
  const [carried] = useState(isCarried);
  useAgeStanding(carried);
  return null;
}
