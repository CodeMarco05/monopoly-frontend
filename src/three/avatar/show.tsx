"use client";

// What spacecraft and the classic pieces do on a field. They have no limbs, so
// the whole figure moves and the effects belong to it. Cars are in cars.tsx.
import type { Activity } from "./activity";
import { loop, Moving, Piece, Puffs, TINT } from "./effects";

type Props = {
  place: Activity["prop"];
  theme: string;
  /** Color of the player. */
  color: string;
  /** Still on the way, so nothing but the figure shows. */
  idle?: boolean;
  children: React.ReactNode;
};

const nature = (place: Props["place"]) => place === "garden" || place === "chop" || place === "ball";

/** Coins that drop into the figure's field, for taxes. */
export function Coins() {
  return Array.from({ length: 4 }, (_, i) => (
    <Moving
      key={i}
      play={(g, t) => {
        const k = loop(t + i * 0.3, 1.2);
        g.position.set(Math.sin(i * 2.4) * 0.3, 0.75 * (1 - k * k), Math.cos(i * 2.4) * 0.3);
        g.rotation.set(t * 7 + i, 0, t * 3);
      }}
    >
      <Piece rod={[0.045, 0.012]} color="#f7c948" glow />
    </Moving>
  ));
}

export function Lights({ y }: { y: number }) {
  return ["#ef4444", "#3b82f6"].map((color, i) => (
    <Moving key={color} play={(g, t) => (g.visible = Math.floor(t * 5) % 2 === i)}>
      <Piece ball={0.04} at={[i ? 0.07 : -0.07, y, 0]} color={color} glow />
      <Piece ring={0.3} at={[0, 0.03, 0]} color={color} />
    </Moving>
  ));
}

export function Craft({ place, theme, idle, children }: Props) {
  if (idle) return <group>{children}</group>;
  const c = TINT[theme] ?? TINT.modern;
  const grounded = place === "bars" || place === "alarm";
  return (
    <group>
      <Moving
        play={(g, t) => {
          g.position.y = grounded ? 0 : 0.2 + Math.sin(t * 2.2) * 0.06;
          g.rotation.y = place === "party" ? t * 3 : Math.sin(t * 0.8) * 0.35;
          g.rotation.z = grounded ? 0 : Math.sin(t * 1.7) * 0.06;
        }}
      >
        {children}
        {!grounded &&
          [-0.08, 0.08].map((x) => (
            <Moving key={x} play={(g, t) => g.scale.set(1, 0.8 + Math.abs(Math.sin(t * 17 + x * 40)) * 0.5, 1)}>
              <Piece cone={[0.035, 0.16]} at={[x, -0.06, 0]} turn={[Math.PI, 0, 0]} color={c.accent} glow />
            </Moving>
          ))}
      </Moving>
      {grounded ? (
        <Lights y={0.42} />
      ) : (
        <>
          <Moving play={(g, t) => g.scale.set(1 + Math.sin(t * 3) * 0.12, 1, 1 + Math.sin(t * 3) * 0.12)}>
            <Piece cone={[0.24, 0.24]} at={[0, 0.12, 0]} color={c.accent} light={0.22} />
          </Moving>
        </>
      )}
      {place === "pay" && <Coins />}
      {nature(place) && <Puffs from={[0, 0.02, 0]} by={[0, 0.34, 0]} spread={0.3} count={8} size={0.022} color={c.goods} glow />}
    </group>
  );
}

export function Classic({ place, idle, children }: Props) {
  if (idle) return <group>{children}</group>;
  const held = place === "bars" || place === "alarm";
  return (
    <group>
      <Moving
        play={(g, t) => {
          if (held) {
            g.position.y = 0;
            g.rotation.y = Math.sin(t * 9) * 0.18;
            return;
          }
          // crouch, leap, spin in the air
          const k = loop(t, 2.4);
          const up = k < 0.45 ? Math.sin((k / 0.45) * Math.PI) : 0;
          const squash = k > 0.45 && k < 0.6 ? Math.sin(((k - 0.45) / 0.15) * Math.PI) * 0.18 : 0;
          g.position.y = up * (place === "party" ? 0.36 : 0.22);
          g.rotation.y = k < 0.45 ? (k / 0.45) * Math.PI * 2 : 0;
          g.scale.set(1 + squash, 1 - squash, 1 + squash);
        }}
      >
        {children}
      </Moving>
      {held && <Lights y={0.62} />}
      {place === "pay" && <Coins />}
      {(place === "fish" || place === "scan") && <Puffs from={[0, 0.05, 0]} by={[0, 0.4, 0]} spread={0.25} count={7} size={0.022} color="#7dd3fc" glow />}
    </group>
  );
}
