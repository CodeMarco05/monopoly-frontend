"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { GameState, Standing } from "@/lib/types";
import { Icon } from "@/three/ui/icon";
import { SEAT_COLORS } from "./board";
import { Breakdown, mostPoints } from "./report";

export const standingsOf = (s: GameState): Standing[] => s.state.standings ?? s.standings ?? [];

export function Ranking({ standings, seatOf, playerName, onReport }: {
  standings: Standing[];
  seatOf: (id: string) => number;
  playerName: (id: string) => string;
  onReport: () => void;
}) {
  if (!standings.length) return null;
  const most = mostPoints(standings);
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon name="trophy" size={28} />
          Ranking
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <ol className="flex flex-col gap-2 text-sm">
          {standings.map((s) => {
            const color = SEAT_COLORS[Math.max(0, seatOf(s.player)) % 8];
            return (
              <li key={s.player} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="w-5 text-muted-foreground">{s.rank}.</span>
                  <span className="size-3 rounded-full" style={{ background: color }} />
                  <span className="flex-1 truncate">{playerName(s.player)}</span>
                  <span className="text-muted-foreground">{s.form}</span>
                  <strong className="w-8 text-right tabular-nums">{s.score}</strong>
                </div>
                <Breakdown standing={s} color={color} most={most} />
              </li>
            );
          })}
        </ol>
        <Button variant="outline" size="sm" onClick={onReport}>
          Full report
        </Button>
      </CardContent>
    </Card>
  );
}
