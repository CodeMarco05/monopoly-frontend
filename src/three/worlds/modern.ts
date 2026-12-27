import { CylinderGeometry } from "three";
import type { Kit } from "@/three/engine/kit";
import type { TokenWorld } from "./parts";

function car(k: Kit, x: number, z: number, paint: string, turn = 0) {
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  const at = (dx: number, dz: number): [number, number] => [x + dx * cos + dz * sin, z - dx * sin + dz * cos];
  k.box(paint, 0.4, 0.09, 0.2, x, 0.05, z, turn);
  const [cx, cz] = at(-0.03, 0);
  k.box("glass", 0.22, 0.08, 0.18, cx, 0.14, cz, turn);
  k.box(paint, 0.18, 0.02, 0.19, cx, 0.22, cz, turn);
  for (const dx of [-0.13, 0.13]) {
    for (const dz of [-0.1, 0.1]) {
      const [wx, wz] = at(dx, dz);
      k.add("tyre", wheel(), [wx, 0.05, wz], [Math.PI / 2, 0, turn]);
    }
  }
  const [hx, hz] = at(0.2, 0);
  k.box("lamp", 0.01, 0.025, 0.14, hx, 0.09, hz, turn);
}

const wheel = () => new CylinderGeometry(0.05, 0.05, 0.035, 12);

export const modern: TokenWorld = {
  token(k, seat) {
    switch (seat % 6) {
      case 0:
        k.cyl("metal", 0.19, 0.2, 0.04);
        car(k, 0, 0, "team");
        break;
      case 1: // top hat
        k.cyl("team", 0.21, 0.21, 0.035);
        k.cyl("team", 0.13, 0.12, 0.25, 0, 0.035);
        k.cyl("gold", 0.128, 0.126, 0.045, 0, 0.07);
        break;
      case 2: // ship
        k.box("team", 0.42, 0.09, 0.17, 0, 0.02);
        k.box("white", 0.22, 0.08, 0.12, -0.03, 0.11);
        for (const x of [-0.07, 0.04]) k.cyl("team", 0.025, 0.03, 0.11, x, 0.19);
        break;
      case 3: // rocket
        k.cyl("team", 0.08, 0.09, 0.28, 0, 0.08);
        k.cone("white", 0.08, 0.16, 0, 0.36);
        for (let i = 0; i < 3; i++) k.cone("team", 0.05, 0.16, Math.sin(i * 2.1) * 0.1, 0, Math.cos(i * 2.1) * 0.1, 4);
        break;
      case 4: // rubber duck
        k.ball("team", 0.14, 0, 0.11, 0, 0.75);
        k.ball("team", 0.085, 0.07, 0.27, 0);
        k.box("warning", 0.08, 0.025, 0.06, 0.17, 0.25, 0);
        break;
      default: // trophy
        k.box("team", 0.18, 0.06, 0.18);
        k.cyl("team", 0.025, 0.05, 0.12, 0, 0.06);
        k.cyl("team", 0.14, 0.05, 0.18, 0, 0.18);
        for (const x of [-0.13, 0.13]) k.ring("team", 0.055, 0.015, x, 0.28, 0, [0, 0, 0]);
    }
  },
};
