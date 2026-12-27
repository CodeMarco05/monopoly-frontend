"use client";

import { useState } from "react";
import { Built, useModel } from "@/three/engine/built";
import { seeded } from "@/three/board/geometry";
import { Prop } from "@/three/engine/prop";
import { LOOKS } from "@/three/worlds";
import type { Piece } from "@/three/worlds/assets";
import { Water, blob } from "@/three/environment/water";
import { material } from "@/three/engine/materials";
import { THEMES, useTheme, type ThemeId } from "@/lib/theme";
import { Inspect } from "./inspect";
import { Stage } from "./stage";

export type SceneName = "games" | "maps" | "loans" | "profile";

const ABOUT: Record<SceneName, [title: string, text: string]> = {
  games: ["The town square", "Where tables open. Pick a game, or set up your own with your own rules."],
  maps: ["The drawing table", "Boards are built from fields and one-way roads. Copy a ready-made one to change it."],
  loans: ["The bank", "Try out what borrowing would cost. In a game, borrow from the Bank panel at any time."],
  profile: ["Your estate", "Everything counted over all your games is listed on this page."],
};

const POND = blob(seeded("diorama"), 0.15, 0.85, 0.75, 0.3);

function Island({ scene, theme }: { scene: SceneName; theme: ThemeId }) {
  const look = LOOKS[theme];
  const { assets, built } = look;
  const spread = (pieces: Piece[], x: number, z: number) =>
    pieces.map((p, i) => <Prop key={`${theme}${x}${i}`} {...p} at={[x + (p.at?.[0] ?? 0), z + (p.at?.[1] ?? 0)]} />);

  // Worlds without model files are built in code.
  const model = useModel(
    (kit) => {
      if (!built) return;
      const main = kit.moves("bob", [0, 0, -0.15]);
      if (scene === "loans") built.tax(main);
      else if (scene === "profile") built.start(main);
      else if (scene === "maps") built.property(main, seeded("m"), 1.2, 3);
      else built.property(main, seeded("g"), 1.3, 0);
    },
    `${theme}|island|${scene}`,
    true,
  );

  return (
    <group position={[0, -0.55, 0]}>
      <mesh position={[0, -0.13, 0]} material={material(look.slab)} receiveShadow dispose={null}>
        <cylinderGeometry args={[1.5, 1.3, 0.26, 40]} />
      </mesh>
      {!look.flat && <Water outline={POND} theme={theme} y={0.012} />}
      <Built model={model} look={look} />
      {assets && (
        <>
          {scene === "games" && [spread(assets.property(0), -0.55, -0.35), spread(assets.property(2), 0.6, -0.25), spread(assets.plain(1), 0, 0.3)]}
          {scene === "maps" && [spread(assets.property(5), 0.1, -0.3), spread(assets.plain(0), -0.75, 0.2), spread(assets.plain(1), 0.8, 0.15)]}
          {scene === "loans" && spread(assets.special.tax, 0, -0.15)}
          {scene === "profile" && spread(assets.special.start, 0, -0.15)}
        </>
      )}
    </group>
  );
}

/** The moving picture of a page. Double click to look closer. */
export default function Diorama({ scene }: { scene: SceneName }) {
  const theme = useTheme();
  const look = LOOKS[theme];
  const [open, setOpen] = useState(false);
  const [title, text] = ABOUT[scene];
  return (
    <>
      <div className="h-full w-full cursor-pointer" title="Double-click to look closer" onDoubleClick={() => setOpen(true)}>
        <Stage look={look} camera={[0, 1.8, 4]}>
          <Island scene={scene} theme={theme} />
        </Stage>
      </div>
      {open && (
        <Inspect
          title={title}
          subtitle={THEMES[theme]}
          facts={[]}
          onClose={() => setOpen(false)}
          model={
            <Stage look={look} camera={[0, 2.4, 4.6]} speed={0.25}>
              <Island scene={scene} theme={theme} />
            </Stage>
          }
        >
          <p className="text-sm">{text}</p>
        </Inspect>
      )}
    </>
  );
}
