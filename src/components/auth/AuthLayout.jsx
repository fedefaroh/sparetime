import { useCallback } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import Room from "@/components/sparetime/room/Room";
import { createAccount, planAccount } from "@/lib/account-room";
import { safeReturnTo } from "@/lib/authReturnTo";

/** The room every account page is in (account-room.js). What's asked is on the boards of its open drawer, and the way back is in the beam. */
export function AccountRoom({ heading = "Account", onStep, children }) {
  const navigate = useNavigate();
  const router = useRouter();
  const { name } = usePreferences();
  const draw = useCallback((plan, part) => createAccount(plan, part, { name }), [name]);
  const leave = () => {
    const back = safeReturnTo();
    if (back === "/") navigate({ to: "/desktop" });
    else router.history.push(back);
  };
  return (
    <main className="h-[100dvh]">
      <Room programId="settings" title="Account" heading={heading} goesTo="Sparetime" planOf={planAccount} draw={draw} shrinks onStep={onStep} onClose={leave}>
        {({ plan, place }) => (
          // Escape leaves a room, but never with a form half filled in.
          <div className="st-planks st-account" style={place(plan.pane)} onKeyDown={(event) => { if (event.key === "Escape") event.stopPropagation(); }}>{children}</div>
        )}
      </Room>
    </main>
  );
}

// Visual only: every flow, redirect and check lives in the pages.
export function AuthLayout({ title, subtitle, footer, children, onStep }) {
  return (
    <AccountRoom heading={typeof title === "string" ? title : "Account"} onStep={onStep}>
      <div>
        <h2>{title}</h2>
        {subtitle && <p className="st-account-lead">{subtitle}</p>}
      </div>
      <div>{children}</div>
      {footer && <p>{footer}</p>}
    </AccountRoom>
  );
}
