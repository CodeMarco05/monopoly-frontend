"use client";

// A name tag floating in the scene, drawn on a canvas. Unlike HTML labels it
// can come and go quickly without touching the page.
import { useEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

export function Label({ at, text, back }: { at: [number, number, number]; text: string; back: string }) {
  const { texture, ratio } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const g = canvas.getContext("2d")!;
    const font = "700 56px system-ui, sans-serif";
    g.font = font;
    canvas.width = Math.ceil(g.measureText(text).width) + 72;
    canvas.height = 96;
    g.fillStyle = back;
    g.beginPath();
    g.roundRect(3, 3, canvas.width - 6, 90, 45);
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = "#ffffff";
    g.stroke();
    g.fillStyle = "#ffffff";
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, canvas.width / 2, 51);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return { texture, ratio: canvas.width / canvas.height };
  }, [text, back]);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={at} scale={[0.46 * ratio, 0.46, 1]} renderOrder={20} raycast={() => null}>
      <spriteMaterial map={texture} depthTest={false} transparent toneMapped={false} />
    </sprite>
  );
}

/** A small board of a few lines beside a field, the first one large. */
export function Sign({
  at,
  lines,
  back,
  width: most,
}: {
  at: [number, number, number];
  lines: string[];
  back: string;
  /** Never wider than this, so it stays within its field. */
  width?: number;
}) {
  const key = lines.join("\n");
  const { texture, width, height } = useMemo(() => {
    const rows = key.split("\n");
    const canvas = document.createElement("canvas");
    const g = canvas.getContext("2d")!;
    const font = (i: number) => `${i ? 500 : 800} ${i ? 34 : 44}px system-ui, sans-serif`;
    canvas.width = Math.ceil(Math.max(...rows.map((row, i) => ((g.font = font(i)), g.measureText(row).width)))) + 44;
    canvas.height = 66 + (rows.length - 1) * 42;
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 18);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = back;
    g.stroke();
    g.fillStyle = "#111827";
    g.textAlign = "center";
    g.textBaseline = "middle";
    rows.forEach((row, i) => {
      g.font = font(i);
      g.fillText(row, canvas.width / 2, 36 + i * 42);
    });
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return { texture, width: canvas.width / 190, height: canvas.height / 190 };
  }, [key, back]);
  const fit = most ? Math.min(1, most / width) : 1;
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={at} scale={[width * fit, height * fit, 1]} renderOrder={15} raycast={() => null}>
      <spriteMaterial map={texture} depthTest={false} transparent toneMapped={false} />
    </sprite>
  );
}
