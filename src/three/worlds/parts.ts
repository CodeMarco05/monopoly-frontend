// Details shared by the worlds. All take the bottom position of the thing.
import type { Kit } from "@/three/engine/kit";

export type Random = () => number;

export interface TokenWorld {
  token(k: Kit, seat: number): void;
}

/** A world that is completely built in code. */
export interface World {
  /** `index` counts the properties, so each gets its own kind of building. */
  property(k: Kit, r: Random, h: number, index: number): void;
  house(k: Kit, r: Random): void;
  start(k: Kit): void;
  prison(k: Kit): void;
  tax(k: Kit): void;
  arrest(k: Kit): void;
  plain(k: Kit, r: Random): void;
  token(k: Kit, seat: number): void;
  /** Something to scatter around the board. */
  scenery(k: Kit, r: Random): void;
}

export const pick = <T,>(r: Random, list: T[]) => list[Math.floor(r() * list.length)];

/** Rows of windows with frame and sill on the front and back of a block. */
export function windows(
  k: Kit,
  o: { w: number; d: number; y: number; h: number; x?: number; z?: number; cols: number; rows: number; glass?: string; frame?: string; sides?: boolean },
) {
  const { w, d, y, h, x = 0, z = 0, cols, rows, glass = "window", frame = "trim", sides = true } = o;
  const faces = [
    { width: w, out: d / 2, turn: 0 },
    { width: w, out: d / 2, turn: Math.PI },
    ...(sides ? [{ width: d, out: w / 2, turn: Math.PI / 2 }, { width: d, out: w / 2, turn: -Math.PI / 2 }] : []),
  ];
  for (const face of faces) {
    const n = face.width === w ? cols : Math.max(1, Math.round((cols * d) / w));
    const ww = (face.width / n) * 0.48;
    const wh = (h / rows) * 0.55;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < n; col++) {
        const along = -face.width / 2 + ((col + 0.5) * face.width) / n;
        const sin = Math.sin(face.turn);
        const cos = Math.cos(face.turn);
        const at = (out: number) => [x + along * cos + out * sin, z - along * sin + out * cos];
        const wy = y + (row + 0.22) * (h / rows);
        const [fx, fz] = at(face.out);
        k.box(frame, ww + 0.025, wh + 0.025, 0.012, fx, wy - 0.012, fz, face.turn);
        const [gx, gz] = at(face.out + 0.006);
        k.box(glass, ww, wh, 0.012, gx, wy, gz, face.turn);
        const [sx, sz] = at(face.out + 0.018);
        k.box(frame, ww + 0.04, 0.012, 0.035, sx, wy - 0.018, sz, face.turn);
      }
    }
  }
}

/** Battlements around the top of a square tower or wall. */
export function merlons(k: Kit, s: string, w: number, d: number, y: number, x = 0, z = 0) {
  const size = 0.07;
  for (let i = 0; i < Math.round(w / 0.14) + 1; i++) {
    const px = -w / 2 + size / 2 + (i * (w - size)) / Math.round(w / 0.14);
    k.box(s, size, 0.09, size, x + px, y, z - d / 2 + size / 2);
    k.box(s, size, 0.09, size, x + px, y, z + d / 2 - size / 2);
  }
  for (let i = 1; i < Math.round(d / 0.14); i++) {
    const pz = -d / 2 + size / 2 + (i * (d - size)) / Math.round(d / 0.14);
    k.box(s, size, 0.09, size, x - w / 2 + size / 2, y, z + pz);
    k.box(s, size, 0.09, size, x + w / 2 - size / 2, y, z + pz);
  }
}

export function column(k: Kit, x: number, y: number, z: number, h: number, r = 0.045, s = "marble") {
  k.box(s, r * 3, 0.035, r * 3, x, y, z);
  k.cyl(s, r * 0.82, r, h - 0.1, x, y + 0.035, z, 10);
  k.cyl(s, r * 1.4, r * 0.85, 0.035, x, y + h - 0.065, z, 10);
  k.box(s, r * 3.1, 0.03, r * 3.1, x, y + h - 0.03, z);
}

