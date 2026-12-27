"use client";

// The dice are thrown into a basket beside the board, so they never lie over it.
// Every world has its own basket and dice.
import { Canvas } from "@react-three/fiber";
import { DoubleSide, Vector2 } from "three";
import { useTheme, type ThemeId } from "@/lib/theme";
import { Dice, type DieLook } from "./dice";

const DICE: Record<ThemeId, DieLook> = {
  medieval: { body: "#efe3c2", pip: "#3b2412", one: "#8c1f14", metal: 0, rough: 0.75 },
  roman: { body: "#f4f1ea", pip: "#9d1c1c", metal: 0.05, rough: 0.25 },
  modern: { body: "#ffffff", pip: "#16202c", one: "#d1202f", metal: 0, rough: 0.3 },
  future: { body: "#141d33", pip: "#5ef2ff", one: "#ff5ec4", metal: 0.55, rough: 0.3, glow: true },
  simple: { body: "#ffffff", pip: "#1d4ed8", metal: 0, rough: 0.6 },
};

function Solid({ color, metal = 0, rough = 0.85, glow }: { color: string; metal?: number; rough?: number; glow?: boolean }) {
  return <meshStandardMaterial color={color} metalness={metal} roughness={rough} emissive={glow ? color : "#000000"} emissiveIntensity={glow ? 1 : 0} side={DoubleSide} />;
}

/** A flat ring lying around the middle. */
function Hoop({ y, radius, tube, segments = 48, ...paint }: { y: number; radius: number; tube: number; segments?: number } & Parameters<typeof Solid>[0]) {
  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <torusGeometry args={[radius, tube, 8, segments]} />
      <Solid {...paint} />
    </mesh>
  );
}

function Floor({ radius, segments = 48, ...paint }: { radius: number; segments?: number } & Parameters<typeof Solid>[0]) {
  return (
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[radius, segments]} />
      <Solid {...paint} />
    </mesh>
  );
}

const around = (n: number) => Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2);

/** A tub of oak staves held by two iron bands. */
function Tub() {
  return (
    <group>
      <Floor radius={1.7} color="#6b4321" />
      {around(22).map((a, i) => (
        <mesh key={a} position={[Math.sin(a) * 1.72, 0.3, Math.cos(a) * 1.72]} rotation={[0, a, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.47, 0.72 + (i % 3) * 0.04, 0.14]} />
          <Solid color={["#8a5a2b", "#7a4c22", "#966633"][i % 3]} />
        </mesh>
      ))}
      {[0.12, 0.52].map((y) => (
        <Hoop key={y} y={y} radius={1.82} tube={0.05} color="#3c3c42" metal={0.8} rough={0.45} />
      ))}
    </group>
  );
}

/** A terracotta bowl with a gilded lip. */
function Bowl() {
  const profile = [
    [0, -0.12], [1.35, -0.1], [1.72, 0.12], [1.93, 0.62], [1.8, 0.66], [1.62, 0.22], [1.3, 0.02], [0, -0.02],
  ].map(([x, y]) => new Vector2(x, y));
  return (
    <group>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[profile, 56]} />
        <Solid color="#b5562f" rough={0.6} />
      </mesh>
      <Hoop y={0.66} radius={1.87} tube={0.08} color="#d9a93a" metal={0.85} rough={0.3} />
      <Hoop y={0.3} radius={1.85} tube={0.025} color="#2a1a10" />
      {around(28).map((a) => (
        <mesh key={a} position={[Math.sin(a) * 1.87, 0.42, Math.cos(a) * 1.87]} rotation={[0, a, 0]}>
          <boxGeometry args={[0.16, 0.12, 0.03]} />
          <Solid color="#2a1a10" />
        </mesh>
      ))}
    </group>
  );
}

/** A woven willow basket lined with green felt. */
function Wicker() {
  return (
    <group>
      <Floor radius={1.75} color="#1f6b45" rough={1} />
      {around(24).map((a) => (
        <mesh key={a} position={[Math.sin(a) * 1.78, 0.32, Math.cos(a) * 1.78]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.68, 6]} />
          <Solid color="#8b6132" />
        </mesh>
      ))}
      {/* the weave: rows that lie in front of and behind the stakes in turn */}
      {[0.05, 0.17, 0.29, 0.41, 0.53].map((y, row) => (
        <group key={y} rotation={[0, (row % 2) * (Math.PI / 12), 0]}>
          <Hoop y={y} radius={1.78} tube={0.065} segments={12} color={row % 2 ? "#c79a5b" : "#b4874a"} />
          <Hoop y={y} radius={1.78} tube={0.04} color="#a67a40" />
        </group>
      ))}
      <Hoop y={0.68} radius={1.79} tube={0.12} color="#9a6d36" />
    </group>
  );
}

/** A hexagonal landing tray with lit edges. */
function Tray() {
  return (
    <group rotation={[0, Math.PI / 6, 0]}>
      <Floor radius={1.85} segments={6} color="#1b2540" metal={0.7} rough={0.35} />
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[1.98, 1.8, 0.44, 6, 1, true]} />
        <Solid color="#3a4666" metal={0.8} rough={0.3} />
      </mesh>
      <Hoop y={0.43} radius={1.98} tube={0.06} segments={6} color="#3fe8ff" glow />
      <Hoop y={0.03} radius={1.35} tube={0.02} segments={6} color="#8a6bff" glow />
      {around(6).map((a) => (
        <mesh key={a} position={[Math.cos(a) * 1.98, 0.3, Math.sin(a) * 1.98]} castShadow>
          <cylinderGeometry args={[0.11, 0.14, 0.62, 8]} />
          <Solid color="#56638a" metal={0.8} rough={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Plain() {
  return (
    <group>
      <Floor radius={1.82} color="#e2e8f0" />
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[1.85, 1.82, 0.48, 56, 1, true]} />
        <Solid color="#94a3b8" />
      </mesh>
      <Hoop y={0.46} radius={1.85} tube={0.07} color="#64748b" />
    </group>
  );
}

const BASKETS: Record<ThemeId, () => React.ReactNode> = { medieval: Tub, roman: Bowl, modern: Wicker, future: Tray, simple: Plain };

export function DiceBasket({ roll, sides }: { roll?: { key: number; values: number[] }; sides: number }) {
  const theme = useTheme();
  if (!roll?.values.length) return null;
  const total = roll.values.reduce((a, b) => a + b, 0);
  const Holder = BASKETS[theme];
  return (
    <div role="img" aria-label={`Dice basket: ${roll.values.join(" and ")}`} className="pointer-events-none absolute bottom-24 left-1 z-10 flex w-52 flex-col items-center">
      <div className="h-44 w-full drop-shadow-xl">
        <Canvas shadows camera={{ position: [0, 5.4, 3.7], fov: 40 }} dpr={[1, 2]} gl={{ alpha: true }} onCreated={({ camera }) => camera.lookAt(0, 0.15, 0)}>
          <hemisphereLight args={["#ffffff", "#55443a", 1.5]} />
          <directionalLight position={[2.5, 6, 2]} intensity={1.8} castShadow shadow-mapSize={[512, 512]} />
          <Holder />
          {/* more dice are smaller, so they still fit */}
          <group scale={Math.min(1.15, 2.3 / roll.values.length)}>
            <Dice key={roll.key} values={roll.values} sides={sides} height={0.4} look={DICE[theme]} />
          </group>
        </Canvas>
      </div>
      <strong className="-mt-1 rounded-full border bg-popover px-4 text-xl tabular-nums shadow">{total}</strong>
    </div>
  );
}
