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
  back: string;
  text: string;
  /** Group color of a property. Special fields are filled with it. */
  color: string;
  special: boolean;
  /** Color of the player who owns it. */
  owner?: string;
}) {
  return texture(512, 128, (g) => {
    g.fillStyle = o.special ? o.color : (o.owner ?? o.back);
    g.fillRect(0, 0, 512, 128);
    if (!o.special) {
      g.fillStyle = o.color;
      g.fillRect(0, 0, 512, 20);
    }
    const light = o.special || !!o.owner;
    g.strokeStyle = light ? "#ffffff" : o.text;
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 120);
    g.fillStyle = light ? "#ffffff" : o.text;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 56px system-ui, sans-serif";
    // A dark edge keeps white writing readable on light player colors.
    const write = (text: string, y: number) => {
      if (o.owner) {
        g.lineWidth = 7;
        g.lineJoin = "round";
        g.strokeStyle = "rgba(0,0,0,0.65)";
        g.strokeText(text, 256, y, 480);
      }
      g.fillText(text, 256, y, 480);
    };
    write(o.title, o.special ? 46 : 58);
    g.font = "600 36px system-ui, sans-serif";
    write(o.sub, o.special ? 96 : 102);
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
