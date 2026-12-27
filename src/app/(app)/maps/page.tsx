"use client";

import { Icon, PlaceIcon } from "@/three/ui/icon";
import Link from "next/link";
import { ErrorText } from "@/components/layout/error-text";
import { Board } from "@/components/game/board";
import { Empty, PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import type { GameMap, Me, MapSummary } from "@/lib/types";

/** Each preview loads its map, so only the first ones get one. */
const PREVIEWS = 24;

function Preview({ id }: { id: string }) {
  const { data } = useApi<GameMap>(`/maps/${id}`);
  return data ? <Board definition={data.definition} thumbnail /> : null;
}

function MapCard({ map, mine, preview }: { map: MapSummary; mine: boolean; preview: boolean }) {
  return (
    <li>
      <Link href={`/maps/${map.id}`} className="row-link flex h-full flex-col overflow-hidden">
        <span className="grid h-36 place-items-center overflow-hidden border-b bg-muted p-3 [&_svg]:h-full">
          {preview && <Preview id={map.id} />}
        </span>
        <span className="flex items-center gap-2 p-3">
          <PlaceIcon of={map.id} size={48} />
          <span className="min-w-0 flex-1 truncate font-medium">{map.name}</span>
          {mine && <Badge>Yours</Badge>}
          <Badge variant="outline">{map.public ? "Public" : "Private"}</Badge>
        </span>
      </Link>
    </li>
  );
}

export default function MapsPage() {
  const me = useApi<Me>("/me");
  const { data, error } = useApi<MapSummary[] | null>("/maps");
  return (
    <div className="mx-auto flex h-full min-h-0 max-w-6xl flex-col gap-3">
      <PageHeader title="Maps" description="Play on a ready-made board or build your own." scene="maps">
        <Link href="/maps/new" className={buttonVariants({ size: "lg" })}>
          <Icon name="map" />
          New map
        </Link>
      </PageHeader>
      <ErrorText error={error} />
      {data !== undefined && !data?.length && <Empty title="No maps yet" />}
      <ul className="grid min-h-0 content-start gap-4 overflow-y-auto p-1 sm:grid-cols-2 lg:grid-cols-4">
        {data?.map((m, i) => (
          <MapCard key={m.id} map={m} mine={m.owner_id === me.data?.user.id} preview={i < PREVIEWS} />
        ))}
      </ul>
    </div>
  );
}
