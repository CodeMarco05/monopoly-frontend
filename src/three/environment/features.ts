// What stands beside the building on a field. Every world has its own version
// of each, built in code around the origin, at most 0.4 wide and 0.55 deep.
import { BoxGeometry, CylinderGeometry, TorusGeometry } from "three";
import type { Kit } from "@/three/engine/kit";
import type { Random } from "@/three/worlds/parts";

export const FEATURES = ["pond", "stall", "storage", "seating", "garden", "cart", "pond", "landmark", "grove"] as const;
export type Feature = (typeof FEATURES)[number];

type Build = (k: Kit, r: Random, theme: string, x: number, z: number) => void;

const any = <T,>(r: Random, list: T[]) => list[Math.floor(r() * list.length)];

function barrel(k: Kit, x: number, z: number, s = 1) {
  k.cyl("crate", 0.045 * s, 0.045 * s, 0.12 * s, x, 0, z, 10);
  k.cyl("crate", 0.055 * s, 0.055 * s, 0.05 * s, x, 0.035 * s, z, 10);
  for (const y of [0.02, 0.095]) k.cyl("metal", 0.048 * s, 0.048 * s, 0.01, x, y * s, z, 10);
}

function crate(k: Kit, x: number, y: number, z: number, s: number, turn: number) {
  k.box("crate", s, s, s, x, y, z, turn);
  k.box("wood", s + 0.008, 0.012, s + 0.008, x, y + s - 0.006, z, turn);
}

function lamp(k: Kit, theme: string, x: number, z: number) {
  if (theme === "roman") {
    k.cyl("stone", 0.02, 0.035, 0.22, x, 0, z, 8);
    k.cyl("gold", 0.04, 0.02, 0.035, x, 0.22, z, 10);
    k.moves("bob", [x, 0.28, z]).ball("light", 0.028, 0, 0, 0, 1.6);
    return;
  }
  k.cyl(theme === "medieval" ? "wood" : "metal", 0.01, 0.014, 0.34, x, 0, z, 6);
  if (theme === "future") {
    k.ring("light", 0.04, 0.008, x, 0.35, z);
    k.ball("light", 0.022, x, 0.35, z);
  } else {
    k.box("dark", 0.055, 0.012, 0.055, x, 0.34, z);
    k.box("light", 0.038, 0.045, 0.038, x, 0.352, z);
    k.cone("dark", 0.045, 0.03, x, 0.397, z, 4, Math.PI / 4);
  }
}

/** A stand with goods; its awning differs from field to field. */
const stall: Build = (k, r, theme, x, z) => {
  const cloth = any(r, ["cloth", "cloth2", "cloth3"]);
  if (theme === "modern" && r() < 0.5) {
    // ice cream cart with umbrella
    k.box("linen", 0.22, 0.11, 0.14, x, 0.04, z);
    k.box(cloth, 0.23, 0.025, 0.15, x, 0.11, z);
    for (const dx of [-0.08, 0.08]) k.add("dark", new TorusGeometry(0.035, 0.01, 6, 14), [x + dx, 0.045, z + 0.075]);
    k.cyl("metal", 0.006, 0.006, 0.28, x, 0.15, z, 5);
    for (let i = 0; i < 8; i++) {
      k.add(i % 2 ? "linen" : cloth, new CylinderGeometry(0.005, 0.18, 0.08, 4, 1, false, (i * Math.PI) / 4, Math.PI / 4), [x, 0.45, z]);
    }
    return;
  }
  for (const dx of [-0.14, 0.14]) for (const dz of [-0.07, 0.07]) k.cyl("wood", 0.009, 0.009, 0.27, x + dx, 0, z + dz, 5);
  k.box("wood", 0.3, 0.03, 0.14, x, 0.1, z);
  k.box(cloth, 0.3, 0.09, 0.012, x, 0.01, z + 0.072);
  for (let i = 0; i < 6; i++) {
    k.add(i % 2 ? "linen" : cloth, new BoxGeometry(0.053, 0.014, 0.21), [x - 0.133 + i * 0.053, 0.285, z + 0.01], [0.28, 0, 0]);
  }
  const goods = any(r, [["goods", "goods2"], ["bread", "goods"], ["linen", "goods2"]]);
  for (let i = 0; i < 8; i++) {
    const gx = x - 0.11 + (i % 4) * 0.073;
    const gz = z - 0.025 + Math.floor(i / 4) * 0.055;
    if (theme === "future") k.box("light", 0.035, 0.04, 0.035, gx, 0.13, gz, r());
    else k.ball(goods[i % 2], 0.026, gx, 0.152, gz);
  }
};