export function steps(k: Kit, s: string, w: number, d: number, count = 3) {
  for (let i = 0; i < count; i++) {
    k.box(s, w - i * 0.1, 0.045, d - i * 0.1, 0, i * 0.045, 0);
  }
  return count * 0.045;
}

export function chimney(k: Kit, x: number, y: number, z: number, s = "brick", smoke = true) {
  k.box(s, 0.09, 0.26, 0.09, x, y, z);
  k.box("trim", 0.12, 0.03, 0.12, x, y + 0.26, z);
  if (smoke) k.smoke.push([x, y + 0.34, z]);
}

export function door(k: Kit, x: number, y: number, z: number, s = "wood") {
  k.box("trim", 0.17, 0.27, 0.02, x, y, z);
  k.box(s, 0.13, 0.25, 0.035, x, y, z);
  k.ball("gold", 0.012, x + 0.04, y + 0.12, z + 0.025);
}

export function flag(k: Kit, x: number, y: number, z: number, cloth: string, h = 0.55) {
  k.cyl("metal", 0.012, 0.016, h, x, y, z, 6);
  k.ball("gold", 0.028, x, y + h, z);
  k.moves("wave", [x, y + h - 0.09, z]).box(cloth, 0.26, 0.15, 0.012, 0.135, -0.075, 0);
}

export function pine(k: Kit, x: number, z: number, s = 1) {
  k.cyl("trunk", 0.03 * s, 0.045 * s, 0.18 * s, x, 0, z, 7);
  for (let i = 0; i < 3; i++) {
    k.cone("leaf", (0.24 - i * 0.055) * s, 0.28 * s, x, (0.13 + i * 0.15) * s, z, 9, i);
  }
}

export function tree(k: Kit, x: number, z: number, s = 1) {
  k.cyl("trunk", 0.035 * s, 0.055 * s, 0.3 * s, x, 0, z, 7);
  k.ball("leaf", 0.2 * s, x, 0.46 * s, z);
  k.ball("leaf2", 0.14 * s, x + 0.13 * s, 0.4 * s, z + 0.05 * s);
  k.ball("leaf2", 0.13 * s, x - 0.12 * s, 0.42 * s, z - 0.06 * s);
}

export function cypress(k: Kit, x: number, z: number, s = 1) {
  k.cyl("trunk", 0.02 * s, 0.03 * s, 0.1 * s, x, 0, z, 6);
  k.ball("leaf", 0.1 * s, x, 0.42 * s, z, 3.4);
}

export function rock(k: Kit, x: number, z: number, s = 1) {
  k.ball("rock", 0.13 * s, x, 0.05 * s, z, 0.65);
  k.ball("rock", 0.08 * s, x + 0.12 * s, 0.03 * s, z + 0.06 * s, 0.7);
}

/** A stack of coins. */
export function coins(k: Kit, x: number, y: number, z: number, count: number) {
  for (let i = 0; i < count; i++) {
    k.cyl("gold", 0.07, 0.07, 0.022, x + (i % 2) * 0.006, y + i * 0.025, z, 14);
  }
}

/** A standing figure, facing front. */
export function person(k: Kit, x: number, z: number, cloth: string, head = "skin") {
  k.cyl("dark", 0.025, 0.025, 0.14, x - 0.035, 0, z, 6);
  k.cyl("dark", 0.025, 0.025, 0.14, x + 0.035, 0, z, 6);
  k.cyl(cloth, 0.055, 0.085, 0.22, x, 0.13, z, 10);
  k.ball(head, 0.055, x, 0.4, z);
  k.box(cloth, 0.035, 0.18, 0.035, x - 0.09, 0.15, z);
  k.box(cloth, 0.035, 0.18, 0.035, x + 0.09, 0.15, z);
}
