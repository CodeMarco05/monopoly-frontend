"use client";

import { useView } from "@/lib/view";
import { FIGURES, type FigureId } from "@/three/avatar/figures";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { Box3, Vector3, type Group, type Mesh, type MeshBasicMaterial } from "three";
import type { PlayerState } from "@/lib/types";
import { AVATARS, type AvatarId } from "@/lib/avatar";
import { activity, Prop, type Activity } from "@/three/avatar/activity";
import { Avatar } from "@/three/avatar/avatar";
import { Car } from "@/three/avatar/cars";
import { Classic, Coins, Craft, Lights } from "@/three/avatar/show";
import { Perform } from "@/three/avatar/perform";
import { Built, useModel } from "@/three/engine/built";
import { route, TILE_HEIGHT, type Layout, type Spot } from "./geometry";
import { facing, LAYER } from "./tile";
import type { Look } from "@/three/worlds";
import type { Model } from "@/three/engine/kit";

/** Players on one field line up in the lane between building and name. */
function stand(spot: Spot, slot: number, count: number, turn: number): [number, number] {
  const scale = spot.room / 2;
  const x = (slot - (count - 1) / 2) * Math.min(0.44, 1.7 / count) * scale;
  const z = 0.26 * scale;
  return [spot.x + x * Math.cos(turn) + z * Math.sin(turn), spot.z - x * Math.sin(turn) + z * Math.cos(turn)];
}

/** How much to shrink a figure so it fits its place in the lane. */
function fitting(model: Model) {
  const box = new Box3();
  for (const part of model.parts) {
    part.geometry.computeBoundingBox();
    box.union(part.geometry.boundingBox!);
  }
  const size = box.getSize(new Vector3());
  return Math.min(0.4 / Math.max(size.x, size.z), 0.55 / size.y);
}

