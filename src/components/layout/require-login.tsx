"use client";

import { Icon } from "@/three/ui/icon";
import { useState } from "react";
import { ErrorText } from "./error-text";
import { Board3D, hasWebGL } from "@/three/board/board-3d";
import { DEMO_HOUSES, DEMO_MAP, DEMO_PLAYERS } from "@/three/board/demo";
import { SEAT_COLORS } from "@/components/game/board";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authConfigured, login, useAuth } from "@/lib/auth";

/** Renders its children only for a logged in user. */
export function RequireLogin({ children }: { children: React.ReactNode }) {
  const status = useAuth();
  const [error, setError] = useState<string>();

  if (authConfigured && status === "loading") return null;
  if (status === "in") return children;

  return (
    <div className="grid h-full min-h-0 items-center gap-6 lg:grid-cols-[1.6fr_1fr] lg:grid-rows-[minmax(0,1fr)]">
      {status === "out" && hasWebGL() && (
        <Board3D
          showcase
          className="h-[45vh] lg:h-full"
          definition={DEMO_MAP}
          players={DEMO_PLAYERS}
          houses={DEMO_HOUSES}
          colors={SEAT_COLORS}
        />
      )}
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <Icon name="key" size={84} className="icon-float" />
          <CardTitle className="text-2xl">Log in</CardTitle>
          <CardDescription>
            {authConfigured
              ? "Use your Pocket ID account to play."
              : "Set NEXT_PUBLIC_POCKET_ID_URL and NEXT_PUBLIC_POCKET_ID_CLIENT_ID in .env, then restart the server."}
          </CardDescription>
        </CardHeader>
        {authConfigured && (
          <CardContent className="flex flex-col gap-2">
            <Button
              size="lg"
              onClick={() => login().catch(() => setError("Cannot reach Pocket ID."))}
            >
              <Icon name="door" />
              Log in with Pocket ID
            </Button>
            <ErrorText error={error} />
          </CardContent>
        )}
      </Card>
    </div>
  );
}
