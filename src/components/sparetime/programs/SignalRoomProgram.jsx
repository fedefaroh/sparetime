import { useEffect, useState } from "react";
import { useHydrated, useNavigate, useRouter } from "@tanstack/react-router";
import ProgramWindow from "@/components/sparetime/ProgramWindow";
import DeskPanel from "@/components/sparetime/signalroom/DeskPanel";
import DeskScene from "@/components/sparetime/signalroom/DeskScene";
import Investigation from "@/components/sparetime/signalroom/Investigation";
import OperatorNote from "@/components/sparetime/signalroom/OperatorNote";
import StationLog, { countEntries } from "@/components/sparetime/signalroom/StationLog";
import Transcript from "@/components/sparetime/signalroom/Transcript";
import { useCloseProgram } from "@/hooks/useCloseProgram";
import { useSignalDesk } from "@/hooks/useSignalDesk";
import { pianoAt } from "@/lib/signal-room-script";
import { openedFrom, originOf } from "@/lib/program-history";
import { useProgramAccess } from "@/hooks/useProgramAccess";
import { createActivationGuard } from "@/lib/program-activation";

/**
 * Signal Room. The free transmission is open to guests and ends at its log
 * entry. The full investigation needs access on the account, checked by the server.
 * Opened from The Third Channel it can go straight back to that article.
 */
export default function SignalRoomProgram() {
  const closeProgram = useCloseProgram();
  const navigate = useNavigate();
  const desk = useSignalDesk();
  const router = useRouter();
  const [activate] = useState(createActivationGuard);
  // Opened from The Third Channel: read from this entry's history origin after
  // mount, so it survives refresh and matches the server render first.
  // On in-app navigation (already hydrated) it is known on the first render,
  // so the back button does not pop in a frame later (A03-W2-F06).
  const hydrated = useHydrated();
  const readFromArticle = () =>
    originOf(router.state.location.state, (id) => id === "internet")?.programId === "internet";
  const [fromArticle, setFromArticle] = useState(() => hydrated && readFromArticle());
  useEffect(() => {
    setFromArticle(originOf(router.state.location.state, (id) => id === "internet")?.programId === "internet");
  }, [router]);
  const access = useProgramAccess();
  const canInvestigate = !access.checking && access.canOpen("signal-room");
  const [investigating, setInvestigating] = useState(false);

  // From the article, going back is Close itself (the article is the previous
  // entry). Otherwise the archive replaces this entry and keeps its origin.
  const toArchive = () =>
    fromArticle
      ? closeProgram()
      : navigate({ to: "/program/$programId", params: { programId: "internet" }, replace: true, state: true });
  // One opening per burst of clicks or taps, released even if navigation fails.
  const openMore = () =>
    activate(() =>
      navigate({
        to: "/program/$programId",
        params: { programId: "more-programs" },
        search: { locked: "signal-room" },
        state: openedFrom({ kind: "program", programId: "signal-room" }),
      }),
    );
  const switchMode = (next) => {
    desk.stop();
    setInvestigating(next);
  };

  const entries = countEntries(desk.revealed);

  return (
    <ProgramWindow title="Signal Room" onClose={closeProgram}>
      <div className="mx-auto w-full max-w-[60rem] space-y-4">
        {fromArticle ? (
          <button type="button" onClick={toArchive} className="st-hand st-button">
            &larr; Back to The Third Channel
          </button>
        ) : null}
        {investigating && canInvestigate ? (
          <Investigation
            desk={desk}
            archiveLabel={fromArticle ? "Back to The Third Channel" : "Back to the archive"}
            onLeave={() => switchMode(false)}
            onArchive={toArchive}
            onDesktop={closeProgram}
          />
        ) : (
          <div className="grid gap-4 window-wide:grid-cols-2 window-wide:items-start">
            <div className="space-y-3">
              <DeskScene
                desk={desk}
                piano={desk.playing && pianoAt(desk.position)}
                entries={entries}
                minutes={11 * 60 + 57 + desk.position / 60}
                level={desk.playing ? desk.level : undefined}
              />
              <DeskPanel desk={desk} />
              <div className="flex flex-wrap items-start gap-2">
                <OperatorNote />
                {canInvestigate ? (
                  <button type="button" onClick={() => switchMode(true)} className="st-hand st-button">
                    Full investigation
                  </button>
                ) : (
                  <button type="button" onClick={openMore} className="st-hand st-button">
                    Full investigation: App Store
                  </button>
                )}
              </div>
            </div>
            <div className="space-y-4">
              <Transcript
                channel={desk.channel}
                revealed={desk.revealed}
                position={desk.position}
                reach={desk.reach}
                playing={desk.playing}
                onWind={desk.windTo}
              />
              <StationLog revealed={desk.revealed} reached={desk.reached} onReplay={desk.replayTransmission} onArchive={toArchive} />
            </div>
          </div>
        )}
      </div>
    </ProgramWindow>
  );
}