const storage: Build = (k, r, theme, x, z) => {
  if (theme === "future") {
    for (let i = 0; i < 3; i++) {
      const [cx, cz] = [x - 0.09 + (i % 2) * 0.18, z - 0.14 + i * 0.14];
      k.cyl("metal", 0.06, 0.06, 0.04, cx, 0, cz);
      k.cyl("light", 0.045, 0.045, 0.14, cx, 0.04, cz);
      k.cyl("metal", 0.06, 0.06, 0.03, cx, 0.18, cz);
    }
    crate(k, x - 0.08, 0, z + 0.18, 0.12, r());
    return;
  }
  for (let i = 0; i < 3; i++) {
    const [bx, bz] = [x - 0.1 + r() * 0.08, z - 0.2 + i * 0.1];
    if (theme === "roman") {
      k.ball("goods", 0.042, bx, 0.055, bz, 1.35);
      k.cyl("goods", 0.016, 0.022, 0.06, bx, 0.09, bz, 8);
    } else barrel(k, bx, bz);
  }
  crate(k, x + 0.07, 0, z + 0.06, 0.12, r());
  crate(k, x + 0.06, 0.12, z + 0.06, 0.09, r() + 0.4);
  crate(k, x + 0.09, 0, z - 0.1, 0.09, r() * 2);
  for (let i = 0; i < 3; i++) k.ball("linen", 0.05, x - 0.07 + i * 0.07, 0.035, z + 0.2 + r() * 0.05, 0.75);
};

const seating: Build = (k, r, theme, x, z) => {
  const bench = theme === "roman" ? "stone" : theme === "future" ? "metal" : "wood";
  for (const dz of [-0.17, 0.17]) {
    k.box(bench, 0.1, 0.022, 0.2, x - 0.05, 0.075, z + dz);
    for (const e of [-0.07, 0.07]) k.box(bench, 0.08, 0.075, 0.022, x - 0.05, 0, z + dz + e);
    if (theme !== "roman") k.box(bench, 0.022, 0.09, 0.2, x - 0.11, 0.095, z + dz);
  }
  // a round table between them
  k.cyl("metal", 0.012, 0.012, 0.1, x + 0.05, 0, z, 6);
  k.cyl(bench, 0.075, 0.075, 0.018, x + 0.05, 0.1, z, 14);
  k.cyl("goods", 0.015, 0.012, 0.03, x + 0.05, 0.118, z, 8);
  lamp(k, theme, x + 0.09, z - 0.25);
};

const garden: Build = (k, r, _theme, x, z) => {
  const blooms = ["flower", "flower2", "linen"];
  for (let bed = 0; bed < 3; bed++) {
    const bz = z - 0.19 + bed * 0.19;
    k.box("stone", 0.34, 0.035, 0.14, x, 0, bz);
    k.box("soil", 0.3, 0.01, 0.1, x, 0.032, bz);
    const bloom = any(r, blooms);
    for (let i = 0; i < 6; i++) {
      const fx = x - 0.12 + i * 0.048;
      k.ball("plant", 0.026, fx, 0.055, bz, 0.8);
      k.ball(bloom, 0.015, fx + (r() - 0.5) * 0.02, 0.08, bz + (r() - 0.5) * 0.05);
    }
  }
};

const cart: Build = (k, r, theme, x, z) => {
  if (theme === "future") {
    // a hovering transporter
    k.cyl("metal", 0.17, 0.19, 0.02, x, 0, z, 6);
    k.ring("light", 0.14, 0.008, x, 0.028, z);
    const pod = k.moves("bob", [x, 0.13, z]);
    pod.box("linen", 0.17, 0.07, 0.3);
    pod.dome("glass", 0.075, 0, 0.07, -0.04, 0.8);
    for (const dx of [-0.11, 0.11]) pod.box("metal", 0.05, 0.035, 0.2, dx, 0.01, 0.03);
    pod.ball("light", 0.022, 0, 0.035, 0.16);
    return;
  }
  if (theme === "modern") {
    const paint = any(r, ["cloth", "cloth2", "cloth3", "linen"]);
    // parked scooters
    for (const dz of [-0.14, 0.14]) {
      for (const dx of [-0.1, 0.1]) k.add("dark", new TorusGeometry(0.04, 0.014, 6, 14), [x + dx, 0.055, z + dz]);
      k.box(paint, 0.2, 0.05, 0.06, x, 0.065, z + dz);
      k.box("dark", 0.09, 0.02, 0.055, x - 0.04, 0.115, z + dz);
      k.add("metal", new BoxGeometry(0.018, 0.16, 0.018), [x + 0.1, 0.14, z + dz], [0, 0, 0.25]);
      k.box("dark", 0.018, 0.018, 0.09, x + 0.08, 0.215, z + dz);
    }
    lamp(k, theme, x - 0.14, z);
    return;
  }
  // a wooden cart, loaded with hay or goods
  k.box("wood", 0.24, 0.03, 0.34, x, 0.09, z);
  for (const dx of [-0.12, 0.12]) {
    k.box("wood", 0.02, 0.07, 0.34, x + dx, 0.11, z);
    k.add("crate", new TorusGeometry(0.075, 0.015, 6, 16), [x + dx * 1.2, 0.09, z], [0, Math.PI / 2, 0]);
    k.box("crate", 0.012, 0.14, 0.016, x + dx * 1.2, 0.02, z);
    k.box("crate", 0.012, 0.016, 0.14, x + dx * 1.2, 0.082, z);
    k.box("wood", 0.016, 0.016, 0.2, x + dx * 0.6, 0.1, z + 0.26);
  }
  if (r() < 0.5) {
    for (let i = 0; i < 7; i++) k.ball("hay", 0.065, x + (r() - 0.5) * 0.1, 0.16 + (i > 4 ? 0.05 : 0), z + (r() - 0.5) * 0.2, 0.7);
  } else {
    for (let i = 0; i < 4; i++) barrel(k, x - 0.05 + (i % 2) * 0.1, z - 0.07 + Math.floor(i / 2) * 0.13, 0.85);
  }
};

