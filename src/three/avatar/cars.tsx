"use client";

// The cars: they drive with turning, steering wheels, each has its own habits
// and every kind of field gets its own little scene. The models face +z.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Object3D } from "three";
import type { Activity } from "./activity";
import { loop, Moving, Piece, Puffs, TINT } from "./effects";

type Place = Activity["prop"];
type Kind = "taxi" | "police" | "sedan";

// As shown, a car is 0.28 wide (x ±0.14), 0.62 long (z ±0.31) and its roof is
// 0.24 to 0.29 high. Everything added to it has to stay outside of that.
/** Radius of a wheel as the car is shown, to turn it at the right speed. */
const WHEEL = 0.048;

const ease = (x: number) => x * x * (3 - 2 * x);
/** 0 to 1 while `k` goes from `a` to `b`. */
const span = (k: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (k - a) / (b - a))));

type Pose = { x: number; z: number; turn: number; steer: number; pitch: number; roll: number; brake: boolean };
const PARKED: Pose = { x: 0, z: 0, turn: 0, steer: 0, pitch: 0, roll: 0, brake: false };

/** Where a car is while it drives its routine. */
function drive(place: Place, kind: Kind, t: number): Pose {
  switch (place) {
    case "party": {
      // donuts: tail out, front wheels steering against it
      const a = t * 2.8;
      return { ...PARKED, x: Math.cos(a) * 0.1, z: Math.sin(a) * 0.1, turn: -a - 0.5, steer: 0.55, roll: 0.09 };
    }
    case "alarm":
    case "bars":
      return PARKED; // clamped
    case "pay": {
      // waits at the barrier, rolls through, backs up again
      const k = loop(t, 5);
      const z = -0.09 + 0.18 * (span(k, 0.42, 0.62) - span(k, 0.72, 0.98));
      const brake = k > 0.6 && k < 0.72;
      return { ...PARKED, z, pitch: brake ? 0.05 : k > 0.42 && k < 0.48 ? -0.06 : 0, brake: brake || k < 0.42 };
    }
    case "fish":
    case "scan":
    case "garden":
    case "chop":
    case "ball":
    case "crate":
    case "shop":
      return PARKED; // stopped for what is going on beside it
    default: {
      if (kind === "police") {
        // creeps up and down between its cones, never sideways into them
        return { ...PARKED, z: Math.sin(t * 1.1) * 0.07, pitch: Math.cos(t * 1.1) * 0.015 };
      }
      if (kind === "taxi") return { ...PARKED, brake: true };
      // the family car parks: in with the wheel turned, a dip on the brakes, back out
      const k = loop(t, 6);
      const go = span(k, 0.05, 0.3) - span(k, 0.55, 0.8);
      const moving = (k > 0.05 && k < 0.3) || (k > 0.55 && k < 0.8);
      const brake = (k > 0.27 && k < 0.36) || (k > 0.77 && k < 0.86);
      return { ...PARKED, x: go * 0.09, z: go * 0.08 - 0.03, turn: go * 0.4, steer: moving ? 0.45 : 0, pitch: brake ? 0.07 : 0, brake };
    }
  }
}

const skin = "#e8b48c";

/** A little low-poly person, standing on the ground at the group's origin. */
function Person({ shirt }: { shirt: string }) {
  return (
    <>
      <Piece box={[0.028, 0.07, 0.03]} at={[-0.018, 0.035, 0]} color="#374151" />
      <Piece box={[0.028, 0.07, 0.03]} at={[0.018, 0.035, 0]} color="#374151" />
      <Piece rod={[0.038, 0.09]} at={[0, 0.115, 0]} color={shirt} />
      <Piece ball={0.038} at={[0, 0.195, 0]} color={skin} />
    </>
  );
}