function Token({
  layout,
  look,
  theme,
  position,
  seat,
  color,
  current,
  imprisoned,
  focus,
  onInspect,
  slot,
  count,
  avatar,
  houses,
}: {
  layout: Layout;
  /** Houses on the field the player is on. */
  houses: number;
  look: Look;
  theme: string;
  position: string;
  seat: number;
  color: string;
  current: boolean;
  imprisoned: boolean;
  /** Receives where the current player is, for the camera. */
  focus: React.RefObject<Vector3>;
  onInspect?: () => void;
  /** Place among the players on the same field. */
  slot: number;
  count: number;
  /** Only set for your own piece. */
  avatar?: AvatarId;
}) {
  const [prefs] = useView();
  // Your own figure shows in every world, the plain one too.
  const chosen = avatar ? AVATARS[avatar].file : null;
  // Figures made in code stand where the classic piece would.
  const figureId = chosen?.startsWith("built:") ? (chosen.slice(6) as FigureId) : undefined;
  const file = figureId ? null : chosen;
  const character = file?.startsWith("characters/") ? file : null;
  const vehicle = !!file && !character;
  const Show = !file ? Classic : file.startsWith("space/") ? Craft : Car;
  const walking = useRef(false);
  // The activity starts once the figure has arrived.
  const [busy, setBusy] = useState(false);
  const figure = useRef<Group>(null);
  const group = useRef<Group>(null);
  const marker = useRef<Group>(null);
  const pulse = useRef<Mesh>(null);
  const at = useRef(position);
  const hops = useRef<{ path: string[]; t: number }>({ path: [], t: 0 });
  const model = useModel((kit) => (figureId ? FIGURES[figureId](kit) : look.tokens.token(kit, seat)), `${theme}|${seat}|${figureId ?? ""}`);

  useEffect(() => {
    if (position === at.current) return;
    // Being sent to prison is a jump, not a walk.
    const path = imprisoned ? [at.current, position] : route(layout, at.current, position);
    hops.current = { path, t: 0 };
    at.current = position;
  }, [position, imprisoned, layout]);

  useFrame((frame, delta) => {
    const g = group.current!;
    const turn = facing(frame);
    const move = hops.current;
    let x: number, z: number;
    let y = TILE_HEIGHT;
    const a = layout.byId.get(move.path[0]);
    const b = layout.byId.get(move.path[1]);
    walking.current = !!(a && b);
    if (busy === walking.current) setBusy(!walking.current);
    // A figure looks where it walks, and at the camera when it stands.
    if (figure.current) {
      const heading = a && b ? Math.atan2(b.x - a.x, b.z - a.z) : turn + (file && !vehicle ? 1.15 : 0.6);
      const off = heading - figure.current.rotation.y;
      figure.current.rotation.y += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, delta * 10);
    }
    if (a && b) {
      move.t = Math.min(1, move.t + delta * 3.7);
      const [ax, az] = stand(a, slot, count, turn);
      const [bx, bz] = stand(b, slot, count, turn);
      x = ax + (bx - ax) * move.t;
      z = az + (bz - az) * move.t;
      y += Math.sin(move.t * Math.PI) * (imprisoned ? 3 : 0.8);
      if (move.t === 1) hops.current = { path: move.path.slice(1), t: 0 };
    } else {
      const spot = layout.byId.get(at.current);
      if (!spot) return;
      [x, z] = stand(spot, slot, count, turn);
    }
    g.position.set(x, y, z);
    if (current) focus.current.set(x, y, z);
    // The ring around the current player spreads out and fades, again and again.
    if (pulse.current) {
      const t = (frame.clock.elapsedTime * 0.9) % 1;
      pulse.current.scale.setScalar(1 + t * 0.35);
      (pulse.current.material as MeshBasicMaterial).opacity = 1 - t;
    }
    if (marker.current) marker.current.position.y = 0.95 + Math.sin(frame.clock.elapsedTime * 4) * 0.08;
  });

  const index = layout.spots.findIndex((s) => s.field.id === position);
  const doing: Activity = activity({
    type: layout.byId.get(position)?.field.type ?? "plain",
    start: position === layout.start,
    index,
    houses,
    imprisoned,
    theme,
  });

  return (
    <group ref={group}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onInspect?.();
      }}>
      {/* vehicles are long: shrunk until they fit the lane between building and name */}
      <group ref={figure} position={[0, LAYER.ring + 0.006, 0]} scale={Math.min(1, 4 / count) * (vehicle ? (file.startsWith("space/") ? 0.6 : 0.72) : 1)}>
        {character ? (
          <>
            <Avatar file={character} walking={walking} mood={doing.mood} />
            {/* crowded fields only have room for the props of whoever's turn it is */}
            {busy && !look.flat && prefs.activities && (count === 1 || current) && <Prop prop={doing.prop} theme={theme} />}
          </>
        ) : figureId ? (
          <group scale={fitting(model) * 1.3}>
            {/* what the field brings; the rest is the figure's own */}
            {busy && doing.prop === "pay" && <Coins />}
            {busy && (doing.prop === "bars" || doing.prop === "alarm") && <Lights y={0.8} />}
            <Perform id={figureId} walking={!busy}>
              <Built model={model} look={look} team={color} />
            </Perform>
          </group>
        ) : (
          <Show place={busy && !look.flat && prefs.activities ? doing.prop : undefined} theme={theme} color={color} file={file} idle={!busy || !prefs.activities}>
            {file ? (
              <Avatar file={file} walking={walking} />
            ) : (
              <group scale={fitting(model)}>
                <Built model={model} look={look} team={color} />
              </group>
            )}
          </Show>
        )}
      </group>
      {/* a disc in the player's color under the figure, rimmed to stand out on any ground */}
      {prefs.discs && (
        <group position={[0, LAYER.ring, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <circleGeometry args={[0.23, 32]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.002]}>
            <ringGeometry args={[0.23, 0.27, 32]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
          {current && (
            <mesh ref={pulse}>
              <ringGeometry args={[0.28, 0.32, 32]} />
              <meshBasicMaterial color={color} transparent toneMapped={false} />
            </mesh>
          )}
        </group>
      )}
      {current && (
        <group ref={marker}>
          <mesh rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.1, 0.18, 4]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        </group>
      )}
      {imprisoned && (
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.6, 9, 2, true]} />
          <meshBasicMaterial color="#1f2937" wireframe />
        </mesh>
      )}
    </group>
  );
}

export function Tokens({
  onInspect,
  mine,
  avatar,
  players,
  current,
  colors,
  houses,
  ...shared
}: {
  houses?: Record<string, number>;
  onInspect?: (seat: number) => void;
  /** Seat of the viewer and the figure chosen for it. */
  mine?: number;
  avatar: AvatarId;
  layout: Layout;
  look: Look;
  theme: string;
  players: PlayerState[];
  current?: number;
  colors: string[];
  focus: React.RefObject<Vector3>;
}) {
  return players.map((p, i) => (
    <Token
      key={p.id}
      {...shared}
      position={p.position}
      houses={houses?.[p.position] ?? 0}
      onInspect={() => onInspect?.(i)}
      slot={players.slice(0, i).filter((o) => o.position === p.position).length}
      count={players.filter((o) => o.position === p.position).length}
      seat={i}
      avatar={i === mine ? avatar : undefined}
      color={colors[i % colors.length]}
      current={i === current}
      imprisoned={!!p.statuses?.some((s) => s.name === "prison")}
    />
  ));
}