const landmark: Build = (k, r, theme, x, z) => {
  if (theme === "medieval") {
    // well
    k.cyl("stone", 0.12, 0.13, 0.1, x, 0, z, 10);
    k.cyl("water", 0.09, 0.09, 0.008, x, 0.098, z, 10);
    for (const dx of [-0.11, 0.11]) k.box("wood", 0.022, 0.27, 0.022, x + dx, 0, z);
    k.gable("cloth", 0.3, 0.09, 0.2, x, 0.26, z);
    k.cyl("crate", 0.024, 0.02, 0.035, x, 0.14, z, 8);
    for (let i = 0; i < 6; i++) k.add("wood", new CylinderGeometry(0.022, 0.022, 0.16, 7), [x - 0.08 + (i % 3) * 0.045, 0.024 + Math.floor(i / 3) * 0.04, z + 0.23], [Math.PI / 2, 0, 0]);
  } else if (theme === "roman") {
    // statue between two columns
    k.box("stone", 0.13, 0.12, 0.13, x, 0, z);
    k.cyl("gold", 0.025, 0.05, 0.15, x, 0.12, z, 8);
    k.ball("gold", 0.03, x, 0.3, z);
    for (const dz of [-0.2, 0.2]) {
      k.cyl("stone", 0.038, 0.045, 0.025, x, 0, z + dz);
      k.cyl("stone", 0.024, 0.028, 0.2 + r() * 0.14, x, 0.025, z + dz, 10);
    }
  } else if (theme === "modern") {
    // fountain
    k.cyl("stone", 0.17, 0.18, 0.055, x, 0, z, 20);
    k.cyl("water", 0.14, 0.14, 0.008, x, 0.055, z, 20);
    k.cyl("stone", 0.022, 0.03, 0.14, x, 0.05, z, 8);
    k.cyl("stone", 0.07, 0.035, 0.03, x, 0.19, z, 14);
    k.moves("bob", [x, 0.27, z]).ball("water", 0.03, 0, 0, 0, 1.8);
  } else {
    // antenna with a turning dish
    k.cyl("metal", 0.09, 0.11, 0.05, x, 0, z, 6);
    k.cyl("metal", 0.012, 0.02, 0.36, x, 0.05, z, 6);
    const dish = k.moves("spin", [x, 0.4, z]);
    dish.add("linen", new CylinderGeometry(0.11, 0.02, 0.045, 16), [0, 0, 0.02], [Math.PI / 2.6, 0, 0]);
    dish.ball("light", 0.02, 0, 0.03, 0.09);
    for (const dz of [-0.22, 0.22]) lamp(k, theme, x, z + dz);
  }
};

const grove: Build = (k, r, theme, x, z) => {
  for (let i = 0; i < 3; i++) {
    const [tx, tz, s] = [x + (r() - 0.5) * 0.14, z - 0.19 + i * 0.19, 0.55 + r() * 0.4];
    if (theme === "future") {
      // crystals
      k.cone("plant2", 0.05 * s, 0.34 * s, tx, 0, tz, 5, r() * 3);
      k.cone("plant", 0.035 * s, 0.2 * s, tx + 0.07, 0, tz + 0.03, 5, r() * 3);
    } else if (theme === "roman") {
      k.cyl("wood", 0.008, 0.012, 0.06, tx, 0, tz, 6);
      k.ball("plant", 0.052 * s, tx, 0.06 + 0.17 * s, tz, 3.2);
    } else {
      k.cyl("wood", 0.014, 0.022, 0.13 * s, tx, 0, tz, 6);
      k.ball(i % 2 ? "plant" : "plant2", 0.1 * s, tx, 0.2 * s, tz);
      k.ball(i % 2 ? "plant2" : "plant", 0.065 * s, tx + 0.05, 0.27 * s, tz);
    }
  }
};

export const BUILD: Record<Exclude<Feature, "pond">, Build> = { stall, storage, seating, garden, cart, landmark, grove };
