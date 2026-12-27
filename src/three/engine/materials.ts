import {
  CanvasTexture,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Material,
} from "three";
import { seeded } from "@/three/board/geometry";

// Surfaces are painted on canvases: no image files, nothing loaded from elsewhere.

type Pattern = "brick" | "block" | "cobble" | "planks" | "tiles" | "marble" | "noise" | "grass";

const textures = new Map<string, CanvasTexture>();

function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function texture(pattern: Pattern, color: string) {
  const key = `${pattern}${color}`;
  const cached = textures.get(key);
  if (cached) return cached;

  const el = document.createElement("canvas");
  el.width = el.height = 256;
  const g = el.getContext("2d")!;
  const r = seeded(key);
  const vary = (spread: number) => shade(color, (r() - 0.5) * spread);
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 256);

  if (pattern === "brick" || pattern === "block") {
    const [w, h] = pattern === "brick" ? [64, 32] : [128, 64];
    g.fillStyle = shade(color, -0.22);
    g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 256 / h; row++) {
      for (let x = row % 2 ? -w / 2 : 0; x < 256; x += w) {
        g.fillStyle = vary(0.16);
        g.fillRect(x + 2, row * h + 2, w - 4, h - 4);
      }
    }
  } else if (pattern === "cobble") {
    g.fillStyle = shade(color, -0.25);
    g.fillRect(0, 0, 256, 256);
    for (let y = 16; y < 256; y += 32) {
      for (let x = 16; x < 256; x += 32) {
        g.fillStyle = vary(0.22);
        g.beginPath();
        g.ellipse(x + (r() - 0.5) * 8, y + (r() - 0.5) * 8, 13 + r() * 4, 11 + r() * 4, r() * 3, 0, 7);
        g.fill();
      }
    }
  } else if (pattern === "planks") {
    for (let x = 0; x < 256; x += 32) {
      g.fillStyle = vary(0.14);
      g.fillRect(x, 0, 30, 256);
      g.strokeStyle = shade(color, -0.14);
      for (let i = 0; i < 5; i++) {
        const px = x + 3 + r() * 24;
        g.beginPath();
        g.moveTo(px, 0);
        g.bezierCurveTo(px + 5, 80, px - 5, 170, px, 256);
        g.stroke();
      }
    }
  } else if (pattern === "tiles") {
    for (let row = 0; row < 8; row++) {
      for (let x = row % 2 ? -16 : 0; x < 256; x += 32) {
        g.fillStyle = vary(0.18);
        g.beginPath();
        g.roundRect(x + 1, row * 32, 30, 34, [0, 0, 14, 14]);
        g.fill();
        g.strokeStyle = shade(color, -0.2);
        g.stroke();
      }
    }
  } else {
    const spots = pattern === "marble" ? 500 : 2600;
    for (let i = 0; i < spots; i++) {
      g.fillStyle = vary(pattern === "marble" ? 0.07 : pattern === "grass" ? 0.3 : 0.12);
      const s = 2 + r() * 5;
      g.fillRect(r() * 256, r() * 256, s, pattern === "grass" ? s * 2 : s);
    }
    if (pattern === "marble") {
      g.strokeStyle = shade(color, -0.16);
      for (let i = 0; i < 9; i++) {
        let x = r() * 256;
        let y = r() * 256;
        g.lineWidth = 0.5 + r() * 1.5;
        g.beginPath();
        g.moveTo(x, y);
        for (let j = 0; j < 6; j++) g.lineTo((x += (r() - 0.3) * 40), (y += (r() - 0.5) * 40));
        g.stroke();
      }
    }
  }

  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  textures.set(key, t);
  return t;
}

export type Surface = {
  color: string;
  pattern?: Pattern;
  rough?: number;
  metal?: number;
  /** Lights itself: lamps, neon, lit windows. */
  glow?: number;
  opacity?: number;
};

const materials = new Map<string, Material>();

export function material(s: Surface): Material {
  const key = JSON.stringify(s);
  let m = materials.get(key);
  if (!m) {
    m = new MeshStandardMaterial({
      color: s.pattern ? "#ffffff" : s.color,
      map: s.pattern ? texture(s.pattern, s.color) : null,
      flatShading: true,
      roughness: s.rough ?? 0.85,
      metalness: s.metal ?? 0,
      emissive: s.glow ? s.color : "#000000",
      emissiveIntensity: s.glow ?? 0,
      transparent: s.opacity !== undefined,
      opacity: s.opacity ?? 1,
      toneMapped: !s.glow,
    });
    materials.set(key, m);
  }
  return m;
}

export function hologram(color: string, wireframe = false): Material {
  const key = `holo${color}${wireframe}`;
  let m = materials.get(key);
  if (!m) {
    m = new MeshBasicMaterial({
      color,
      wireframe,
      transparent: true,
      opacity: wireframe ? 0.2 : 0.14,
      depthWrite: false,
    });
    materials.set(key, m);
  }
  return m;
}
