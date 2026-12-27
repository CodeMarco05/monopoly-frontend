"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { GameState, Standing } from "@/lib/types";
import { Icon } from "@/three/ui/icon";
import { SEAT_COLORS } from "./board";

export const standingsOf = (s: GameState): Standing[] => s.state.standings ?? s.standings ?? [];

export function Ranking({ standings, seatOf, playerName }: {
  standings: Standing[];
  seatOf: (id: string) => number;
  playerName: (id: string) => string;
}) {
  if (!standings.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon name="trophy" size={32} />
          Ranking
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-1 text-sm">
          {standings.map((s) => (
            <li
              key={s.player}
              className="flex items-center gap-2"
              title={Object.entries(s.values).map(([k, v]) => `${k.replaceAll("_", " ")}: ${v}`).join("\n")}
            >
              <span className="w-5 text-muted-foreground">{s.rank}.</span>
              <span className="size-3 rounded-full" style={{ background: SEAT_COLORS[seatOf(s.player) % 8] }} />
              <span className="flex-1 truncate">{playerName(s.player)}</span>
              <span className="text-muted-foreground">{s.form}</span>
              <strong className="w-8 text-right tabular-nums">{s.score}</strong>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

const W = 600;
const H = 120;

/** Every player's score (0 to 100) over the moves of the game. */
export function ScoreChart({ states, index, players, playerName, onPick }: {
  states: GameState[];
  index: number;
  players: { id: string }[];
  playerName: (id: string) => string;
  onPick: (index: number) => void;
}) {
  if (states.length < 2 || !standingsOf(states[0]).length) return null;
  const x = (i: number) => (i / (states.length - 1)) * W;
  const y = (score: number) => H - (score / 100) * H;
  const score = (i: number, id: string) => standingsOf(states[i]).find((s) => s.player === id)?.score ?? 0;

  return (
    <figure className="shrink-0 rounded-lg border bg-card p-2">
      <figcaption className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <strong>Score over the game</strong>
        {players.map((p, seat) => (
          <span key={p.id} className="flex items-center gap-1.5">
            <span className="h-0.5 w-4" style={{ background: SEAT_COLORS[seat % 8] }} />
            {playerName(p.id)} <span className="tabular-nums text-muted-foreground">{score(index, p.id)}</span>
          </span>
        ))}
      </figcaption>
      <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} className="h-16 w-full" preserveAspectRatio="none" role="img" aria-label="Score of each player per move">
        {[0, 50, 100].map((v) => (
          <line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
        ))}
        <line x1={x(index)} x2={x(index)} y1={0} y2={H} stroke="var(--muted-foreground)" vectorEffect="non-scaling-stroke" />
        {players.map((p, seat) => (
          <polyline
            key={p.id}
            points={states.map((_, i) => `${x(i)},${y(score(i, p.id))}`).join(" ")}
            fill="none"
            stroke={SEAT_COLORS[seat % 8]}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {/* one wide strip per move, to hover and click */}
        {states.map((_, i) => (
          <rect key={i} x={x(i) - W / states.length / 2} y={0} width={W / states.length} height={H} fill="transparent" onClick={() => onPick(i)}>
            <title>{`Move ${i + 1}\n${players.map((p) => `${playerName(p.id)}: ${score(i, p.id)}`).join("\n")}`}</title>
          </rect>
        ))}
      </svg>
    </figure>
  );
}
