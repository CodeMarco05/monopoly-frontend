"use client";

// Everything the ranking looks at, for the move on screen and over the game.
import { useApi } from "@/hooks/use-api";
import type { GameState, RankingHistory } from "@/lib/types";
import { TokenIcon } from "@/three/ui/icon";
import { SEAT_COLORS } from "./board";
import { standingsOf } from "./ranking";
import { Breakdown, mostPoints } from "./report";

const words = (key: string) => key.replaceAll("_", " ");

/** One category over all moves; click to go there. */
function Trend({
  title,
  note,
  series,
  index,
  onPick,
}: {
  title: string;
  note?: string;
  /** One list of values per player, in seat order. */
  series: number[][];
  index: number;
  onPick: (index: number) => void;
}) {
  const count = series[0]?.length ?? 0;
  const last = Math.max(1, count - 1);
  const top = Math.max(1, ...series.flat());
  const low = Math.min(0, ...series.flat());
  const x = (i: number) => (i / last) * 100;
  const y = (v: number) => 100 - ((v - low) / (top - low)) * 100;
  return (
    <figure className="flex flex-col gap-1 rounded-lg border bg-card p-2">
      <figcaption className="flex items-baseline gap-2 text-xs">
        <strong className="capitalize">{title}</strong>
        {note && <span className="text-muted-foreground">{note}</span>}
        <span className="ml-auto flex gap-2 tabular-nums">
          {series.map((values, seat) => (
            <span key={seat} className="flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ background: SEAT_COLORS[seat % 8] }} />
              {values[index]}
            </span>
          ))}
        </span>
      </figcaption>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="h-16 w-full cursor-pointer overflow-visible"
        role="img"
        aria-label={`${title} of each player per move, up to ${top}`}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          onPick(Math.round(((e.clientX - box.left) / box.width) * last));
        }}
      >
        <line x1={0} x2={100} y1={y(0)} y2={y(0)} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
        <line x1={x(index)} x2={x(index)} y1={0} y2={100} stroke="var(--muted-foreground)" vectorEffect="non-scaling-stroke" />
        {series.map((values, seat) => (
          <polyline key={seat} points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke={SEAT_COLORS[seat % 8]} strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    </figure>
  );
}

export function Details({
  gameId,
  states,
  index,
  playerName,
  onPick,
}: {
  gameId: string;
  states: GameState[];
  index: number;
  playerName: (id: string) => string;
  onPick: (index: number) => void;
}) {
  const ranking = useApi<RankingHistory>(`/games/${gameId}/ranking`);
  const now = states[index];
  const players = now.state.players;
  const standings = standingsOf(now);
  const seat = (id: string) => Math.max(0, players.findIndex((p) => p.id === id));
  const lots = (id: string) => players.find((p) => p.id === id)?.lots ?? [];
  const statsOf = (id: string) => (players.find((p) => p.id === id)?.stats ?? {}) as Record<string, number>;
  const categories = [...new Set(states.flatMap((s) => standingsOf(s).flatMap((p) => Object.keys(p.values))))];
  const counted = [...new Set(states.flatMap((s) => s.state.players.flatMap((p) => Object.keys(p.stats ?? {}))))];
  const weight = (key: string) => ranking.data?.factors.find((f) => f.name === key)?.weight;
  const over = (read: (state: GameState, id: string) => number) => players.map((p) => states.map((s) => read(s, p.id)));
  const rows: [string, (id: string) => React.ReactNode][] = [
    ["cash", (id) => players.find((p) => p.id === id)?.cash ?? 0],
    ["properties", (id) => lots(id).length],
    ["houses", (id) => lots(id).reduce((sum, lot) => sum + (now.state.data?.houses?.[lot] ?? 0), 0)],
    ...counted.map((key): [string, (id: string) => React.ReactNode] => [key, (id) => statsOf(id)[key] ?? 0]),
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-y-auto pr-1">
      <ol className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(17rem,1fr))]">
        {standings.map((s) => {
          const color = SEAT_COLORS[seat(s.player) % 8];
          return (
            <li key={s.player} className="flex flex-col gap-1.5 rounded-lg border-2 bg-card p-2" style={{ borderColor: color }}>
              <div className="flex items-center gap-2">
                <strong className="text-lg">{s.rank}.</strong>
                <TokenIcon seat={seat(s.player)} color={color} size={30} />
                <span className="min-w-0 flex-1 truncate font-semibold">{playerName(s.player)}</span>
                <span className="text-xs text-muted-foreground">{s.form}</span>
                <strong className="text-2xl tabular-nums">{s.score}</strong>
              </div>
              <Breakdown standing={s} color={color} most={mostPoints(standings)} />
            </li>
          );
        })}
      </ol>

      {!!categories.length && (
        <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(16rem,1fr))]">
          <Trend title="score" note="0 to 100" index={index} onPick={onPick} series={over((s, id) => standingsOf(s).find((p) => p.player === id)?.score ?? 0)} />
          {categories.map((key) => (
            <Trend
              key={key}
              title={words(key)}
              note={weight(key) === undefined ? undefined : `weight ${weight(key)}`}
              index={index}
              onPick={onPick}
              series={over((s, id) => standingsOf(s).find((p) => p.player === id)?.values[key] ?? 0)}
            />
          ))}
        </div>
      )}

      <table className="w-full rounded-lg border bg-card text-sm">
        <thead>
          <tr className="border-b">
            <th scope="col" className="px-2 py-1 text-left font-normal text-muted-foreground">
              Up to move {index + 1}
            </th>
            {players.map((p, i) => (
              <th key={p.id} scope="col" className="px-2 text-right font-semibold">
                <span className="mr-1 inline-block size-2 rounded-full" style={{ background: SEAT_COLORS[i % 8] }} />
                {playerName(p.id)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, read]) => (
            <tr key={key} className="border-b border-border/50">
              <th scope="row" className="px-2 text-left font-normal capitalize">
                {words(key)}
              </th>
              {players.map((p) => (
                <td key={p.id} className="px-2 text-right tabular-nums">
                  {read(p.id)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
