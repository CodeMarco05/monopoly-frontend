"use client";

import { Avatar } from "@/three/avatar/avatar";
import { AVATARS, type AvatarId } from "@/lib/avatar";
import { useApi } from "@/hooks/use-api";
import type { FieldDetails, PlayerState } from "@/lib/types";
import { Inspect, type Fact } from "@/three/ui/inspect";
import { Stage } from "@/three/ui/stage";
import { Built, useModel } from "@/three/engine/built";
import type { Spot } from "./geometry";
import { Tile, type TileState } from "./tile";
import type { Look } from "@/three/worlds";

export function FieldInspect({
  spot,
  state,
  look,
  theme,
  order,
  index,
  players,
  names,
  gameId,
  onClose,
}: {
  spot: Spot;
  state: TileState;
  look: Look;
  theme: string;
  order: number;
  index: number;
  players: PlayerState[];
  names: string[];
  gameId?: string;
  onClose: () => void;
}) {
  const { field } = spot;
  // In a game the server says what counts right now, with all rules applied.
  const { data } = useApi<FieldDetails>(
    gameId ? `/games/${gameId}/fields/${encodeURIComponent(field.id)}` : null,
  );
  const now = data?.property;
  const p = { ...field.props, ...(now && { price: now.price, rent: now.rent, house_rents: now.house_rents ?? undefined }) };
  const visitors = data?.visitors;
  const here = players.flatMap((pl, i) =>
    (visitors ? visitors.includes(pl.id) : pl.position === field.id) ? [names[i] ?? "Player"] : [],
  );
  const facts: Fact[] = [];
  if (state.isStart) facts.push(["", "Where everyone begins"]);
  if (field.type === "property") {
    facts.push(
      ["Price", p.price],
      ["Rent", p.rent],
      ...(p.house_rents ?? []).map((rent, i): Fact => [`Rent with ${i + 1} house${i ? "s" : ""}`, rent]),
    );
    if (p.house_cost !== undefined) facts.push(["Cost of a house", p.house_cost]);
    if (p.group) facts.push(["Group", p.group]);
    if (now && now.price !== now.base_price) facts.push(["Normal price", now.base_price]);
    if (now?.damage) {
      const until = now.damage.until_turn ? `until turn ${now.damage.until_turn}` : "for good";
      facts.push(["Damaged", `${now.damage.percent} % ${until}`]);
    }
    facts.push(["Owner", state.owner?.name ?? "Nobody yet"], ["Houses", state.houses]);
    if (state.forSale) facts.push(["Right now", "For sale"]);
    if (state.auction) facts.push(["Right now", "In auction"]);
  }
  if (field.type === "tax") facts.push(["Tax to pay", p.amount]);
  if (field.type === "prison") facts.push(["", "Players in prison wait here"]);
  if (field.type === "go_to_prison") facts.push(["", "Ending here sends you to prison"]);
  facts.push(["Standing here", here.join(", ") || "Nobody"]);

  return (
    <Inspect
      title={field.name || field.id}
      subtitle={state.isStart ? "Start" : field.type.replaceAll("_", " ")}
      color={field.type === "property" ? field.color : undefined}
      facts={facts.filter(([label]) => label)}
      onClose={onClose}
      model={
        <Stage look={look} camera={[0, 3.1, 4.3]}>
          <group position={[0, -0.45, 0]} scale={2 / spot.room}>
            <Tile
              spot={{ ...spot, x: 0, z: 0 }}
              state={{ ...state, selected: false, target: false }}
              look={look}
              theme={theme}
              order={order}
              index={index}
              onClick={() => {}}
            />
          </group>
        </Stage>
      }
    >
      {facts
        .filter(([label]) => !label)
        .map(([, note]) => (
          <p key={String(note)} className="text-sm">
            {note}
          </p>
        ))}
    </Inspect>
  );
}

function Piece({ look, seat, color, theme }: { look: Look; seat: number; color: string; theme: string }) {
  const model = useModel((kit) => look.tokens.token(kit, seat), `${theme}|piece${seat}`, true);
  return <Built model={model} look={look} team={color} />;
}

export function PlayerInspect({
  player,
  seat,
  name,
  color,
  look,
  theme,
  avatar,
  fieldName,
  onClose,
}: {
  player: PlayerState;
  seat: number;
  name: string;
  color: string;
  look: Look;
  theme: string;
  avatar?: AvatarId;
  fieldName: (id: string) => string;
  onClose: () => void;
}) {
  const facts: Fact[] = [
    ["Cash", player.cash],
    ["Standing on", fieldName(player.position)],
    ["Properties", player.lots?.length ?? 0],
    ["Status", player.statuses?.map((s) => s.name).join(", ") || "Free"],
    ...Object.entries(player.stats ?? {}).map(([key, value]): Fact => [key.replaceAll("_", " "), value]),
  ];
  return (
    <Inspect
      title={name}
      subtitle={`Player ${seat + 1}`}
      color={color}
      facts={facts}
      onClose={onClose}
      model={
        <Stage look={look} camera={[0, 0.9, 1.9]} speed={0.6}>
          <group position={[0, -0.25, 0]}>
            {avatar && AVATARS[avatar].file ? (
              <Avatar file={AVATARS[avatar].file} />
            ) : (
              <Piece look={look} seat={seat} color={color} theme={theme} />
            )}
          </group>
        </Stage>
      }
    >
      {!!player.lots?.length && <p className="text-sm">{player.lots.map(fieldName).join(" · ")}</p>}
    </Inspect>
  );
}
