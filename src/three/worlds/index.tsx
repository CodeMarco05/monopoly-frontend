import type { ThemeId } from "@/lib/theme";
import { ASSETS, type Assets } from "./assets";
import { future } from "./future";
import type { Surface } from "@/three/engine/materials";
import { medieval } from "./medieval";
import { modern } from "./modern";
import type { TokenWorld, World } from "./parts";
import { roman } from "./roman";
import { simple } from "./simple";

export type Look = {
  tokens: TokenWorld;
  /** Downloaded models. Without them, `built` draws everything in code. */
  assets?: Assets;
  built?: World;
  /** No scenery, figures or textures: just the board. */
  flat?: boolean;
  sky: string;
  ground: Surface;
  slab: Surface;
  road: Surface;
  chevron: Surface;
  /** Name plates of properties. */
  plate: { back: string; text: string };
  sun: { color: string; strength: number; ambient: number };
  surfaces: Record<string, Surface>;
};

const shared: Record<string, Surface> = {
  window: { color: "#263445", rough: 0.15, metal: 0.4 },
  trim: { color: "#e8e0d0" },
  white: { color: "#f4f4f0", rough: 0.6 },
  dark: { color: "#23201d" },
  skin: { color: "#d9a57c" },
  wood: { color: "#8a5a34", pattern: "planks" },
  beam: { color: "#4a2f1d", pattern: "planks" },
  trunk: { color: "#5b3b24" },
  leaf: { color: "#3f6b32", pattern: "grass" },
  leaf2: { color: "#54833a", pattern: "grass" },
  grass: { color: "#6f9a48", pattern: "grass" },
  rock: { color: "#8b8b88", pattern: "noise" },
  stone: { color: "#a7a39a", pattern: "block" },
  stoneDark: { color: "#77736c", pattern: "block" },
  brick: { color: "#a4523b", pattern: "brick" },
  plaster: { color: "#e6d9bd", pattern: "noise" },
  marble: { color: "#efebe2", pattern: "marble", rough: 0.35 },
  sandstone: { color: "#cdb083", pattern: "block" },
  cobble: { color: "#8f8a80", pattern: "cobble" },
  water: { color: "#4a97c4", rough: 0.08, metal: 0.2, opacity: 0.85 },
  metal: { color: "#9aa1ab", metal: 0.8, rough: 0.35 },
  iron: { color: "#41444a", metal: 0.8, rough: 0.45 },
  gold: { color: "#e3b23c", metal: 0.85, rough: 0.25 },
  bronze: { color: "#a8763e", metal: 0.75, rough: 0.35 },
  fire: { color: "#ff9a2e", glow: 1.6 },
  alarmRed: { color: "#ff2b3a", glow: 1.8 },
  alarmBlue: { color: "#2f6bff", glow: 1.8 },
  lamp: { color: "#fff0b8", glow: 1.4 },
  roof: { color: "#a8482f", pattern: "tiles" },
};

