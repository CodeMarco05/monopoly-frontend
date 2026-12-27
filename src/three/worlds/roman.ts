// No free model pack covers ancient Rome, so it is carved here: soft edges,
// flat colors, ridged tile roofs, paved plots and street life.
import { BoxGeometry, CylinderGeometry, TorusGeometry } from "three";
import type { Kit } from "@/three/engine/kit";
import { coins, cypress, flag, person, pick, rock, tree, type Random, type World } from "./parts";

/* ---------- building blocks ---------- */

/** The paved plot every building stands on. Returns its top. */
function plot(k: Kit, w = 1.2, d = 0.95) {
  k.box("stoneDark", w, 0.05, d);
  k.box("paving", w - 0.07, 0.03, d - 0.07, 0, 0.04);
  for (let x = -w / 2 + 0.17; x < w / 2 - 0.12; x += 0.17) k.box("stoneDark", 0.008, 0.004, d - 0.12, x, 0.068);
  return 0.07;
}

function column(k: Kit, x: number, y: number, z: number, h: number, r = 0.038, s = "marble") {
  k.box(s, r * 2.9, 0.035, r * 2.9, x, y, z);
  k.cyl(s, r * 1.25, r * 1.35, 0.025, x, y + 0.035, z, 14);
  k.cyl(s, r * 0.82, r, h - 0.13, x, y + 0.06, z, 10);
  k.cyl(s, r * 1.35, r * 0.85, 0.035, x, y + h - 0.07, z, 14);
  k.box(s, r * 3, 0.035, r * 3, x, y + h - 0.035, z);
}

/** A pitched roof with rows of terracotta tiles; the ridge runs along x. */
function tiled(k: Kit, w: number, d: number, rise: number, y: number, z = 0, x = 0, s = "roof") {
  const slope = Math.hypot(d / 2, rise);
  const angle = Math.atan2(rise, d / 2);
  k.gable("plaster", d - 0.04, rise, w - 0.06, x, y, z, Math.PI / 2);
  for (const side of [1, -1]) {
    k.add(s, new BoxGeometry(w + 0.06, 0.028, slope + 0.035), [x, y + rise / 2 + 0.012, z + (side * d) / 4], [side * angle, 0, 0]);
    const ribs = Math.round(w / 0.085);
    for (let i = 0; i <= ribs; i++) {
      k.add(
        `${s}Light`,
        new CylinderGeometry(0.018, 0.018, slope + 0.04, 6),
        [x - w / 2 + (i * w) / ribs, y + rise / 2 + 0.034, z + (side * d) / 4],
        [Math.PI / 2 + side * angle, 0, 0],
      );
    }
  }
  k.add(`${s}Light`, new CylinderGeometry(0.032, 0.032, w + 0.09, 8), [x, y + rise + 0.035, z], [0, 0, Math.PI / 2]);
}

/** A round headed opening with its stones, on a wall facing front. */
function archway(k: Kit, x: number, y: number, z: number, w: number, h: number, fill = "dark", stone = "marble") {
  const r = w / 2;
  k.box(fill, w, h - r, 0.016, x, y, z);
  k.add(fill, new CylinderGeometry(r, r, 0.016, 18, 1, false, -Math.PI / 2, Math.PI), [x, y + h - r, z], [-Math.PI / 2, 0, 0]);
  k.add(stone, new TorusGeometry(r + 0.008, 0.016, 6, 16, Math.PI), [x, y + h - r, z + 0.008]);
  for (const side of [-1, 1]) k.box(stone, 0.032, h - r, 0.03, x + side * (r + 0.008), y, z);
  k.box(stone, 0.034, 0.05, 0.04, x, y + h - 0.012, z + 0.006);
}

function windowsRow(k: Kit, x: number, y: number, z: number, width: number, count: number) {
  for (let i = 0; i < count; i++) {
    const at = x - width / 2 + ((i + 0.5) * width) / count;
    k.box("dark", 0.07, 0.1, 0.012, at, y, z);
    k.box("sandstone", 0.1, 0.018, 0.035, at, y - 0.02, z + 0.006);
    k.box("sandstone", 0.1, 0.022, 0.025, at, y + 0.1, z + 0.003);
    for (const side of [-1, 1]) k.box("cloth", 0.022, 0.1, 0.014, at + side * 0.05, y, z + 0.004);
  }
}

