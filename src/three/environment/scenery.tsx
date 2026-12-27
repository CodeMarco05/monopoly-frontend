"use client";

import { Built, useModel } from "@/three/engine/built";
import { seeded, TILE, type Layout } from "@/three/board/geometry";
import { Prop } from "@/three/engine/prop";
import type { Look } from "@/three/worlds";
import { Kit } from "@/three/engine/kit";

/** A loose ring of landscape around the board, never on or between fields. */
export function Scenery({ layout, look, theme }: { layout: Layout; look: Look; theme: string }) {
  const places: [number, number][] = [];
  const random = seeded("scenery");
  const halfX = Math.max(...layout.spots.map((s) => Math.abs(s.x)), TILE) + TILE * 1.6;
  const halfZ = Math.max(...layout.spots.map((s) => Math.abs(s.z)), TILE) + TILE * 1.6;
  for (let i = 0; i < 38; i++) {
    const a = (i / 38) * Math.PI * 2 + random() * 0.1;
    // Follows a rounded rectangle, like most boards.
    const stretch = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const out = random() * TILE * 2;
    places.push([Math.cos(a) * stretch * (halfX + out), Math.sin(a) * stretch * (halfZ + out)]);
  }

  const { assets, built } = look;
  const model = useModel((kit: Kit) => {
    if (!built) return;
    places.forEach(([x, z], i) => {
      // Built at the origin, then moved into place.
      const one = new Kit(true);
      built.scenery(one, seeded(`deco${i}`));
      one.build().parts.forEach((p) => kit.add(p.surface, p.geometry, [x, 0, z]));
    });
  }, `${theme}|${halfX}|${halfZ}`, true);

  return (
    <>
      <Built model={model} look={look} />
      {assets &&
        places.map((at, i) => (
          <Prop key={`${theme}${i}`} {...assets.scenery[i % assets.scenery.length]} at={at} turn={i} />
        ))}
    </>
  );
}
