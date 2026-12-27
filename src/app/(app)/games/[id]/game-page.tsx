"use client";

import { useParams } from "next/navigation";
import { GameView } from "@/components/game/game-view";

export function GamePage() {
  const { id } = useParams<{ id: string }>();
  return <GameView key={id} id={id} />;
}
