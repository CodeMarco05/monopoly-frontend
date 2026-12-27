"use client";

import { useEffect, useRef } from "react";
import { FIELD_TYPES, typeLabel } from "@/lib/map-model";
import { Icon } from "@/three/ui/icon";
import { block } from "./block-types";

/** Asks what to put at the end of an arrow. */
export function BlockMenu({
  types,
  left,
  top,
  onPick,
  onClose,
}: {
  types: string[];
  left: number;
  top: number;
  onPick: (type: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Stays inside the board, however close to the edge the arrow ended.
    const el = ref.current!;
    const room = el.offsetParent!.getBoundingClientRect();
    el.style.left = `${Math.max(8, Math.min(left, room.width - el.offsetWidth - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(top, room.height - el.offsetHeight - 8))}px`;
    el.querySelector("button")?.focus({ preventScroll: true });
  }, [left, top]);

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="What goes here?"
      className="rule absolute z-10 flex w-60 flex-col gap-1 rounded-xl border bg-popover p-2 shadow-2xl"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <p className="px-1 text-xs font-semibold text-muted-foreground">What goes here?</p>
      {types.map((type) => (
        <button
          key={type}
          type="button"
          role="menuitem"
          onClick={() => onPick(type)}
          className="flex items-center gap-2 rounded-lg p-1 text-left hover:bg-muted focus-visible:bg-muted"
        >
          <Icon name={block(type).icon} size={34} />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <span className="size-2.5 rounded-sm" style={{ background: FIELD_TYPES[type]?.color ?? "#9ca3af" }} />
              {typeLabel(type)}
            </span>
            <span className="block text-xs text-muted-foreground">{block(type).text}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
