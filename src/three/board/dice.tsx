"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Euler, Quaternion, SRGBColorSpace, type Group } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// Box faces are +x, -x, +y, -y, +z, -z. These turn a value to the top.
const FACES = [3, 4, 1, 6, 2, 5];
const UP: Record<number, [number, number, number]> = {
  1: [0, 0, 0],
  2: [-Math.PI / 2, 0, 0],
  3: [0, 0, Math.PI / 2],
  4: [0, 0, -Math.PI / 2],
  5: [Math.PI / 2, 0, 0],
  6: [Math.PI, 0, 0],
};

/** Where the eyes of a face sit, in thirds of it. */
const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

export type DieLook = { body: string; pip: string; one?: string; metal: number; rough: number; glow?: boolean };

function face(value: number, pips: boolean, look: DieLook) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.fillStyle = look.body;
  g.fillRect(0, 0, 128, 128);
  const color = value === 1 ? (look.one ?? look.pip) : look.pip;
  g.fillStyle = color;
  if (look.glow) {
    g.shadowColor = color;
    g.shadowBlur = 14;
  }
  if (pips) {
    for (const [col, row] of PIPS[value]) {
      g.beginPath();
      g.arc(32 + col * 32, 32 + row * 32, value === 1 ? 17 : 12, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "800 68px system-ui, sans-serif";
    g.fillText(String(value), 64, 68);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function Die({ value, cube, index, count, height, look }: { value: number; cube: boolean; index: number; count: number; height: number; look: DieLook }) {
  const ref = useRef<Group>(null);
  const time = useRef(0);
  // Six sides have eyes; other dice wear their number on every side.
  const textures = useMemo(() => FACES.map((side) => face(cube ? side : value, cube, look)), [value, cube, look]);
  const geometry = useMemo(() => new RoundedBoxGeometry(0.8, 0.8, 0.8, 4, 0.14), []);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  // Each lies a little turned, as thrown dice do.
  const rest = useMemo(
    () =>
      new Quaternion()
        .setFromEuler(new Euler(0, (index % 2 ? -1 : 1) * 0.35, 0))
        .multiply(new Quaternion().setFromEuler(new Euler(...(cube ? (UP[value] ?? UP[1]) : UP[1])))),
    [value, cube, index],
  );

  useFrame((_, delta) => {
    const g = ref.current!;
    time.current += delta;
    const t = time.current;
    // Tumble, bounce, then settle on the value.
    if (t < 1) {
      g.rotation.x += delta * (11 + index * 3);
      g.rotation.z += delta * (8 - index);
    } else {
      g.quaternion.slerp(rest, Math.min(1, delta * 10));
    }
    g.position.y = height + Math.abs(Math.cos(Math.min(t, 1) * Math.PI * 2.5)) * (1 - Math.min(t, 1)) * 1.2;
  });

  return (
    <group ref={ref} position={[(index - (count - 1) / 2) * 1.08, height, index % 2 ? 0.18 : -0.12]}>
      <mesh geometry={geometry} castShadow raycast={() => null}>
        {textures.map((texture, i) => (
          <meshStandardMaterial
            key={i}
            attach={`material-${i}`}
            map={texture}
            metalness={look.metal}
            roughness={look.rough}
            emissive={look.glow ? "#ffffff" : "#000000"}
            emissiveMap={look.glow ? texture : null}
            emissiveIntensity={look.glow ? 0.7 : 0}
          />
        ))}
      </mesh>
    </group>
  );
}

/** Mount with a new key to throw them again. */
export function Dice({ values, sides, height, look }: { values: number[]; sides: number; height: number; look: DieLook }) {
  return values.map((value, i) => (
    <Die key={i} index={i} count={values.length} value={value} cube={sides === 6} height={height} look={look} />
  ));
}
