import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import MothlightGame from "@/components/sparetime/mothlight/MothlightGame";
import { useTestAccess } from "@/hooks/useTestAccess";

/** Mothlight is behind development test access for now; anyone else goes to the desktop. */
export default function MothlightProgram() {
  const access = useTestAccess();
  const navigate = useNavigate();

  useEffect(() => {
    if (access === false) navigate({ to: "/desktop", replace: true });
  }, [access, navigate]);

  return access === true ? <MothlightGame /> : null;
}