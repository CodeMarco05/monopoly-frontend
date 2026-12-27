"use client";

import dynamic from "next/dynamic";
import type { SceneProps } from "./scene";

const Scene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => (
    <p className="grid h-40 place-items-center text-sm text-muted-foreground">Loading 3D board…</p>
  ),
});

let supported: boolean | undefined;

export function hasWebGL() {
  if (typeof document === "undefined") return false;
  supported ??= !!document.createElement("canvas").getContext("webgl2");
  return supported;
}

export function Board3D(props: SceneProps) {
  return <Scene {...props} />;
}
