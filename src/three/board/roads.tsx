"use client";

import { ConeGeometry } from "three";
import { Built, useModel } from "@/three/engine/built";
import type { Layout } from "./geometry";
import type { Look } from "@/three/worlds";

/** Flat paths between the fields, with an arrow for the walking direction. */
export function Roads({ layout, look, theme }: { layout: Layout; look: Look; theme: string }) {
  const key = layout.connections
    .map((c) => {
      const a = layout.byId.get(c.from);
      const b = layout.byId.get(c.to);
      return a && b ? `${a.x},${a.z},${b.x},${b.z}` : "";
    })
    .join(";");
  const model = useModel((kit) => {
    const drawn = new Set<string>();
    for (const c of layout.connections) {
      const a = layout.byId.get(c.from);
      const b = layout.byId.get(c.to);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const length = Math.hypot(dx, dz);
      const pair = [c.from, c.to].sort().join("|");
      // A tiny height step per road avoids flicker where roads overlap.
      const y = 0.004 + drawn.size * 0.00002;
      if (!drawn.has(pair)) kit.box("road", 0.46, y, length, a.x + dx / 2, 0, a.z + dz / 2, Math.atan2(dx, dz));
      drawn.add(pair);
      kit.add(
        "chevron",
        new ConeGeometry(0.09, 0.15, 3),
        [a.x + dx * 0.53, 0.04, a.z + dz * 0.53],
        [Math.PI / 2, 0, Math.atan2(-dx, dz)],
        [1, 1, 0.15],
      );
    }
  }, `${theme}|${key}`);
  return <Built model={model} look={{ ...look, surfaces: { road: look.road, chevron: look.chevron } }} />;
}
