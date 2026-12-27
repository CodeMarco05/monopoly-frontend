"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Spherical, Vector3 } from "three";

type Controls = {
  target: Vector3;
  object: { position: Vector3 };
  update(): void;
  addEventListener(type: "start" | "end", listener: () => void): void;
  removeEventListener(type: "start" | "end", listener: () => void): void;
};

/** Distance and tilt (from straight above) of the camera around the player. */
const DISTANCE = 13;
const TILT = 0.78;
/** How far and how fast it circles to either side. Small enough that fields don't turn. */
const SWING = 0.32;
const PACE = 0.22;
/** Seconds without input until the camera moves by itself again. */
const REST = 1.5;

/**
 * Orbits the current player and glides into place when a turn starts. It holds
 * still while you handle the camera and carries on shortly after; a click or a
 * double click changes nothing. Zooming by hand keeps your distance.
 */
export function Follow({ focus, turnKey }: { focus: React.RefObject<Vector3>; turnKey: unknown }) {
  const zooming = useRef(true);
  const time = useRef(0);
  const hand = useRef({ down: false, idle: REST, distance: 0 });
  const hooked = useRef<Controls | null>(null);

  useEffect(() => {
    zooming.current = true;
  }, [turnKey]);

  const listeners = useRef({
    start: () => {
      const c = hooked.current!;
      hand.current.down = true;
      hand.current.distance = c.object.position.distanceTo(c.target);
    },
    end: () => {
      const c = hooked.current;
      if (!c || !hand.current.down) return;
      hand.current.down = false;
      hand.current.idle = 0;
      // Only a real zoom ends the glide to the default distance.
      if (Math.abs(c.object.position.distanceTo(c.target) - hand.current.distance) > 0.05) {
        zooming.current = false;
      }
    },
  });

  useEffect(() => {
    const { start, end } = listeners.current;
    // A release outside the board would otherwise be missed.
    window.addEventListener("pointerup", end);
    return () => {
      window.removeEventListener("pointerup", end);
      hooked.current?.removeEventListener("start", start);
      hooked.current?.removeEventListener("end", end);
    };
  }, []);

  useFrame((state, delta) => {
    const controls = state.controls as unknown as Controls | null;
    if (!controls) return;
    if (hooked.current !== controls) {
      const { start, end } = listeners.current;
      hooked.current?.removeEventListener("start", start);
      hooked.current?.removeEventListener("end", end);
      controls.addEventListener("start", start);
      controls.addEventListener("end", end);
      hooked.current = controls;
    }
    const k = Math.min(1, delta * 3);
    const step = focus.current.clone().sub(controls.target).multiplyScalar(k);
    controls.target.add(step);
    const camera = controls.object.position;
    camera.add(step);
    hand.current.idle += delta;
    if (!hand.current.down && hand.current.idle >= REST) {
      const before = Math.sin(time.current * PACE) * SWING;
      time.current += Math.min(delta, 0.1);
      const around = new Spherical().setFromVector3(camera.clone().sub(controls.target));
      around.theta += Math.sin(time.current * PACE) * SWING - before;
      if (zooming.current) {
        around.radius += (DISTANCE - around.radius) * k;
        around.phi += (TILT - around.phi) * k;
        if (Math.abs(around.radius - DISTANCE) < 0.05 && Math.abs(around.phi - TILT) < 0.01) {
          zooming.current = false;
        }
      }
      camera.copy(controls.target).add(new Vector3().setFromSpherical(around));
    }
    controls.update();
  });
  return null;
}
