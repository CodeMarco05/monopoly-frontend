// Figures made in code. They face +z, stand on y = 0 and wear the player's
// colour ("team"), so everyone can still tell whose it is.
import type { Kit } from "@/three/engine/kit";

/** Two eyes on a face at height `y`, `z` to the front. */
function eyes(k: Kit, y: number, z: number, apart = 0.05, r = 0.022) {
  for (const x of [-apart, apart]) {
    k.ball("white", r, x, y, z);
    k.ball("dark", r * 0.55, x, y, z + r * 0.75);
  }
}

export const FIGURES = {
  dragon: (k: Kit) => {
    for (const x of [-0.08, 0.08]) k.box("team", 0.07, 0.07, 0.1, x, 0, 0.02);
    k.ball("team", 0.14, 0, 0.19, -0.02, 1.1);
    k.ball("gold", 0.09, 0, 0.17, 0.08);
    k.cyl("team", 0.05, 0.07, 0.14, 0, 0.27, 0.05, 8);
    k.ball("team", 0.1, 0, 0.45, 0.08);
    k.box("team", 0.11, 0.07, 0.1, 0, 0.38, 0.17);
    eyes(k, 0.49, 0.15, 0.045);
    for (const x of [-0.05, 0.05]) k.cone("gold", 0.025, 0.1, x, 0.52, 0.04, 6);
    for (let i = 0; i < 4; i++) k.cone("team", 0.07 - i * 0.012, 0.1, 0, 0.14 - i * 0.035, -0.17 - i * 0.07, 6);
    k.cone("gold", 0.04, 0.08, 0, 0.34, -0.1, 4);
    for (const side of [-1, 1]) {
      const wing = k.moves("wave", [side * 0.11, 0.3, -0.06]);
      wing.box("gold", 0.2, 0.02, 0.12, side * 0.1, 0, 0);
      wing.box("team", 0.12, 0.022, 0.07, side * 0.22, 0.01, -0.03);
    }
  },
  robot: (k: Kit) => {
    for (const x of [-0.07, 0.07]) {
      k.box("iron", 0.07, 0.12, 0.08, x, 0, 0);
      k.box("metal", 0.09, 0.04, 0.12, x, 0, 0.02);
    }
    k.box("team", 0.26, 0.22, 0.17, 0, 0.12, 0);
    k.box("dark", 0.14, 0.08, 0.02, 0, 0.2, 0.09);
    k.moves("blinkA", [-0.035, 0.24, 0.103]).ball("alarmRed", 0.016);
    k.moves("blinkB", [0.035, 0.24, 0.103]).ball("alarmBlue", 0.016);
    for (const x of [-0.17, 0.17]) {
      k.cyl("metal", 0.028, 0.028, 0.17, x, 0.15, 0, 8);
      k.ball("iron", 0.04, x, 0.14, 0);
    }
    k.box("metal", 0.2, 0.14, 0.15, 0, 0.36, 0);
    k.box("window", 0.15, 0.05, 0.02, 0, 0.41, 0.08);
    k.cyl("iron", 0.008, 0.008, 0.08, 0, 0.5, 0, 6);
    k.moves("blinkA", [0, 0.6, 0]).ball("fire", 0.028);
  },
  ghost: (k: Kit) => {
    const g = k.moves("bob", [0, 0.07, 0]);
    g.dome("white", 0.16, 0, 0.26, 0, 1.2);
    g.cyl("white", 0.16, 0.18, 0.2, 0, 0.06, 0, 16);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.ball("white", 0.052, Math.cos(a) * 0.13, 0.06, Math.sin(a) * 0.13);
    }
    for (const x of [-0.06, 0.06]) g.ball("dark", 0.032, x, 0.29, 0.14);
    g.ball("dark", 0.026, 0, 0.2, 0.165);
    g.cyl("team", 0.17, 0.175, 0.045, 0, 0.14, 0, 16);
    g.box("team", 0.06, 0.12, 0.03, 0.08, 0.04, 0.17);
  },
  duck: (k: Kit) => {
    for (const x of [-0.07, 0.07]) k.box("fire", 0.08, 0.025, 0.11, x, 0, 0.04);
    k.ball("gold", 0.17, 0, 0.16, -0.02, 0.85);
    k.ball("gold", 0.11, 0, 0.38, 0.08);
    k.box("fire", 0.1, 0.035, 0.09, 0, 0.34, 0.2);
    eyes(k, 0.41, 0.16, 0.05);
    for (const x of [-0.16, 0.16]) k.ball("gold", 0.07, x, 0.18, -0.04, 0.6);
    k.cone("gold", 0.06, 0.11, 0, 0.19, -0.19, 8);
    k.cyl("team", 0.085, 0.095, 0.035, 0, 0.27, 0.06, 14);
    k.cyl("team", 0.07, 0.07, 0.09, 0, 0.47, 0.07, 14);
    k.cyl("team", 0.11, 0.11, 0.012, 0, 0.47, 0.07, 14);
  },
  cat: (k: Kit) => {
    for (const x of [-0.07, 0.07]) {
      k.cyl("stoneDark", 0.035, 0.04, 0.1, x, 0, 0.08, 8);
      k.ball("white", 0.04, x, 0.02, 0.11, 0.6);
    }
    k.ball("stoneDark", 0.13, 0, 0.17, -0.03, 1.15);
    k.ball("white", 0.07, 0, 0.16, 0.08);
    k.ball("stoneDark", 0.12, 0, 0.39, 0.04);
    for (const x of [-0.07, 0.07]) k.cone("stoneDark", 0.045, 0.09, x, 0.47, 0.03, 4);
    eyes(k, 0.41, 0.14, 0.05, 0.026);
    k.ball("alarmRed", 0.014, 0, 0.36, 0.16);
    k.cyl("team", 0.085, 0.095, 0.03, 0, 0.27, 0.03, 14);
    k.ball("gold", 0.026, 0, 0.26, 0.13);
    const tail = k.moves("wave", [0.02, 0.1, -0.15]);
    tail.cyl("stoneDark", 0.022, 0.03, 0.24, 0, 0, -0.03, 8);
    tail.ball("white", 0.028, 0, 0.25, -0.03);
  },
  penguin: (k: Kit) => {
    for (const x of [-0.06, 0.06]) k.box("fire", 0.07, 0.025, 0.11, x, 0, 0.04);
    k.ball("dark", 0.14, 0, 0.22, 0, 1.35);
    k.ball("white", 0.11, 0, 0.2, 0.055, 1.35);
    k.ball("dark", 0.1, 0, 0.45, 0.01);
    eyes(k, 0.47, 0.09, 0.04);
    k.box("fire", 0.06, 0.035, 0.08, 0, 0.41, 0.12);
    for (const x of [-0.15, 0.15]) k.ball("dark", 0.05, x, 0.22, 0, 2.2);
    k.cyl("team", 0.105, 0.115, 0.04, 0, 0.35, 0.01, 14);
    k.box("team", 0.05, 0.14, 0.03, 0.06, 0.22, 0.14);
    k.cone("team", 0.08, 0.1, 0, 0.53, 0, 10);
    k.ball("white", 0.028, 0, 0.64, 0);
  },
  ufo: (k: Kit) => {
    const ship = k.moves("bob", [0, 0.16, 0]);
    ship.cyl("metal", 0.25, 0.14, 0.06, 0, 0, 0, 24);
    ship.cyl("team", 0.14, 0.25, 0.06, 0, 0.06, 0, 24);
    ship.dome("glass", 0.13, 0, 0.11, 0, 1.1);
    ship.ball("leaf2", 0.055, 0, 0.16, 0);
    eyes(ship, 0.17, 0.045, 0.022, 0.015);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ship.ball("lamp", 0.022, Math.cos(a) * 0.22, 0.045, Math.sin(a) * 0.22);
    }
    k.ring("lamp", 0.11, 0.008, 0, 0.04, 0);
    k.ring("lamp", 0.07, 0.008, 0, 0.09, 0);
  },
  snowman: (k: Kit) => {
    k.ball("white", 0.17, 0, 0.15, 0);
    k.ball("white", 0.12, 0, 0.37, 0);
    k.ball("white", 0.09, 0, 0.53, 0);
    for (const x of [-0.032, 0.032]) k.ball("dark", 0.014, x, 0.56, 0.082);
    k.box("fire", 0.03, 0.028, 0.1, 0, 0.51, 0.11);
    for (const y of [0.33, 0.39]) k.ball("dark", 0.016, 0, y, 0.118);
    for (const x of [-0.17, 0.17]) k.box("wood", 0.14, 0.022, 0.022, x, 0.39, 0);
    k.cyl("team", 0.095, 0.1, 0.035, 0, 0.44, 0, 14);
    k.box("team", 0.05, 0.13, 0.03, 0.05, 0.33, 0.11);
    k.cyl("dark", 0.11, 0.11, 0.015, 0, 0.6, 0, 16);
    k.cyl("dark", 0.065, 0.07, 0.11, 0, 0.61, 0, 14);
    k.cyl("team", 0.072, 0.072, 0.025, 0, 0.62, 0, 14);
  },
};

export type FigureId = keyof typeof FIGURES;
