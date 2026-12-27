"use client";

// Every figure made in code has its own habit while it stands, and its own way
// of getting about. Sizes are those of the models in figures.ts: about 0.4
// wide and 0.6 high, facing +z. Effects stay clear of the body.
import type { Group } from "three";
import type { FigureId } from "./figures";
import { loop, Moving, Piece, Puffs } from "./effects";

const ease = (x: number) => x * x * (3 - 2 * x);
/** 0 to 1 while `k` goes from `a` to `b`. */
const span = (k: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (k - a) / (b - a))));
/** 0 to 1 and back while `k` goes through `a`..`b`. */
const swell = (k: number, a: number, b: number) => (k > a && k < b ? Math.sin(((k - a) / (b - a)) * Math.PI) : 0);

type Play = (g: Group, t: number) => void;

/** How each one moves from field to field. */
const GAIT: Record<FigureId, Play> = {
  dragon: (g, t) => {
    g.position.y = 0.12 + Math.sin(t * 9) * 0.05;
    g.rotation.x = 0.25;
  },
  robot: (g, t) => (g.rotation.z = Math.sign(Math.sin(t * 9)) * 0.07),
  ghost: (g, t) => {
    g.position.y = 0.08 + Math.sin(t * 5) * 0.04;
    g.rotation.x = 0.3;
  },
  duck: (g, t) => (g.rotation.z = Math.sin(t * 13) * 0.22),
  cat: (g, t) => {
    g.position.y = Math.abs(Math.sin(t * 9)) * 0.07;
    g.rotation.x = Math.cos(t * 9) * 0.14;
  },
  penguin: (g, t) => {
    g.rotation.z = Math.sin(t * 8) * 0.28;
    g.position.y = Math.abs(Math.sin(t * 8)) * 0.02;
  },
  ufo: (g, t) => {
    g.rotation.x = 0.28;
    g.rotation.y = t * 6;
  },
  snowman: (g, t) => {
    const up = Math.abs(Math.sin(t * 7));
    g.position.y = up * 0.14;
    g.scale.set(1.1 - up * 0.1, 0.88 + up * 0.14, 1.1 - up * 0.1);
  },
};

const HABIT: Record<FigureId, Play> = {
  // hovers, rears back, then lunges with its breath
  dragon: (g, t) => {
    const k = loop(t, 4);
    g.position.y = 0.04 + Math.sin(t * 3) * 0.03;
    g.rotation.x = -swell(k, 0.4, 0.62) * 0.3 + swell(k, 0.62, 0.95) * 0.14;
  },
  // dances in quarter turns, stiff as it is
  robot: (g, t) => {
    const beat = Math.floor(t / 1.2);
    g.rotation.y = [0, 0.7, 0, -0.7][beat % 4] * span(loop(t, 1.2), 0, 0.2) + [0, 0, 0.7, 0][beat % 4] * (1 - span(loop(t, 1.2), 0, 0.2));
    g.position.y = swell(loop(t, 0.6), 0, 0.5) * 0.03;
  },
  // drifts about and now and then goes "boo"
  ghost: (g, t) => {
    const boo = swell(loop(t, 5), 0.8, 0.98);
    g.position.set(Math.sin(t * 1.1) * 0.08, 0.03 + Math.sin(t * 2.2) * 0.03 + boo * 0.08, 0);
    g.rotation.set(boo * 0.25, Math.sin(t * 1.1) * 0.5, -Math.cos(t * 1.1) * 0.12);
    g.scale.setScalar(1 + boo * 0.3);
  },
  // waddles on the spot, then pecks three times at its crumbs
  duck: (g, t) => {
    const k = loop(t, 5);
    g.rotation.z = k < 0.45 ? Math.sin(t * 10) * 0.18 : 0;
    g.rotation.y = k < 0.45 ? Math.sin(t * 2) * 0.4 : 0;
    g.rotation.x = k > 0.5 && k < 0.92 ? Math.abs(Math.sin(((k - 0.5) / 0.42) * Math.PI * 3)) * 0.45 : 0;
  },
  // watches the yarn, crouches and pounces
  cat: (g, t) => {
    const k = loop(t, 4.4);
    const crouch = swell(k, 0.55, 0.72);
    g.rotation.y = Math.sin((t * Math.PI * 2) / 4.4) * 0.5;
    g.position.y = swell(k, 0.72, 0.92) * 0.2;
    g.scale.set(1 + crouch * 0.12, 1 - crouch * 0.18, 1 + crouch * 0.12);
  },
  // flaps, drops on its belly, slides, gets up again
  penguin: (g, t) => {
    const k = loop(t, 5);
    const down = span(k, 0.35, 0.45) - span(k, 0.82, 0.95);
    const slide = span(k, 0.45, 0.6) - span(k, 0.66, 0.82);
    g.rotation.set(down * 1.35, 0, k < 0.35 ? Math.sin(t * 12) * 0.14 : 0);
    g.position.set(0, down * 0.13, -down * 0.22 + slide * 0.2);
  },
  // wobbles while the beam is on
  ufo: (g, t) => {
    g.position.y = Math.sin(t * 2) * 0.025;
    g.rotation.set(Math.sin(t * 1.4) * 0.09, t * 0.8, Math.cos(t * 1.9) * 0.09);
  },
  // winds up and throws a snowball
  snowman: (g, t) => {
    const k = loop(t, 3.5);
    g.rotation.y = -swell(k, 0.2, 0.55) * 0.7 + swell(k, 0.5, 0.75) * 0.3;
    g.rotation.x = -swell(k, 0.2, 0.5) * 0.14 + swell(k, 0.5, 0.75) * 0.2;
  },
};

