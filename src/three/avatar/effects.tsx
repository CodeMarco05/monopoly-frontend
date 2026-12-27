"use client";

// Building blocks of the little scenes around the figures.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { AdditiveBlending, DoubleSide, type Group } from "three";

export const TINT: Record<string, { wood: string; accent: string; goods: string }> = {
  medieval: { wood: "#7a5230", accent: "#b8402f", goods: "#e2a33c" },
  roman: { wood: "#d9d2c0", accent: "#a8322b", goods: "#e8b93e" },
  modern: { wood: "#8a8f99", accent: "#2f7de1", goods: "#f2b134" },
  future: { wood: "#3a4560", accent: "#2ee6ff", goods: "#c04dff" },
};

type Part = {
  at?: [number, number, number];
  turn?: [number, number, number];
  color: string;
  glow?: boolean;
  /** See-through light, such as a beam. */
  light?: number;
} & (
  | { box: [number, number, number] }
  | { ball: number }
  | { rod: [number, number] }
  | { ring: number }
  | { cone: [number, number] }
);

export function Piece({ at = [0, 0, 0], turn, color, glow, light, ...shape }: Part) {
  return (
    <mesh
      position={at}
      rotation={turn ?? ("ring" in shape ? [-Math.PI / 2, 0, 0] : [0, 0, 0])}
      castShadow={!light && !glow}
      raycast={() => null}
    >
      {"box" in shape && <boxGeometry args={shape.box} />}
      {"ball" in shape && <icosahedronGeometry args={[shape.ball, 0]} />}
      {"rod" in shape && <cylinderGeometry args={[shape.rod[0], shape.rod[0], shape.rod[1], 8]} />}
      {"ring" in shape && <ringGeometry args={[shape.ring * 0.86, shape.ring, 24]} />}
      {"cone" in shape && <coneGeometry args={[shape.cone[0], shape.cone[1], 12, 1, !!light]} />}
      {light ? (
        <meshBasicMaterial color={color} transparent opacity={light} depthWrite={false} side={DoubleSide} blending={AdditiveBlending} />
      ) : glow || "ring" in shape ? (
        <meshBasicMaterial color={color} toneMapped={false} side={DoubleSide} />
      ) : (
        <meshStandardMaterial color={color} flatShading />
      )}
    </mesh>
  );
}

/** A part that moves; `t` runs in seconds. */
export function Moving({ play, children }: { play: (g: Group, t: number) => void; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => play(ref.current!, clock.elapsedTime));
  return <group ref={ref}>{children}</group>;
}

export const loop = (t: number, seconds: number) => (t / seconds) % 1;

/** Little clouds, drops or sparks that travel from `from` by `by` and fade. */
export function Puffs({
  from,
  by,
  color,
  size = 0.035,
  count = 4,
  seconds = 1.4,
  spread = 0.06,
  glow,
}: {
  from: [number, number, number];
  by: [number, number, number];
  color: string;
  size?: number;
  count?: number;
  seconds?: number;
  spread?: number;
  glow?: boolean;
}) {
  return Array.from({ length: count }, (_, i) => (
    <Moving
      key={i}
      play={(g, t) => {
        const k = loop(t + (i / count) * seconds, seconds);
        const side = Math.sin(i * 7.3) * spread * k;
        g.position.set(from[0] + by[0] * k + side, from[1] + by[1] * k, from[2] + by[2] * k + Math.cos(i * 3.1) * spread * k);
        g.scale.setScalar(0.4 + Math.sin(k * Math.PI));
      }}
    >
      <Piece ball={size} color={color} glow={glow} />
    </Moving>
  ));
}
