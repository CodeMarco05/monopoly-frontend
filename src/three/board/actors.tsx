"use client";

// Characters who act out the special moves while the log is played.
import { useFrame } from "@react-three/fiber";
import type { Vector3 } from "three";
import type { LogEntry, PlayerState } from "@/lib/types";
import { Avatar } from "@/three/avatar/avatar";
import { TILE_HEIGHT, type Layout } from "./geometry";
import { Label } from "./label";

type Cast = { file: string; at: [x: number, z: number]; turn?: number };

/** Says who just appeared, so nobody has to guess. */
const NAMES: Record<string, string> = {
  robber_hired: "The robber",
  lot_stolen: "The robber",
  house_destroyed: "The robber",
  robbery_failed: "The guard caught the robber",
  attack: "Raiders!",
  loan_taken: "The banker pays out",
  loan_payment: "The banker collects",
  loan_repaid: "The banker collects",
  sent_to_prison: "The guard arrests",
};

const figure = (name: string) => `characters/${name}.glb`;
const THIEF = figure("Rogue_Hooded");
const GUARD = figure("Knight");
const BANKER = figure("Mage");

/** Who shows up for which entry. */
function cast(type: string): Cast[] {
  if (type === "robber_hired" || type === "lot_stolen" || type === "house_destroyed") {
    return [{ file: THIEF, at: [0.35, 0.35] }];
  }
  if (type === "robbery_failed") {
    return [
      { file: THIEF, at: [-0.4, 0.4], turn: Math.PI / 2 },
      { file: GUARD, at: [0.4, 0.4], turn: -Math.PI / 2 },
    ];
  }
  if (type === "attack") {
    return [
      { file: figure("Skeleton_Warrior"), at: [-0.65, 0.3], turn: 0.7 },
      { file: figure("Skeleton_Mage"), at: [0.65, 0.3], turn: -0.7 },
      { file: figure("Skeleton_Warrior"), at: [0, 0.75], turn: Math.PI },
    ];
  }
  if (type === "loan_taken" || type === "loan_payment" || type === "loan_repaid") {
    return [{ file: BANKER, at: [0.55, 0.3], turn: -0.5 }];
  }
  if (type === "sent_to_prison") return [{ file: GUARD, at: [0.45, 0.4] }];
  return [];
}

export function Actors({
  event,
  layout,
  players,
  focus,
}: {
  event?: LogEntry;
  layout: Layout;
  players: PlayerState[];
  /** The follow camera looks here. */
  focus: React.RefObject<Vector3>;
}) {
  const actors = event ? cast(event.type) : [];
  // Where it happens: the field named, the prison, or where the player stands.
  const id = event?.lot ?? event?.to ?? players.find((p) => p.id === event?.player)?.position;
  const spot = actors.length ? layout.byId.get(id ?? "") : undefined;

  useFrame(() => {
    if (spot) focus.current.set(spot.x, TILE_HEIGHT, spot.z);
  });

  if (!spot) return null;
  const scale = spot.room / 2;
  const figures = actors.map((a, i) => (
    <group
      key={`${event!.type}${i}`}
      position={[spot.x + a.at[0] * scale, TILE_HEIGHT, spot.z + a.at[1] * scale]}
      rotation={[0, a.turn ?? 0, 0]}
      scale={1.25}
    >
      <Avatar file={a.file} mood="Cheer" />
    </group>
  ));
  return (
    <>
      {figures}
      <Label at={[spot.x, TILE_HEIGHT + 1.7, spot.z]} back="#111827" text={NAMES[event!.type]} />
    </>
  );
}
