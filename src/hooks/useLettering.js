import { useEffect, useState } from "react";

/** Whether Sparetime's lettering has arrived, so words can be measured in it. True as well if it never does. */
export function useLettering() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let here = true;
    const done = () => here && setReady(true);
    if (!document.fonts?.load) done();
    else document.fonts.load("750 14px Anybody").then(() => document.fonts.ready).then(done, done);
    return () => {
      here = false;
    };
  }, []);
  return ready;
}
