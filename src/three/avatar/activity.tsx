"use client";

// What a figure does while it stands on a field: an animation plus a small prop
// that fits the field and the world. Props sit in front of the figure (+z).
import { FEATURES } from "@/three/environment/features";
import { loop, Moving, Piece, TINT } from "./effects";

export type Activity = {
  /** Animation of a character figure. */
  mood: string;
  prop?: "fish" | "chop" | "shop" | "crate" | "garden" | "stool" | "pay" | "scan" | "admire" | "party" | "bars" | "alarm" | "ball";
};

export function activity(field: {
  type: string;
  start: boolean;
  index: number;
  houses: number;
  imprisoned: boolean;
  theme: string;
}): Activity {
  const { type, theme } = field;
  if (field.imprisoned) return { mood: "Sit_Floor_Idle", prop: "bars" };
  if (field.start) return { mood: "Cheer", prop: "party" };
  if (type === "tax") return { mood: "Use_Item", prop: "pay" };
  if (type === "go_to_prison") return { mood: "Block", prop: "alarm" };
  if (type === "prison") return { mood: "Interact", prop: "bars" }; // just visiting
  if (field.houses > 0) return { mood: "Interact", prop: "shop" };
  const future = theme === "future";
  switch (FEATURES[(field.index * 4 + 1) % FEATURES.length]) {
    case "pond":
      return future ? { mood: "Spellcasting", prop: "scan" } : { mood: "2H_Melee_Idle", prop: "fish" };
    case "stall":
      return { mood: "Interact", prop: "shop" };
    case "storage":
      return { mood: "PickUp", prop: "crate" };
    case "seating":
      return { mood: "Sit_Chair_Idle", prop: "stool" };
    case "garden":
      return { mood: "PickUp", prop: "garden" };
    case "cart":
      return { mood: "Interact", prop: "crate" };
    case "grove":
      if (future) return { mood: "Spellcasting", prop: "scan" };
      return theme === "modern" ? { mood: "Throw", prop: "ball" } : { mood: "1H_Melee_Attack_Chop", prop: "chop" };
    default:
      return { mood: theme === "roman" ? "Spellcast_Raise" : "Cheer", prop: "admire" };
  }
}

