"use client";

// Choosing a field: the camera looks straight down and every field that can be
// chosen gets a target above it.
import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Vector3, type Group } from "three";
import type { Layout, Spot } from "./geometry";
import { Sign } from "./label";

type Controls = {
  target: Vector3;
  update(): void;
  addEventListener(type: "start", listener: () => void): void;
  removeEventListener(type: "start", listener: () => void): void;
};

/** A frame around a field that is yours; green where you can build. */
function Frame({ spot, hot, color }: { spot: Spot; hot: boolean; color: string }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => ref.current!.scale.setScalar((hot ? 1.08 : 1) * (1 + Math.sin(clock.elapsedTime * 3) * 0.025)));
  return (
    <group ref={ref} position={[spot.x, 1.6, spot.z]} rotation={[0, Math.PI / 4, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={10} raycast={() => null}>
        <ringGeometry args={[spot.room * 0.56, spot.room * 0.66, 4]} />
        <meshBasicMaterial color={color} toneMapped={false} depthTest={false} transparent />
      </mesh>
    </group>
  );
}

function Reticle({ spot, hot }: { spot: Spot; hot: boolean }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }, delta) => {
    const g = ref.current!;
    g.rotation.y += delta * (hot ? 3 : 0.8);
    const s = (hot ? 1.25 : 1) * (1 + Math.sin(clock.elapsedTime * 5) * 0.05);
    g.scale.setScalar(s * (spot.room / 2));
  });
  const color = hot ? "#ff2d3d" : "#ffffff";
  // Drawn over everything, so buildings never hide it.
  const paint = <meshBasicMaterial color={color} toneMapped={false} depthTest={false} transparent />;
  return (
    <group position={[spot.x, 1.7, spot.z]}>
      <group ref={ref}>
        {[0.78, 0.45].map((r) => (
          <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} renderOrder={10} raycast={() => null}>
            <ringGeometry args={[r - 0.09, r, 40]} />
            {paint}
          </mesh>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
            <mesh position={[0, 0, 0.82]} renderOrder={10} raycast={() => null}>
              <boxGeometry args={[0.1, 0.02, 0.42]} />
              {paint}
            </mesh>
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={10} raycast={() => null}>
          <circleGeometry args={[0.1, 20]} />
          {paint}
        </mesh>
      </group>
    </group>
  );
}

/** Fields within `radius` connections, in either direction. */
function around(layout: Layout, id: string, radius: number) {
  const hit = new Set([id]);
  let edge = [id];
  for (let i = 0; i < radius; i++) {
    edge = layout.connections.flatMap((c) =>
      edge.includes(c.from) && !hit.has(c.to) ? [c.to] : edge.includes(c.to) && !hit.has(c.from) ? [c.from] : [],
    );
    edge.forEach((f) => hit.add(f));
  }
  hit.delete(id);
  return [...hit];
}

export type Picking = {
  lots: string[];
  onPick: (id: string) => void;
  /** Shows what else is affected around the field under the pointer. */
  radius?: number;
  /** Percent an attack takes off price and rent. */
  percent?: number;
  /** Marks fields as yours, with a frame instead of a gun sight. */
  calm?: boolean;
  /** What choosing a field costs, shown on its target. */
  tag?: (id: string) => { text: string; free: boolean };
};

export type Standing = { houses: Record<string, number>; damage: Record<string, { percent: number }> };

/** Price and rent of a property now and after the attack, which replaces older damage. */
function Stats({ spot, percent, standing }: { spot: Spot; percent: number; standing: Standing }) {
  const { id, name, props } = spot.field;
  const houses = standing.houses[id] ?? 0;
  const old = standing.damage[id]?.percent ?? 0;
  const rows = [
    ["Price", props?.price],
    ["Rent", houses ? (props?.house_rents?.[houses - 1] ?? props?.rent) : props?.rent],
  ] as const;
  const at = (base: number, off: number) => Math.round((base * (100 - off)) / 100);
  return (
    <Html position={[spot.x, 1.8, spot.z]} center zIndexRange={[20, 10]} style={{ pointerEvents: "none" }}>
      <div className="w-max rounded-lg border-2 border-red-600 bg-popover px-2 py-1 text-xs text-popover-foreground shadow-lg">
        <p className="font-semibold">{name || "Property"}</p>
        {rows.map(([label, base]) => {
          if (typeof base !== "number") return null;
          const now = at(base, old);
          const next = at(base, percent);
          return (
            <p key={label} className="flex justify-between gap-2 tabular-nums">
              <span className="text-muted-foreground">{label}</span>
              {now === next ? (
                <span>{now}</span>
              ) : (
                <span>
                  <s className="text-red-500 decoration-red-500 decoration-2">{now}</s> <strong>{next}</strong>
                </span>
              )}
            </p>
          );
        })}
      </div>
    </Html>
  );
}

export function Targeting({
  layout,
  picking,
  height,
  standing,
}: {
  layout: Layout;
  picking: Picking;
  height: number;
  standing: Standing;
}) {
  const [hot, setHot] = useState<string>();
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as Controls | null;
  const settled = useRef(false);
  const flown = useRef(0);

  // Remember the view and give it back afterwards.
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

  // The camera is yours as soon as you move or zoom.
  useEffect(() => {
    if (!controls) return;
    const stop = () => void (settled.current = true);
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls]);

  useFrame((_, delta) => {
    if (!controls || settled.current) return;
    flown.current += delta;
    const k = Math.min(1, delta * 5);
    const goal = new Vector3(0, height, 0.01);
    camera.position.lerp(goal, k);
    controls.target.lerp(new Vector3(), k);
    controls.update();
    // The controls may not allow exactly this spot, so the flight also ends by itself.
    if (camera.position.distanceTo(goal) < 0.05 || flown.current > 1.5) settled.current = true;
  });

  useEffect(() => {
    if (hot) document.body.style.cursor = "crosshair";
    return () => void (document.body.style.cursor = "");
  }, [hot]);

  return (
    <>
      {picking.lots.map((id) => {
        const spot = layout.byId.get(id);
        if (!spot) return null;
        return (
          <group key={id}>
            {picking.calm ? (
              <Frame spot={spot} hot={hot === id} color={picking.tag?.(id).free ? "#22c55e" : "#f8fafc"} />
            ) : (
              <Reticle spot={spot} hot={hot === id} />
            )}
            {/* what you are aiming at, and what it costs; below the target as seen from above */}
            <Sign
              // Sized by the field, so it follows the screen and the zoom.
              width={spot.room * (hot === id ? 1.35 : 0.9)}
              at={[spot.x, 1.9, spot.z + spot.room * 0.48]}
              lines={[spot.field.name || spot.field.type.replaceAll("_", " "), ...(picking.tag ? [picking.tag(id).text] : [])]}
              back={picking.tag ? (picking.tag(id).free ? "#15803d" : picking.calm ? "#475569" : "#dc2626") : "#475569"}
            />
            {/* an easy area to hit, a little above the roofs */}
            <mesh
              position={[spot.x, 1.65, spot.z]}
              rotation={[-Math.PI / 2, 0, 0]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHot(id);
              }}
              onPointerOut={() => setHot(undefined)}
              onClick={(e) => {
                e.stopPropagation();
                if (e.delta < 5) picking.onPick(id);
              }}
            >
              <circleGeometry args={[spot.room * 0.46, 24]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
      {hot &&
        picking.percent !== undefined &&
        [hot, ...around(layout, hot, picking.radius ?? 0)].map((id) => {
          const spot = layout.byId.get(id);
          return spot?.field.type === "property" && <Stats key={id} spot={spot} percent={picking.percent!} standing={standing} />;
        })}
      {hot &&
        !!picking.radius &&
        around(layout, hot, picking.radius).map((id) => {
          const spot = layout.byId.get(id);
          return (
            spot && (
              <mesh key={id} position={[spot.x, 1.5, spot.z]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
                <ringGeometry args={[spot.room * 0.34, spot.room * 0.4, 4]} />
                <meshBasicMaterial color="#ff8a1f" toneMapped={false} depthTest={false} transparent />
              </mesh>
            )
          );
        })}
    </>
  );
}
