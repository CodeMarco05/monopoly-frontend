"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import { AnimationMixer, Box3, Mesh, Vector3, type AnimationAction } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

/** The packs carry a whole armory per figure; each keeps one thing. */
export const SPARE = /Offhand|Badge_Shield|Rectangle_Shield|Spike_Shield|2H_Sword|2H_Axe|^Mug$|Spellbook|1H_Wand|Crossbow|Throwable/;

const HEIGHT = 0.82;

type Props = {
  file: string;
  walking?: React.RefObject<boolean>;
  /** Animation while standing. */
  mood?: string;
};

function Loaded({ file, walking, mood = "Idle" }: Props) {
  const { scene, animations } = useGLTF(`/models/${file}`, false);

  const { object, mixer, actions, scale, lift } = useMemo(() => {
    // A plain clone would share the skeleton between all figures.
    const object = clone(scene);
    object.traverse((o) => {
      if (SPARE.test(o.name)) o.visible = false;
      if (o instanceof Mesh) {
        o.castShadow = true;
        o.frustumCulled = false; // animation moves limbs outside the rest box
      }
    });
    const box = new Box3().setFromObject(object);
    const size = box.getSize(new Vector3());
    const scale = Math.min(HEIGHT / size.y, 0.62 / Math.max(size.x * 0.6, size.z));
    const mixer = new AnimationMixer(object);
    const actions: Record<string, AnimationAction> = {};
    for (const clip of animations) actions[clip.name] = mixer.clipAction(clip);
    return { object, mixer, actions, scale, lift: -box.min.y * scale };
  }, [scene, animations]);

  const playing = useRef<AnimationAction>(undefined);
  useFrame((_, delta) => {
    const next = actions[walking?.current ? "Walking_A" : mood];
    if (next && next !== playing.current) {
      playing.current?.fadeOut(0.15);
      next.reset().fadeIn(0.15).play();
      playing.current = next;
    }
    mixer.update(delta);
  });

  return (
    <group position={[0, lift, 0]} scale={scale}>
      <primitive object={object} />
    </group>
  );
}

export function Avatar(props: Props) {
  return (
    <Suspense fallback={null}>
      <Loaded key={props.file} {...props} />
    </Suspense>
  );
}
