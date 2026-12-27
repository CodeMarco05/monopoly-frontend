"use client";

// Telling what happens: a big message while a move is shown, a recap after it,
// and a log of everything since the start.
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { eventIcon, meaning, moneyFlow } from "@/lib/events";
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

/** How long the lines stay after the last thing happened. */
const LINGER = 12000;
/** How many lines the box holds; the log has all of them. */
const LINES = 6;

/** The last few things that happened, the newest explained. */
export function Announcement({
  current,
  playing,
  names,
}: {
  /** The entry being shown right now. */
  current?: LogEntry;
  playing: boolean;
  names: Names;
}) {
  // Lines outlast their animation, and the next move, so they can be read.
  const [feed, setFeed] = useState<{ entry: LogEntry; id: number }[]>([]);
  if (current && current.type !== "moved" && text(current, names) && feed.at(-1)?.entry !== current) {
    setFeed([...feed, { entry: current, id: (feed.at(-1)?.id ?? 0) + 1 }].slice(-LINES));
  }

  useEffect(() => {
    if (playing || !feed.length) return;
    const timer = setTimeout(() => setFeed([]), LINGER);
    return () => clearTimeout(timer);
  }, [playing, feed]);

  if (!feed.length) return null;
  const newest = feed[feed.length - 1].entry;
  return (
    <div className="pointer-events-none absolute top-14 right-2 left-2 z-20 flex justify-start">
      <div role="status" className="pointer-events-auto flex w-[min(18rem,100%)] flex-col gap-0.5 rounded-lg border bg-popover px-2 py-1.5 text-xs shadow-lg">
        <div className="flex items-center">
          <p className="font-semibold">What just happened</p>
          {!playing && (
            <Button size="xs" variant="ghost" className="ml-auto h-5" onClick={() => setFeed([])}>
              OK
            </Button>
          )}
        </div>
        <ul className="flex flex-col gap-0.5">
          {feed.map(({ entry, id }, i) => (
            <li key={id} className={i === feed.length - 1 ? "font-semibold" : "opacity-70"}>
              <Line entry={entry} names={names} />
            </li>
          ))}
        </ul>
        {meaning(newest) && <p className="text-muted-foreground">{meaning(newest)}</p>}
      </div>
    </div>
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
        <ol tabIndex={0} className="flex h-36 flex-col gap-0.5 overflow-y-auto border-t p-1.5">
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
