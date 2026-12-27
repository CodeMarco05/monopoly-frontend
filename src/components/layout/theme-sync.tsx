"use client";

import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { useTheme } from "@/lib/theme";

const DARK = new Set(["future", "medieval"]);

/** Puts the chosen world on <html>, which switches the interface colors. */
export function ThemeSync() {
  const theme = useTheme();
  const dark = DARK.has(theme);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("dark", dark);
  }, [theme, dark]);
  return <Toaster theme={dark ? "dark" : "light"} />;
}
