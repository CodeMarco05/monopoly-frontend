"use client";

// Why the players rank as they do, and at the end how the game went.
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { outside } from "@/lib/sizes";
import type { RankingHistory, Standing } from "@/lib/types";
import { Icon, TokenIcon } from "@/three/ui/icon";
import { SEAT_COLORS } from "./board";

const words = (key: string) => key.replaceAll("_", " ");

/** What each category added to or took from a player's score. */
export function Breakdown({ standing, color, most }: { standing: Standing; color: string; most: number }) {
  const points = Object.entries(standing.points ?? {});
  if (!points.length) return null;
  return (
    <dl className="grid grid-cols-[6.5rem_3.5rem_minmax(0,1fr)_2.75rem] items-center gap-x-2 text-xs">
      {points.map(([key, p]) => (
        <div key={key} className="contents">
          <dt className="truncate capitalize">{words(key)}</dt>
          <dd className="text-right text-muted-foreground tabular-nums">{standing.values[key]}</dd>
          {/* gains grow to the right of the middle, losses to the left */}
          <dd aria-hidden className="relative h-2 rounded-sm bg-muted">
            <span className="absolute inset-y-0 left-1/2 w-px bg-border" />
            <span
              className={`absolute inset-y-0 rounded-sm ${p < 0 ? "bg-destructive" : ""}`}
              style={{ background: p < 0 ? undefined : color, width: `${(Math.abs(p) / most) * 50}%`, [p < 0 ? "right" : "left"]: "50%" }}
            />
          </dd>
          <dd className={`text-right tabular-nums ${p < 0 ? "text-destructive" : ""}`}>
            {p > 0 ? "+" : ""}
            {Math.round(p * 10) / 10}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export const mostPoints = (standings: Standing[]) => Math.max(1, ...standings.flatMap((s) => Object.values(s.points ?? {}).map(Math.abs)));

export function Report({
  gameId,
  over,
  seatOf,
  playerName,
  onClose,
}: {
  gameId: string;
  over: boolean;
  seatOf: (id: string) => number;
  playerName: (id: string) => string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  // As things stood when it was opened: reloading on every bot move would blink.
  const ranking = useApi<RankingHistory>(`/games/${gameId}/ranking`);
  const last = ranking.data?.history.at(-1);
  const standings = last?.standings ?? [];
  const stats = last?.stats ?? {};
  const counted = [...new Set(Object.values(stats).flatMap((s) => Object.keys(s)))];
  const weight = (key: string) => ranking.data?.factors.find((f) => f.name === key)?.weight;
  const most = mostPoints(standings);

  return (
    <dialog
      ref={ref}
      aria-label={over ? "Final results" : "Ranking report"}
      onClose={onClose}
      onPointerDown={(e) => outside(e) && onClose()}
      className="inspect m-auto max-h-[92vh] w-[min(62rem,96vw)] rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <Icon name="trophy" size={52} className="icon-float" />
          <h2 className="font-heading mr-auto text-2xl font-bold">
            {over && standings[0] ? `${playerName(standings[0].player)} wins` : "Why they rank like this"}
          </h2>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
        {!ranking.data && <p className="text-sm text-muted-foreground">{ranking.error ? ranking.error.message : "Loading…"}</p>}

        <ol className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(18rem,1fr))]">
          {standings.map((s) => {
            const seat = Math.max(0, seatOf(s.player));
            const color = SEAT_COLORS[seat % 8];
            return (
              <li key={s.player} className={`flex flex-col gap-2 rounded-xl border-2 p-3 ${s.rank === 1 ? "shadow-lg" : ""}`} style={{ borderColor: color }}>
                <div className="flex items-center gap-2">
                  <span className="font-heading text-2xl font-bold">{s.rank}.</span>
                  <TokenIcon seat={seat} color={color} size={s.rank === 1 ? 52 : 40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{playerName(s.player)}</span>
                    <span className="text-xs text-muted-foreground">{s.form}</span>
                  </span>
                  <strong className="text-3xl tabular-nums">{s.score}</strong>
                </div>
                <Breakdown standing={s} color={color} most={most} />
              </li>
            );
          })}
        </ol>

        {!!ranking.data?.factors.length && (
          <p className="text-xs text-muted-foreground">
            Weight of each category:{" "}
            {ranking.data.factors.map((f) => `${words(f.name)} ${f.weight > 0 ? "×" : "× −"}${Math.abs(weight(f.name) ?? 0)}`).join(" · ")}. Each is compared with the player who has the most of it.
          </p>
        )}

        {!!counted.length && (
          <table className="w-full text-sm">
            <caption className="font-heading mb-1 text-left font-semibold">What each player did</caption>
            <thead>
              <tr className="border-b">
                <th scope="col" className="text-left font-normal text-muted-foreground">
                  Statistic
                </th>
                {standings.map((s) => (
                  <th key={s.player} scope="col" className="px-2 text-right font-semibold">
                    <span className="mr-1 inline-block size-2 rounded-full" style={{ background: SEAT_COLORS[Math.max(0, seatOf(s.player)) % 8] }} />
                    {playerName(s.player)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {counted.map((key) => (
                <tr key={key} className="border-b border-border/50">
                  <th scope="row" className="text-left font-normal capitalize">
                    {words(key)}
                  </th>
                  {standings.map((s) => (
                    <td key={s.player} className="px-2 text-right tabular-nums">
                      {stats[s.player]?.[key] ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </dialog>
  );
}