export function Prop({ prop, theme }: { prop: Activity["prop"]; theme: string }) {
  const c = TINT[theme] ?? TINT.modern;
  const future = theme === "future";
  switch (prop) {
    case "fish":
      return (
        <group>
          <group position={[0.06, 0.34, 0.2]} rotation={[0.9, 0, 0]}>
            <Piece rod={[0.008, 0.46]} at={[0, 0, 0]} color={c.wood} />
          </group>
          <Piece rod={[0.002, 0.42]} at={[0.06, 0.27, 0.39]} color="#e5e7eb" />
          <Piece rod={[0.13, 0.015]} at={[0.06, 0.01, 0.39]} color="#3f9fc4" />
          <Moving play={(g, t) => (g.position.y = Math.sin(t * 3) * 0.015)}>
            <Piece ball={0.028} at={[0.06, 0.045, 0.39]} color={c.accent} />
          </Moving>
          {/* a fish jumps now and then */}
          <Moving
            play={(g, t) => {
              const k = loop(t, 4) * 4;
              g.visible = k < 1;
              g.position.set(0, Math.sin(k * Math.PI) * 0.22, 0);
              g.rotation.z = k * 2 - 1;
            }}
          >
            <Piece box={[0.08, 0.035, 0.02]} at={[0.14, 0.03, 0.39]} color={c.goods} />
          </Moving>
        </group>
      );
    case "chop":
      return (
        <group position={[0, 0, 0.3]}>
          <Piece rod={[0.07, 0.13]} at={[0, 0.065, 0]} color={c.wood} />
          {[0, 1, 2, 3].map((i) => (
            <Moving
              key={i}
              play={(g, t) => {
                const k = loop(t + i * 0.07, 1.07);
                g.visible = k < 0.6;
                const a = i * 1.7;
                g.position.set(Math.cos(a) * k * 0.3, Math.sin(k * 5) * 0.18, Math.sin(a) * k * 0.3);
              }}
            >
              <Piece box={[0.03, 0.012, 0.018]} at={[0, 0.15, 0]} color="#e3b877" />
            </Moving>
          ))}
        </group>
      );
    case "shop":
      return (
        <group position={[0, 0, 0.3]}>
          <Piece box={[0.3, 0.14, 0.12]} at={[0, 0.07, 0]} color={c.wood} glow={false} />
          <Piece box={[0.32, 0.02, 0.14]} at={[0, 0.15, 0]} color={c.accent} glow={future} />
          {[-0.09, 0, 0.09].map((x, i) => (
            <Moving key={x} play={(g, t) => (g.position.y = Math.max(0, Math.sin(t * 2 + i * 2)) * 0.06)}>
              <Piece ball={0.032} at={[x, 0.19, 0]} color={i === 1 ? c.accent : c.goods} />
            </Moving>
          ))}
        </group>
      );
    case "crate":
      return (
        <group position={[0, 0, 0.27]}>
          <Piece box={[0.13, 0.13, 0.13]} at={[0.14, 0.065, 0]} color={c.wood} />
          <Moving play={(g, t) => (g.position.y = Math.max(0, Math.sin(t * 2.6)) * 0.24)}>
            <Piece box={[0.11, 0.11, 0.11]} at={[-0.02, 0.055, 0]} color={c.goods} />
            <Piece box={[0.115, 0.02, 0.115]} at={[-0.02, 0.11, 0]} color={c.accent} glow={future} />
          </Moving>
        </group>
      );
    case "garden":
      return (
        <group position={[0, 0, 0.3]}>
          <Piece box={[0.34, 0.03, 0.14]} at={[0, 0.015, 0]} color="#5b3b24" />
          {[-0.11, 0, 0.11].map((x, i) => (
            <Moving
              key={x}
              play={(g, t) => {
                const k = loop(t + i * 1.3, 4);
                g.scale.setScalar(0.3 + Math.min(1, k * 1.6) * 0.7);
                g.position.set(x, 0.03, 0);
              }}
            >
              <Piece rod={[0.006, 0.09]} at={[0, 0.045, 0]} color="#3f8f3a" />
              <Piece ball={0.035} at={[0, 0.11, 0]} color={[c.accent, c.goods, "#f472b6"][i]} glow={future} />
            </Moving>
          ))}
        </group>
      );
    case "stool":
      return (
        <group>
          <Piece box={[0.24, 0.04, 0.2]} at={[0, 0.16, -0.06]} color={c.wood} />
          <Piece box={[0.04, 0.16, 0.16]} at={[-0.09, 0.08, -0.06]} color={c.wood} />
          <Piece box={[0.04, 0.16, 0.16]} at={[0.09, 0.08, -0.06]} color={c.wood} />
          <Piece rod={[0.045, 0.08]} at={[0.22, 0.04, 0.1]} color={c.accent} glow={future} />
          {[0, 1, 2].map((i) => (
            <Moving
              key={i}
              play={(g, t) => {
                const k = loop(t + i * 0.6, 1.8);
                g.position.y = k * 0.2;
                g.scale.setScalar(1 - k);
              }}
            >
              <Piece ball={0.022} at={[0.22, 0.1, 0.1]} color="#f8fafc" />
            </Moving>
          ))}
        </group>
      );
    case "pay":
      return (
        <group position={[0, 0, 0.3]}>
          <Piece box={[0.18, 0.11, 0.13]} at={[0, 0.055, 0]} color={c.wood} />
          <Piece box={[0.08, 0.012, 0.02]} at={[0, 0.115, 0]} color="#111827" />
          {[0, 1, 2].map((i) => (
            <Moving
              key={i}
              play={(g, t) => {
                const k = loop(t + i * 0.4, 1.2);
                g.position.set(0, 0.42 * (1 - k * k), -0.12 * (1 - k));
                g.rotation.y = t * 6;
              }}
            >
              <Piece rod={[0.035, 0.012]} at={[0, 0.12, 0]} color="#f7c948" glow />
            </Moving>
          ))}
        </group>
      );
    case "scan":
      return (
        <group position={[0, 0, 0.3]}>
          <Piece rod={[0.07, 0.03]} at={[0, 0.015, 0]} color={c.wood} />
          <Moving play={(g, t) => ((g.rotation.y = t * 2), (g.position.y = Math.sin(t * 2) * 0.04))}>
            <Piece ball={0.06} at={[0, 0.22, 0]} color={c.accent} glow />
          </Moving>
          <Moving play={(g, t) => (g.position.y = loop(t, 1.5) * 0.3)}>
            <Piece ring={0.13} at={[0, 0.05, 0]} color={c.goods} glow />
          </Moving>
        </group>
      );
    case "alarm":
      return (
        <group position={[0, 0, 0.26]}>
          <Piece rod={[0.012, 0.34]} at={[0, 0.17, 0]} color="#374151" />
          {["#ef4444", "#3b82f6"].map((color, i) => (
            <Moving key={color} play={(g, t) => (g.visible = Math.floor(t * 4) % 2 === i)}>
              <Piece ball={0.06} at={[0, 0.38, 0]} color={color} glow />
              <Piece ring={0.16} at={[0, 0.02, 0]} color={color} />
            </Moving>
          ))}
        </group>
      );
    case "bars":
      return (
        <group position={[0, 0, 0.24]}>
          {[-0.14, -0.07, 0, 0.07, 0.14].map((x) => (
            <Piece key={x} rod={[0.007, 0.4]} at={[x, 0.2, 0]} color="#374151" />
          ))}
          <Piece box={[0.34, 0.025, 0.025]} at={[0, 0.4, 0]} color="#374151" />
        </group>
      );
    case "ball":
      return (
        <Moving
          play={(g, t) => {
            const k = loop(t, 1.6);
            g.position.set(Math.sin(k * Math.PI * 2) * 0.12, Math.abs(Math.sin(k * Math.PI * 3)) * 0.35, 0);
          }}
        >
          <Piece ball={0.05} at={[0.1, 0.05, 0.3]} color={c.accent} />
        </Moving>
      );
    case "party":
      // confetti falls in front and to the sides, clear of the figure
      return (
        <group>
          {Array.from({ length: 10 }, (_, i) => (
            <Moving
              key={i}
              play={(g, t) => {
                const k = loop(t + i * 0.23, 1.6);
                const x = (i % 2 ? 1 : -1) * (0.28 + (i % 5) * 0.035);
                g.position.set(x, 0.75 - k * 0.7, -0.12 + (i % 4) * 0.09);
                g.rotation.set(t * 4 + i, t * 3, 0);
                g.scale.setScalar(Math.sin(k * Math.PI));
              }}
            >
              <Piece box={[0.035, 0.035, 0.008]} at={[0, 0, 0]} color={[c.accent, c.goods, "#f8fafc"][i % 3]} glow />
            </Moving>
          ))}
        </group>
      );
    default:
      return null;
  }
}
