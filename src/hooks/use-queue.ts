"use client";

import { useCallback, useState } from "react";
import type { GameState } from "@/lib/types";

/** Further behind than this, the oldest moves are dropped. */
const KEEP = 40;

/**
 * Lines up new states, so each move is shown before the next one. Bots move
 * faster than a move can be watched.
 */
export function useQueue(latest: GameState | undefined) {
  const [queue, setQueue] = useState<GameState[]>([]);
  const last = queue.at(-1);
  if (latest && (!last || latest.version > last.version)) {
    setQueue([...queue, latest].slice(-KEEP));
  }
  const next = useCallback(() => setQueue((q) => (q.length > 1 ? q.slice(1) : q)), []);
  return { shown: queue[0], behind: Math.max(0, queue.length - 1), next };
}
