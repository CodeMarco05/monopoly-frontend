"use client";

import { useRef } from "react";
import { cn } from "cn";

/**
 * An edge to drag. `axis` x resizes a panel on the right by its left edge, y
 * a panel at the bottom by its top edge. Arrow keys work too, double click
 * goes back to the usual size.
 */
export function DragHandle({
  axis,
  label,
  size,
  min,
  max,
  onResize,
  className,
}: {
  axis: "x" | "y";
  label: string;
  /** The panel as it is now, in pixels. */
  size: () => number;
  min: number;
  max: number;
  onResize: (pixels: number | null) => void;
  className?: string;
}) {
  const from = useRef<{ at: number; size: number }>(null);
  const point = (e: React.PointerEvent) => (axis === "x" ? e.clientX : e.clientY);
  const clamp = (n: number) => Math.round(Math.min(max, Math.max(min, n)));
  return (
    <div
      role="separator"
      aria-label={label}
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      tabIndex={0}
      title="Drag to resize, double click to reset"
      className={cn(
        "group flex shrink-0 touch-none items-center justify-center outline-none",
        axis === "x" ? "w-2 cursor-ew-resize" : "h-2 cursor-ns-resize",
        className,
      )}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { at: point(e), size: size() };
      }}
      onPointerMove={(e) => from.current && onResize(clamp(from.current.size + from.current.at - point(e)))}
      onPointerUp={() => (from.current = null)}
      onDoubleClick={() => onResize(null)}
      onKeyDown={(e) => {
        const grow = axis === "x" ? "ArrowLeft" : "ArrowUp";
        const shrink = axis === "x" ? "ArrowRight" : "ArrowDown";
        if (e.key !== grow && e.key !== shrink) return;
        e.preventDefault();
        onResize(clamp(size() + (e.key === grow ? 20 : -20)));
      }}
    >
      <span
        className={cn(
          "rounded-full bg-border transition group-hover:bg-primary group-focus-visible:bg-primary",
          axis === "x" ? "h-10 w-1" : "h-1 w-10",
        )}
      />
    </div>
  );
}
