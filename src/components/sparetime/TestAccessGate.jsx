import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTestAccess } from "@/hooks/useTestAccess";

/** Renders its children only with development test access; anyone else goes to the desktop. */
export default function TestAccessGate({ children }) {
  const access = useTestAccess();
  const navigate = useNavigate();

  useEffect(() => {
    if (access === false) navigate({ to: "/desktop", replace: true });
  }, [access, navigate]);

  return access === true ? children : null;
}