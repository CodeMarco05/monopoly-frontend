"use client";

import { useEffect, useRef } from "react";

/** Runs on Escape, unless a window or a dropdown is open: those close first. */
export function useEscape(close: () => void) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    // Captured, so it looks before an open dialog or list has gone.
    const onKey = (e: KeyboardEvent) => {
      // A dropdown's list stays in the page, hidden, after it was used.
      const lists = [...document.querySelectorAll("[role=listbox]")];
      if (e.key !== "Escape" || document.querySelector("dialog[open]") || lists.some((l) => l.checkVisibility())) return;
      latest.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
}
