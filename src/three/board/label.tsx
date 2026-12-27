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