function amphora(k: Kit, x: number, y: number, z: number, s = 1) {
  k.ball("terracotta", 0.042 * s, x, y + 0.055 * s, z, 1.35);
  k.cyl("terracotta", 0.016 * s, 0.022 * s, 0.05 * s, x, y + 0.095 * s, z, 8);
  k.cyl("terracotta", 0.026 * s, 0.018 * s, 0.014 * s, x, y + 0.14 * s, z, 8);
}

function statue(k: Kit, x: number, y: number, z: number, s = "bronze") {
  k.box("marble", 0.14, 0.14, 0.14, x, y, z);
  k.box("sandstone", 0.17, 0.028, 0.17, x, y + 0.14, z);
  k.cyl(s, 0.028, 0.055, 0.16, x, y + 0.165, z, 8);
  k.ball(s, 0.032, x, y + 0.355, z);
  k.add(s, new BoxGeometry(0.022, 0.13, 0.022), [x + 0.055, y + 0.33, z], [0, 0, -0.8]);
}

function brazier(k: Kit, x: number, y: number, z: number) {
  k.cyl("bronze", 0.05, 0.02, 0.12, x, y, z, 8);
  k.moves("bob", [x, y + 0.17, z]).ball("fire", 0.038, 0, 0, 0, 1.6);
}

function stall(k: Kit, x: number, y: number, z: number, cloth: string) {
  for (const dx of [-0.13, 0.13]) for (const dz of [-0.07, 0.07]) k.cyl("wood", 0.01, 0.01, 0.24, x + dx, y, z + dz, 5);
  k.box("wood", 0.28, 0.03, 0.14, x, y + 0.09, z);
  for (let i = 0; i < 6; i++) {
    k.add(i % 2 ? "linen" : cloth, new BoxGeometry(0.05, 0.016, 0.21), [x - 0.125 + i * 0.05, y + 0.255, z + 0.01], [0.25, 0, 0]);
  }
  for (let i = 0; i < 5; i++) k.ball(["fruit", "leaf2", "gold"][i % 3], 0.026, x - 0.09 + i * 0.045, y + 0.14, z + 0.015);
}

/** Columns on steps with a walled chamber and a tiled pediment. */
function temple(k: Kit, y: number, w: number, d: number, h: number, roof: string) {
  for (let i = 0; i < 3; i++) k.box("marble", w + 0.18 - i * 0.05, 0.035, d + 0.18 - i * 0.05, 0, y + i * 0.035);
  const base = y + 0.105;
  const n = Math.max(4, Math.round(w / 0.17));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.045 + (i * (w - 0.09)) / (n - 1);
    column(k, x, base, d / 2 - 0.04, h);
    column(k, x, base, -d / 2 + 0.04, h);
  }
  for (const x of [-w / 2 + 0.045, w / 2 - 0.045]) column(k, x, base, 0, h);
  k.box("plasterRed", w * 0.64, h, d * 0.55, 0, base);
  archway(k, 0, base, d * 0.275 + 0.008, 0.16, h * 0.72, "bronze");
  k.box("marble", w + 0.05, 0.06, d + 0.05, 0, base + h);
  for (let i = 0; i < n * 2; i++) k.box("cloth", 0.028, 0.035, 0.012, -w / 2 + ((i + 0.5) * w) / (n * 2), base + h + 0.012, d / 2 + 0.03);
  k.box("marble", w + 0.11, 0.03, d + 0.11, 0, base + h + 0.06);
  tiled(k, w + 0.04, d + 0.06, 0.17, base + h + 0.09, 0, 0, roof);
  for (const x of [-w / 2 - 0.03, w / 2 + 0.03]) {
    k.ring("gold", 0.045, 0.014, x, base + h + 0.14, d / 2 + 0.02, [0, Math.PI / 2, 0]);
  }
}

/* ---------- the buildings ---------- */

type Design = (k: Kit, y: number, h: number, r: Random) => void;

