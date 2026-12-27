"use client";

import { Button } from "@/components/ui/button";
import { Stage } from "@/three/ui/stage";
import { AVATARS, setAvatar, useAvatar, type AvatarId } from "@/lib/avatar";
import { useTheme } from "@/lib/theme";
import { Avatar } from "./avatar";
import { Built, useModel } from "@/three/engine/built";
import { LOOKS } from "@/three/worlds";
import { material } from "@/three/engine/materials";

function Classic({ seat, color }: { seat: number; color: string }) {
  const theme = useTheme();
  const look = LOOKS[theme];
  const model = useModel((kit) => look.tokens.token(kit, seat), `${theme}|pick${seat}`, true);
  return <Built model={model} look={look} team={color} />;
}

/** Choose your figure, shown turning on a little stand. */
export default function AvatarPicker({ seat = 0, color = "#e11d48" }: { seat?: number; color?: string }) {
  const look = LOOKS[useTheme()];
  const chosen = useAvatar();
  const { file } = AVATARS[chosen];
  return (
    <div className="flex flex-col gap-3">
      <div className="showcase-bg h-56 overflow-hidden rounded-xl">
        <Stage look={look} camera={[0, 0.9, 1.8]} speed={0.7}>
          <group position={[0, -0.32, 0]}>
            <mesh position={[0, -0.04, 0]} material={material(look.slab)} receiveShadow dispose={null}>
              <cylinderGeometry args={[0.36, 0.42, 0.08, 32]} />
            </mesh>
            {file ? <Avatar file={file} /> : <Classic seat={seat} color={color} />}
          </group>
        </Stage>
      </div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Your piece">
        {(Object.keys(AVATARS) as AvatarId[]).map((id) => (
          <Button
            key={id}
            type="button"
            size="sm"
            role="radio"
            aria-checked={chosen === id}
            variant={chosen === id ? "default" : "outline"}
            onClick={() => setAvatar(id)}
          >
            {AVATARS[id].name}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Saved in this browser. Other players see their own choice.</p>
    </div>
  );
}
