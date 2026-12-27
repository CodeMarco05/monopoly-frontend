"use client";

import { useView } from "@/lib/view";
import { useFrame, type RootState } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { ExtrudeGeometry, Path, Shape, type Group, type Mesh } from "three";
import { Built, useModel } from "@/three/engine/built";
import { seeded, TILE_HEIGHT, type Spot } from "./geometry";
import { plateTexture } from "./plate";
import { Terrain, useGround } from "@/three/environment/terrain";
import type { Look } from "@/three/worlds";
import { OwnModel, Prop } from "@/three/engine/prop";
import { flag } from "@/three/worlds/parts";
import { material } from "@/three/engine/materials";

export type TileState = {
  isStart: boolean;
  owner?: { color: string; name: string };
  houses: number;
  forSale: boolean;
  auction: boolean;
  /** Can be chosen right now, as a direction or a building lot. */
  target: boolean;
  selected: boolean;
  /** Percent taken off by an attack. */
  damaged?: number;
  /** Same group as the property that is picked. */
  grouped?: boolean;
  /** A property nobody owns yet, left bare so that owned ones stand out. */
  vacant?: boolean;
};

// Special fields get their own color and sign, so they stand out from streets.
const SPECIAL: Record<string, { color: string; sign: string; label: string }> = {
  start: { color: "#15803d", sign: "➤", label: "Start" },
  tax: { color: "#a16207", sign: "¤", label: "Tax" },
  prison: { color: "#475569", sign: "▥", label: "Prison" },
  go_to_prison: { color: "#b91c1c", sign: "⚠", label: "Go to prison" },
  plain: { color: "#0f766e", sign: "❖", label: "Free space" },
};

/** Turns toward the camera in quarter turns, so writing is never upside down. */
export function facing(state: Pick<RootState, "controls">) {
  const controls = state.controls as unknown as { getAzimuthalAngle(): number } | null;
  return Math.round((controls?.getAzimuthalAngle() ?? 0) / (Math.PI / 2)) * (Math.PI / 2);
}

function kindOf(spot: Spot, isStart: boolean) {
  if (spot.field.type === "property") return "property";
  if (isStart) return "start";
  return spot.field.type in SPECIAL ? spot.field.type : "plain";
}

function writing(spot: Spot, kind: string, state: TileState) {
  const p = spot.field.props ?? {};
  if (kind !== "property") {
    const s = SPECIAL[kind];
    const extra = kind === "tax" ? `Pay ${p.amount ?? "?"}` : s.label;
    return `${s.sign} ${extra}`;
  }
  if (state.auction) return "AUCTION";
  if (state.forSale) return `FOR SALE  ${p.price}`;
  if (state.owner) {
    const rent = state.houses ? (p.house_rents?.[state.houses - 1] ?? p.rent) : p.rent;
    return `${state.owner.name} · ${rent}`;
  }
  return `Price ${p.price ?? "?"}`;
}

/**
 * Everything that lies on a field has its own height, so nothing flickers:
 * owner band, name plate, player ring, then the frames around the field.
 */
/** How far decoration reaches, so it stays off the border of the field. */
const INSIDE = 0.8;

export const LAYER = { band: 0.02, plate: 0.034, ring: 0.05, frame: 0.06 };

