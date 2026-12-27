"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { type Group } from "three";
import type { Look } from "@/three/worlds";
import { disposeModel, Kit, type Model, type Motion } from "./kit";
import { hologram, material, type Surface } from "./materials";

/** Builds a model once and frees it again. */
export function useModel(make: (kit: Kit) => void, key: string, soft = false) {
  // `key` names everything `make` depends on.
  const model = useMemo(() => {
    const kit = new Kit(soft);
    make(kit);
    return kit.build();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => disposeModel(model), [model]);
  return model;
}

type Paint = { look: Look; team?: string; ghost?: string };

function surface(name: string, { look, team }: Paint): Surface {
  if (name === "team") return { color: team ?? "#cccccc", metal: 0.35, rough: 0.35, glow: 0.25 };
  return look.surfaces[name] ?? { color: "#ff00ff" };
}

function Moving({ motion, at, children }: { motion: Motion; at: [number, number, number]; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }, delta) => {
    const g = ref.current!;
    const t = clock.elapsedTime;
    if (motion === "spin") g.rotation.y += delta * 1.2;
    if (motion === "roll") g.rotation.z += delta * 0.8;
    if (motion === "wave") g.rotation.y = Math.sin(t * 2.6 + at[0] * 3) * 0.35;
    if (motion === "bob") g.position.y = at[1] + Math.sin(t * 2.5) * 0.04;
    if (motion === "blinkA") g.visible = Math.floor(t * 3) % 2 === 0;
    if (motion === "blinkB") g.visible = Math.floor(t * 3) % 2 === 1;
  });
  return (
    <group ref={ref} position={at}>
      {children}
    </group>
  );
}

function Smoke({ at }: { at: [number, number, number] }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    ref.current!.children.forEach((child, i) => {
      const t = (clock.elapsedTime * 0.35 + i / 3) % 1;
      child.position.set(t * 0.14, t * 0.55, 0);
      child.scale.setScalar((0.4 + t) * (1 - t * t));
    });
  });
  return (
    <group ref={ref} position={at}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} raycast={() => null}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshStandardMaterial color="#d9d9d9" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export function Built({ model, ...paint }: { model: Model } & Paint) {
  return (
    <group>
      {model.parts.map((part) => (
        <mesh
          key={part.surface}
          geometry={part.geometry}
          material={paint.ghost ? hologram(paint.ghost) : material(surface(part.surface, paint))}
          castShadow={!paint.ghost}
          receiveShadow={!paint.ghost}
          dispose={null}
        >
          {paint.ghost && (
            <mesh geometry={part.geometry} material={hologram(paint.ghost, true)} dispose={null} />
          )}
        </mesh>
      ))}
      {model.moving.map((m, i) => (
        <Moving key={i} motion={m.motion} at={m.at}>
          <Built model={m.model} {...paint} />
        </Moving>
      ))}
      {!paint.ghost && model.smoke.map((at, i) => <Smoke key={i} at={at} />)}
    </group>
  );
}

