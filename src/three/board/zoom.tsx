"use client";

// For the dramatic moments every player's camera moves in close, circles the
// spot and goes back afterwards.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Spherical, Vector3 } from "three";
import type { LogEntry, PlayerState } from "@/lib/types";
import type { Layout } from "./geometry";

type Controls = { target: Vector3; update(): void };

const DRAMA = new Set(["robber_hired", "robbery_failed", "lot_stolen", "house_destroyed", "attack"]);

export const isDrama = (e?: LogEntry) => !!e && DRAMA.has(e.type);

export function Zoom({ event, layout, players }: { event: LogEntry; layout: Layout; players: PlayerState[] }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as Controls | null;

  useEffect(() => {
    if (!controls) return;
    const position = camera.position.clone();
    const target = controls.target.clone();
    return () => {
      camera.position.copy(position);
      controls.target.copy(target);
      controls.update();
    };
  }, [camera, controls]);

  useFrame((_, delta) => {
    if (!controls) return;
    const id = event.lot ?? players.find((p) => p.id === event.player)?.position;
    const spot = layout.byId.get(id ?? "");
    if (!spot) return;
    const k = Math.min(1, delta * 3);
    const around = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    around.radius += (7 - around.radius) * k;
    around.phi += (0.8 - around.phi) * k;
    around.theta += delta * 0.25;
    controls.target.lerp(new Vector3(spot.x, 0.4, spot.z), k);
    camera.position.copy(controls.target).add(new Vector3().setFromSpherical(around));
    controls.update();
  });
  return null;
}
