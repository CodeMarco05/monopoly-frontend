"use client";

import { PieceCard } from "@/three/avatar/piece-card";
import { Icon, TokenIcon } from "@/three/ui/icon";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorText } from "@/components/layout/error-text";
import { PageBar } from "@/components/layout/page-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useGameStream } from "@/hooks/use-game-stream";
import { api, ApiError } from "@/lib/api";
import type { GameDetails, Me } from "@/lib/types";
import { SEAT_COLORS } from "./board";
import { JoinByCode } from "./join-by-code";
import { AddBots } from "./bots";
import { Play } from "./play";
import { Replay } from "./replay";
import { Share } from "./share";

export function GameView({ id }: { id: string }) {
  const me = useApi<Me>("/me");
  // Private games answer 403 until you have joined.
  const details = useApi<GameDetails>(`/games/${id}`);
  const meId = me.data?.user.id;
  const joined = !!details.data?.players.some((p) => p.id === meId);
  const stream = useGameStream(id, joined);
  const [password, setPassword] = useState("");
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [replaying, setReplaying] = useState(false);

  const game = stream.game ?? details.data;
  const forbidden = details.error?.status === 403;

  async function post(path: string, body?: unknown) {
    try {
      await api(`/games/${id}/${path}`, { method: "POST", body });
      details.reload();
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  }

  async function removeBot(bot: string) {
    try {
      await api(`/games/${id}/bots/${bot}`, { method: "DELETE" });
      details.reload();
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  }

  async function remove(name: string) {
    if (!confirm(`Delete "${name}" for all players? This cannot be undone.`)) {
      return;
    }
    setDeleting(true);
    try {
      await api(`/games/${id}`, { method: "DELETE" });
      router.replace("/");
    } catch (e) {
      toast.error((e as ApiError).message);
      setDeleting(false);
    }
  }

  if (stream.deleted) {
    return (
      <p className="text-sm">
        This game was deleted.{" "}
        <Link href="/" className="underline">
          Back to games
        </Link>
      </p>
    );
  }

  if (forbidden) {
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="lock" size={44} />
            Private game
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              post("join", { password });
            }}
          >
            <Input
              type="password"
              aria-label="Game password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit">
              <Icon name="key" size={22} />
              Join
            </Button>
          </form>
          <p className="my-3 text-sm text-muted-foreground">Or use an invite from the host.</p>
          <JoinByCode />
        </CardContent>
      </Card>
    );
  }

  if (!game || !meId) {
    return (
      <>
        <ErrorText error={details.error ?? me.error} />
        {!details.error && !me.error && <p>Loading…</p>}
      </>
    );
  }

  const players = stream.game?.players ?? details.data?.players ?? [];
  const isOwner = game.owner_id === meId;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <PageBar>
        <div className="ml-2 flex min-w-0 items-baseline gap-2 border-l pl-4">
          <h1 className="truncate text-base font-semibold">{game.name}</h1>
          <p className="truncate text-xs text-muted-foreground max-xl:hidden">
            {game.status === "waiting" ? "Waiting room" : game.status === "running" ? "In progress" : "Finished"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          {game.status !== "waiting" && (
            <Button variant="outline" size="sm" onClick={() => setReplaying(!replaying)}>
              <Icon name="hourglass" size={20} />
              {replaying ? "Back to the game" : "Replay"}
            </Button>
          )}
          {isOwner && (
            <Button variant="ghost" size="sm" disabled={deleting} onClick={() => remove(game.name)}>
              <Icon name="bin" size={20} />
              Delete game
            </Button>
          )}
        </div>
      </PageBar>
      <ErrorText error={stream.error} />

      {game.status === "waiting" ? (
        <div className="mx-auto grid w-full max-w-5xl items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              Players {players.length}
              {game.max_players > 0 && ` of ${game.max_players}`}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ul className="flex flex-col gap-2">
              {players.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 rounded-lg border p-3">
                  <TokenIcon seat={i} color={SEAT_COLORS[i % 8]} size={52} />
                  <span className="font-medium">{p.display_name}</span>
                  {p.username !== "bot" && <span className="text-sm text-muted-foreground">@{p.username}</span>}
                  {p.id === game.owner_id && <Badge variant="secondary" className="ml-auto">Host</Badge>}
                  {p.username === "bot" && <Badge variant="outline" className="ml-auto">Bot</Badge>}
                  {p.username === "bot" && isOwner && (
                    <Button size="sm" variant="ghost" aria-label={`Remove ${p.display_name}`} onClick={() => removeBot(p.id)}>
                      <Icon name="bin" size={22} />
                    </Button>
                  )}
                </li>
              ))}
              {Array.from({ length: Math.max(0, game.max_players - players.length) }, (_, i) => (
                <li key={i} className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                  Free seat
                </li>
              ))}
            </ul>
            {!joined && (
              <Button size="lg" onClick={() => post("join")}>
                <Icon name="key" />
                Join
              </Button>
            )}
            {isOwner ? (
              <Button size="lg" onClick={() => post("start")}>
                <Icon name="flag" />
                Start game
              </Button>
            ) : (
              joined && <p className="text-sm text-muted-foreground">Waiting for the host to start.</p>
            )}
            {isOwner && <p className="text-xs text-muted-foreground">Nobody can join once it has started.</p>}
          </CardContent>
        </Card>
        <div className="flex flex-col gap-4">
          {details.data?.join_code && (
            <Share gameId={id} code={details.data.join_code} isOwner={isOwner} onChange={details.reload} />
          )}
          {isOwner && (
            <AddBots gameId={id} full={game.max_players > 0 && players.length >= game.max_players} onChange={details.reload} />
          )}
          <PieceCard />
        </div>
        </div>
      ) : replaying ? (
        <Replay gameId={id} members={players} meId={meId} />
      ) : joined ? (
        <Play
          gameId={id}
          running={game.status === "running"}
          meId={meId}
          members={players}
          state={stream.state}
          options={stream.options}
          applyState={stream.applyState}
          applyOptions={stream.applyOptions}
        />
      ) : (
        <p className="text-sm">
          This game has already started. You can watch its replay.
        </p>
      )}
    </div>
  );
}
