"use client";

import { useGLTF } from "@react-three/drei";
import { Component, Suspense, useEffect, useMemo } from "react";
import { fit } from "./fit";
import type { Piece } from "@/three/worlds/assets";

function Loaded({ files, url, size, height = Infinity, at = [0, 0], turn = 0, tint }: Piece) {
  // No Draco: the files don't use it, and its decoder would come from a CDN.
  const loaded = useGLTF(url ? [url] : files.map((f) => `/models/${f}.gltf`), false);

  const { object, owned } = useMemo(
    () => fit(loaded.map((l) => l.scene), size, height, tint),
    [loaded, size, height, tint],
  );

  useEffect(() => () => owned.forEach((m) => m.dispose()), [owned]);

  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, turn, 0]}>
      <primitive object={object} />
    </group>
  );
}

/** A broken or unreachable file must not take the board down. */
class Fallback extends Component<{ instead: React.ReactNode; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.instead : this.props.children;
  }
}

/** A downloaded model. The board shows while it is still loading. */
export function Prop(piece: Piece) {
  return (
    <Suspense fallback={null}>
      <Loaded {...piece} />
    </Suspense>
  );
}

/** The model a map names for a field; `instead` shows if it cannot be loaded. */
export function OwnModel({ url, instead }: { url: string; instead: React.ReactNode }) {
  return (
    <Fallback key={url} instead={instead}>
      <Suspense fallback={null}>
        <Loaded files={[]} url={url} size={1.2} height={1.3} />
      </Suspense>
    </Fallback>
  );
}
