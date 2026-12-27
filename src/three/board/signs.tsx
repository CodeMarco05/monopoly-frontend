"use client";

import type { Layout } from "./geometry";
import { Sign } from "./label";

/** A sign beside every field, on the side away from the middle of the board. */
export function Signs({ layout, lines, color }: { layout: Layout; lines: (id: string) => string[]; color: (id: string) => string | undefined }) {
  const count = layout.spots.length || 1;
  const cx = layout.spots.reduce((sum, s) => sum + s.x, 0) / count;
  const cz = layout.spots.reduce((sum, s) => sum + s.z, 0) / count;
  return layout.spots.map((spot) => {
    const dx = spot.x - cx;
    const dz = spot.z - cz;
    const length = Math.hypot(dx, dz) || 1;
    const fallback = spot.field.type === "property" ? spot.field.color || "#3b6fd4" : "#64748b";
    return <Sign key={spot.field.id} at={[spot.x + (dx / length) * 1.3, 0.55, spot.z + (dz / length) * 1.3]} lines={lines(spot.field.id)} back={color(spot.field.id) ?? fallback} />;
  });
}