/** A fare walks up, gets in, and coins ring up on the meter. */
function Fare({ color }: { color: string }) {
  return (
    <>
      <Moving
        play={(g, t) => {
          const k = loop(t, 6);
          g.visible = k < 0.5 || k > 0.75;
          const out = k > 0.75;
          const walk = out ? span(k, 0.75, 1) : 1 - span(k, 0.05, 0.42);
          g.position.set(0.2 + walk * 0.2, Math.abs(Math.sin(t * 9)) * (walk > 0.02 && walk < 0.98 ? 0.02 : 0), 0);
          g.rotation.y = out ? Math.PI / 2 : -Math.PI / 2;
          g.scale.setScalar(out ? 1 : 1 - span(k, 0.43, 0.5) * 0.6);
        }}
      >
        <Person shirt={color} />
        <Piece box={[0.035, 0.045, 0.02]} at={[0.055, 0.09, 0]} color="#7c4a21" />
      </Moving>
      {[0, 1, 2].map((i) => (
        <Moving
          key={i}
          play={(g, t) => {
            const k = (loop(t, 6) - 0.52 - i * 0.05) / 0.2;
            g.visible = k > 0 && k < 1;
            g.position.set((i - 1) * 0.07, 0.34 + k * 0.22, 0);
            g.rotation.set(Math.PI / 2, 0, t * 8);
          }}
        >
          <Piece rod={[0.035, 0.01]} color="#f7c948" glow />
        </Moving>
      ))}
    </>
  );
}

/** Suitcases hop up onto the roof rack one after another, ready for a trip. */
function Luggage() {
  const cases = [
    ["#b45309", 0.13, 0.04, -0.03],
    ["#2563eb", 0.1, 0.045, -0.02],
    ["#be123c", 0.07, 0.035, 0.0],
  ] as const;
  let height = 0.246;
  return cases.map(([color, w, h, z], i) => {
    const top = height + h / 2;
    height += h + 0.004;
    return (
      <Moving
        key={color}
        play={(g, t) => {
          const k = loop(t, 7);
          const up = span(k, 0.08 + i * 0.14, 0.18 + i * 0.14);
          const off = span(k, 0.9, 0.98);
          const x = (1 - up) * 0.34 + off * 0.34;
          const y = (top * up + (1 - up) * h) * (1 - off) + off * h;
          g.position.set(x, y + Math.sin(up * Math.PI) * 0.18 + Math.sin(off * Math.PI) * 0.22, z);
          g.rotation.z = (1 - up) * 0.6;
        }}
      >
        <Piece box={[w, h, 0.1]} color={color} />
        <Piece box={[0.02, h + 0.004, 0.104]} color="#f8fafc" />
      </Moving>
    );
  });
}

/** Cones set out around the patrol, one after another. */
function Cones() {
  return [
    [0.23, 0.16],
    [0.23, -0.18],
    [-0.23, 0.16],
    [-0.23, -0.18],
  ].map(([x, z], i) => (
    <Moving key={i} play={(g, t) => g.scale.setScalar(Math.min(1, Math.max(0.01, (loop(t, 8) - i * 0.06) * 14)))}>
      <group position={[x, 0, z]}>
        <Piece box={[0.07, 0.012, 0.07]} at={[0, 0.006, 0]} color="#1f2937" />
        <Piece cone={[0.026, 0.09]} at={[0, 0.056, 0]} color="#f97316" />
        <Piece rod={[0.017, 0.016]} at={[0, 0.055, 0]} color="#f8fafc" />
      </group>
    </Moving>
  ));
}

