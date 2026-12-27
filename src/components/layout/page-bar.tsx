"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const ID = "page-bar";
const never = () => () => {};

/** The free space in the top bar. */
export function PageBarSlot() {
  return <div id={ID} className="flex min-w-0 flex-1 items-center gap-2" />;
}

/** Puts a page's title and buttons into the top bar, so they cost no height. */
export function PageBar({ children }: { children: React.ReactNode }) {
  const slot = useSyncExternalStore(never, () => document.getElementById(ID), () => null);
  return slot ? createPortal(children, slot) : null;
}
