import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import Entrance from "@/components/sparetime/Entrance";
import { usePreferences } from "@/components/sparetime/PreferencesProvider";
import { useSparetime } from "@/components/sparetime/SparetimeProvider";
import { createEntranceTransition } from "@/lib/entrance-transition";
import { APP_STORE_PROGRAMS } from "@/lib/app-catalog";
import { comeInSound, wakeSound } from "@/lib/system-sounds";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sparetime" },
      { name: "description", content: "A quiet little computer for spare moments." },
    ],
  }),
  component: EntranceRoute,
});

// `/` always shows the entrance. A saved entry flag never skips it; the visitor
// enters with one activation, which adds one history entry so Back returns here.
// The press runs the entrance sequence; leaving mid-sequence cancels it.
function EntranceRoute() {
  const { entered, enter, rememberEntry, reduceMotion } = useSparetime();
  const { name } = usePreferences();
  const returning = entered === true;
  const navigate = useNavigate();
  const router = useRouter();
  const [phase, setPhase] = useState("idle");
  const [head, setHead] = useState(0);
  const transitionRef = useRef(null);

  useEffect(() => () => transitionRef.current?.cancel(), []);

  // Home is fetched while they're looking at the window, so pressing the key only has to open it.
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined;
    const timer = setTimeout(() => {
      router.preloadRoute({ to: "/desktop" })?.catch?.(() => {}); // pressing the key tries again
      for (const src of ["/home/things.png", ...APP_STORE_PROGRAMS.map(({ icon }) => icon)]) if (src) new Image().src = src;
    }, 250);
    return () => clearTimeout(timer);
  }, [router]);

  const handleEnter = () => {
    if (transitionRef.current) return;
    wakeSound(); // this press is what lets the browser play the notes
    comeInSound();
    transitionRef.current = createEntranceTransition({
      reduceMotion,
      preload: () => router.preloadRoute({ to: "/desktop" }),
      onPhase: setPhase,
      onStep: setHead,
      onEnter: () => {
        rememberEntry(returning);
        enter();
        navigate({ to: "/desktop" });
      },
    });
    transitionRef.current.start();
  };

  return <Entrance onEnter={handleEnter} phase={phase} head={head} reduceMotion={reduceMotion} returning={returning} name={name} />;
}