function Barrier({ theme }: { theme: string }) {
  const c = TINT[theme] ?? TINT.modern;
  return (
    <group position={[-0.27, 0, 0.37]}>
      {/* the booth with its collector */}
      <Piece box={[0.12, 0.22, 0.12]} at={[-0.04, 0.11, -0.14]} color={c.wood} />
      <Piece box={[0.15, 0.03, 0.15]} at={[-0.04, 0.235, -0.14]} color={c.accent} />
      <Piece box={[0.005, 0.07, 0.08]} at={[0.022, 0.15, -0.14]} color="#bae6fd" glow />
      <Piece box={[0.05, 0.19, 0.05]} at={[0, 0.095, 0]} color="#374151" />
      <group position={[0, 0.18, 0]}>
        <Moving play={(g, t) => (g.rotation.z = (span(loop(t, 5), 0.28, 0.4) - span(loop(t, 5), 0.86, 0.98)) * 1.35)}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Piece key={i} box={[0.09, 0.032, 0.025]} at={[0.06 + i * 0.09, 0, 0]} color={i % 2 ? "#f8fafc" : "#dc2626"} />
          ))}
        </Moving>
      </group>
      {/* red until it is open */}
      <Moving play={(g, t) => (g.visible = loop(t, 5) < 0.4 || loop(t, 5) > 0.86)}>
        <Piece ball={0.022} at={[0, 0.215, 0]} color="#ef4444" glow />
      </Moving>
      <Moving play={(g, t) => (g.visible = loop(t, 5) >= 0.4 && loop(t, 5) <= 0.86)}>
        <Piece ball={0.022} at={[0, 0.215, 0]} color="#22c55e" glow />
      </Moving>
      <Moving
        play={(g, t) => {
          const k = span(loop(t, 5), 0.08, 0.3);
          g.visible = k > 0 && k < 1;
          g.position.set(0.11 * (1 - k), 0.14 + Math.sin(k * Math.PI) * 0.2, -0.24 + 0.1 * k);
          g.rotation.set(t * 9, 0, t * 5);
        }}
      >
        <Piece rod={[0.035, 0.01]} color="#f7c948" glow />
      </Moving>
    </group>
  );
}

