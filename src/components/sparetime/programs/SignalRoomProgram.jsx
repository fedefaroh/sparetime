import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import DeskPanel from "@/components/sparetime/signalroom/DeskPanel";
import Investigation from "@/components/sparetime/signalroom/Investigation";
import OperatorNote from "@/components/sparetime/signalroom/OperatorNote";
import StationLog from "@/components/sparetime/signalroom/StationLog";
import Transcript from "@/components/sparetime/signalroom/Transcript";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useSignalDesk } from "@/hooks/useSignalDesk";
import { peekInternetReturn } from "@/lib/internet-return";
import { readTestAccess } from "@/lib/signal-access";

const BUTTON =
  "st-hand inline-flex min-h-[2.75rem] items-center border border-[var(--st-ink)] bg-[var(--st-surface)] px-3 text-sm hover:bg-[var(--st-paper-deep)] active:translate-y-px";

/**
 * Signal Room. The free transmission is open to guests and ends at its log
 * entry. The full investigation is behind development test access for now.
 * Opened from The Third Channel it can go straight back to that article.
 */
export default function SignalRoomProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const desk = useSignalDesk();
  const [fromArticle] = useState(() => Boolean(peekInternetReturn()));
  const [testAccess, setTestAccess] = useState(false);
  const [investigating, setInvestigating] = useState(false);

  useEffect(() => {
    setTestAccess(readTestAccess());
  }, []);

  const toArchive = () =>
    navigate({ to: "/program/$programId", params: { programId: "internet" }, replace: true });
  const switchMode = (next) => {
    desk.stop();
    setInvestigating(next);
  };

  return (
    <ProgramWindow title="Signal Room" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[44rem] space-y-4">
        {fromArticle ? (
          <button type="button" onClick={toArchive} className={BUTTON}>
            &larr; Back to The Third Channel
          </button>
        ) : null}
        {investigating ? (
          <Investigation
            desk={desk}
            archiveLabel={fromArticle ? "Back to The Third Channel" : "Back to the archive"}
            onLeave={() => switchMode(false)}
            onArchive={toArchive}
            onDesktop={closeProgram}
          />
        ) : (
          <div className="grid gap-4 landscape:grid-cols-2 landscape:items-start">
            <div className="space-y-3">
              <DeskPanel desk={desk} />
              <OperatorNote />
              {testAccess ? (
                <button type="button" onClick={() => switchMode(true)} className={BUTTON}>
                  Full investigation (test access)
                </button>
              ) : null}
            </div>
            <div className="space-y-4">
              <Transcript channel={desk.channel} revealed={desk.revealed} />
              {desk.reached ? <StationLog onReplay={desk.replayTransmission} onArchive={toArchive} /> : null}
            </div>
          </div>
        )}
      </div>
    </ProgramWindow>
  );
}