"use client";

// How big things are is the viewer's choice and stays in their browser.
import { useSyncExternalStore } from "react";

export const SIZES = { small: "Small", normal: "Normal", large: "Large", huge: "Extra large" } as const;
export type Size = keyof typeof SIZES;

/** The font size everything else is measured in. */
export const FONT: Record<Size, string> = { small: "14px", normal: "16px", large: "18px", huge: "20px" };

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** A value that is kept in the browser; `null` until something was chosen. */
export function useStored(key: string): [string | null, (value: string | null) => void] {
  const value = useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
  const set = (next: string | null) => {
    if (next === null) localStorage.removeItem(key);
    else localStorage.setItem(key, next);
    listeners.forEach((l) => l());
  };
  return [value, set];
}

export const useSize = () => {
  const [saved, set] = useStored("monopoly.size");
  const size: Size = saved && saved in SIZES ? (saved as Size) : "normal";
  return [size, set] as const;
};

/**
 * For things with a CSS `resize` corner: put on as `ref`, it brings back the
 * size they were last dragged to.
 */
export const remember = (key: string) => (node: HTMLElement | null) => {
  if (!node) return;
  const name = `monopoly.box.${key}`;
  const [width, height] = JSON.parse(localStorage.getItem(name) ?? '["",""]') as string[];
  if (width) node.style.width = width;
  if (height) node.style.height = height;
  // The browser writes a dragged size into the style attribute.
  const watch = new MutationObserver(() => localStorage.setItem(name, JSON.stringify([node.style.width, node.style.height])));
  watch.observe(node, { attributeFilter: ["style"] });
  return () => watch.disconnect();
};

/** A press on the backdrop of a dialog, not on the dialog or its resize corner. */
export function outside(e: React.PointerEvent<HTMLDialogElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  return e.target === e.currentTarget && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
}
