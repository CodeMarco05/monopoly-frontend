"use client";

// Money on the move: coins fly from who pays to who gets it, with the amounts
// written above both.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { moneyFlow } from "@/lib/events";
import type { LogEntry, PlayerState } from "@/lib/types";
import { TILE_HEIGHT, type Layout } from "./geometry";
import { Label } from "./label";

type Point = [number, number, number];

function Coin({ from, to, delay }: { from: Point; to: Point; delay: number }) {
  const ref = useRef<Group>(null);
  const start = useRef<number>(null);
  useFrame(({ clock }) => {
    start.current ??= clock.elapsedTime;
    const k = ((clock.elapsedTime - start.current) / 1.2 - delay + 10) % 1;
    const g = ref.current!;
    g.position.set(
      from[0] + (to[0] - from[0]) * k,
      from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * 1.4,
      from[2] + (to[2] - from[2]) * k,
    );
    g.rotation.set(k * 14, delay * 9, k * 6);
    g.scale.setScalar(Math.min(1, Math.sin(k * Math.PI) * 3));
  });
  return (
    <group ref={ref}>
      <mesh raycast={() => null}>
        <cylinderGeometry args={[0.14, 0.14, 0.035, 14]} />
        <meshBasicMaterial color="#ffcb2e" toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Money({
  event,
  layout,
  players,
  names,
}: {
  event?: LogEntry;
  layout: Layout;
  players: PlayerState[];
  names: string[];
}) {
  const flow = event && moneyFlow(event);
  if (!flow) return null;
  const spotOf = (id: string | null) => layout.byId.get(players.find((p) => p.id === id)?.position ?? "");
  const payer = spotOf(flow.from);
  const payee = spotOf(flow.to);
  const here = payer ?? payee;
  if (!here) return null;
  // The bank has no place on the board: its money comes from and goes up above.
  const bank: Point = [here.x, 3.4, here.z - 1.2];
  const at = (spot: typeof here, shift = 0): Point => [spot.x + shift, TILE_HEIGHT + 0.7, spot.z];
  const together = payer && payee && payer === payee;
  const from = payer ? at(payer, together ? -0.5 : 0) : bank;
  const to = payee ? at(payee, together ? 0.5 : 0) : bank;
  const who = (id: string | null) => names[players.findIndex((p) => p.id === id)] ?? "Bank";

  return (
    <group key={`${event.type}${flow.amount}${flow.from}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <Coin key={i} from={from} to={to} delay={i / 9} />
      ))}
      <Label at={[from[0], from[1] + 0.45, from[2]]} back="#dc2626" text={`${who(flow.from)} −${flow.amount}`} />
      <Label at={[to[0], to[1] + 1.05, to[2]]} back="#059669" text={`${who(flow.to)} +${flow.amount}`} />
    </group>
  );
}
