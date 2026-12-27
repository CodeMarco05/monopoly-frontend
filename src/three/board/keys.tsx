"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Vector3 } from "three";

const KEYS = ["w", "a", "s", "d", "q", "e"];
const UP = new Vector3(0, 1, 0);

/** WASD moves over the board, Q and E turn. */
export function Keys({ onMove }: { onMove: () => void }) {
  const held = useRef(new Set<string>());
  const moved = useRef(onMove);
  useEffect(() => {
    moved.current = onMove;
  });

  useEffect(() => {
    const keys = held.current;
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      // Not while typing, and not for shortcuts like Cmd+D.
      const typing = (e.target as Element).closest?.("input, textarea, select");
      if (typing || e.metaKey || e.ctrlKey || e.altKey || !KEYS.includes(key)) return;
      keys.add(key);
      moved.current();
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const clear = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  useFrame((state, delta) => {
    const controls = state.controls as unknown as {
      target: Vector3;
      object: { position: Vector3 };
      update(): void;
    } | null;
    const keys = held.current;
    if (!controls || !keys.size) return;
    const camera = controls.object.position;
    const offset = camera.clone().sub(controls.target);
    offset.applyAxisAngle(UP, (Number(keys.has("e")) - Number(keys.has("q"))) * delta * 1.6);
    const forward = new Vector3(-offset.x, 0, -offset.z).normalize();
    const right = new Vector3().crossVectors(forward, UP);
    const step = forward
      .multiplyScalar(Number(keys.has("w")) - Number(keys.has("s")))
      .addScaledVector(right, Number(keys.has("d")) - Number(keys.has("a")))
      .multiplyScalar(delta * offset.length() * 0.8);
    controls.target.add(step);
    camera.copy(controls.target).add(offset);
    controls.update();
  });
  return null;
}
