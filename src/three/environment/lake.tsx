"use client";

import { useMemo } from "react";
import { seeded, TILE, type Layout } from "@/three/board/geometry";
import { Prop } from "@/three/engine/prop";
import { blob, Water } from "./water";
import type { Look } from "@/three/worlds";
import { material } from "@/three/engine/materials";

/** A lake in the empty middle of the board, if the map leaves room for one. */
export function Lake({ layout, look, theme }: { layout: Layout; look: Look; theme: string }) {
  const free = Math.min(...layout.spots.map((s) => Math.hypot(s.x, s.z))) - TILE * 1.1;
  // Every map gets its own shore.
  const seed = layout.spots.map((s) => s.field.id).join();
  const [shore, bank, stones] = useMemo(() => {
    if (free < TILE * 0.8) return [null, null, []];
    const size = Math.min(free, TILE * 5);
    const outline = blob(seeded(seed), 0, 0, size, size * 0.8);
    const random = seeded(`stones${seed}`);
    return [
      outline,
      outline.map(([x, z]): [number, number] => [x * 1.07, z * 1.07]),
      Array.from({ length: 14 }, () => {
        const [x, z] = outline[Math.floor(random() * outline.length)];
        return { x: x * 1.04, z: z * 1.04, s: 0.08 + random() * 0.2, turn: random() * 6 };
      }),
    ];
  }, [free, seed]);
  if (!shore || !bank) return null;
  const rocks = look.assets?.scenery.find((s) => s.files[0].includes("rock"));

  return (
    <group>
      {bank.map(([x, z], i) => {
        const [bx, bz] = bank[(i + 1) % bank.length];
        return (
          <mesh
            key={i}
            position={[(x + bx) / 2, 0.02, (z + bz) / 2]}
            rotation={[0, Math.atan2(bx - x, bz - z), 0]}
            material={material(look.slab)}
            receiveShadow
            dispose={null}
          >
            <boxGeometry args={[0.22, 0.09, Math.hypot(bx - x, bz - z) + 0.12]} />
          </mesh>
        );
      })}
      <Water outline={bank} theme={theme} y={0.03} />
      {stones.slice(0, rocks ? 6 : 14).map((s, i) =>
        rocks ? (
          <Prop key={`${theme}${i}`} files={rocks.files} size={s.s * 3} at={[s.x, s.z]} turn={s.turn} />
        ) : (
          <mesh key={i} position={[s.x, 0.05, s.z]} scale={[1, 0.6, 1]} material={material(look.slab)} castShadow dispose={null}>
            <dodecahedronGeometry args={[s.s]} />
          </mesh>
        ),
      )}
    </group>
  );
}
