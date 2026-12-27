"use client";

import { Icon, PlaceIcon } from "@/three/ui/icon";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorText } from "@/components/layout/error-text";
import { JoinByCode } from "@/components/game/join-by-code";
import { NewGame } from "@/components/game/new-game";
import { Empty, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import type { Game, MapSummary, Me } from "@/lib/types";

const TABS = [
  ["/games", "Open to join"],
  ["/games/mine", "My games"],
] as const;

const STATUS = {
  waiting: "Waiting for players",
  running: "In progress",
  finished: "Finished",
};

function GameRow({
  game,
  map,
  mine,
  onDeleted,
}: {
  game: Game;
  map?: string;
  mine: boolean;
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!confirm(`Delete "${game.name}" for all players? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await api(`/games/${game.id}`, { method: "DELETE" });
      onDeleted();
    } catch (e) {
      toast.error((e as ApiError).message);
      setDeleting(false);
    }
  }

  const details = [
    map ?? "Unknown map",
    game.max_players ? `up to ${game.max_players} players` : "no player limit",
    game.created_at && new Date(game.created_at).toLocaleDateString(),
  ].filter(Boolean);
  return (
    <li className="flex items-stretch gap-2">
      <Link href={`/games/${game.id}`} className="row-link flex min-w-0 flex-1 items-center gap-4 p-4">
        <PlaceIcon of={game.id} size={68} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium">{game.name}</span>
            {game.private && <Badge variant="outline">Password</Badge>}
            {mine && <Badge variant="outline">Yours</Badge>}
          </span>
          <span className="block truncate text-sm text-muted-foreground">{details.join(" · ")}</span>
        </span>
        <Badge variant={game.status === "running" ? "default" : "secondary"}>{STATUS[game.status]}</Badge>
      </Link>
      {/* Only the owner can delete a game. */}
      {mine && (
        <Button
          variant="outline"
          aria-label={`Delete ${game.name}`}
          title="Delete game"
          className="h-auto"
          disabled={deleting}
          onClick={remove}
        >
          <Icon name="bin" size={28} />
        </Button>
      )}
    </li>
  );
}

export default function Home() {
  const [path, setPath] = useState<string>(TABS[0][0]);
  const games = useApi<Game[] | null>(path);
  const maps = useApi<MapSummary[] | null>("/maps");
  const me = useApi<Me>("/me");

  return (
    <div className="mx-auto grid h-full min-h-0 max-w-6xl gap-3 lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[minmax(0,1fr)]">
      {/* The form gets the full height, so it fits without scrolling. */}
      <div className="flex min-h-0 flex-col gap-3">
      <PageHeader
        title={me.data ? `Hello, ${me.data.user.display_name}` : "Games"}
        description="Join an open table or set up your own."
        scene="games"
      />
        <JoinByCode />
        <section className="flex min-h-0 flex-col gap-2">
          <div className="flex items-center gap-1">
            {TABS.map(([p, label]) => (
              <Button key={p} variant={path === p ? "secondary" : "ghost"} aria-pressed={path === p} onClick={() => setPath(p)}>
                {label}
              </Button>
            ))}
            <Button variant="ghost" size="sm" className="ml-auto" onClick={games.reload}>
              Refresh
            </Button>
          </div>
          <ErrorText error={games.error} />
          {games.data === undefined && !games.error && <p className="text-sm text-muted-foreground">Loading…</p>}
          {games.data !== undefined && !games.data?.length && (
            <Empty title="No games here yet" icon="dice">Create one with the form and invite your friends.</Empty>
          )}
          <ul className="-mx-1 flex min-h-0 flex-col gap-2 overflow-y-auto px-1 py-1">
            {games.data?.map((g) => (
              <GameRow
                key={g.id}
                game={g}
                mine={g.owner_id === me.data?.user.id}
                map={maps.data?.find((m) => m.id === g.map_id)?.name}
                onDeleted={games.reload}
              />
            ))}
          </ul>
        </section>
      </div>
      <NewGame maps={maps.data} error={maps.error} />
    </div>
  );
}
