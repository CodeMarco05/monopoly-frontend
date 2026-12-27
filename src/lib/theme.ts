"use client";

import { useSyncExternalStore } from "react";

export const THEMES = {
  future: "Futuristic",
  medieval: "Middle Ages",
  roman: "Roman Empire",
  modern: "Everyday",
  simple: "Simple",
} as const;

export type ThemeId = keyof typeof THEMES;

const KEY = "monopoly.theme";
const listeners = new Set<() => void>();

function read(): ThemeId {
  const saved = localStorage.getItem(KEY);
  return saved && saved in THEMES ? (saved as ThemeId) : "future";
}

export function setTheme(theme: ThemeId) {
  localStorage.setItem(KEY, theme);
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

export function useTheme(): ThemeId {
  return useSyncExternalStore(subscribe, read, () => "future");
}
