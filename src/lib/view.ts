"use client";

// How the viewer wants to see the game. Kept in the browser, per person.
import { useMemo } from "react";
import { useStored } from "./sizes";

export const DEFAULTS = {
  flat: false,
  signs: false,
  signPrice: true,
  signOwner: true,
  plates: true,
  bands: true,
  decorations: true,
  bare: true,
  scenery: true,
  discs: true,
  activities: true,
  actors: true,
  money: true,
  zoom: true,
  news: true,
  hints: true,
  speed: "normal" as "slow" | "normal" | "fast",
};

export type View = typeof DEFAULTS;
export type Toggle = Exclude<keyof View, "speed">;

/** How long a move stays on screen, compared with normal. */
export const PACE: Record<View["speed"], number> = { slow: 1.7, normal: 1, fast: 0.55 };

export function useView(): [View, (change: Partial<View> | null) => void] {
  const [saved, set] = useStored("monopoly.view");
  const view = useMemo(() => ({ ...DEFAULTS, ...(saved ? (JSON.parse(saved) as Partial<View>) : {}) }), [saved]);
  return [view, (change) => set(change === null ? null : JSON.stringify({ ...view, ...change }))];
}
