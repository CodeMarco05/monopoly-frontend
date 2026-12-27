"use client";

// Which figure you play with. The server has no place for it, so it is kept in
// this browser and only you see your choice.
import { useSyncExternalStore } from "react";

export const AVATARS = {
  classic: { name: "Classic piece", file: null },
  dragon: { name: "Dragon", file: "built:dragon" },
  robot: { name: "Robot", file: "built:robot" },
  ghost: { name: "Ghost", file: "built:ghost" },
  duck: { name: "Duck", file: "built:duck" },
  cat: { name: "Cat", file: "built:cat" },
  penguin: { name: "Penguin", file: "built:penguin" },
  ufo: { name: "UFO", file: "built:ufo" },
  snowman: { name: "Snowman", file: "built:snowman" },
  knight: { name: "Knight", file: "characters/Knight.glb" },
  barbarian: { name: "Barbarian", file: "characters/Barbarian.glb" },
  mage: { name: "Mage", file: "characters/Mage.glb" },
  rogue: { name: "Rogue", file: "characters/Rogue.glb" },
  skeleton: { name: "Skeleton warrior", file: "characters/Skeleton_Warrior.glb" },
  necromancer: { name: "Skeleton mage", file: "characters/Skeleton_Mage.glb" },
  taxi: { name: "Taxi", file: "city/car_taxi.gltf" },
  sedan: { name: "Sedan", file: "city/car_sedan.gltf" },
  police: { name: "Police car", file: "city/car_police.gltf" },
  lander: { name: "Lander", file: "space/lander_A.gltf" },
  rover: { name: "Space truck", file: "space/spacetruck.gltf" },
} as const;

export type AvatarId = keyof typeof AVATARS;

const KEY = "monopoly.avatar";
const listeners = new Set<() => void>();

function read(): AvatarId {
  const saved = localStorage.getItem(KEY);
  return saved && saved in AVATARS ? (saved as AvatarId) : "classic";
}

export function setAvatar(avatar: AvatarId) {
  localStorage.setItem(KEY, avatar);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useAvatar(): AvatarId {
  return useSyncExternalStore(subscribe, read, () => "classic");
}
