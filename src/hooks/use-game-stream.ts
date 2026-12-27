"use client";

import { fetchEventSource } from "@microsoft/fetch-event-source";
import { useCallback, useEffect, useState } from "react";
import { API_URL } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { GameDetails, GameState, Options } from "@/lib/types";

class FatalError extends Error {}

/** Live `game`, `state` and `options` of a game, and whether it was deleted. */
export function useGameStream(id: string, enabled: boolean) {
  const [game, setGame] = useState<GameDetails>();
  const [state, setState] = useState<GameState>();
  const [options, setOptions] = useState<Options>();
  const [error, setError] = useState<string>();
  const [deleted, setDeleted] = useState(false);

  // Never go back to an older version.
  const applyState = useCallback((next: GameState) => {
    setState((old) => (old && old.version > next.version ? old : next));
  }, []);
  const applyOptions = useCallback((next: Options) => {
    setOptions((old) => (old && old.version > next.version ? old : next));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetchEventSource(`${API_URL}/games/${id}/events`, {
      // The library resends Last-Event-ID itself when it reconnects.
      // Runs on every reconnect, so an expired token gets replaced.
      async fetch(input, init) {
        const token = await getToken();
        return window.fetch(input, {
          ...init,
          headers: { ...init?.headers, Authorization: `Bearer ${token}` },
        });
      },
      signal: controller.signal,
      openWhenHidden: true,
      async onopen(res) {
        if (res.ok) return setError(undefined);
        if (res.status < 500) {
          throw new FatalError(`Live updates failed (${res.status})`);
        }
        throw new Error(res.statusText);
      },
      onmessage(msg) {
        if (msg.event === "deleted") {
          setDeleted(true);
          controller.abort(); // the server asks us not to reconnect
        }
        if (msg.event === "game") setGame(JSON.parse(msg.data));
        if (msg.event === "state") applyState(JSON.parse(msg.data));
        if (msg.event === "options") applyOptions(JSON.parse(msg.data));
      },
      onclose() {
        throw new Error("stream closed"); // reconnect
      },
      onerror(err) {
        if (err instanceof FatalError) {
          setError(err.message);
          throw err;
        }
        setError("Connection lost, reconnecting…");
        return 3000;
      },
    }).catch(() => {});
    return () => controller.abort();
  }, [id, enabled, applyState, applyOptions]);

  return { game, state, options, error, deleted, applyState, applyOptions };
}
