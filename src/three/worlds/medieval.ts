import { BoxGeometry } from "three";
import { merlons, type TokenWorld } from "./parts";

export const medieval: TokenWorld = {
  token(k, seat) {
    const metal = "team";
    k.cyl(metal, 0.19, 0.22, 0.06);
    switch (seat % 6) {
      case 0: // knight's helm
        k.cyl(metal, 0.13, 0.14, 0.22, 0, 0.06);
        k.dome(metal, 0.13, 0, 0.28);
        k.box("dark", 0.2, 0.03, 0.03, 0, 0.2, 0.13);
        k.cone("gold", 0.03, 0.16, 0, 0.4);
        break;
      case 1: // chess knight
        k.cyl(metal, 0.09, 0.14, 0.18, 0, 0.06);
        k.add(metal, new BoxGeometry(0.11, 0.26, 0.14), [0, 0.33, 0.02], [0.35, 0, 0]);
        k.box(metal, 0.1, 0.09, 0.2, 0, 0.38, 0.12);
        for (const x of [-0.035, 0.035]) k.cone(metal, 0.025, 0.08, x, 0.47, 0.04);
        break;
      case 2: // crown
        k.cyl(metal, 0.15, 0.13, 0.16, 0, 0.08);
        for (let i = 0; i < 6; i++) k.cone("gold", 0.035, 0.12, Math.sin(i) * 0.13, 0.24, Math.cos(i) * 0.13, 5);
        break;
      case 3: // tower
        k.cyl(metal, 0.1, 0.13, 0.3, 0, 0.06);
        k.cyl(metal, 0.14, 0.14, 0.05, 0, 0.36);
        merlons(k, metal, 0.22, 0.22, 0.41);
        break;
      case 4: // goblet
        k.cyl(metal, 0.025, 0.09, 0.16, 0, 0.06);
        k.cyl(metal, 0.14, 0.05, 0.18, 0, 0.22);
        break;
      default: // shield
        k.box(metal, 0.26, 0.26, 0.05, 0, 0.18);
        k.cone(metal, 0.18, 0.12, 0, 0.06, 0, 4, Math.PI / 4);
        k.box("gold", 0.05, 0.24, 0.02, 0, 0.19, 0.035);
        k.box("gold", 0.22, 0.05, 0.02, 0, 0.3, 0.035);
    }
  },
};
