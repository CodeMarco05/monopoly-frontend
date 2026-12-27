"use client";

import { FIGURES, type FigureId } from "@/three/avatar/figures";
import { SPARE } from "@/three/avatar/avatar";
import { AVATARS, type AvatarId } from "@/lib/avatar";
import { useSyncExternalStore } from "react";
import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  OrthographicCamera,
  Scene,
  Vector3,
  Box3,
  WebGLRenderer,
  type Object3D,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { seeded } from "@/three/board/geometry";
import { fit } from "@/three/engine/fit";
import type { Piece } from "@/three/worlds/assets";
import { disposeModel, Kit } from "@/three/engine/kit";
import { material, type Surface } from "@/three/engine/materials";
import { LOOKS } from "@/three/worlds";
import { useTheme, type ThemeId } from "@/lib/theme";
import { cn } from "cn";
import { ICONS, type IconName } from "./icon-models";

// Each picture is rendered once and reused: browsers allow only a few live 3D
// canvases, but any number of images.

const ACCENT: Record<ThemeId, string> = {
  future: "#22c3e6",
  medieval: "#c0453a",
  roman: "#b02a30",
  modern: "#e5484d",
  simple: "#4f6bed",
};

const SURFACES: Record<string, Surface> = {
  cream: { color: "#f3ead8", rough: 0.6 },
  paper: { color: "#f1e4bf" },
  paper2: { color: "#ddcb9c" },
  wood: { color: "#9a6537" },
  gold: { color: "#f0bd3e", metal: 0.45, rough: 0.35 },
  metal: { color: "#9aa3ae", metal: 0.5, rough: 0.35 },
  dark: { color: "#2b2a30" },
  blue: { color: "#3d8fd6" },
  green: { color: "#5aa453" },
  glass: { color: "#bfeaff", opacity: 0.45, rough: 0.1 },
};

let renderer: WebGLRenderer | null | undefined;
const pictures = new Map<string, string>();

/** Renders something once and returns it as an image address. */
function shoot(key: string, object: Object3D) {
  if (renderer === undefined) {
    try {
      renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(160, 160);
    } catch {
      renderer = null;
    }
  }
  if (!renderer) return "";

  const box = new Box3().setFromObject(object);
  const center = box.getCenter(new Vector3());
  const radius = box.getSize(new Vector3()).length() / 2;
  const camera = new OrthographicCamera(-radius, radius, radius, -radius, 0.1, 50);
  camera.position.copy(center).add(new Vector3(1.6, 1.4, 3).normalize().multiplyScalar(10));
  camera.lookAt(center);

  const scene = new Scene();
  const sun = new DirectionalLight("#ffffff", 2.2);
  sun.position.set(2, 4, 3);
  scene.add(new HemisphereLight("#ffffff", "#8a7a68", 1.5), sun, object);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL();
  pictures.set(key, url);
  return url;
}

/** Turns parts of a code-built model into meshes. */
function assemble(build: (k: Kit) => void, paint: (surface: string) => Surface) {
  const kit = new Kit(true);
  build(kit);
  const model = kit.build();
  const object = new Group();
  const add = (m: typeof model, at: [number, number, number]) => {
    for (const part of m.parts) {
      const mesh = new Mesh(part.geometry, material(paint(part.surface)));
      mesh.position.set(...at);
      object.add(mesh);
    }
    m.moving.forEach((x) => add(x.model, x.at));
  };
  add(model, [0, 0, 0]);
  return { object, dispose: () => disposeModel(model) };
}

function render(key: string, build: (k: Kit) => void, paint: (surface: string) => Surface) {
  const cached = pictures.get(key);
  if (cached !== undefined) return cached;
  const { object, dispose } = assemble(build, paint);
  const url = shoot(key, object);
  dispose();
  return url;
}

const never = () => () => {};

function Picture({
  source,
  size,
  className,
  subscribe = never,
}: {
  source: () => string;
  size: number;
  className?: string;
  subscribe?: (listener: () => void) => () => void;
}) {
  const url = useSyncExternalStore(subscribe, source, () => "");
  return (
    // A data URL made in the browser; there is nothing to optimize.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url || undefined}
      alt=""
      width={size}
      height={size}
      draggable={false}
      className={cn("icon-3d shrink-0", !url && "invisible", className)}
    />
  );
}

export function Icon({ name, size = 28, className }: { name: IconName; size?: number; className?: string }) {
  const theme = useTheme();
  return (
    <Picture
      size={size}
      className={className}
      source={() =>
        render(`${theme}|${name}`, ICONS[name], (s) =>
          s === "accent" ? { color: ACCENT[theme] } : (SURFACES[s] ?? { color: "#ff00ff" }),
        )
      }
    />
  );
}

