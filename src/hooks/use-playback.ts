"use client";

import { PACE, useView } from "@/lib/view";
import { useEffect, useState } from "react";
import type { GameState, LogEntry, PlayerState } from "@/lib/types";

// How long the board stays on each entry. Reading does not depend on it: the
// message box keeps the last lines up.
const PAUSE: Record<string, number> = {
  moved: 330,
  turn_started: 500,
  route_taken: 600,
  passed: 600,
  skipped: 700,
  bid: 900,
  rolled: 1500,
  paid_rent: 2600,
  paid_tax: 2400,
  salary: 1800,
  sent_to_prison: 2600,
  attack: 4500,
  lot_stolen: 4500,
  house_destroyed: 4500,
  robbery_failed: 3800,
  robber_hired: 2800,
};
const USUAL = 1600;
/** Behind the game, everything but the big moments is cut short. */
const HURRIED = 450;
const BIG = new Set(["attack", "lot_stolen", "house_destroyed", "robbery_failed", "robber_hired", "paid_rent"]);

const walks = (e: LogEntry) => e.type === "moved" || e.type === "sent_to_prison";

/**
 * Plays the log of a new state entry by entry. Until it is through, players
 * are shown where they were at that point of the move.
 */
export function usePlayback(state: GameState | undefined, hurry = false, rate = 1) {
  const [{ speed }] = useView();
  const log = state?.state.log ?? [];
  const version = state?.version;
  const [at, setAt] = useState({ version, step: log.length });

  // The first state seen is shown as it is; later ones are played.
  if (version !== at.version) {
    setAt({ version, step: at.version === undefined ? log.length : 0 });
  }
  const step = version === at.version ? at.step : 0;
  const playing = step < log.length;
  const entry = playing ? log[step] : undefined;

  useEffect(() => {
    if (!entry) return;
    const timer = setTimeout(
      () => setAt((a) => ({ ...a, step: a.step + 1 })),
      (hurry && entry.type !== "moved" && !BIG.has(entry.type) ? HURRIED : (PAUSE[entry.type] ?? USUAL)) * (PACE[speed] / rate),
    );
    return () => clearTimeout(timer);
  }, [entry, hurry, speed, rate]);

  let players: PlayerState[] = state?.state.players ?? [];
  if (playing) {
    players = players.map((p) => {
      const steps = log.map((e, i) => ({ e, i })).filter(({ e }) => walks(e) && e.player === p.id);
      if (!steps.length) return p;
      const done = steps.filter(({ i }) => i <= step);
      const position = done.at(-1)?.e.to ?? steps[0].e.from ?? p.position;
      const arrested = steps.some(({ e, i }) => e.type === "sent_to_prison" && i > step);
      return {
        ...p,
        position,
        statuses: arrested ? (p.statuses ?? []).filter((s) => s.name !== "prison") : p.statuses,
      };
    });
  }

  // The camera stays with whoever is still walking, even if the turn has passed.
  const walk = playing ? log.slice(step).find(walks) : undefined;
  const mover = walk ? players.findIndex((p) => p.id === walk.player) : -1;

  // The dice stay until the next throw.
  const thrown = log.slice(0, step + 1).find((e) => e.type === "rolled");
  return {
    players,
    entry,
    playing,
    mover: mover < 0 ? undefined : mover,
    roll: thrown?.dice && version !== undefined ? { key: version, values: thrown.dice } : undefined,
  };
}
