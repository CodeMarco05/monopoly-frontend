"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferGeometry, Color, Float32BufferAttribute, ShaderMaterial } from "three";
import type { Random } from "@/three/worlds/parts";

const COLORS: Record<string, [deep: string, shallow: string, foam: string]> = {
  medieval: ["#1f5f7a", "#4aa3b5", "#dff3ee"],
  roman: ["#12708f", "#55c3cf", "#effcf8"],
  modern: ["#1d6fb8", "#63b8ea", "#eef8ff"],
  future: ["#06364a", "#12b6c9", "#8ff8ff"],
};

const materials = new Map<string, ShaderMaterial>();

/** Ripples come from noise over world positions, so no two places look alike. */
function water(theme: string) {
  let m = materials.get(theme);
  if (!m) {
    const [deep, shallow, foam] = COLORS[theme] ?? COLORS.modern;
    m = new ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        deep: { value: new Color(deep) },
        shallow: { value: new Color(shallow) },
        foam: { value: new Color(foam) },
      },
      vertexShader: /* glsl */ `
        attribute float edge;
        varying float vEdge;
        varying vec2 vAt;
        void main() {
          vEdge = edge;
          vec4 world = modelMatrix * vec4(position, 1.0);
          vAt = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: /* glsl */ `
        uniform float time;
        uniform vec3 deep, shallow, foam;
        varying float vEdge;
        varying vec2 vAt;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                     mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          float a = noise(vAt * 3.1 + vec2(time * 0.21, -time * 0.13));
          float b = noise(vAt * 7.3 - vec2(time * 0.17, time * 0.29));
          vec3 color = mix(deep, shallow, smoothstep(0.15, 0.95, vEdge * 0.7 + a * 0.55));
          // thin moving glints
          float glint = smoothstep(0.035, 0.0, abs(a - b)) * 0.55;
          float shore = smoothstep(0.8, 1.0, vEdge + (b - 0.5) * 0.22);
          color = mix(color, foam, max(glint, shore * 0.85));
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    materials.set(theme, m);
  }
  return m;
}

export type Outline = [x: number, z: number][];

/** An irregular shore around a center; every call gives another one. */
export function blob(random: Random, x: number, z: number, rx: number, rz: number): Outline {
  const n = 28;
  const waves = [2, 3, 5].map((k) => ({ k, amount: random() * (0.5 / k), phase: random() * 6.3 }));
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = 0.85 + waves.reduce((sum, w) => sum + Math.sin(a * w.k + w.phase) * w.amount, 0);
    return [x + Math.cos(a) * rx * r, z + Math.sin(a) * rz * r];
  });
}

/** Flat animated water inside an outline that can be seen from its middle. */
export function Water({ outline, theme, y = 0.008 }: { outline: Outline; theme: string; y?: number }) {
  const geometry = useMemo(() => {
    const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length;
    const cz = outline.reduce((s, p) => s + p[1], 0) / outline.length;
    const position: number[] = [];
    const edge: number[] = [];
    outline.forEach(([ax, az], i) => {
      const [bx, bz] = outline[(i + 1) % outline.length];
      position.push(cx, y, cz, bx, y, bz, ax, y, az);
      edge.push(0, 1, 1);
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(position, 3));
    g.setAttribute("edge", new Float32BufferAttribute(edge, 1));
    return g;
  }, [outline, y]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    water(theme).uniforms.time.value = clock.elapsedTime;
  });
  return <mesh geometry={geometry} material={water(theme)} raycast={() => null} dispose={null} />;
}
