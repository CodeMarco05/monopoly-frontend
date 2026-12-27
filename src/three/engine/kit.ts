// Collects many small parts and merges them per surface, so detailed models
// stay cheap to draw.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Matrix4,
  Euler,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Vec = [number, number, number];

export type Motion = "spin" | "roll" | "wave" | "bob" | "blinkA" | "blinkB";

export type Model = {
  parts: { surface: string; geometry: BufferGeometry }[];
  moving: { motion: Motion; at: Vec; model: Model }[];
  smoke: Vec[];
};

const low = (sides: number) => Math.min(sides, 10);

export class Kit {
  private parts = new Map<string, BufferGeometry[]>();
  private moving: { motion: Motion; at: Vec; kit: Kit }[] = [];
  readonly smoke: Vec[] = [];
  private soft: boolean;

  /** `soft` cuts off the edges of boxes, like carved and painted toys. */
  constructor(soft = false) {
    this.soft = soft;
  }

  add(surface: string, geometry: BufferGeometry, at: Vec, rotation: Vec = [0, 0, 0], scale: Vec = [1, 1, 1]) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...at),
        new Quaternion().setFromEuler(new Euler(...rotation)),
        new Vector3(...scale),
      ),
    );
    const list = this.parts.get(surface);
    if (list) list.push(g);
    else this.parts.set(surface, [g]);
  }

  /** `y` is always the bottom of the part. */
  box(s: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, turn = 0) {
    const small = Math.min(w, h, d);
    const geometry =
      this.soft && small > 0.035
        ? new RoundedBoxGeometry(w, h, d, 1, Math.min(0.022, small * 0.25))
        : new BoxGeometry(w, h, d);
    this.add(s, geometry, [x, y + h / 2, z], [0, turn, 0]);
  }
  cyl(s: string, top: number, bottom: number, h: number, x = 0, y = 0, z = 0, sides = 14) {
    this.add(s, new CylinderGeometry(top, bottom, h, low(sides)), [x, y + h / 2, z]);
  }
  cone(s: string, r: number, h: number, x = 0, y = 0, z = 0, sides = 14, turn = 0) {
    this.add(s, new ConeGeometry(r, h, low(sides)), [x, y + h / 2, z], [0, turn, 0]);
  }
  ball(s: string, r: number, x = 0, y = 0, z = 0, squash = 1) {
    this.add(s, new IcosahedronGeometry(r, 1), [x, y, z], [0, 0, 0], [1, squash, 1]);
  }
  dome(s: string, r: number, x = 0, y = 0, z = 0, height = 1) {
    this.add(s, new SphereGeometry(r, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), [x, y, z], [0, 0, 0], [1, height, 1]);
  }
  ring(s: string, r: number, tube: number, x: number, y: number, z: number, rotation: Vec = [Math.PI / 2, 0, 0], arc = Math.PI * 2) {
    this.add(s, new TorusGeometry(r, tube, 5, 14, arc), [x, y, z], rotation);
  }
  /** A pointed roof: `w` across the gables, `d` along the ridge. */
  gable(s: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, turn = 0) {
    const shape = new Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(0, h);
    const g = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    this.add(s, g, [x, y, z], [0, turn, 0]);
  }

  /** A part that moves; build it around its own origin. */
  moves(motion: Motion, at: Vec) {
    const kit = new Kit(this.soft);
    this.moving.push({ motion, at, kit });
    return kit;
  }

  build(): Model {
    return {
      parts: [...this.parts].map(([surface, list]) => {
        const geometry = mergeGeometries(list)!;
        list.forEach((g) => g.dispose());
        projectUv(geometry);
        return { surface, geometry };
      }),
      moving: this.moving.map(({ motion, at, kit }) => ({ motion, at, model: kit.build() })),
      smoke: this.smoke,
    };
  }
}

/** Textures keep the same scale on every part, whatever its size. */
function projectUv(g: BufferGeometry) {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    const [u, v] =
      ay >= ax && ay >= az
        ? [p.getX(i), p.getZ(i)]
        : ax >= az
          ? [p.getZ(i), p.getY(i)]
          : [p.getX(i), p.getY(i)];
    uv[i * 2] = u * 1.7;
    uv[i * 2 + 1] = v * 1.7;
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
}

export function disposeModel(m: Model) {
  m.parts.forEach((p) => p.geometry.dispose());
  m.moving.forEach((x) => disposeModel(x.model));
}
