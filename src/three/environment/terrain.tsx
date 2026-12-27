"use client";

// The ground of a field: painted soil or paving, water, plants and stones.
// Everything is seeded by the field, so each one is different but stays the same.
import { useEffect, useMemo } from "react";
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from "three";
import { Built, useModel } from "@/three/engine/built";
import { BUILD, FEATURES } from "./features";
import { seeded } from "@/three/board/geometry";
import { blob, Water, type Outline } from "./water";
import type { Look } from "@/three/worlds";
import type { Kit } from "@/three/engine/kit";
import type { Random } from "@/three/worlds/parts";
import type { Surface } from "@/three/engine/materials";

type Palette = {
  base: string;
  patches: string[];
  joints?: string;
  surfaces: Record<string, Surface>;
};

const ITEMS: Record<string, Surface> = {
  crate: { color: "#a8713f" },
  metal: { color: "#6b7078", metal: 0.5, rough: 0.4 },
  dark: { color: "#2c2a2e" },
  linen: { color: "#efe6d2" },
  cloth: { color: "#b8333a" },
  cloth2: { color: "#2f6fb0" },
  cloth3: { color: "#e0a126" },
  skin: { color: "#e2b28c" },
  soil: { color: "#5d4330" },
  hay: { color: "#e3c35a" },
  bread: { color: "#c98f4a" },
  goods: { color: "#c9663c" },
  goods2: { color: "#7a9c3a" },
  gold: { color: "#d8ad3c", metal: 0.6, rough: 0.35 },
  water: { color: "#3f9fc4", rough: 0.15, metal: 0.2 },
  glass: { color: "#9fe6ff", opacity: 0.6, rough: 0.1 },
  light: { color: "#ffd27a", glow: 0.9 },
};

const PALETTES: Record<string, Palette> = {
  medieval: {
    base: "#8fa255",
    patches: ["#a8b566", "#748a42", "#b59a68", "#9c8456"],
    surfaces: {
      stone: { color: "#9b978c" },
      plant: { color: "#4d7a34" },
      plant2: { color: "#6f9a3c" },
      flower: { color: "#e8d24a" },
      flower2: { color: "#d9604a" },
      wood: { color: "#8a5a34" },
    },
  },
  roman: {
    base: "#d9c9a3",
    patches: ["#e6d9b8", "#c6b088", "#b9a47e", "#a9b06a"],
    joints: "#9d8b68",
    surfaces: {
      stone: { color: "#f1ece0", rough: 0.55 },
      plant: { color: "#3c6b3a" },
      plant2: { color: "#6f9440" },
      flower: { color: "#c93c3c" },
      flower2: { color: "#f3efe2" },
      wood: { color: "#8a5a34" },
    },
  },
  modern: {
    base: "#c9ccce",
    patches: ["#d8dadb", "#b3b7ba", "#8fae63", "#789c52"],
    joints: "#989da2",
    surfaces: {
      stone: { color: "#a7adb3" },
      plant: { color: "#3f7d43" },
      plant2: { color: "#69a84a" },
      flower: { color: "#f2c230" },
      flower2: { color: "#e25c8a" },
      wood: { color: "#9a6b45" },
    },
  },
  future: {
    base: "#39465c",
    patches: ["#44526b", "#2c374a", "#52607a", "#23485a"],
    joints: "#6fd6e8",
    surfaces: {
      stone: { color: "#aab6c8", metal: 0.6, rough: 0.35 },
      plant: { color: "#1fbf9f", glow: 0.35 },
      plant2: { color: "#63e6c4", glow: 0.45 },
      flower: { color: "#ff5ec4", glow: 0.8 },
      flower2: { color: "#7ab8ff", glow: 0.8 },
      wood: { color: "#66748c", metal: 0.5 },
      crate: { color: "#7d8aa3", metal: 0.4 },
      light: { color: "#5ff2ff", glow: 0.9 },
      linen: { color: "#e6ecf5" },
    },
  },
};