const DESIGNS: Design[] = [
  // temple
  (k, y, h) => {
    temple(k, y, 0.8, 0.55, 0.34 + h * 0.12, "roof");
    brazier(k, -0.52, y, 0.34);
    brazier(k, 0.52, y, 0.34);
  },
  // domus: a town house around its courtyard
  (k, y, h) => {
    const wall = 0.24 + h * 0.14;
    for (const [w, d, x, z] of [[1.0, 0.26, 0, -0.3], [0.24, 0.46, -0.38, 0.06], [0.24, 0.46, 0.38, 0.06]]) {
      k.box("plasterRed", w + 0.014, 0.08, d + 0.014, x, y, z);
      k.box("plaster", w, wall - 0.08, d, x, y + 0.08, z);
    }
    tiled(k, 1.02, 0.32, 0.13, y + wall, -0.3);
    for (const x of [-0.38, 0.38]) {
      tiled(k, 0.26, 0.5, 0.11, y + wall, 0.06, x);
      windowsRow(k, x, y + 0.1, 0.296, 0.18, 1);
    }
    windowsRow(k, 0, y + 0.11, -0.165, 0.46, 3);
    k.box("marble", 0.3, 0.04, 0.22, 0, y, 0.08);
    k.box("water", 0.24, 0.016, 0.16, 0, y + 0.034, 0.08);
    for (const x of [-0.2, 0.2]) for (const z of [-0.08, 0.24]) column(k, x, y, z, 0.24, 0.022);
    cypress(k, 0.16, 0.38, 0.55);
    cypress(k, -0.16, 0.38, 0.55);
  },
  // insula: apartments above shops
  (k, y, h) => {
    k.box("sandstone", 0.86, 0.25, 0.56, 0, y, -0.06);
    for (const x of [-0.27, 0, 0.27]) {
      archway(k, x, y, 0.228, 0.17, 0.2);
      k.add("cloth", new BoxGeometry(0.22, 0.014, 0.12), [x, y + 0.23, 0.28], [0.35, 0, 0]);
    }
    const floors = h > 1 ? 3 : 2;
    for (let f = 0; f < floors; f++) {
      const at = y + 0.25 + f * 0.2;
      k.box("wood", 0.9, 0.022, 0.6, 0, at, -0.06);
      k.box(f % 2 ? "plasterRed" : "plaster", 0.82, 0.18, 0.52, 0, at + 0.022, -0.06);
      windowsRow(k, 0, at + 0.065, 0.206, 0.74, 4);
    }
    tiled(k, 0.86, 0.58, 0.17, y + 0.25 + floors * 0.2, -0.06);
    for (const x of [-0.5, -0.43]) amphora(k, x, y, 0.33);
    amphora(k, 0.49, y, 0.31, 1.2);
    person(k, 0.14, 0.36, "cloth");
  },
  // amphitheatre
  (k, y, h) => {
    const floors = h > 1 ? 3 : 2;
    const [rx, rz] = [0.52, 0.4];
    k.cyl("sand", 0.24, 0.24, 0.02, 0, y, 0, 28);
    for (let f = 0; f < floors; f++) {
      const at = y + f * 0.19;
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        k.box("sandstone", 0.05, 0.15, 0.085, Math.sin(a) * rx, at, Math.cos(a) * rz, a);
      }
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2;
        k.box(f === floors - 1 ? "plasterRed" : "marble", 0.125, 0.045, 0.1, Math.sin(a) * rx, at + 0.145, Math.cos(a) * rz, a);
      }
    }
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 20; j++) {
        const a = (j / 20) * Math.PI * 2;
        const s = 1 - i * 0.13;
        k.box("paving", 0.12, 0.035, 0.06, Math.sin(a) * 0.42 * s, y + (3 - i) * 0.045, Math.cos(a) * 0.32 * s, a);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      flag(k, Math.sin(a) * rx, y + floors * 0.19, Math.cos(a) * rz, "cloth", 0.2);
    }
  },
  // market
  (k, y, h) => {
    k.box("plaster", 0.96, 0.3 + h * 0.1, 0.26, 0, y, -0.3);
    for (const x of [-0.33, -0.11, 0.11, 0.33]) archway(k, x, y, -0.166, 0.15, 0.23);
    tiled(k, 1, 0.32, 0.13, y + 0.3 + h * 0.1, -0.3);
    stall(k, -0.33, y, 0.06, "cloth");
    stall(k, 0.3, y, 0.02, "teal");
    stall(k, -0.02, y, 0.3, "ochre");
    for (let i = 0; i < 4; i++) amphora(k, 0.46, y, 0.2 + i * 0.07);
    person(k, -0.34, 0.3, "teal");
    person(k, 0.24, 0.26, "linen");
  },
  // thermae: baths under domes
  (k, y, h) => {
    k.box("plaster", 1.0, 0.3, 0.52, 0, y, -0.14);
    for (const x of [-0.36, -0.12, 0.12, 0.36]) archway(k, x, y + 0.02, 0.128, 0.15, 0.22, "water", "sandstone");
    k.box("marble", 1.05, 0.045, 0.57, 0, y + 0.3, -0.14);
    k.cyl("sandstone", 0.24, 0.24, h * 0.16, 0, y + 0.345, -0.14, 20);
    k.dome("bronzeGreen", 0.25, 0, y + 0.345 + h * 0.16, -0.14, 0.85);
    k.ball("gold", 0.038, 0, y + 0.57 + h * 0.16, -0.14);
    for (const x of [-0.35, 0.35]) k.dome("roof", 0.14, x, y + 0.345, -0.14, 0.8);
    k.box("marble", 0.62, 0.05, 0.24, 0, y, 0.3);
    k.box("water", 0.54, 0.016, 0.17, 0, y + 0.043, 0.3);
    for (const x of [-0.42, 0.42]) statue(k, x, y, 0.3, "marble");
  },
  // round temple
  (k, y, h) => {
    for (let i = 0; i < 3; i++) k.cyl("marble", 0.48 - i * 0.035, 0.49 - i * 0.035, 0.035, 0, y + i * 0.035, 0, 30);
    const tall = 0.36 + h * 0.14;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      column(k, Math.sin(a) * 0.34, y + 0.105, Math.cos(a) * 0.34, tall, 0.03);
    }
    k.cyl("plasterRed", 0.2, 0.2, tall, 0, y + 0.105, 0, 24);
    archway(k, 0, y + 0.105, 0.2, 0.13, tall * 0.7, "bronze");
    k.cyl("marble", 0.4, 0.4, 0.06, 0, y + 0.105 + tall, 0, 30);
    k.cone("roof", 0.43, 0.24, 0, y + 0.165 + tall, 0, 24);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      k.ball("roofLight", 0.022, Math.sin(a) * 0.42, y + 0.17 + tall, Math.cos(a) * 0.42);
    }
    k.ball("gold", 0.045, 0, y + 0.43 + tall, 0);
    brazier(k, -0.5, y, 0.34);
    brazier(k, 0.5, y, 0.34);
  },
  // basilica
  (k, y, h) => {
    const wall = 0.26 + h * 0.1;
    k.box("sandstone", 1.02, wall, 0.54, 0, y, -0.06);
    for (let i = 0; i < 6; i++) archway(k, -0.4 + i * 0.16, y + 0.03, 0.218, 0.11, wall * 0.75);
    k.box("marble", 1.06, 0.035, 0.58, 0, y + wall, -0.06);
    k.box("plaster", 0.78, 0.17, 0.34, 0, y + wall + 0.035, -0.06);
    windowsRow(k, 0, y + wall + 0.07, 0.117, 0.72, 6);
    tiled(k, 0.82, 0.42, 0.15, y + wall + 0.205, -0.06);
    for (let i = 0; i < 7; i++) column(k, -0.46 + i * 0.153, y, 0.34, 0.24, 0.022);
    k.box("marble", 1.0, 0.03, 0.09, 0, y + 0.24, 0.34);
  },
  // forum with honorary column
  (k, y, h) => {
    k.box("marble", 0.34, 0.12, 0.34, 0, y, -0.05);
    k.box("sandstone", 0.27, 0.08, 0.27, 0, y + 0.12, -0.05);
    const tall = 0.6 + h * 0.25;
    k.cyl("marble", 0.062, 0.07, tall, 0, y + 0.2, -0.05, 14);
    for (let i = 0; i < 7; i++) k.ring("sandstone", 0.069, 0.008, 0, y + 0.27 + (i * tall) / 8, -0.05, [Math.PI / 2 + 0.16, 0, 0]);
    k.box("marble", 0.17, 0.04, 0.17, 0, y + 0.2 + tall, -0.05);
    k.cyl("gold", 0.025, 0.045, 0.13, 0, y + 0.24 + tall, -0.05, 8);
    k.ball("gold", 0.03, 0, y + 0.4 + tall, -0.05);
    for (const x of [-0.42, 0.42]) {
      for (let i = 0; i < 3; i++) column(k, x, y, -0.3 + i * 0.22, 0.34, 0.03);
      k.box("marble", 0.12, 0.04, 0.56, x, y + 0.34, -0.08);
    }
    statue(k, -0.24, y, 0.3);
    statue(k, 0.24, y, 0.3, "marble");
    person(k, 0, 0.32, "linen");
  },
  // lighthouse over the quay
  (k, y, h) => {
    k.box("water", 1.1, 0.012, 0.3, 0, y, 0.3);
    k.box("sandstone", 0.46, 0.3, 0.42, -0.1, y, -0.14);
    archway(k, -0.1, y, 0.078, 0.14, 0.2);
    k.box("marble", 0.5, 0.035, 0.46, -0.1, y + 0.3, -0.14);
    k.cyl("plaster", 0.14, 0.17, 0.22 + h * 0.18, -0.1, y + 0.335, -0.14, 8);
    k.cyl("marble", 0.18, 0.15, 0.04, -0.1, y + 0.555 + h * 0.18, -0.14, 8);
    k.cyl("plasterRed", 0.085, 0.1, 0.16, -0.1, y + 0.595 + h * 0.18, -0.14, 8);
    k.moves("bob", [-0.1, y + 0.82 + h * 0.18, -0.14]).ball("fire", 0.075, 0, 0, 0, 1.5);
    // a moored galley
    k.box("wood", 0.42, 0.07, 0.15, 0.18, y, 0.3);
    k.cone("wood", 0.075, 0.14, 0.45, y, 0.3, 4);
    k.cyl("wood", 0.01, 0.01, 0.34, 0.18, y + 0.07, 0.3, 5);
    k.box("linen", 0.24, 0.17, 0.012, 0.18, y + 0.2, 0.3);
    k.box("cloth", 0.24, 0.035, 0.016, 0.18, y + 0.27, 0.3);
    for (let i = 0; i < 3; i++) amphora(k, 0.36 + i * 0.08, y, -0.1);
  },
  // villa with vineyard
  (k, y, h) => {
    const wall = 0.24 + h * 0.12;
    k.box("plaster", 0.56, wall, 0.38, -0.24, y, -0.24);
    tiled(k, 0.6, 0.44, 0.16, y + wall, -0.24, -0.24);
    windowsRow(k, -0.24, y + 0.11, -0.045, 0.44, 3);
    k.box("plasterRed", 0.3, wall * 1.5, 0.3, 0.3, y, -0.28);
    windowsRow(k, 0.3, y + wall, -0.125, 0.24, 2);
    k.cone("roof", 0.26, 0.15, 0.3, y + wall * 1.5, -0.28, 4, Math.PI / 4);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7; i++) {
        const x = -0.45 + i * 0.15;
        const z = 0.06 + row * 0.15;
        k.cyl("wood", 0.007, 0.007, 0.11, x, y, z, 4);
        k.ball("leaf2", 0.045, x, y + 0.11, z);
        if ((i + row) % 2) k.ball("grape", 0.02, x + 0.02, y + 0.07, z + 0.025);
      }
    }
  },
  // library
  (k, y, h) => {
    const wall = 0.3 + h * 0.14;
    k.box("marble", 0.96, 0.06, 0.62, 0, y, -0.06);
    k.box("sandstone", 0.86, wall, 0.44, 0, y + 0.06, -0.14);
    for (let i = 0; i < 4; i++) column(k, -0.33 + i * 0.22, y + 0.06, 0.19, wall, 0.035);
    for (const x of [-0.22, 0, 0.22]) archway(k, x, y + 0.06, 0.088, 0.12, wall * 0.65);
    k.box("marble", 0.92, 0.07, 0.62, 0, y + 0.06 + wall, -0.06);
    k.box("cloth", 0.5, 0.035, 0.012, 0, y + 0.08 + wall, 0.256);
    tiled(k, 0.9, 0.64, 0.2, y + 0.13 + wall, -0.06);
    for (const x of [-0.5, 0.5]) statue(k, x, y, 0.28, "marble");
  },
  // bakery
  (k, y, h) => {
    const wall = 0.26 + h * 0.1;
    k.box("terracotta", 0.56, wall, 0.46, -0.24, y, -0.12);
    tiled(k, 0.6, 0.52, 0.17, y + wall, -0.12, -0.24);
    archway(k, -0.36, y, 0.118, 0.16, 0.22);
    windowsRow(k, -0.12, y + 0.1, 0.118, 0.18, 1);
    k.dome("plaster", 0.22, 0.28, y, -0.12, 1.1);
    archway(k, 0.28, y, 0.095, 0.14, 0.14, "fire", "terracotta");
    k.cyl("terracotta", 0.04, 0.055, 0.16, 0.28, y + 0.22, -0.16, 8);
    k.smoke.push([0.28, y + 0.42, -0.16]);
    stall(k, 0.04, y, 0.28, "ochre");
    for (let i = 0; i < 6; i++) k.ball("bread", 0.03, 0.34 + (i % 3) * 0.07, y + 0.03 + Math.floor(i / 3) * 0.04, 0.24, 0.6);
    person(k, -0.3, 0.32, "linen");
  },
  // aqueduct and cistern
  (k, y) => {
    for (const x of [-0.42, -0.14, 0.14, 0.42]) k.box("sandstone", 0.09, 0.4, 0.17, x, y, -0.22);
    for (const x of [-0.28, 0, 0.28]) k.ring("sandstone", 0.1, 0.035, x, y + 0.34, -0.22, [0, 0, 0], Math.PI);
    k.box("sandstone", 1.02, 0.09, 0.19, 0, y + 0.44, -0.22);
    for (let i = 0; i < 6; i++) k.box("sandstone", 0.06, 0.18, 0.15, -0.45 + i * 0.18, y + 0.53, -0.22);
    k.box("marble", 1.02, 0.05, 0.19, 0, y + 0.71, -0.22);
    k.box("water", 1.0, 0.016, 0.1, 0, y + 0.76, -0.22);
    k.cyl("marble", 0.25, 0.26, 0.11, 0, y, 0.22, 24);
    k.cyl("water", 0.21, 0.21, 0.014, 0, y + 0.1, 0.22, 24);
    for (const x of [-0.4, 0.4]) tree(k, x, 0.22, 0.55);
  },
  // curia: the senate house
  (k, y, h) => {
    const wall = 0.44 + h * 0.14;
    k.box("terracotta", 0.66, wall, 0.5, 0, y, -0.14);
    for (const x of [-0.31, 0.31]) k.box("marble", 0.055, wall, 0.055, x, y, 0.11);
    archway(k, 0, y, 0.118, 0.19, 0.3, "bronze");
    windowsRow(k, 0, y + 0.36, 0.118, 0.48, 3);
    k.box("marble", 0.72, 0.045, 0.56, 0, y + wall, -0.14);
    tiled(k, 0.68, 0.58, 0.2, y + wall + 0.045, -0.14);
    for (let i = 0; i < 3; i++) k.box("marble", 0.5 - i * 0.07, 0.028, 0.24 - i * 0.07, 0, y + i * 0.028, 0.2);
    for (const x of [-0.46, 0.46]) {
      flag(k, x, y, 0.16, "cloth", 0.6);
      cypress(k, x, -0.2, 1.1);
    }
  },
];

