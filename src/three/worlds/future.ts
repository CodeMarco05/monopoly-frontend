import { OctahedronGeometry } from "three";
import type { TokenWorld } from "./parts";

export const future: TokenWorld = {
  token(k, seat) {
    k.ring("neon", 0.2, 0.012, 0, 0.03, 0);
    switch (seat % 6) {
      case 0: // rocket
        k.cyl("team", 0.09, 0.11, 0.26, 0, 0.14);
        k.cone("team", 0.09, 0.18, 0, 0.4);
        for (let i = 0; i < 3; i++) k.cone("chrome", 0.05, 0.18, Math.sin(i * 2.1) * 0.12, 0.08, Math.cos(i * 2.1) * 0.12, 4);
        break;
      case 1: // saucer
        k.ball("team", 0.24, 0, 0.22, 0, 0.3);
        k.dome("glassBlue", 0.11, 0, 0.26);
        break;
      case 2:
        k.add("team", new OctahedronGeometry(0.18), [0, 0.34, 0], [0, 0, 0], [1, 1.5, 1]);
        break;
      case 3: // drone
        k.ball("team", 0.11, 0, 0.3, 0);
        for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) k.ring("chrome", 0.075, 0.012, x, 0.35, z);
        k.box("chrome", 0.36, 0.02, 0.02, 0, 0.33, 0, Math.PI / 4);
        k.box("chrome", 0.36, 0.02, 0.02, 0, 0.33, 0, -Math.PI / 4);
        break;
      case 4:
        k.box("team", 0.24, 0.24, 0.24, 0, 0.16, 0, 0.7);
        k.ring("chrome", 0.22, 0.014, 0, 0.28, 0, [1.2, 0.3, 0]);
        break;
      default: // robot
        k.box("team", 0.22, 0.22, 0.16, 0, 0.12);
        k.box("chrome", 0.16, 0.13, 0.13, 0, 0.36);
        for (const x of [-0.04, 0.04]) k.ball("neon", 0.022, x, 0.43, 0.07);
        for (const x of [-0.07, 0.07]) k.box("chrome", 0.05, 0.1, 0.07, x, 0.03);
    }
  },
};
