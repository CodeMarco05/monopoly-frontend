"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import type { Look } from "@/three/worlds";

/** Turns slowly and grows into place when it appears. */
function Turntable({ speed, children }: { speed: number; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  const grown = useRef(0);
  useFrame((_, delta) => {
    const g = ref.current!;
    g.rotation.y += delta * speed;
    grown.current = Math.min(1, grown.current + delta * 1.8);
    const k = 1 - (1 - grown.current) ** 3;
    g.scale.setScalar(0.35 + 0.65 * k);
    g.position.z = (1 - k) * -3;
  });
  return <group ref={ref}>{children}</group>;
}

/** A lit canvas with one thing turning in the middle. */
export function Stage({
  look,
  camera,
  speed = 0.35,
  children,
}: {
  look: Look;
  camera: [number, number, number];
  speed?: number;
  children: React.ReactNode;
}) {
  return (
    <Canvas flat shadows="percentage" camera={{ position: camera, fov: 32 }} dpr={[1, 2]} gl={{ alpha: true }}>
      <hemisphereLight args={["#ffffff", "#8a7a68", 1.1]} />
      <ambientLight intensity={look.sun.ambient * 0.4} />
      <directionalLight position={[3, 6, 4]} intensity={look.sun.strength} color={look.sun.color} castShadow />
      <Turntable speed={speed}>{children}</Turntable>
    </Canvas>
  );
}