export const roman: World = {
  property(k, r, h, index) {
    const y = plot(k);
    DESIGNS[index % DESIGNS.length](k, y, h, r);
    // A few things left lying around make each plot its own.
    for (let i = 0; i < 2; i++) {
      const x = pick(r, [-0.54, 0.54]);
      const z = -0.38 + r() * 0.76;
      if (r() < 0.5) amphora(k, x, y, z, 0.9);
      else k.box("wood", 0.07, 0.065, 0.07, x, y, z, r() * 3);
    }
  },

  house(k) {
    k.box("plasterRed", 0.22, 0.05, 0.19);
    k.box("plaster", 0.2, 0.11, 0.17, 0, 0.05);
    tiled(k, 0.22, 0.21, 0.08, 0.16);
    archway(k, 0, 0, 0.098, 0.055, 0.1, "wood");
  },

  start(k) {
    const y = plot(k);
    for (const x of [-0.34, 0.34]) {
      k.box("marble", 0.22, 0.56, 0.26, x, y, -0.14);
      k.box("sandstone", 0.25, 0.05, 0.29, x, y, -0.14);
      for (const dx of [-0.075, 0.075]) column(k, x + dx, y + 0.05, 0.025, 0.5, 0.025);
    }
    k.ring("marble", 0.2, 0.055, 0, y + 0.44, -0.02, [0, 0, 0], Math.PI);
    k.box("marble", 0.94, 0.15, 0.27, 0, y + 0.63, -0.14);
    k.box("gold", 0.5, 0.055, 0.015, 0, y + 0.68, 0.003);
    k.box("sandstone", 0.98, 0.04, 0.31, 0, y + 0.78, -0.14);
    const eagle = k.moves("spin", [0, y + 0.96, -0.14]);
    eagle.ball("gold", 0.065, 0, 0, 0, 1.3);
    eagle.ball("gold", 0.038, 0, 0.1, 0.02);
    for (const s of [-1, 1]) eagle.add("gold", new BoxGeometry(0.2, 0.05, 0.035), [s * 0.14, 0.04, 0], [0, 0, s * 0.45]);
    k.box("cloth", 0.2, 0.006, 0.6, 0, y, 0.12);
    for (const x of [-0.52, 0.52]) {
      flag(k, x, y, 0.2, "cloth", 0.7);
      brazier(k, x, y, 0.36);
    }
  },

  prison(k) {
    const y = plot(k);
    k.box("stone", 0.8, 0.46, 0.48, 0.1, y, -0.16);
    for (const x of [-0.14, 0.1, 0.34]) {
      archway(k, x, y + 0.04, 0.088, 0.16, 0.3, "dark", "stoneDark");
      for (let i = 0; i < 4; i++) k.cyl("iron", 0.008, 0.008, 0.29, x - 0.054 + i * 0.036, y + 0.04, 0.11, 5);
      k.box("iron", 0.16, 0.016, 0.016, x, y + 0.18, 0.115);
    }
    k.box("stoneDark", 0.86, 0.07, 0.54, 0.1, y + 0.46, -0.16);
    for (let i = 0; i < 7; i++) k.box("stoneDark", 0.07, 0.07, 0.07, -0.28 + i * 0.127, y + 0.53, 0.07);
    k.box("stone", 0.26, 0.76, 0.26, -0.42, y, -0.24);
    k.box("stoneDark", 0.32, 0.06, 0.32, -0.42, y + 0.76, -0.24);
    k.cone("roof", 0.24, 0.18, -0.42, y + 0.82, -0.24, 4, Math.PI / 4);
    for (const x of [-0.42, 0.44]) {
      person(k, x, 0.27, "cloth");
      k.ball("bronze", 0.062, x, 0.45, 0.27, 0.75);
      k.cyl("wood", 0.009, 0.009, 0.6, x + 0.12, y, 0.28, 5);
      k.cone("iron", 0.026, 0.09, x + 0.12, y + 0.6, 0.28, 4);
    }
    brazier(k, 0.1, y, 0.34);
  },

  tax(k) {
    const y = plot(k);
    temple(k, y, 0.62, 0.34, 0.36, "roof");
    for (const [x, n] of [[-0.52, 6], [-0.43, 4], [0.43, 5], [0.52, 7]]) coins(k, x, y, 0.32, n);
    for (const x of [-0.24, 0.24]) {
      k.box("wood", 0.17, 0.09, 0.11, x, y, 0.36);
      k.box("gold", 0.18, 0.025, 0.12, x, y + 0.09, 0.36);
    }
    k.moves("spin", [0, y + 0.98, 0]).add("gold", new CylinderGeometry(0.13, 0.13, 0.035, 24), [0, 0, 0], [Math.PI / 2, 0, 0]);
    person(k, 0, 0.37, "linen");
  },

  arrest(k) {
    const y = plot(k);
    k.box("plasterRed", 0.5, 0.3, 0.26, 0, y, -0.3);
    tiled(k, 0.54, 0.32, 0.13, y + 0.3, -0.3);
    archway(k, 0, y, -0.165, 0.15, 0.22);
    for (const x of [-0.36, -0.13, 0.13, 0.36]) {
      person(k, x, 0.1, "cloth");
      k.ball("bronze", 0.065, x, 0.45, 0.1, 0.75);
      k.box("alarmRed", 0.03, 0.055, 0.12, x, 0.47, 0.1);
      k.box("cloth", 0.12, 0.23, 0.028, x, y + 0.03, 0.2);
      k.ball("gold", 0.022, x, y + 0.15, 0.22);
      k.cyl("wood", 0.008, 0.008, 0.58, x + 0.085, y, 0.11, 5);
      k.cone("iron", 0.022, 0.08, x + 0.085, y + 0.58, 0.11, 4);
    }
    for (const x of [-0.46, 0.46]) flag(k, x, y, -0.2, "cloth", 0.8);
    k.moves("blinkA", [-0.46, 1.0, -0.2]).ball("alarmRed", 0.06);
    k.moves("blinkB", [0.46, 1.0, -0.2]).ball("fire", 0.06);
  },

  plain(k, r) {
    const y = plot(k);
    if (r() < 0.5) {
      k.cyl("marble", 0.3, 0.32, 0.1, 0, y, -0.06, 24);
      k.cyl("water", 0.26, 0.26, 0.015, 0, y + 0.092, -0.06, 24);
      column(k, 0, y + 0.1, -0.06, 0.3, 0.045);
      k.cyl("marble", 0.14, 0.07, 0.05, 0, y + 0.4, -0.06, 18);
      k.moves("bob", [0, y + 0.52, -0.06]).ball("water", 0.06, 0, 0, 0, 1.4);
      for (const x of [-0.46, 0.46]) cypress(k, x, -0.2, 1.1);
    } else {
      // garden with a statue
      for (const x of [-0.34, 0.34]) {
        k.box("leaf", 0.3, 0.07, 0.56, x, y, -0.08);
        for (let i = 0; i < 6; i++) k.ball("fruit", 0.022, x - 0.08 + (i % 2) * 0.16, y + 0.08, -0.28 + i * 0.08);
      }
      statue(k, 0, y, -0.12, "marble");
      tree(k, -0.34, -0.22, 0.8);
      cypress(k, 0.34, -0.24, 1);
    }
    k.box("marble", 0.34, 0.035, 0.11, 0, y + 0.07, 0.32);
    for (const x of [-0.12, 0.12]) k.box("sandstone", 0.045, 0.07, 0.09, x, y, 0.32);
  },

  token(k, seat) {
    k.cyl("marble", 0.19, 0.22, 0.05);
    switch (seat % 6) {
      case 0: // helmet with crest
        k.dome("team", 0.15, 0, 0.12, 0, 1.2);
        k.box("team", 0.3, 0.07, 0.28, 0, 0.07);
        k.box("gold", 0.04, 0.14, 0.24, 0, 0.3);
        break;
      case 1: // chariot wheel
        k.ring("team", 0.17, 0.035, 0, 0.26, 0, [0, 0, 0]);
        for (let i = 0; i < 4; i++) k.add("gold", new BoxGeometry(0.32, 0.025, 0.025), [0, 0.26, 0], [0, 0, (i * Math.PI) / 4]);
        break;
      case 2: // eagle
        k.cyl("gold", 0.02, 0.03, 0.2, 0, 0.05);
        k.ball("team", 0.09, 0, 0.32, 0, 1.3);
        for (const s of [-1, 1]) k.add("team", new BoxGeometry(0.2, 0.06, 0.04), [s * 0.14, 0.36, 0], [0, 0, s * 0.5]);
        break;
      case 3: // amphora
        k.ball("team", 0.12, 0, 0.2, 0, 1.25);
        k.cyl("team", 0.04, 0.05, 0.12, 0, 0.32);
        k.cyl("gold", 0.07, 0.05, 0.03, 0, 0.44);
        break;
      case 4: // column
        column(k, 0, 0.05, 0, 0.42, 0.07, "team");
        break;
      default: // laurel
        k.ring("team", 0.15, 0.045, 0, 0.24, 0, [0, 0, 0]);
        k.box("gold", 0.06, 0.04, 0.06, 0, 0.05);
    }
  },

  scenery(k, r) {
    const roll = r();
    if (roll < 0.35) {
      // a grove
      for (let i = 0; i < 6; i++) cypress(k, (r() - 0.5) * 1.6, (r() - 0.5) * 1.6, 1.3 + r());
    } else if (roll < 0.6) {
      for (let i = 0; i < 4; i++) tree(k, (r() - 0.5) * 1.8, (r() - 0.5) * 1.6, 1.1 + r() * 0.6);
    } else if (roll < 0.75) {
      rock(k, 0, 0, 2 + r());
      tree(k, 0.5, 0.2, 1);
    } else if (roll < 0.9) {
      // ruins
      for (let i = 0; i < 4; i++) column(k, -0.6 + i * 0.4, 0, 0, 0.35 + r() * 0.6, 0.07);
      k.add("marble", new CylinderGeometry(0.07, 0.07, 0.6, 10), [0.2, 0.07, 0.4], [0, 0.6, Math.PI / 2]);
    } else {
      for (const x of [-0.7, 0, 0.7]) k.box("sandstone", 0.18, 0.8, 0.28, x, 0, 0);
      for (const x of [-0.35, 0.35]) k.ring("sandstone", 0.27, 0.08, x, 0.68, 0, [0, 0, 0], Math.PI);
      k.box("sandstone", 1.7, 0.2, 0.3, 0, 0.92, 0);
    }
  },
};
