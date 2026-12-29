import { useState } from "react";
import Drivers from "@/components/sparetime/nightdrive/Drivers";
import Ready from "@/components/sparetime/nightdrive/Ready";
import RoadGrid from "@/components/sparetime/nightdrive/RoadGrid";
import { SkyChoices } from "@/components/sparetime/nightdrive/SkyChoices";
import { namesProblem } from "@/lib/night-drive-friends";
import { findRoad } from "@/lib/night-drive-roads";
import { skyName } from "@/lib/night-drive-sky";

/** Taking turns on one device. Nothing leads here while WITH_FRIENDS (`night-drive-friends.js`) is off. */
export default function WithFriends({ drives, onChange, onBack, onDrive }) {
  const { road, time, weather, players, rounds } = drives;
  const [open, setOpen] = useState("drivers");
  const [{ car }] = players;
  const problem = namesProblem(players);
  const cells = [["drivers", "Drivers", players.map(({ name }) => name.trim()).filter(Boolean).join(", ") || "Nobody yet"], ["road", "Road", findRoad(road).name], ["sky", "Sky", skyName(time, weather)]];
  return (
    <Ready id="friends" title="With Friends" says="You take turns on this device" set={{ car, road, time, weather }} picture={{ car, road, time, weather }} cells={cells} open={open} onOpen={setOpen} blocked={Boolean(problem)} onBack={onBack} onDrive={onDrive}>
      {open === "drivers" ? <Drivers players={players} rounds={rounds} problem={problem} onPlayers={(next) => onChange({ players: next })} onRounds={(next) => onChange({ rounds: next })} /> : null}
      {open === "road" ? <RoadGrid drives={drives} car={car} onChange={(id) => onChange({ road: id })} /> : null}
      {open === "sky" ? <SkyChoices time={time} weather={weather} onChange={onChange} /> : null}
    </Ready>
  );
}
