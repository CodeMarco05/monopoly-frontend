"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ErrorText } from "@/components/layout/error-text";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import { Icon } from "@/three/ui/icon";
import type { IconName } from "@/three/ui/icon-models";

type Bot = { key: string; name: string; description: string };

const ICONS: Record<string, IconName> = { cautious: "lock", balanced: "coins", aggressive: "dice" };

/** Lets the host fill free seats with computer players. */
export function AddBots({ gameId, full, onChange }: { gameId: string; full: boolean; onChange: () => void }) {
  const bots = useApi<Bot[]>("/bots");
  const [busy, setBusy] = useState(false);

  async function add(personality: string) {
    setBusy(true);
    try {
      await api(`/games/${gameId}/bots`, { method: "POST", body: { personality } });
      onChange();
    } catch (e) {
      toast.error((e as ApiError).message);
    }
    setBusy(false);
  }

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Add a computer player</CardTitle>
        <CardDescription>{full ? "Every seat is taken." : "They move on their own."}</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-3 gap-2">
        <ErrorText error={bots.error} />
        {bots.data?.map((b) => (
          <button
            key={b.key}
            type="button"
            title={b.description}
            disabled={busy || full}
            onClick={() => add(b.key)}
            className="preset flex flex-col items-center gap-0.5 rounded-xl border p-2 text-center disabled:opacity-50"
          >
            <Icon name={ICONS[b.key] ?? "person"} size={40} />
            <span className="text-xs font-semibold">{b.name}</span>
            <span className="line-clamp-2 text-[0.65rem] text-muted-foreground">{b.description}</span>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}
