"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Euler, Quaternion, type Group } from "three";
import { dieTexture } from "./plate";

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

function Die({ value, cube, index, count, height }: { value: number; cube: boolean; index: number; count: number; height: number }) {
  const ref = useRef<Group>(null);
  const time = useRef(0);
  const textures = useMemo(
    () => FACES.map((face) => dieTexture(cube ? face : value, "#ffffff", "#14202e")),
    [value, cube],
  );
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  const rest = useMemo(
    () => new Quaternion().setFromEuler(new Euler(...(cube ? (UP[value] ?? UP[1]) : UP[1]))),
    [value, cube],
  );

  useFrame((_, delta) => {
    const g = ref.current!;
    time.current += delta;
    const t = time.current;
    // Tumble, settle on the value, then get out of the way.
    if (t < 1) {
      g.rotation.x += delta * (11 + index * 3);
      g.rotation.z += delta * (8 - index);
    } else {
      g.quaternion.slerp(rest, Math.min(1, delta * 10));
    }
    g.position.y = height + Math.abs(Math.cos(Math.min(t, 1) * Math.PI * 2.5)) * (1 - Math.min(t, 1)) * 3;
    g.visible = t < 4.5;
  });

  return (
    <group ref={ref} position={[(index - (count - 1) / 2) * 1.1, height, 0]}>
      <mesh raycast={() => null}>
        <boxGeometry args={[0.75, 0.75, 0.75]} />
        {textures.map((texture, i) => (
          <meshBasicMaterial key={i} attach={`material-${i}`} map={texture} toneMapped={false} />
        ))}
      </mesh>
    </group>
  );
}

/** Mount with a new key to throw them again. */
export function Dice({ values, sides, height }: { values: number[]; sides: number; height: number }) {
  return values.map((value, i) => (
    <Die key={i} index={i} count={values.length} value={value} cube={sides === 6} height={height} />
  ));
}
