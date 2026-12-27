"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AVATARS, setAvatar, useAvatar, type AvatarId } from "@/lib/avatar";
import { outside } from "@/lib/sizes";
import { useTheme } from "@/lib/theme";
import { Built, useModel } from "@/three/engine/built";
import { material } from "@/three/engine/materials";
import { FigureIcon } from "@/three/ui/icon";
import { Stage } from "@/three/ui/stage";
import { LOOKS } from "@/three/worlds";
import { Avatar } from "./avatar";
import { FIGURES, type FigureId } from "./figures";
import { Perform } from "./perform";

/** A figure made in code, or the classic piece of the seat. */
function Made({ id, seat, color }: { id?: FigureId; seat: number; color: string }) {
  const theme = useTheme();
  const look = LOOKS[theme];
  const model = useModel((kit) => (id ? FIGURES[id](kit) : look.tokens.token(kit, seat)), `${theme}|pick${seat}|${id ?? ""}`, true);
  return <Built model={model} look={look} team={color} />;
}

/** Choose your figure: look at it large and turning first, then take it. */
export default function AvatarPicker({ seat = 0, color = "#e11d48", onClose }: { seat?: number; color?: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const look = LOOKS[useTheme()];
  const chosen = useAvatar();
  const [shown, setShown] = useState<AvatarId>(chosen);
  const { file, name } = AVATARS[shown];
  const made = file?.startsWith("built:") ? (file.slice(6) as FigureId) : undefined;

  return (
    <dialog
      ref={ref}
      aria-label="Your figure"
      onClose={onClose}
      onPointerDown={(e) => outside(e) && onClose()}
      className="inspect m-auto h-[min(40rem,92vh)] w-[min(64rem,96vw)] rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl"
    >
      <div className="grid h-full grid-rows-[minmax(14rem,1fr)_auto] gap-4 p-4 md:grid-cols-[minmax(0,1fr)_26rem] md:grid-rows-1">
        <div className="showcase-bg relative min-h-0 overflow-hidden rounded-xl">
          <Stage look={look} camera={[0, 0.75, 1.7]} speed={0.7}>
            <group position={[0, -0.32, 0]}>
              <mesh position={[0, -0.04, 0]} material={material(look.slab)} receiveShadow dispose={null}>
                <cylinderGeometry args={[0.4, 0.46, 0.08, 32]} />
              </mesh>
              {file && !made ? (
                <Avatar file={file} />
              ) : made ? (
                <Perform key={made} id={made}>
                  <Made id={made} seat={seat} color={color} />
                </Perform>
              ) : (
                <Made seat={seat} color={color} />
              )}
            </group>
          </Stage>
          <p className="font-heading pointer-events-none absolute inset-x-0 bottom-2 text-center text-2xl font-bold">{name}</p>
        </div>
        <div className="flex min-h-0 flex-col gap-3">
          <h2 className="font-heading text-2xl font-bold">Your figure</h2>
          <div role="radiogroup" aria-label="Your piece" className="grid min-h-0 flex-1 content-start gap-1.5 overflow-y-auto [grid-template-columns:repeat(auto-fill,minmax(5.5rem,1fr))]">
            {(Object.keys(AVATARS) as AvatarId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={shown === id}
                aria-label={AVATARS[id].name}
                onClick={() => setShown(id)}
                className={`flex cursor-pointer flex-col items-center rounded-xl border-2 p-1 transition hover:-translate-y-0.5 hover:shadow ${shown === id ? "border-primary bg-primary/10" : "border-border"}`}
              >
                <FigureIcon id={id} seat={seat} color={color} size={60} />
                <span className="line-clamp-1 text-[0.65rem]">{AVATARS[id].name}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Saved in this browser. Other players see their own choice.</p>
          <div className="flex gap-2">
            <Button
              className="h-11 flex-1 text-base"
              onClick={() => {
                setAvatar(shown);
                onClose();
              }}
            >
              Use this figure
            </Button>
            <Button variant="ghost" className="h-11" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