/** What goes on beside the car, by the kind of field. */
function Scene({ place, theme, color }: { place: Place; theme: string; color: string }) {
  const c = TINT[theme] ?? TINT.modern;
  switch (place) {
    case "party":
      return (
        <>
          <group position={[0, 0.012, 0]}>
            <Piece ring={0.2} color="#1f2937" />
            <Piece ring={0.085} color="#1f2937" />
          </group>
          {Array.from({ length: 12 }, (_, i) => (
            <Moving
              key={i}
              play={(g, t) => {
                const k = loop(t + i * 0.19, 1.8);
                const a = i * 2.4;
                g.position.set(Math.cos(a) * 0.3 * k, 0.3 + Math.sin(k * Math.PI) * 0.3 - k * 0.25, Math.sin(a) * 0.3 * k);
                g.rotation.set(t * 7 + i, t * 4, 0);
              }}
            >
              <Piece box={[0.028, 0.028, 0.006]} color={[c.accent, c.goods, color, "#f8fafc"][i % 4]} glow />
            </Moving>
          ))}
        </>
      );
    case "pay":
      return <Barrier theme={theme} />;
    case "alarm":
    case "bars":
      return (
        <>
          {/* a clamp on the front wheel and an officer writing the ticket */}
          <Piece box={[0.05, 0.075, 0.1]} at={[0.165, 0.04, 0.16]} color="#facc15" />
          <Piece box={[0.055, 0.015, 0.11]} at={[0.165, 0.08, 0.16]} color="#111827" />
          <group position={[0.29, 0, 0.1]} rotation={[0, -Math.PI / 2, 0]}>
            <Person shirt="#1e3a8a" />
            <Piece rod={[0.042, 0.022]} at={[0, 0.235, 0]} color="#1e3a8a" />
            <Moving play={(g, t) => (g.position.y = Math.sin(t * 7) * 0.008)}>
              <Piece box={[0.05, 0.06, 0.008]} at={[0, 0.12, 0.06]} color="#f8fafc" />
            </Moving>
          </group>
        </>
      );
    case "fish":
    case "scan":
      return (
        <group position={[0.24, 0, 0]}>
          {/* the driver got out to fish */}
          <group rotation={[0, Math.PI / 2, 0]}>
            <Person shirt={color} />
            <Piece rod={[0.036, 0.015]} at={[0, 0.232, 0]} color="#65a30d" />
            <Moving play={(g, t) => (g.rotation.x = Math.sin(t * 1.6) * 0.08)}>
              <Piece rod={[0.004, 0.24]} at={[0.02, 0.17, 0.1]} turn={[0.95, 0, 0]} color="#7c4a21" />
              <Piece rod={[0.0015, 0.2]} at={[0.02, 0.14, 0.2]} color="#e5e7eb" />
            </Moving>
          </group>
          <Piece rod={[0.1, 0.012]} at={[0.22, 0.008, 0]} color="#3f9fc4" />
          <Moving play={(g, t) => (g.position.y = Math.sin(t * 3) * 0.012)}>
            <Piece ball={0.022} at={[0.2, 0.035, 0]} color="#ef4444" />
          </Moving>
          <Moving
            play={(g, t) => {
              const k = loop(t, 4.5) * 4.5;
              g.visible = k < 0.9;
              g.position.set(0.25 - k * 0.05, 0.03 + Math.sin((k / 0.9) * Math.PI) * 0.26, 0);
              g.rotation.z = k * 3;
            }}
          >
            <Piece box={[0.075, 0.032, 0.02]} color={c.goods} />
            <Piece box={[0.025, 0.045, 0.012]} at={[0.045, 0, 0]} color={c.goods} />
          </Moving>
        </group>
      );
    case "garden":
    case "chop":
    case "ball":
      return (
        <group position={[0.31, 0, 0]}>
          {/* picnic */}
          {[-1, 0, 1].map((i) =>
            [-1, 0, 1].map((j) => (
              <Piece key={`${i}${j}`} box={[0.07, 0.006, 0.07]} at={[i * 0.07, 0.004, j * 0.07]} color={(i + j) % 2 ? "#f8fafc" : "#dc2626"} />
            )),
          )}
          <Piece box={[0.08, 0.05, 0.055]} at={[0.05, 0.035, -0.05]} color="#a16207" />
          <Piece rod={[0.012, 0.075]} at={[-0.06, 0.045, -0.04]} color="#166534" />
          <group position={[-0.02, -0.04, 0.04]} rotation={[0, -Math.PI / 2, 0]}>
            <Person shirt={color} />
          </group>
          <Moving
            play={(g, t) => {
              g.position.set(Math.sin(t * 1.7) * 0.12, 0.3 + Math.sin(t * 5) * 0.03, Math.cos(t * 2.3) * 0.08);
              g.rotation.y = t * 1.7;
              g.scale.x = 0.3 + Math.abs(Math.sin(t * 16));
            }}
          >
            <Piece box={[0.05, 0.003, 0.03]} color={c.goods} glow />
          </Moving>
        </group>
      );
    case "shop":
    case "crate":
      return (
        <>
          {/* a delivery: parcels jump from the stack into the boot */}
          <group position={[0.3, 0, -0.1]}>
            <Piece box={[0.1, 0.08, 0.1]} at={[0, 0.04, 0]} color="#b98a52" />
            <Piece box={[0.104, 0.082, 0.02]} at={[0, 0.04, 0]} color="#e7d3a8" />
          </group>
          {[0, 1, 2].map((i) => (
            <Moving
              key={i}
              play={(g, t) => {
                const k = loop(t + i * 0.8, 2.4) / 0.5;
                g.visible = k < 1;
                g.scale.setScalar(Math.max(0.01, 1 - span(k, 0.8, 1)));
                g.position.set(0.3 - 0.26 * k, 0.09 + 0.2 * k + Math.sin(k * Math.PI) * 0.24, -0.1 - 0.14 * k);
                g.rotation.set(k * 4, k * 3, 0);
              }}
            >
              <Piece box={[0.065, 0.055, 0.065]} color={[c.goods, "#b98a52", c.accent][i]} />
            </Moving>
          ))}
        </>
      );
    default:
      return null;
  }
}

