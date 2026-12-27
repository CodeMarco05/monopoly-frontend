"use client";

import { useParams } from "next/navigation";
import { ErrorText } from "@/components/layout/error-text";
import { MapEditor } from "@/components/maps/map-editor";
import { useApi } from "@/hooks/use-api";
import type { GameMap, Me } from "@/lib/types";

export function MapPage() {
  const { id } = useParams<{ id: string }>();
  const map = useApi<GameMap>(`/maps/${id}`);
  const me = useApi<Me>("/me");

  if (!map.data || !me.data) {
    const error = map.error ?? me.error;
    return error ? <ErrorText error={error} /> : <p>Loading…</p>;
  }
  return (
    <MapEditor
      key={id}
      map={map.data}
      owned={map.data.owner_id === me.data.user.id}
    />
  );
}
