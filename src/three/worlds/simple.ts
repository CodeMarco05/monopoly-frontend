// The plain look: flat fields with small marks instead of buildings.
import type { Kit } from "@/three/engine/kit";
import type { World } from "./parts";

function pawn(k: Kit) {
  k.cyl("team", 0.14, 0.17, 0.06, 0, 0, 0, 20);
  k.cyl("team", 0.05, 0.11, 0.24, 0, 0.06, 0, 16);
  k.ball("team", 0.09, 0, 0.36, 0);
}

export const simple: World = {
  property(k) {
    k.box("paper", 0.46, 0.2, 0.36);
    k.gable("ink", 0.54, 0.16, 0.4, 0, 0.2, 0);
  },
  house(k) {
    k.box("paper", 0.17, 0.11, 0.15);
    k.gable("team", 0.2, 0.08, 0.17, 0, 0.11, 0);
  },
  start(k) {
    k.cyl("ink", 0.015, 0.015, 0.6, -0.12, 0, 0, 8);
    k.box("go", 0.3, 0.18, 0.02, 0.04, 0.4, 0);
  },
  prison(k) {
    for (let i = 0; i < 5; i++) k.cyl("ink", 0.02, 0.02, 0.42, -0.24 + i * 0.12, 0, 0, 8);
    k.box("ink", 0.58, 0.04, 0.06, 0, 0.42, 0);
  },
  tax(k) {
    for (let i = 0; i < 4; i++) k.cyl("gold", 0.14, 0.14, 0.04, 0, i * 0.046, 0, 20);
  },
  arrest(k) {
    simple.prison(k);
    k.ball("alarmRed", 0.07, 0, 0.55, 0);
  },
  plain(k) {
    k.cyl("ink", 0.2, 0.2, 0.02, 0, 0, 0, 24);
  },
  token: pawn,
  scenery() {},
};
