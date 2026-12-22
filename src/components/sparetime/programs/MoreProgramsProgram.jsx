import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import AccountPanel from "@/components/sparetime/more/AccountPanel";
import CatalogEntry from "@/components/sparetime/more/CatalogEntry";
import OrderBanner from "@/components/sparetime/more/OrderBanner";
import PurchaseDialog from "@/components/sparetime/more/PurchaseDialog";
import { useOwnership } from "@/components/sparetime/OwnershipProvider";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useCredit } from "@/hooks/useCredit";
import { usePurchase } from "@/hooks/usePurchase";
import { PROGRAM_CLASS, PROGRAM_CLASSES } from "@/lib/access-policy";
import { isValidDestination, openedFrom } from "@/lib/program-history";
import { createActivationGuard } from "@/lib/program-activation";
import { isRegisteredProgram } from "@/lib/program-registry";
import { currentEntryReturn, markCurrentEntry, stageReturn, takeReturn } from "@/lib/program-return";
import { COLLECTION_TOTAL_CENTS, PAID_PROGRAMS, SHOW_FREE_PROGRAM_PRICES, findPaidProgram, formatPrice } from "@/lib/paid-catalog";

const BTN =
  "st-hand inline-flex min-h-[2.75rem] items-center justify-center border border-[var(--st-border-strong)] bg-[var(--st-surface)] px-4 text-sm hover:bg-[var(--st-paper-deep)] active:opacity-75";

/** More Programs: the five paid programs, the account, its credit, and purchases. */
export default function MoreProgramsProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const bodyRef = useRef(null);
  const [activate] = useState(createActivationGuard);
  const { status, owns, preview, canAccess, refresh } = useOwnership();
  const credit = useCredit();
  const purchase = usePurchase();
  const { locked } = useSearch({ strict: false });
  const lockedProgram = findPaidProgram(locked);
  const checking = status === "loading";
  const showLocked = lockedProgram && !checking && !canAccess(lockedProgram.id);
  // In the private preview nothing is offered for sale: every program simply opens.
  const remaining = PAID_PROGRAMS.filter((p) => !canAccess(p.id));

  useEffect(() => {
    if (lockedProgram) document.getElementById(`entry-${lockedProgram.id}`)?.scrollIntoView({ block: "nearest" });
  }, [lockedProgram]);

  // Coming back from a program opened here: same scroll position, focus on its Open button.
  useEffect(() => {
    const back = takeReturn("more-programs") ?? currentEntryReturn();
    if (!back) return;
    if (bodyRef.current) bodyRef.current.scrollTop = Number(back.scrollTop) || 0;
    if (typeof back.focus === "string") document.getElementById(back.focus)?.focus({ preventScroll: true });
  }, []);

  const open = (programId, focus) => {
    // The program's entry records this storefront as its origin: Close steps back here.
    const restore = { scrollTop: bodyRef.current?.scrollTop ?? 0, focus };
    const origin = { kind: "program", programId: "more-programs", restore };
    if (!isValidDestination(programId, origin, isRegisteredProgram)) return;
    // One opening per burst of clicks or taps, released even if navigation fails.
    activate(async () => {
      stageReturn("more-programs", restore);
      markCurrentEntry(restore);
      await navigate({ to: "/program/$programId", params: { programId }, state: openedFrom(origin) });
    });
  };

  return (
    <ProgramWindow title="More Programs" bodyRef={bodyRef} onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[60rem] space-y-4">
        {showLocked ? (
          <p role="status" className="rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-surface-2)] p-3 text-sm">
            {status === "error" ? (
              <>Sparetime couldn’t check this account’s access just now.{" "}
                <button type="button" onClick={refresh} className="st-hand underline">Try again</button></>
            ) : SHOW_FREE_PROGRAM_PRICES ? (
              <>{PROGRAM_CLASSES[lockedProgram.id] === PROGRAM_CLASS.PREVIEW ? `${lockedProgram.name}’s full investigation` : lockedProgram.name} requires preview access or ownership. {status === "guest" ? "Sign in below to check your access." : "This account doesn’t have access yet."}</>
            ) : (
              <>{lockedProgram.name} is locked. It opens only on an account that owns it.
              {status === "guest" ? " Sign in below if yours does." : " Unlock it below."}</>
            )}
          </p>
        ) : null}
        <OrderBanner openOrderId={credit.openOrder?.id} onContinue={purchase.start} />
        <AccountPanel balanceCents={credit.balanceCents} onAddCredit={() => purchase.start({ type: "topup" })} />
        <ul className="grid gap-3 window-wide:grid-cols-2">
          {PAID_PROGRAMS.map((program) => (
            <CatalogEntry
              key={program.id}
              program={program}
              owned={owns(program.id)}
              preview={preview}
              checking={checking}
              highlighted={showLocked && lockedProgram.id === program.id}
              onOpen={open}
              onUnlock={(programId) => purchase.start({ type: "program", programId })}
            />
          ))}
        </ul>
        <div className="space-y-2 text-sm text-[var(--st-ink-soft)]">
          {SHOW_FREE_PROGRAM_PRICES ? (
            <p>All five together: free right now (&quot;usually {formatPrice(COLLECTION_TOTAL_CENTS)}&quot;).</p>
          ) : (
            <p>All five together: {formatPrice(COLLECTION_TOTAL_CENTS)}, one time.</p>
          )}
          <p>The 10 free programs never need an account.</p>
          {!SHOW_FREE_PROGRAM_PRICES && !checking && remaining.length > 0 ? (
            <button type="button" onClick={() => purchase.start({ type: "all" })} className={`${BTN} text-[var(--st-ink)]`}>
              {remaining.length === PAID_PROGRAMS.length ? "Unlock all five" : `Unlock all remaining (${remaining.length})`}
            </button>
          ) : null}
        </div>
      </div>
      <PurchaseDialog purchase={purchase} />
    </ProgramWindow>
  );
}