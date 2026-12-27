// The small 3D pictures used on buttons, tiles and rows.
import { BoxGeometry, CylinderGeometry, TorusGeometry } from "three";
import type { Kit } from "@/three/engine/kit";

export type IconName =
  | "dice" | "map" | "coins" | "person" | "trophy" | "house" | "key" | "swap"
  | "bin" | "hourglass" | "flag" | "door" | "hammer" | "lock" | "bank" | "gavel" | "star";

type Build = (k: Kit) => void;

const house: Build = (k) => {
  k.box("cream", 0.62, 0.4, 0.5, 0, 0);
  k.gable("accent", 0.76, 0.32, 0.6, 0, 0.4, 0);
  k.box("wood", 0.15, 0.24, 0.02, 0, 0, 0.26);
  for (const x of [-0.19, 0.19]) k.box("blue", 0.11, 0.11, 0.02, x, 0.17, 0.26);
  k.box("wood", 0.1, 0.22, 0.1, 0.2, 0.52, -0.1);
};

export const ICONS: Record<IconName, Build> = {
  house,
  dice: (k) => {
    const die = (x: number, y: number, z: number, s: string, turn: number) => {
      k.box(s, 0.42, 0.42, 0.42, x, y, z, turn);
      const dot = (dx: number, dy: number, dz: number) => {
        const sin = Math.sin(turn);
        const cos = Math.cos(turn);
        k.ball("dark", 0.038, x + dx * cos + dz * sin, y + dy, z - dx * sin + dz * cos);
      };
      for (const [a, b] of [[-0.11, 0.11], [0, 0], [0.11, -0.11]]) dot(a, 0.21 + b, 0.21);
      for (const [a, b] of [[-0.1, -0.1], [0.1, 0.1]]) dot(a, 0.42, b);
    };
    die(-0.2, 0, 0.1, "cream", 0.25);
    die(0.24, 0.2, -0.12, "accent", -0.4);
  },
  map: (k) => {
    for (let i = 0; i < 3; i++) {
      k.box(i % 2 ? "paper2" : "paper", 0.31, 0.04, 0.72, -0.29 + i * 0.29, 0.02);
    }
    k.box("blue", 0.22, 0.012, 0.3, -0.25, 0.062, 0.12);
    k.box("green", 0.3, 0.012, 0.24, 0.2, 0.062, -0.18);
    k.cone("accent", 0.11, 0.3, 0.14, 0.14, 0.1, 14, Math.PI);
    k.ball("accent", 0.13, 0.14, 0.5, 0.1);
    k.ball("cream", 0.05, 0.14, 0.52, 0.21);
  },
  coins: (k) => {
    const stack = (x: number, z: number, n: number) => {
      for (let i = 0; i < n; i++) k.cyl("gold", 0.2, 0.2, 0.065, x + (i % 2) * 0.012, i * 0.075, z, 22);
    };
    stack(-0.22, -0.05, 6);
    stack(0.2, -0.1, 4);
    stack(0.04, 0.26, 2);
  },
  person: (k) => {
    k.cyl("cream", 0.3, 0.34, 0.07, 0, 0);
    k.cyl("accent", 0.14, 0.27, 0.38, 0, 0.07);
    k.ball("accent", 0.19, 0, 0.62);
  },
  trophy: (k) => {
    k.box("wood", 0.4, 0.14, 0.3, 0, 0);
    k.cyl("gold", 0.05, 0.11, 0.18, 0, 0.14);
    k.cyl("gold", 0.27, 0.1, 0.36, 0, 0.32, 0, 20);
    for (const x of [-0.27, 0.27]) k.ring("gold", 0.12, 0.028, x, 0.52, 0, [0, 0, 0]);
  },
  key: (k) => {
    k.ring("gold", 0.18, 0.065, -0.24, 0.36, 0, [0, 0, 0]);
    k.box("gold", 0.56, 0.1, 0.1, 0.18, 0.31);
    for (const x of [0.29, 0.43]) k.box("gold", 0.08, 0.17, 0.09, x, 0.15);
  },
  swap: (k) => {
    for (const [y, z, dir, s] of [[0.42, -0.12, 1, "accent"], [0.1, 0.12, -1, "blue"]] as const) {
      k.box(s, 0.52, 0.13, 0.13, -dir * 0.1, y, z);
      k.add(s, new CylinderGeometry(0, 0.19, 0.28, 4), [dir * 0.3, y + 0.065, z], [0, 0, -dir * (Math.PI / 2)]);
    }
  },
  bin: (k) => {
    k.cyl("metal", 0.25, 0.2, 0.55, 0, 0, 0, 18);
    k.cyl("accent", 0.29, 0.29, 0.08, 0, 0.56, 0, 18);
    k.ring("accent", 0.09, 0.028, 0, 0.65, 0, [0, 0, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.box("dark", 0.025, 0.4, 0.025, Math.sin(a) * 0.23, 0.08, Math.cos(a) * 0.23, a);
    }
  },
  hourglass: (k) => {
    for (const y of [0, 0.66]) k.cyl("wood", 0.29, 0.29, 0.08, 0, y, 0, 18);
    k.cyl("glass", 0.03, 0.21, 0.29, 0, 0.08, 0, 18);
    k.cyl("glass", 0.21, 0.03, 0.29, 0, 0.37, 0, 18);
    k.cone("gold", 0.15, 0.15, 0, 0.09);
    for (const x of [-0.24, 0.24]) k.cyl("wood", 0.025, 0.025, 0.6, x, 0.08, 0, 8);
  },
  flag: (k) => {
    k.cyl("cream", 0.2, 0.25, 0.07, -0.2, 0);
    k.cyl("metal", 0.032, 0.032, 0.8, -0.2, 0.05, 0, 8);
    k.ball("gold", 0.065, -0.2, 0.87);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        k.box((i + j) % 2 ? "cream" : "accent", 0.14, 0.12, 0.04, -0.11 + i * 0.14, 0.46 + j * 0.12, Math.sin(i * 1.6) * 0.04);
      }
    }
  },
  door: (k) => {
    k.box("cream", 0.52, 0.78, 0.1, 0, 0, -0.08);
    k.box("dark", 0.4, 0.7, 0.02, 0, 0, -0.02);
    k.add("wood", new BoxGeometry(0.36, 0.68, 0.06), [-0.09, 0.34, 0.12], [0, -0.8, 0]);
    k.ball("gold", 0.035, 0.02, 0.34, 0.27);
    k.add("accent", new CylinderGeometry(0, 0.13, 0.2, 4), [0.38, 0.34, 0.14], [0, 0, -Math.PI / 2]);
  },
  hammer: (k) => {
    k.add("wood", new CylinderGeometry(0.055, 0.065, 0.74, 10), [0, 0.33, 0], [0, 0, -0.65]);
    k.add("metal", new BoxGeometry(0.42, 0.21, 0.21), [0.2, 0.6, 0], [0, 0, -0.65]);
    k.add("accent", new BoxGeometry(0.07, 0.22, 0.22), [0.36, 0.47, 0], [0, 0, -0.65]);
  },
  lock: (k) => {
    k.box("gold", 0.52, 0.42, 0.24, 0, 0);
    k.add("metal", new TorusGeometry(0.17, 0.05, 10, 22, Math.PI), [0, 0.5, 0]);
    for (const x of [-0.17, 0.17]) k.cyl("metal", 0.05, 0.05, 0.1, x, 0.41, 0, 10);
    k.ball("dark", 0.055, 0, 0.25, 0.12);
    k.box("dark", 0.04, 0.13, 0.02, 0, 0.09, 0.125);
  },
  bank: (k) => {
    k.box("cream", 0.82, 0.09, 0.5, 0, 0);
    for (const x of [-0.29, -0.1, 0.1, 0.29]) k.cyl("cream", 0.05, 0.06, 0.34, x, 0.09, 0.15, 12);
    k.box("paper2", 0.66, 0.34, 0.26, 0, 0.09, -0.07);
    k.box("cream", 0.86, 0.09, 0.54, 0, 0.43);
    k.gable("accent", 0.86, 0.22, 0.54, 0, 0.52, 0);
    k.ball("gold", 0.06, 0, 0.62, 0.28);
  },
  gavel: (k) => {
    k.add("wood", new CylinderGeometry(0.14, 0.14, 0.44, 16), [0.08, 0.55, 0], [0, 0, 0.9]);
    k.add("gold", new CylinderGeometry(0.146, 0.146, 0.07, 16), [0.08, 0.55, 0], [0, 0, 0.9]);
    k.add("wood", new CylinderGeometry(0.038, 0.038, 0.55, 10), [-0.13, 0.3, 0], [0, 0, -0.67]);
    k.cyl("accent", 0.22, 0.26, 0.11, 0.2, 0, 0, 18);
  },
  star: (k) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      k.add("gold", new CylinderGeometry(0, 0.14, 0.32, 4), [Math.sin(a) * 0.25, 0.45 + Math.cos(a) * 0.25, 0], [0, 0, -a]);
    }
    k.ball("gold", 0.19, 0, 0.45);
  },
};
