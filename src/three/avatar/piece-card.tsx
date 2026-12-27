"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AVATARS, useAvatar } from "@/lib/avatar";

const AvatarPicker = dynamic(() => import("./avatar-picker"), { ssr: false });
const FigureIcon = dynamic(() => import("@/three/ui/icon").then((m) => m.FigureIcon), { ssr: false });

export function PieceCard({ seat = 0, color = "#e11d48" }: { seat?: number; color?: string }) {
  const chosen = useAvatar();
  const [choosing, setChoosing] = useState(false);
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Your piece</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center gap-3">
        <FigureIcon id={chosen} seat={seat} color={color} size={72} />
        <span className="flex-1 font-semibold">{AVATARS[chosen].name}</span>
        <Button variant="outline" onClick={() => setChoosing(true)}>
          Choose figure
        </Button>
        {choosing && <AvatarPicker seat={seat} color={color} onClose={() => setChoosing(false)} />}
      </CardContent>
    </Card>
  );
}

/** The same choice on top of a running game. */
export function PieceDialog({ seat, color, onClose }: { seat: number; color: string; onClose: () => void }) {
  return <AvatarPicker seat={seat} color={color} onClose={onClose} />;
}
