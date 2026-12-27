"use client";

import { Select as Base } from "@base-ui/react/select";
import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { cn } from "cn";

export type Choice = { value: string; label: React.ReactNode };

/** A dropdown in the style of the app, in place of the browser's own. */
export function Select({
  value,
  onChange,
  options,
  placeholder,
  label,
  id,
  className,
}: {
  /** Empty shows the placeholder. */
  value: string;
  onChange: (value: string) => void;
  options: Choice[];
  placeholder?: string;
  /** Needed where no <label> names the field. */
  label?: string;
  id?: string;
  className?: string;
}) {
  // An open <dialog> covers the rest of the page, so the list has to open in it.
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  return (
    <Base.Root items={options} value={value || null} onValueChange={(v) => v !== null && onChange(v)}>
      <Base.Trigger
        ref={(node) => setDialog(node?.closest("dialog") ?? null)}
        id={id}
        aria-label={label}
        className={cn(
          "flex h-8 min-w-0 cursor-pointer items-center gap-2 rounded-lg border bg-background px-2.5 text-left text-sm text-foreground transition hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-popup-open:border-primary",
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate">
          <Base.Value placeholder={placeholder} />
        </span>
        <Base.Icon>
          <ChevronsUpDown className="size-3.5 text-muted-foreground" />
        </Base.Icon>
      </Base.Trigger>
      <Base.Portal container={dialog ?? undefined}>
        <Base.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-50">
          <Base.Popup className="max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-xl border bg-popover p-1 text-sm text-popover-foreground shadow-2xl transition data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {options.map((o) => (
              <Base.Item
                key={o.value}
                value={o.value}
                className="flex cursor-pointer items-center gap-2 rounded-lg py-1.5 pr-3 pl-2 outline-none data-highlighted:bg-primary data-highlighted:text-primary-foreground data-selected:font-semibold"
              >
                <span className="grid size-4 place-items-center">
                  <Base.ItemIndicator>
                    <Check className="size-4" />
                  </Base.ItemIndicator>
                </span>
                <Base.ItemText>{o.label}</Base.ItemText>
              </Base.Item>
            ))}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