function paint(theme: string, seed: string) {
  const palette = PALETTES[theme] ?? PALETTES.modern;
  const random = seeded(`paint${seed}`);
  const size = 256;
  const el = document.createElement("canvas");
  el.width = el.height = size;
  const g = el.getContext("2d")!;
  g.fillStyle = palette.base;
  g.fillRect(0, 0, size, size);

  // soft, uneven patches
  for (let i = 0; i < 46; i++) {
    const color = palette.patches[Math.floor(random() * palette.patches.length)];
    const [x, y, r] = [random() * size, random() * size, 10 + random() * 46];
    const fade = g.createRadialGradient(x, y, 0, x, y, r);
    fade.addColorStop(0, `${color}e0`);
    fade.addColorStop(1, `${color}00`);
    g.fillStyle = fade;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // irregular paving: an area is split again and again
  if (palette.joints) {
    g.strokeStyle = palette.joints;
    g.globalAlpha = theme === "future" ? 0.35 : 0.55;
    g.lineWidth = 1.5;
    const split = (x: number, y: number, w: number, h: number, depth: number) => {
      if (depth === 0 || (depth < 3 && random() < 0.25)) {
        g.strokeRect(x, y, w, h);
        return;
      }
      const at = 0.3 + random() * 0.4;
      if (w > h) {
        split(x, y, w * at, h, depth - 1);
        split(x + w * at, y, w * (1 - at), h, depth - 1);
      } else {
        split(x, y, w, h * at, depth - 1);
        split(x, y + h * at, w, h * (1 - at), depth - 1);
      }
    };
    split(0, 0, size, size, 5);
    g.globalAlpha = 1;
  }
  // grit
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = random() < 0.5 ? "#ffffff22" : "#00000022";
    const s = 1 + random() * 2.5;
    g.fillRect(random() * size, random() * size, s, s);
  }

  const texture = new CanvasTexture(el);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The top of a tile. `bounds` are those of its outline in the world. */
export function useGround(
  theme: string,
  seed: string,
  bounds: { minX: number; minY: number; w: number; h: number },
) {
  const { minX, minY, w, h } = bounds;
  const material = useMemo(() => {
    const map = paint(theme, seed);
    map.repeat.set(1 / w, 1 / h);
    map.offset.set(-minX / w, -minY / h);
    return new MeshStandardMaterial({ map, roughness: 0.92 });
  }, [theme, seed, minX, minY, w, h]);
  useEffect(
    () => () => {
      material.map?.dispose();
      material.dispose();
    },
    [material],
  );
  return material;
}

function shore(kit: Kit, random: Random, outline: Outline) {
  for (const [x, z] of outline) {
    kit.ball("stone", 0.022 + random() * 0.022, x, 0.008, z, 0.5 + random() * 0.4);
  }
}

function reeds(kit: Kit, random: Random, x: number, z: number) {
  for (let i = 0; i < 5; i++) {
    const h = 0.07 + random() * 0.1;
    kit.cyl(random() < 0.5 ? "plant" : "plant2", 0.002, 0.009, h, x + (random() - 0.5) * 0.07, 0, z + (random() - 0.5) * 0.07, 4);
  }
}

/** A pond on one side or, now and then, on both; never the same shape. */
function ponds(random: Random): Outline[] {
  const first = random() < 0.5 ? -1 : 1;
  const sides = random() < 0.3 ? [first, -first] : [first];
  return sides.map((side) => {
    const rz = 0.25 + random() * (sides.length > 1 ? 0.25 : 0.42);
    const z = -0.92 + rz + random() * Math.max(0, 1.28 - rz * 2);
    return blob(random, side * (0.73 + random() * 0.05), z, 0.15 + random() * 0.07, rz);
  });
}

/**
 * Each field gets one kind of thing beside its building: water on some, a
 * stand, a cart and so on elsewhere. Neighbors never share a kind.
 */
export function Terrain({
  seed,
  index,
  busy,
  theme,
  look,
}: {
  seed: string;
  /** Position of the field on the map. */
  index: number;
  /** Houses or a large model take the sides, so there is no room for anything big. */
  busy: boolean;
  theme: string;
  look: Look;
}) {
  const palette = PALETTES[theme] ?? PALETTES.modern;
  // A step of 4 through 9 entries visits all of them and keeps ponds apart.
  const feature = busy ? undefined : FEATURES[(index * 4 + 1) % FEATURES.length];
  const outlines = useMemo(() => (feature === "pond" ? ponds(seeded(`water${seed}`)) : []), [feature, seed]);
  const model = useModel(
    (kit) => {
      const random = seeded(`plants${seed}`);
      for (const outline of outlines) {
        shore(kit, random, outline);
        const n = outline.length;
        for (let i = 0; i < 3; i++) {
          const [x, z] = outline[Math.floor(random() * n)];
          reeds(kit, random, x, z);
        }
        // lily pads, or a few stepping stones
        const cx = outline.reduce((s, p) => s + p[0], 0) / n;
        const cz = outline.reduce((s, p) => s + p[1], 0) / n;
        const pads = random() < 0.6;
        for (let i = 0; i < 2 + random() * 4; i++) {
          const x = cx + (random() - 0.5) * 0.14;
          const z = cz + (random() - 0.5) * 0.3;
          kit.cyl(pads ? "plant2" : "stone", 0.025 + random() * 0.02, 0.03 + random() * 0.02, pads ? 0.006 : 0.025, x, 0.008, z, 7);
          if (pads && random() < 0.3) kit.ball("flower2", 0.014, x, 0.024, z);
        }
      }
      // The other side of the field, or both, gets the items.
      const side = random() < 0.5 ? -1 : 1;
      if (feature && feature !== "pond") {
        BUILD[feature](kit, random, theme, side * 0.74, -0.2 + random() * 0.1);
      }
      // a few tufts, flowers and pebbles where nothing else is
      for (let i = 0; i < (busy ? 6 : 7); i++) {
        const x = (feature === "pond" || busy ? (random() < 0.5 ? -1 : 1) : -side) * (0.58 + random() * 0.36);
        const z = -0.9 + random() * 1.34;
        const roll = random();
        if (roll < 0.45) reeds(kit, random, x, z);
        else if (roll < 0.65) kit.ball("stone", 0.02 + random() * 0.03, x, 0.01, z, 0.6);
        else if (roll < 0.82) kit.ball(random() < 0.5 ? "plant" : "plant2", 0.03 + random() * 0.035, x, 0.022, z, 0.8);
        else {
          for (let f = 0; f < 4; f++) {
            kit.ball(random() < 0.5 ? "flower" : "flower2", 0.014, x + (random() - 0.5) * 0.09, 0.022, z + (random() - 0.5) * 0.09);
          }
        }
      }
    },
    `${theme}|${seed}|${feature}`,
    true,
  );
  const painted = useMemo(
    () => ({ ...look, surfaces: { ...ITEMS, ...palette.surfaces } }),
    [look, palette],
  );

  return (
    <>
      {outlines.map((outline, i) => (
        <Water key={i} outline={outline} theme={theme} />
      ))}
      <Built model={model} look={painted} />
    </>
  );
}
