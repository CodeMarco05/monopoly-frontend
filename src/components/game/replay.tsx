"use client";

import { describe } from "@/lib/log";
import { usePlayback } from "@/hooks/use-playback";
import { useEffect, useState } from "react";
import { ErrorText } from "@/components/layout/error-text";
import { Board3D, hasWebGL } from "@/three/board/board-3d";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import type { GamePlayer, GameState, MapDefinition } from "@/lib/types";
import { Board, SEAT_COLORS } from "./board";
import { ScoreChart } from "./ranking";

/** Steps through every state of a game. */
export function Replay({ gameId, members, meId }: { gameId: string; members: GamePlayer[]; meId: string }) {
  const board = useApi<MapDefinition>(`/games/${gameId}/board`);
  const states = useApi<GameState[] | null>(`/games/${gameId}/replay`);
  const [picked, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const count = states.data?.length ?? 0;
  const index = Math.min(picked, Math.max(0, count - 1));

  const playback = usePlayback(states.data?.[index]);

  useEffect(() => {
    // The next move waits until this one has been shown.
    if (!playing || playback.playing) return;
    if (index >= count - 1) return;
    const timer = setTimeout(() => setIndex(index + 1), 1200);
    return () => clearTimeout(timer);
  }, [playing, playback.playing, index, count]);

  const error = board.error ?? states.error;
  if (error) return <ErrorText error={error} />;
  if (!board.data || states.data === undefined) return <p className="text-sm">Loading replay…</p>;
  const shown = states.data?.[index];
  if (!shown) return <p className="text-sm">Nothing to replay yet.</p>;

  const { current, turn, data } = shown.state;
  const players = playback.players;
  const name = (id: string) => members.find((m) => m.id === id)?.display_name ?? "Player";
  const running = playing && index < count - 1;
  const props = { definition: board.data, players, houses: data?.houses };
  const news =
    playback.entry && describe(playback.entry, name, (id) => board.data?.fields?.find((f) => f.id === id)?.name ?? id);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-2 text-sm">
        <Button
          size="sm"
          onClick={() => {
            if (!running && index >= count - 1) setIndex(0);
            setPlaying(!running);
          }}
        >
          {running ? "Pause" : "Play"}
        </Button>
        <Button size="sm" variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          Back
        </Button>
        <Button size="sm" variant="outline" disabled={index >= count - 1} onClick={() => setIndex(index + 1)}>
          Next
        </Button>
        <input
          type="range"
          aria-label="Move"
          className="min-w-40 flex-1 accent-primary"
          min={0}
          max={count - 1}
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
        />
        <span className="tabular-nums">
          Move {index + 1} of {count} · turn {turn} · {name(shown.actor_id)}: {shown.action.replaceAll("_", " ")}
        </span>
      </div>
      <p role="status" className="min-h-5 text-sm font-semibold">
        {news}
      </p>
      <div className="min-h-[20rem] flex-1 overflow-hidden">
      {hasWebGL() ? (
        <Board3D
          {...props}
          className="h-full"
          playerNames={players.map((p) => name(p.id))}
          colors={SEAT_COLORS}
          current={playback.mover ?? current}
          roll={playback.roll}
          event={playback.entry}
          damage={data?.damage}
          gameId={gameId}
          mine={players.findIndex((p) => p.id === meId)}
        />
      ) : (
        <Board {...props} />
      )}
      </div>
      <ScoreChart states={states.data ?? []} index={index} players={players} playerName={name} onPick={setIndex} />
      <ul className="flex shrink-0 flex-wrap gap-2 text-sm">
        {players.map((p, i) => (
          <li key={p.id} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
            <span className="size-3 rounded-full" style={{ background: SEAT_COLORS[i % 8] }} />
            {name(p.id)} <strong className="tabular-nums">{p.cash}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