export const LOOKS: Record<ThemeId, Look> = {
  simple: {
    tokens: simple,
    built: simple,
    flat: true,
    sky: "#eef1f4",
    ground: { color: "#e3e7ec" },
    slab: { color: "#ffffff" },
    road: { color: "#c5ccd6" },
    chevron: { color: "#6b7685" },
    plate: { back: "#ffffff", text: "#111827" },
    sun: { color: "#ffffff", strength: 1.4, ambient: 1.9 },
    surfaces: { ...shared, paper: { color: "#f1f4f8" }, ink: { color: "#64748b" }, go: { color: "#1f9d55" } },
  },
  medieval: {
    tokens: medieval,
    assets: ASSETS.medieval,
    sky: "#a9c6dc",
    ground: { color: "#7a9e52" },
    slab: { color: "#cdbf9f" },
    road: { color: "#a2825a", pattern: "noise" },
    chevron: { color: "#4a2f1d" },
    plate: { back: "#f0e2bd", text: "#2e1c0c" },
    sun: { color: "#ffe9c4", strength: 2.4, ambient: 1.1 },
    surfaces: {
      ...shared,
      roofSlate: { color: "#4d5566", pattern: "tiles" },
      roofGreen: { color: "#4f6b4a", pattern: "tiles" },
      thatch: { color: "#b99547", pattern: "planks" },
      plaster: { color: "#e9dcba", pattern: "noise" },
      glass: { color: "#6f8fa8", rough: 0.1, metal: 0.3 },
      banner: { color: "#9e2b25" },
      robe: { color: "#3f4f7a" },
      canvas: { color: "#e3d6b4" },
    },
  },
  roman: {
    tokens: roman,
    built: roman,
    sky: "#e9d3b4",
    ground: { color: "#d8c295" },
    slab: { color: "#e2d8c2" },
    road: { color: "#a89a86" },
    chevron: { color: "#8f1d1d" },
    plate: { back: "#f6f1e6", text: "#571515" },
    sun: { color: "#fff0d2", strength: 2.6, ambient: 1 },
    // Flat colors, to sit well next to the modelled worlds.
    surfaces: {
      ...shared,
      stone: { color: "#a9a49a" },
      stoneDark: { color: "#8d877d" },
      paving: { color: "#cfc4ae" },
      marble: { color: "#f1ece0", rough: 0.55 },
      sandstone: { color: "#d6b47e" },
      plaster: { color: "#f0e0bb" },
      plasterRed: { color: "#b4503c" },
      terracotta: { color: "#c9774a" },
      roof: { color: "#b9532f" },
      roofLight: { color: "#d2693d" },
      wood: { color: "#8a5a34" },
      linen: { color: "#efe6d2" },
      cloth: { color: "#b02a30" },
      teal: { color: "#2b7f86" },
      ochre: { color: "#d99a2b" },
      fruit: { color: "#d4572f" },
      grape: { color: "#6b3a7d" },
      bread: { color: "#c98f4a" },
      sand: { color: "#e6cd98" },
      bronzeGreen: { color: "#5f9a86", metal: 0.35, rough: 0.45 },
      leaf: { color: "#3c6b3a" },
      leaf2: { color: "#5c8f3e" },
      rock: { color: "#9b958a" },
      trunk: { color: "#6b4528" },
    },
  },
  modern: {
    tokens: modern,
    assets: ASSETS.modern,
    sky: "#bcdcf5",
    ground: { color: "#93bd6c" },
    slab: { color: "#dcded9" },
    road: { color: "#4b4f56", pattern: "noise" },
    chevron: { color: "#ffffff" },
    plate: { back: "#ffffff", text: "#14202e" },
    sun: { color: "#ffffff", strength: 2.4, ambient: 1.15 },
    surfaces: {
      ...shared,
      window: { color: "#41607d", rough: 0.1, metal: 0.5 },
      roof: { color: "#8d3f35", pattern: "tiles" },
      roofSlate: { color: "#4a4f57", pattern: "tiles" },
      concrete: { color: "#c3c0b8", pattern: "noise" },
      pavement: { color: "#b9bab4", pattern: "block" },
      asphalt: { color: "#484c53", pattern: "noise" },
      plasterBlue: { color: "#9db9cf", pattern: "noise" },
      plasterYellow: { color: "#e8cc7e", pattern: "noise" },
      glass: { color: "#7fb0cc", rough: 0.05, metal: 0.5, opacity: 0.8 },
      glassBlue: { color: "#4a7fa8", rough: 0.06, metal: 0.7 },
      paintRed: { color: "#c4332b", rough: 0.3, metal: 0.3 },
      paintBlue: { color: "#2b5ca8", rough: 0.3, metal: 0.3 },
      tyre: { color: "#1d1d20" },
      neon: { color: "#4fd6ff", glow: 1.2 },
      go: { color: "#1f9d55" },
      warning: { color: "#f0a51c" },
      banner: { color: "#2b5ca8" },
      searchlight: { color: "#fff3b0", glow: 1, opacity: 0.3 },
    },
  },
  future: {
    tokens: future,
    assets: ASSETS.future,
    sky: "#171c33",
    ground: { color: "#6d7188" },
    slab: { color: "#c3c8da" },
    road: { color: "#4a5072" },
    chevron: { color: "#5fe0ff", glow: 0.9 },
    plate: { back: "#111a33", text: "#eef5ff" },
    sun: { color: "#dfe8ff", strength: 2.2, ambient: 1.3 },
    surfaces: {
      ...shared,
      hull: { color: "#8593b8", pattern: "block", metal: 0.55, rough: 0.35 },
      chrome: { color: "#d5def0", metal: 0.9, rough: 0.2 },
      window: { color: "#7fdcff", glow: 0.9 },
      neon: { color: "#3fd8ff", glow: 1.5 },
      neonGreen: { color: "#38f0a0", glow: 1.5 },
      glassBlue: { color: "#4f86c9", metal: 0.6, rough: 0.08, opacity: 0.8 },
      crystal: { color: "#8fd8ff", glow: 0.45, opacity: 0.85, rough: 0.1 },
      forcefield: { color: "#ff4d6d", glow: 1, opacity: 0.22 },
    },
  },
};
