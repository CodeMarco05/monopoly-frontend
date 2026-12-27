import { CanvasTexture, SRGBColorSpace } from "three";

// Name plates and dice faces, drawn on canvases so no font or image is downloaded.

function texture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  draw(el.getContext("2d")!);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

/** The writing on a field: a color band, the name and one line below. */
export function plateTexture(o: {
  title: string;
  sub: string;
  color: string;
  special: boolean;
}) {
  // The whole bottom of a field wears its street color, without a frame.
  return texture(512, 148, (g) => {
    g.fillStyle = o.color;
    g.fillRect(0, 0, 512, 148);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    // A dark edge keeps white writing readable on light street colors.
    const write = (text: string, y: number) => {
      g.lineWidth = 7;
      g.strokeStyle = "rgba(0,0,0,0.6)";
      g.strokeText(text, 256, y, 480);
      g.fillStyle = "#ffffff";
      g.fillText(text, 256, y, 480);
    };
    g.font = "700 60px system-ui, sans-serif";
    write(o.title, o.special ? 52 : 56);
    g.font = "600 40px system-ui, sans-serif";
    write(o.sub, o.special ? 108 : 112);
  });
}

export function dieTexture(value: number, back: string, color: string) {
  return texture(128, 128, (g) => {
    g.fillStyle = back;
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = color;
    g.lineWidth = 8;
    g.strokeRect(4, 4, 120, 120);
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "800 72px system-ui, sans-serif";
    g.fillText(String(value), 64, 68);
  });
}
