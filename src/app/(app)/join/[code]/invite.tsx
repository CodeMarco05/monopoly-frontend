"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorText } from "@/components/layout/error-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import type { GameDetails, Invite as InviteData, Me } from "@/lib/types";
import { PlaceIcon } from "@/three/ui/icon";

/** Shows the game behind an invite before joining it. */
export function Invite() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const path = `/join/${encodeURIComponent(code)}`;
  const invite = useApi<InviteData>(path);
  const me = useApi<Me>("/me");
  const mine = useApi<InviteData[]>("/games/mine");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError>();

  const game = invite.data;
  if (invite.error?.status === 404) {
    return (
      <p className="text-sm">
        No game has this code. The host may have made a new one.{" "}
        <Link href="/" className="underline">
          Back to games
        </Link>
      </p>
    );
  }
  if (!game) return <>{invite.error ? <ErrorText error={invite.error} /> : <p>Loading…</p>}</>;

  // Players who are already in can use the link to get back.
  const joined = mine.data?.some((g) => g.id === game.id) || game.owner_id === me.data?.user.id;
  const full = game.max_players > 0 && game.player_count >= game.max_players;
  const closed = !joined && (game.status !== "waiting" ? "It has already started." : full && "It is full.");

  async function join() {
    setBusy(true);
    setError(undefined);
    try {
      const joinedGame = await api<GameDetails>(path, { method: "POST" });
      router.replace(`/games/${joinedGame.id}`);
    } catch (e) {
      setError(e as ApiError);
      setBusy(false);
      invite.reload();
    }
  }

  return (
    <div className="grid h-full place-items-center">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="justify-items-center">
          <PlaceIcon of={game.id} size={110} />
          <CardTitle className="text-2xl">{game.name}</CardTitle>
          <CardDescription>
            {game.player_count}
            {game.max_players > 0 && ` of ${game.max_players}`} {game.player_count === 1 ? "player" : "players"}
            {game.private && " · private, no password needed with this invite"}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {closed ? (
            <>
              <p className="text-sm">You cannot join this game. {closed}</p>
              <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
                Back to games
              </Button>
            </>
          ) : (
            <Button size="lg" disabled={busy || !mine.data} onClick={join}>
              {joined ? "Go to the game" : "Join game"}
            </Button>
          )}
          <ErrorText error={error} />
        </CardContent>
      </Card>
    </div>
  );
}