export function Car({
  place,
  theme,
  color,
  file,
  idle,
  children,
}: {
  place: Place;
  theme: string;
  color: string;
  file?: string | null;
  /** Still on the way between fields. */
  idle?: boolean;
  children: React.ReactNode;
}) {
  const kind: Kind = file?.includes("police") ? "police" : file?.includes("taxi") ? "taxi" : "sedan";
  const body = useRef<Group>(null);
  const brakes = useRef<Group>(null);
  const motion = useRef({ x: 0, z: 0, spin: 0, wheels: [] as Object3D[] });

  useFrame(({ clock }, delta) => {
    const g = body.current!;
    const m = motion.current;
    const pose = idle ? PARKED : drive(place, kind, clock.elapsedTime);
    g.position.set(pose.x, Math.abs(Math.sin(clock.elapsedTime * 14)) * 0.003, pose.z);
    g.rotation.set(pose.pitch, pose.turn, pose.roll);
    brakes.current!.visible = pose.brake;

    // Forward or backward distance since the last frame turns the wheels.
    const along = (pose.x - m.x) * Math.sin(pose.turn) + (pose.z - m.z) * Math.cos(pose.turn);
    m.x = pose.x;
    m.z = pose.z;
    m.spin += idle ? delta * 16 : along / WHEEL;
    if (m.wheels.length < 4 || !m.wheels[0].parent) {
      m.wheels = [];
      g.traverse((o) => void (/_wheel_/.test(o.name) && m.wheels.push(o)));
    }
    for (const wheel of m.wheels) {
      wheel.rotation.set(m.spin, wheel.name.includes("front") ? pose.steer : 0, 0, "YXZ");
    }
  });

  return (
    <group>
      <group ref={body}>
        {children}
        {[-0.075, 0.075].map((x) => (
          <group key={x}>
            <Piece ball={0.016} at={[x, 0.095, 0.31]} color="#fff7c2" glow />
            <Piece box={[0.035, 0.018, 0.008]} at={[x, 0.1, -0.315]} color="#7f1d1d" />
          </group>
        ))}
        <group ref={brakes}>
          {[-0.075, 0.075].map((x) => (
            <Piece key={x} box={[0.05, 0.026, 0.012]} at={[x, 0.1, -0.321]} color="#ff2d20" glow />
          ))}
        </group>
        {!idle && kind === "sedan" && (place === "admire" || place === "stool") && (
          <Moving play={(g, t) => (g.visible = Math.floor(t * 3) % 2 === 0)}>
            <Piece ball={0.02} at={[0.142, 0.1, 0.29]} color="#ffb020" glow />
            <Piece ball={0.02} at={[0.142, 0.1, -0.29]} color="#ffb020" glow />
          </Moving>
        )}
        {kind === "taxi" && (
          <Moving play={(g, t) => (g.visible = place !== "admire" && place !== "stool" ? true : loop(t, 6) < 0.5)}>
            <Piece box={[0.1, 0.03, 0.05]} at={[0, 0.31, -0.03]} color="#fde047" glow />
          </Moving>
        )}
        {kind === "police" &&
          ["#ef4444", "#3b82f6"].map((light, i) => (
            <Moving key={light} play={(g, t) => (g.visible = Math.floor(t * 6) % 2 === i)}>
              <Piece box={[0.06, 0.028, 0.05]} at={[i ? 0.032 : -0.032, 0.29, -0.02]} color={light} glow />
              <group position={[0, 0.018, 0]}>
                <Piece ring={0.36} color={light} />
              </group>
            </Moving>
          ))}
        {!idle && kind === "sedan" && (place === "admire" || place === "stool") && <Luggage />}
        {/* exhaust, low and soft */}
        <Puffs from={[0.09, 0.045, -0.31]} by={[0.02, 0.08, -0.13]} color="#d6d3d1" size={0.016} count={3} seconds={1.1} spread={0.02} />
      </group>
      {!idle && (
        <>
          <Scene place={place} theme={theme} color={color} />
          {/* each car's own habit, where nothing else is going on */}
          {(place === "admire" || place === "stool") &&
            (kind === "taxi" ? <Fare color={color} /> : kind === "police" ? <Cones /> : null)}
        </>
      )}
    </group>
  );
}
