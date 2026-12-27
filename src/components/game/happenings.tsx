"use client";

// The log of everything since the start.
import { DragHandle } from "@/components/ui/drag-handle";
import { useStored } from "@/lib/sizes";
import { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { eventIcon, moneyFlow } from "@/lib/events";
import { describe } from "@/lib/log";
import type { GameState, LogEntry } from "@/lib/types";
import { Icon } from "@/three/ui/icon";

export type Names = {
  player: (id: string) => string;
  field: (id: string) => string;
  color: (id: string) => string;
};

const text = (e: LogEntry, n: Names) => describe(e, n.player, n.field);

/** The amount as it matters to the player who acted. */
function Amount({ entry }: { entry: LogEntry }) {
  const flow = moneyFlow(entry);
  if (!flow) return null;
  const gain = flow.to === entry.player;
  return (
    <span className={`ml-auto shrink-0 font-bold tabular-nums ${gain ? "text-emerald-500" : "text-red-500"}`}>
      {gain ? "+" : "−"}
      {flow.amount}
    </span>
  );
}

function Line({ entry, names }: { entry: LogEntry; names: Names }) {
  return (
    <span className="flex w-full items-center gap-1.5 border-l-2 pl-1.5 leading-5" style={{ borderColor: names.color(entry.player) }}>
      <Icon name={eventIcon(entry)} size={16} />
      <span className="min-w-0 flex-1">{text(entry, names)}</span>
      <Amount entry={entry} />
    </span>
  );
}

/** Everything that has happened, newest first. */
export function ActionLog({
  gameId,
  state,
  playing,
  names,
}: {
  gameId: string;
  state: GameState;
  playing: boolean;
  names: Names;
}) {
  const [height, setHeight] = useStored("monopoly.log");
  const list = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState(true);
  const [history, setHistory] = useState<GameState[]>([]);
  const { version } = state;

  useEffect(() => {
    let stale = false;
    // The last list stays up if this fails or is still loading.
    api<GameState[]>(`/games/${gameId}/replay`).then(
      (all) => !stale && setHistory(all),
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [gameId, version]);

  // The move being shown joins the log once it is through.
  const states = [...history.filter((s) => s.version < version), ...(playing ? [] : [state])];
  const lines = states
    .flatMap((s) => (s.state.log ?? []).map((entry, i) => ({ entry, turn: s.state.turn, key: `${s.version}.${i}` })))
    .filter(({ entry }) => entry.type !== "moved" && entry.type !== "turn_started" && text(entry, names))
    .reverse();

  return (
    <section aria-label="Game log" className="flex shrink-0 flex-col rounded-xl border bg-card text-xs">
      <button type="button" aria-expanded={open} className="flex items-center gap-2 px-2 py-1 font-semibold" onClick={() => setOpen(!open)}>
        <Icon name="hourglass" size={18} />
        Log
        <span className="ml-auto text-muted-foreground">{open ? "Hide" : `Show ${lines.length}`}</span>
      </button>
      {open && (
        <DragHandle
          axis="y"
          label="Height of the log"
          size={() => list.current!.offsetHeight}
          min={60}
          max={600}
          onResize={(n) => setHeight(n === null ? null : String(n))}
        />
      )}
      {open && (
        <ol ref={list} tabIndex={0} style={height ? { height: `${height}px` } : undefined} className="flex h-36 flex-col gap-0.5 overflow-y-auto border-t p-1.5">
          {!lines.length && <li className="text-muted-foreground">Nothing has happened yet.</li>}
          {lines.map(({ entry, turn, key }, i) => (
            <li key={key} className="flex flex-col gap-0.5">
              {turn !== lines[i - 1]?.turn && <span className="font-semibold text-muted-foreground">Turn {turn}</span>}
              <Line entry={entry} names={names} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