/** Flakes falling on both sides. */
function Snow() {
  return Array.from({ length: 8 }, (_, i) => (
    <Moving
      key={i}
      play={(g, t) => {
        const k = loop(t + i * 0.37, 2.6);
        g.position.set((i % 2 ? 1 : -1) * (0.27 + (i % 4) * 0.03), 0.75 * (1 - k), -0.15 + (i % 3) * 0.14);
      }}
    >
      <Piece ball={0.014} color="#ffffff" glow />
    </Moving>
  ));
}

/** What belongs to a habit besides the figure's own movement. */
function Extras({ id }: { id: FigureId }) {
  switch (id) {
    case "dragon":
      return (
        <Moving play={(g, t) => (g.visible = loop(t, 4) > 0.62 && loop(t, 4) < 0.95)}>
          {[0, 1, 2].map((i) => (
            <Puffs key={i} from={[0, 0.41, 0.25]} by={[(i - 1) * 0.08, -0.05, 0.34]} color={["#ff5a1f", "#ff9a2e", "#ffd166"][i]} size={0.03} count={4} seconds={0.55} spread={0.05} glow />
          ))}
        </Moving>
      );
    case "robot":
      return (
        <>
          {/* sparks off the antenna */}
          <Moving play={(g, t) => ((g.visible = loop(t, 1.2) < 0.3), (g.rotation.y = t * 9))}>
            {[0, 1, 2, 3].map((i) => (
              <Piece key={i} box={[0.07, 0.008, 0.008]} at={[Math.cos(i * 1.57) * 0.07, 0.62, Math.sin(i * 1.57) * 0.07]} turn={[0, -i * 1.57, 0.5]} color="#7dd3fc" glow />
            ))}
          </Moving>
          {/* a beam from the visor sweeping the ground */}
          <group position={[0, 0.43, 0.09]}>
            <Moving play={(g, t) => ((g.visible = loop(t, 4.8) > 0.5), g.rotation.set(0.7 + Math.sin(t * 3) * 0.2, Math.sin(t * 2) * 0.5, 0))}>
              <Piece box={[0.012, 0.012, 0.46]} at={[0, 0, 0.23]} color="#ff2b3a" glow />
            </Moving>
          </group>
        </>
      );
    case "ghost":
      return <Puffs from={[0, 0.08, -0.2]} by={[0, 0.22, -0.16]} color="#e0f2fe" size={0.022} count={5} seconds={2} spread={0.1} glow />;
    case "duck":
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <Piece key={i} ball={0.014} at={[Math.sin(i * 2.4) * 0.07, 0.012, 0.31 + Math.cos(i * 1.7) * 0.04]} color="#c98f4a" />
          ))}
          <Moving play={(g, t) => (g.visible = loop(t, 5) < 0.45 && loop(t, 0.9) < 0.5)}>
            {[0, 1].map((i) => (
              <Piece key={i} box={[0.06, 0.012, 0.012]} at={[0.19 + i * 0.015, 0.42 + i * 0.06, 0.2]} turn={[0, 0, 0.3 + i * 0.5]} color="#f59e0b" glow />
            ))}
          </Moving>
        </>
      );
    case "cat":
      return (
        <Moving
          play={(g, t) => {
            const a = (t * Math.PI * 2) / 4.4;
            g.position.set(Math.sin(a) * 0.22, 0.06 + swell(loop(t, 4.4), 0.86, 1) * 0.18, 0.33);
            g.rotation.z = -Math.sin(a) * 4;
          }}
        >
          <Piece ball={0.06} color="#db2777" />
          <Piece rod={[0.062, 0.008]} color="#f9a8d4" turn={[0.6, 0, 0.4]} />
          <Piece rod={[0.062, 0.008]} color="#f9a8d4" turn={[-0.5, 0, -0.7]} />
        </Moving>
      );
    case "penguin":
      return (
        <>
          <Snow />
          {/* the ice it slides on */}
          <Piece rod={[0.2, 0.006]} at={[0, 0.004, 0.05]} color="#bae6fd" />
        </>
      );
    case "ufo":
      return (
        <>
          <Moving play={(g, t) => g.scale.set(1 + Math.sin(t * 6) * 0.08, 1, 1 + Math.sin(t * 6) * 0.08)}>
            <Piece cone={[0.19, 0.18]} at={[0, 0.09, 0]} color="#a7f3d0" light={0.3} />
          </Moving>
          {/* a cow on its way up */}
          <Moving
            play={(g, t) => {
              const k = loop(t, 4);
              g.position.set(0, span(k, 0.2, 0.85) * 0.13, 0);
              g.rotation.set(0, t * 2, swell(k, 0.2, 0.85) * Math.sin(t * 8) * 0.3);
              g.scale.setScalar(Math.max(0.01, 1 - span(k, 0.72, 0.88)));
            }}
          >
            <Piece box={[0.11, 0.055, 0.06]} at={[0, 0.06, 0]} color="#f8fafc" />
            <Piece box={[0.035, 0.057, 0.062]} at={[-0.015, 0.06, 0]} color="#1f2937" />
            <Piece box={[0.045, 0.045, 0.045]} at={[0.075, 0.085, 0]} color="#f8fafc" />
            <Piece box={[0.02, 0.025, 0.047]} at={[0.1, 0.075, 0]} color="#f9a8d4" />
            {[-0.035, 0.035].map((x) => [-0.018, 0.018].map((z) => <Piece key={`${x}${z}`} box={[0.016, 0.035, 0.016]} at={[x, 0.018, z]} color="#f8fafc" />))}
          </Moving>
        </>
      );
    case "snowman":
      return (
        <>
          <Snow />
          <Moving
            play={(g, t) => {
              const k = (loop(t, 3.5) - 0.52) / 0.28;
              g.visible = k > 0 && k < 1;
              g.position.set(0.22 - k * 0.04, 0.42 + Math.sin(k * Math.PI) * 0.18 - k * 0.38, 0.1 + k * 0.42);
            }}
          >
            <Piece ball={0.045} color="#ffffff" />
          </Moving>
        </>
      );
  }
}

/** A figure with its habit; `walking` while it is between fields. */
export function Perform({ id, walking, children }: { id: FigureId; walking?: boolean; children: React.ReactNode }) {
  // Keyed so that nothing of one movement is left behind in the other.
  return (
    <group>
      <Moving key={walking ? "walk" : "stand"} play={walking ? GAIT[id] : HABIT[id]}>
        {children}
      </Moving>
      {!walking && <Extras id={id} />}
    </group>
  );
}