/** The playing piece of a seat, as it stands on the board. */
export function TokenIcon({ seat, color, size = 40 }: { seat: number; color: string; size?: number }) {
  const theme = useTheme();
  const look = LOOKS[theme];
  return (
    <Picture
      size={size}
      source={() =>
        render(`${theme}|token${seat}|${color}`, (k) => look.tokens.token(k, seat), (s) =>
          s === "team" ? { color, metal: 0.3, rough: 0.4 } : (look.surfaces[s] ?? SURFACES[s] ?? { color: "#cccccc" }),
        )
      }
    />
  );
}

const listeners = new Set<() => void>();
const loading = new Set<string>();
const loader = new GLTFLoader();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** A picture of model files; empty until they have arrived. */
function photograph(key: string, pieces: Piece[]) {
  const cached = pictures.get(key);
  if (cached !== undefined || loading.has(key)) return cached ?? "";
  loading.add(key);
  Promise.all(
    pieces.map(async (piece) => {
      const files = await Promise.all(piece.files.map((f) => loader.loadAsync(`/models/${f}.gltf`)));
      const { object } = fit(files.map((f) => f.scene), piece.size, piece.height, piece.tint);
      const placed = new Group();
      placed.position.set(piece.at?.[0] ?? 0, 0, piece.at?.[1] ?? 0);
      placed.rotation.y = piece.turn ?? 0;
      placed.add(object);
      return placed;
    }),
  ).then(
    (objects) => {
      shoot(key, new Group().add(...objects));
      listeners.forEach((l) => l());
    },
    () => {}, // the picture just stays away
  );
  return "";
}

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * A building from the chosen world: a fixed one for a page, or one picked by
 * any id, so every entry of a list has its own.
 */
export function PlaceIcon({ of, size = 40, className }: { of: string; size?: number; className?: string }) {
  const theme = useTheme();
  const look = LOOKS[theme];
  const pick = hash(of) % 40;
  const source = () => {
    const key = `${theme}|place|${of === "games" || of === "maps" || of === "loans" ? of : pick}`;
    const { assets, built } = look;
    if (assets) {
      return photograph(
        key,
        of === "games"
          ? assets.special.start
          : of === "maps"
            ? assets.plain(1)
            : of === "loans"
              ? assets.special.tax
              : assets.property(pick),
      );
    }
    if (!built) return "";
    return render(
      key,
      (k) => {
        if (of === "games") built.start(k);
        else if (of === "maps") built.plain(k, seeded(of));
        else if (of === "loans") built.tax(k);
        else built.property(k, seeded(of), 1, pick);
      },
      (s) => look.surfaces[s] ?? { color: "#c9a26a" },
    );
  };
  return <Picture subscribe={subscribe} source={source} size={size} className={className} />;
}

/**
 * The building of a property as it stands on the board. `order` counts the
 * properties before it, `price` sets the height of code-built houses.
 */
export function FieldIcon({ id, order, price = 100, size = 72, className }: { id: string; order: number; price?: number; size?: number; className?: string }) {
  const theme = useTheme();
  const look = LOOKS[theme];
  const source = () => {
    const key = `${theme}|field|${id}|${order}`;
    const { assets, built } = look;
    if (assets) return photograph(`${theme}|property|${order}`, assets.property(order));
    if (!built) return "";
    return render(
      key,
      (k) => built.property(k, seeded(id), 0.5 + Math.min(price, 500) / 600, order),
      (s) => look.surfaces[s] ?? { color: "#c9a26a" },
    );
  };
  return <Picture subscribe={subscribe} source={source} size={size} className={className} />;
}

/** A picture of one of the figures you can play as. */
export function FigureIcon({ id, seat = 0, color, size = 72 }: { id: AvatarId; seat?: number; color: string; size?: number }) {
  const theme = useTheme();
  const look = LOOKS[theme];
  const { file } = AVATARS[id];
  const paint = (s: string): Surface =>
    s === "team" ? { color, metal: 0.3, rough: 0.4 } : (look.surfaces[s] ?? SURFACES[s] ?? { color: "#cccccc" });
  const source = () => {
    if (!file) return render(`${theme}|token${seat}|${color}`, (k) => look.tokens.token(k, seat), paint);
    if (file.startsWith("built:")) return render(`${theme}|figure|${id}|${color}`, FIGURES[file.slice(6) as FigureId], paint);
    const key = `figure|${id}`;
    const cached = pictures.get(key);
    if (cached !== undefined || loading.has(key)) return cached ?? "";
    loading.add(key);
    loader.loadAsync(`/models/${file}`).then(
      (loaded) => {
        loaded.scene.traverse((o) => {
          if (SPARE.test(o.name)) o.visible = false;
        });
        shoot(key, loaded.scene);
        listeners.forEach((l) => l());
      },
      () => {}, // the picture just stays away
    );
    return "";
  };
  return <Picture subscribe={subscribe} source={source} size={size} />;
}
