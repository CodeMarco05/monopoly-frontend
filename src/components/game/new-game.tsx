"use client";

import { Icon, PlaceIcon } from "@/three/ui/icon";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorText } from "@/components/layout/error-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApi } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import { PRESETS, presetRules, sameRules, type PresetId, type Rules } from "@/lib/presets";
import type { Game, GameSetting, MapSummary } from "@/lib/types";
import { HouseRules } from "./house-rules";

export function NewGame({ maps, error }: { maps?: MapSummary[] | null; error?: ApiError }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string>();
  const [showRules, setShowRules] = useState(false);
  const [rules, setRules] = useState<Rules>({});
  const mapId = picked ?? maps?.[0]?.id ?? "";
  // The server says which rules exist and what this map sets them to.
  const offered = useApi<{ settings: GameSetting[] }>(`/games/settings${mapId ? `?map_id=${mapId}` : ""}`);
  const settings = offered.data?.settings ?? [];

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    setBusy(true);
    try {
      const game = await api<Game>("/games", {
        method: "POST",
        body: {
          name: String(form.get("name")).trim(),
          map_id: mapId,
          max_players: Number(form.get("max_players")),
          ...(password && { password }),
          ...(Object.keys(rules).length && { settings: rules }),
        },
      });
      router.push(`/games/${game.id}`);
    } catch (err) {
      toast.error((err as ApiError).message);
    }
    setBusy(false);
  }

  const changes = Object.keys(rules).length;

  return (
    <Card size="sm" className="min-h-0 self-start overflow-y-auto lg:max-h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PlaceIcon of={mapId || "new"} size={56} />
          Start a new game
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={create} className="grid grid-cols-2 gap-2 [&>*]:col-span-2">
          <div className="col-span-1! flex min-w-0 flex-col gap-1">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" placeholder="Friday night" required />
          </div>
          <div className="col-span-1! flex min-w-0 flex-col gap-1">
            <Label htmlFor="map_id">Map</Label>
            <select
              id="map_id"
              required
              value={mapId}
              onChange={(e) => {
                setPicked(e.target.value);
                setRules({}); // each map has its own defaults
              }}
              className="h-8 rounded-lg border bg-background px-2 text-sm"
            >
              {maps?.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <ErrorText error={error} />
            {maps !== undefined && !maps?.length && (
              <p className="text-sm">
                No maps yet.{" "}
                <Link href="/maps/new" className="underline">
                  Create one
                </Link>
                .
              </p>
            )}
          </div>
          <div className="col-span-1! flex min-w-0 flex-col gap-1">
            <Label htmlFor="max_players" title="At least 2, or 0 for no limit">Players (0: any)</Label>
            <Input id="max_players" name="max_players" type="number" min={0} defaultValue={4} />
          </div>
          <div className="col-span-1! flex min-w-0 flex-col gap-1">
            <Label htmlFor="password" title="Makes the game private">Password</Label>
            <Input id="password" name="password" type="password" placeholder="Optional" autoComplete="new-password" maxLength={72} />
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1 text-sm font-medium">Style</legend>
            <div className="grid grid-cols-4 gap-1.5">
              {(Object.keys(PRESETS) as PresetId[]).map((id) => {
                const preset = presetRules(id, settings);
                const on = sameRules(preset, rules);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    title={PRESETS[id].text}
                    disabled={!settings.length}
                    onClick={() => setRules(preset)}
                    className="preset flex flex-col items-center rounded-xl border p-1.5 text-xs font-semibold"
                  >
                    <Icon name={PRESETS[id].icon} size={30} className={on ? "icon-float" : undefined} />
                    {PRESETS[id].name}
                  </button>
                );
              })}
            </div>
            <p className="min-h-4 text-xs text-muted-foreground">
              {(Object.keys(PRESETS) as PresetId[])
                .filter((id) => sameRules(presetRules(id, settings), rules))
                .map((id) => PRESETS[id].text)[0] ?? "Your own mix."}
            </p>
          </fieldset>
          <Button type="button" variant="outline" disabled={!settings.length} onClick={() => setShowRules(true)}>
            <Icon name="hammer" size={22} />
            All house rules{changes ? ` (${changes} changed)` : ""}
          </Button>
          <ErrorText error={offered.error} />
          <Button type="submit" size="lg" disabled={busy || !mapId}>
            <Icon name="dice" />
            Create game
          </Button>
        </form>
        {showRules && (
          <HouseRules settings={settings} changed={rules} onChange={setRules} onClose={() => setShowRules(false)} />
        )}
      </CardContent>
    </Card>
  );
}
