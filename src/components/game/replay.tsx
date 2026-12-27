"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Pause, Play } from "lucide-react";
import { ErrorText } from "@/components/layout/error-text";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useApi } from "@/hooks/use-api";
import { usePlayback } from "@/hooks/use-playback";
import { eventIcon } from "@/lib/events";
import { describe } from "@/lib/log";
import type { GamePlayer, GameState, MapDefinition } from "@/lib/types";
import { useStored } from "@/lib/sizes";
import { useView } from "@/lib/view";
import { Board3D, hasWebGL } from "@/three/board/board-3d";
import { Icon } from "@/three/ui/icon";
import { Board, SEAT_COLORS } from "./board";
import { Details } from "./details";
import { Payment } from "./payment";
import { DiceBasket } from "@/three/board/basket";
import { Timeline } from "./timeline";

/** Steps through every state of a game. */
export function Replay({ gameId, members, meId }: { gameId: string; members: GamePlayer[]; meId: string }) {
  const board = useApi<MapDefinition>(`/games/${gameId}/board`);
  const states = useApi<GameState[] | null>(`/games/${gameId}/replay`);
  const [picked, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("1");
  const [prefs] = useView();
  const [saved, setMode] = useStored("monopoly.replay");
  const detailed = saved === "detailed";
  const list = useRef<HTMLOListElement>(null);
  const count = states.data?.length ?? 0;
  const index = Math.min(picked, Math.max(0, count - 1));
  const rate = Number(speed);

  const playback = usePlayback(states.data?.[index], false, rate);

  useEffect(() => {
    // The next move waits until this one has been shown.
    if (!playing || playback.playing) return;
    if (index >= count - 1) return;
    const timer = setTimeout(() => setIndex(index + 1), 1200 / rate);
    return () => clearTimeout(timer);
  }, [playing, playback.playing, index, count, rate]);

  // Keep the current move in sight in the list, without moving the page.
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && row) box.scrollTop = row.offsetTop - box.clientHeight / 2;
  }, [index, count]);

  const error = board.error ?? states.error;
  if (error) return <ErrorText error={error} />;
  if (!board.data || states.data === undefined) return <p className="text-sm">Loading replay…</p>;
  const all = states.data ?? [];
  const shown = all[index];
  if (!shown) return <p className="text-sm">Nothing to replay yet.</p>;

  const { current, turn, data } = shown.state;
  const players = playback.players;
  const name = (id: string) => members.find((m) => m.id === id)?.display_name ?? "Player";
  const field = (id: string) => board.data?.fields?.find((f) => f.id === id)?.name ?? id;
  const news = (i: number) => {
    const lines = (all[i].state.log ?? []).flatMap((e) => (e.type === "moved" ? [] : (describe(e, name, field) ?? [])));
    return lines.length ? lines : [`${name(all[i].actor_id)}: ${all[i].action.replaceAll("_", " ")}`];
  };
  const running = playing && index < count - 1;
  const go = (i: number) => setIndex(Math.min(count - 1, Math.max(0, i)));
  /** First move of the turn before or after this one. */
  const turnStep = (by: 1 | -1) => {
    if (by === 1) {
      const next = all.findIndex((s, i) => i > index && s.state.turn !== turn);
      return go(next < 0 ? count - 1 : next);
    }
    let i = index - 1;
    while (i > 0 && all[i - 1].state.turn === all[i].state.turn) i--;
    go(i);
  };
  const props = { definition: board.data, players, houses: data?.houses };
  const now = playback.entry && describe(playback.entry, name, field);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-1.5 text-sm">
        <Button size="sm" variant="outline" aria-label="Turn before" title="Turn before" disabled={index === 0} onClick={() => turnStep(-1)}>
          <ChevronsLeft />
        </Button>
        <Button size="sm" variant="outline" aria-label="Back" title="Back" disabled={index === 0} onClick={() => go(index - 1)}>
          <ChevronLeft />
        </Button>
        <Button
          size="sm"
          className="w-24"
          onClick={() => {
            if (!running && index >= count - 1) setIndex(0);
            setPlaying(!running);
          }}
        >
          {running ? <Pause /> : <Play />}
          {running ? "Pause" : "Play"}
        </Button>
        <Button size="sm" variant="outline" aria-label="Next" title="Next" disabled={index >= count - 1} onClick={() => go(index + 1)}>
          <ChevronRight />
        </Button>
        <Button size="sm" variant="outline" aria-label="Next turn" title="Next turn" disabled={index >= count - 1} onClick={() => turnStep(1)}>
          <ChevronsRight />
        </Button>
        <Select
          label="Replay speed"
          className="w-24"
          value={speed}
          onChange={setSpeed}
          options={["0.5", "1", "2", "4"].map((value) => ({ value, label: `${value}×` }))}
        />
        <div role="radiogroup" aria-label="Replay view" className="flex gap-1">
          {(["board", "detailed"] as const).map((mode) => (
            <Button key={mode} size="sm" role="radio" aria-checked={detailed === (mode === "detailed")} variant={detailed === (mode === "detailed") ? "default" : "outline"} className="capitalize" onClick={() => setMode(mode)}>
              {mode}
            </Button>
          ))}
        </div>
        <p role="status" className="min-w-0 flex-1 truncate font-semibold">
          {now}
        </p>
        <span className="tabular-nums">
          Move {index + 1} of {count} · turn {turn}
        </span>
      </div>

      <div className="grid min-h-0 flex-1 gap-2 lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[minmax(0,1fr)]">
        <div className="relative min-h-[18rem] min-w-0 overflow-hidden">
          {!detailed && hasWebGL() && <DiceBasket roll={playback.roll} sides={Number(board.data.settings?.dice_sides ?? 6)} />}
          {!detailed && <Payment current={playback.entry} seatOf={(id) => players.findIndex((p) => p.id === id)} name={name} color={(id) => SEAT_COLORS[Math.max(0, players.findIndex((p) => p.id === id)) % 8]} />}
          {detailed ? (
            <Details gameId={gameId} states={all} index={index} playerName={name} onPick={go} />
          ) : hasWebGL() && !prefs.flat ? (
            <Board3D
              {...props}
              className="h-full"
              playerNames={players.map((p) => name(p.id))}
              colors={SEAT_COLORS}
              current={playback.mover ?? current}
              event={playback.entry}
              damage={data?.damage}
              gameId={gameId}
              mine={players.findIndex((p) => p.id === meId)}
            />
          ) : (
            <div className="grid h-full place-items-center [&_svg]:max-h-full">
              <Board {...props} names={players.map((p) => name(p.id))} />
            </div>
          )}
        </div>
        <ol ref={list} aria-label="Moves" className="relative hidden min-h-0 overflow-y-auto rounded-lg border bg-card p-1 text-xs lg:block">
          {all.map((state, i) => (
            <li key={state.version}>
              {(i === 0 || all[i - 1].state.turn !== state.state.turn) && <p className="px-1 pt-1 font-semibold text-muted-foreground">Turn {state.state.turn}</p>}
              <button
                type="button"
                aria-current={i === index || undefined}
                onClick={() => go(i)}
                className={`flex w-full cursor-pointer items-start gap-1.5 rounded border-l-2 px-1.5 py-0.5 text-left ${i === index ? "bg-primary/20 font-semibold" : "hover:bg-muted"} ${i > index ? "opacity-60" : ""}`}
                style={{ borderColor: SEAT_COLORS[Math.max(0, state.state.players.findIndex((p) => p.id === state.actor_id)) % 8] }}
              >
                <Icon name={state.state.log?.length ? eventIcon(state.state.log[state.state.log.length - 1]) : "flag"} size={16} />
                <span className="min-w-0">
                  {news(i).map((line, n) => (
                    <span key={n} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <Timeline states={all} index={index} players={players} playerName={name} news={news} onPick={go} />
    </div>
  );
}