/** A pulsing frame on the ground, for whatever needs attention. */
function Highlight({ color, radius, speed = 4, level = 0 }: { color: string; radius: number; speed?: number; level?: number }) {
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const s = 1 + Math.sin(clock.elapsedTime * speed) * 0.05;
    ring.current!.scale.set(s, s, s);
  });
  return (
    <mesh ref={ring} position={[0, LAYER.frame + level * 0.015, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} raycast={() => null}>
      <ringGeometry args={[radius * 1.36, radius * 1.52, 4]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

export function Tile({
  spot,
  state,
  look,
  theme,
  order,
  index,
  onClick,
  onInspect,
}: {
  spot: Spot;
  state: TileState;
  look: Look;
  theme: string;
  /** Position among the fields of the same kind. */
  order: number;
  /** Position of the field on the map. */
  index: number;
  onClick: () => void;
  onInspect?: () => void;
}) {
  const [prefs] = useView();
  const { field, corners, room } = spot;
  const kind = kindOf(spot, state.isStart);
  const color = kind === "property" ? field.color || "#3b6fd4" : SPECIAL[kind].color;
  // Triangles, circles and the like have less room than their bounding box.
  const scale = (room / 2) * (corners.length === 4 ? 1 : 0.8);
  const content = useRef<Group>(null);
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  const geometry = useMemo(() => {
    const shape = new Shape();
    corners.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    const body = new ExtrudeGeometry(shape, { depth: TILE_HEIGHT, bevelEnabled: false });
    body.rotateX(-Math.PI / 2);
    return body;
  }, [corners]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  // A wide band in the owner's color along the edge of the field.
  const band = useMemo(() => {
    const shape = new Shape();
    const hole = new Path();
    corners.forEach(([x, z], i) => {
      if (i) shape.lineTo(x, -z);
      else shape.moveTo(x, -z);
      if (i) hole.lineTo(x * 0.84, -z * 0.84);
      else hole.moveTo(x * 0.84, -z * 0.84);
    });
    shape.holes.push(hole);
    const g = new ExtrudeGeometry(shape, { depth: LAYER.band, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [corners]);
  useEffect(() => () => band.dispose(), [band]);

  const bounds = useMemo(() => {
    // Caps of the tile are mapped by shape coordinates, where y is -z.
    const xs = corners.map((c) => c[0]);
    const ys = corners.map((c) => -c[1]);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    return { minX, minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY };
  }, [corners]);
  const ground = useGround(theme, field.id, bounds);

  const title = field.name || (kind === "property" ? "Street" : SPECIAL[kind].label);
  const owner = state.owner?.color;
  // How far the name plate reaches, in the field's own measure.
  const edge = (owner ? 0.84 : 1) * (corners.length === 4 ? 1 : 0.8);
  const sub = (state.damaged ? `▼${state.damaged}%  ` : "") + writing(spot, kind, state);
  const plate = useMemo(
    () => plateTexture({ title, sub, color, special: kind !== "property" }),
    [title, sub, color, kind],
  );
  useEffect(() => () => plate.dispose(), [plate]);

  const { assets, built } = look;
  const pieces = !assets
    ? []
    : kind === "property"
      ? assets.property(order)
      : kind === "plain"
        ? assets.plain(order)
        : assets.special[kind as keyof typeof assets.special];

  const price = field.props?.price ?? 100;
  const height = 0.5 + Math.min(price, 500) / 600;
  const model = useModel((kit) => {
    if (!built) return;
    const random = seeded(field.id);
    if (kind === "property") built.property(kit, random, height, order);
    else if (kind === "start") built.start(kit);
    else if (kind === "tax") built.tax(kit);
    else if (kind === "prison") built.prison(kit);
    else if (kind === "go_to_prison") built.arrest(kit);
    else built.plain(kit, random);
  }, `${theme}|${field.id}|${kind}|${height}|${order}`, true);

  const max = field.props?.house_rents?.length ?? 0;
  const houses = Math.min(state.houses, 8);
  // Houses stand in two rows at the sides.
  const spots = Array.from({ length: houses }, (_, i): [number, number] => [
    i % 2 ? 0.64 : -0.64,
    -0.66 + Math.floor(i / 2) * 0.29,
  ]);
  const extras = useModel((kit) => {
    if (state.owner) flag(kit, 0.82, 0, -0.82, "team", 2.1);
    // Houses stand on a pad, also where there is water.
    spots.forEach(([x, z]) => kit.box("trim", 0.3, 0.025, 0.26, x, 0, z));
    if (built) spots.forEach(([x, z], i) => built.house(kit.moves("bob", [x, 0.025, z]), seeded(`${field.id}${i}`)));
    if (max > 0 && state.houses >= max) kit.moves("spin", [0, 2.2, -0.25]).box("gold", 0.2, 0.2, 0.2);
    if (state.damaged) {
      // smoke, rubble and a warning light
      kit.smoke.push([-0.3, 0.5, -0.45], [0.25, 0.35, -0.3]);
      for (let i = 0; i < 9; i++) kit.box("trim", 0.1, 0.07, 0.1, -0.5 + (i % 5) * 0.24, 0, -0.14 + (i % 2) * 0.14, i);
      kit.moves("blinkA", [0, 1.6, -0.45]).ball("alarmRed", 0.1);
    }
    // Something that moves on the special fields.
    if (kind === "go_to_prison" && !built) {
      kit.moves("blinkA", [-0.3, 1.5, -0.25]).ball("alarmRed", 0.11);
      kit.moves("blinkB", [0.3, 1.5, -0.25]).ball("alarmBlue", 0.11);
    }
    if (kind === "tax" && !built) {
      const coin = kit.moves("spin", [0, 1.55, -0.25]);
      coin.ring("gold", 0.17, 0.06, 0, 0, 0, [0, 0, 0]);
    }
  }, `${theme}|${field.id}|${!!state.owner}|${state.houses}|${max}|${!!state.damaged}`);

  useFrame((frame, delta) => {
    const k = Math.min(1, delta * 8);
    const c = content.current!;
    const turn = facing(frame) - c.rotation.y;
    c.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
  });

  const standard = (
    <>
      {pieces.map((piece, i) => (
        <Prop key={`${theme}${i}`} {...piece} />
      ))}
      <Built model={model} look={look} team={state.owner?.color} />
    </>
  );

  return (
    <group
      position={[spot.x, 0, spot.z]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta < 5) onClick(); // not the end of a camera drag
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onInspect?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <group>
        <mesh
          geometry={geometry}
          material={[
            look.flat || state.vacant ? material(look.slab) : ground,
            material(look.slab),
          ]}
          receiveShadow
          castShadow
          dispose={null}
        />
        {owner && (
          <mesh geometry={band} position={[0, TILE_HEIGHT + 0.002, 0]} raycast={() => null} dispose={null}>
            <meshBasicMaterial color={owner} toneMapped={false} />
          </mesh>
        )}
        <group ref={content} position={[0, TILE_HEIGHT, 0]} scale={scale}>
          {/* kept inside the owner's border */}
          {!look.flat && !state.vacant && prefs.decorations && (
            <group scale={[INSIDE, 1, INSIDE]}>
              <Terrain seed={field.id} index={index} busy={state.houses > 0 || (kind !== "property" && !(kind === "plain" && !assets))} theme={theme} look={look} />
            </group>
          )}
          {/* Back: building. Middle: lane for players. Front: name. */}
          <group position={[0, 0, -0.46]} scale={0.76}>
            {state.vacant ? null : !look.flat && field.model && /^https?:\/\//.test(field.model) ? (
              <OwnModel url={field.model} instead={standard} />
            ) : (
              standard
            )}
          </group>
          {assets &&
            spots.map((at, i) => <Prop key={`${theme}h${i}`} {...assets.house} at={at} />)}
          <Built model={extras} look={look} team={state.owner?.color} />
          {kind === "property" && prefs.bands && !prefs.plates && (
            <mesh position={[0, LAYER.plate / scale, 0.39]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
              <planeGeometry args={[1.84, 0.2]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
          )}
          {/* up to the edge of the field, or up to the owner's border */}
          {prefs.plates && (
            <mesh position={[0, LAYER.plate / scale, edge - edge * 0.33]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[edge * 2, edge * 0.66]} />
              <meshBasicMaterial map={plate} toneMapped={false} />
            </mesh>
          )}
        </group>
      </group>
      {/* One frame at a time, the most pressing one. */}
      {state.target ? (
        <Highlight color="#06b6d4" radius={room * 0.6} speed={6} level={3} />
      ) : state.auction ? (
        <Highlight color="#f59e0b" radius={room * 0.57} speed={8} level={2} />
      ) : state.forSale ? (
        <Highlight color="#22c55e" radius={room * 0.57} level={2} />
      ) : state.selected ? (
        <Highlight color="#0f172a" radius={room * 0.55} speed={0} level={1} />
      ) : state.grouped ? (
        <Highlight color={color} radius={room * 0.57} speed={3} level={1} />
      ) : null}
    </group>
  );
}
